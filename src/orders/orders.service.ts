import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateOrderDto, OrderItemInputDto } from "./dto/create-order.dto";

const QR_EXPIRY_MS = 5 * 60 * 1000;

interface ResolvedLine {
  itemType: "PREBUILT" | "CUSTOM";
  prebuiltSetId?: string;
  nameSnapshot: string;
  unitPrice: number;
  quantity: number;
  parts: { categoryId: string; componentId: string; nameSnapshot: string; priceSnapshot: number }[];
}

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async createOrder(userId: string | null, dto: CreateOrderDto) {
    if (!userId && !dto.guestEmail) {
      throw new BadRequestException("กรุณาระบุอีเมลสำหรับติดต่อ (guestEmail) เมื่อสั่งซื้อแบบไม่ล็อกอิน");
    }
    if (dto.items.length === 0) {
      throw new BadRequestException("ไม่มีรายการสินค้าในคำสั่งซื้อ");
    }

    const resolvedLines = await Promise.all(dto.items.map((item) => this.resolveLine(item)));
    const subtotal = resolvedLines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
    const shippingFee = 0;
    const total = subtotal + shippingFee;
    const orderNo = this.generateOrderNo();

    const order = await this.prisma.order.create({
      data: {
        orderNo,
        userId,
        guestEmail: userId ? undefined : dto.guestEmail,
        subtotal,
        shippingFee,
        total,
        shippingFullName: dto.shippingFullName,
        shippingPhone: dto.shippingPhone,
        shippingAddress: dto.shippingAddress,
        items: {
          create: resolvedLines.map((line) => ({
            itemType: line.itemType,
            prebuiltSetId: line.prebuiltSetId,
            nameSnapshot: line.nameSnapshot,
            unitPrice: line.unitPrice,
            quantity: line.quantity,
            lineTotal: line.unitPrice * line.quantity,
            components: { create: line.parts },
          })),
        },
        payment: {
          create: {
            amount: total,
            qrRef: orderNo,
            status: "PENDING",
            expiresAt: new Date(Date.now() + QR_EXPIRY_MS),
          },
        },
      },
      include: { items: { include: { components: true } }, payment: true },
    });

    return order;
  }

  private async resolveLine(item: OrderItemInputDto): Promise<ResolvedLine> {
    if (item.itemType === "PREBUILT") {
      if (!item.prebuiltSetId) throw new BadRequestException("ต้องระบุ prebuiltSetId");
      const set = await this.prisma.prebuiltSet.findUnique({
        where: { id: item.prebuiltSetId },
        include: { items: { include: { component: true } } },
      });
      if (!set || !set.isActive) throw new NotFoundException("ไม่พบคอมเซทที่เลือก");

      const parts = set.items.map((setItem) => ({
        categoryId: setItem.categoryId,
        componentId: setItem.componentId,
        nameSnapshot: setItem.component.name,
        priceSnapshot: Number(setItem.component.price),
      }));
      const unitPrice = parts.reduce((sum, part) => sum + part.priceSnapshot, 0);

      return {
        itemType: "PREBUILT",
        prebuiltSetId: set.id,
        nameSnapshot: set.name,
        unitPrice,
        quantity: item.quantity,
        parts,
      };
    }

    if (!item.build || Object.keys(item.build).length === 0) {
      throw new BadRequestException("ต้องระบุ build สำหรับคอมเซทแบบปรับแต่งเอง");
    }

    const componentIds = Object.values(item.build);
    const components = await this.prisma.component.findMany({
      where: { id: { in: componentIds }, isActive: true },
      include: { category: true },
    });
    if (components.length !== componentIds.length) {
      throw new BadRequestException("มีอุปกรณ์บางชิ้นไม่พร้อมขาย กรุณาเลือกใหม่");
    }

    const parts = components.map((component) => ({
      categoryId: component.categoryId,
      componentId: component.id,
      nameSnapshot: component.name,
      priceSnapshot: Number(component.price),
    }));
    const unitPrice = parts.reduce((sum, part) => sum + part.priceSnapshot, 0);
    const cpuName = components.find((c) => c.category.code === "cpu")?.name ?? "";
    const gpuName = components.find((c) => c.category.code === "gpu")?.name ?? "";

    return {
      itemType: "CUSTOM",
      nameSnapshot: `คอมเซทปรับแต่งเอง (${cpuName} + ${gpuName})`,
      unitPrice,
      quantity: item.quantity,
      parts,
    };
  }

  private generateOrderNo(): string {
    const date = new Date();
    const datePart = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
    const randomPart = Math.floor(Math.random() * 9000 + 1000);
    return `ORD-${datePart}-${randomPart}`;
  }

  async getByOrderNo(orderNo: string) {
    const order = await this.prisma.order.findUnique({
      where: { orderNo },
      include: { items: { include: { components: true } }, payment: true },
    });
    if (!order) throw new NotFoundException("ไม่พบคำสั่งซื้อนี้");
    return order;
  }

  async listMyOrders(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      include: { items: true, payment: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async assertOwnership(orderNo: string, userId: string | null) {
    const order = await this.getByOrderNo(orderNo);
    if (order.userId && order.userId !== userId) {
      throw new ForbiddenException("คุณไม่มีสิทธิ์เข้าถึงคำสั่งซื้อนี้");
    }
    return order;
  }
}
