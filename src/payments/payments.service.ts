import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async getStatus(orderNo: string) {
    const payment = await this.findByOrderNo(orderNo);
    if (payment.status === "PENDING" && payment.expiresAt < new Date()) {
      return this.expire(payment.id, payment.orderId);
    }
    return payment;
  }

  /** Demo-only: simulates a PromptPay webhook confirming payment. No real PSP is wired in yet. */
  async confirmPayment(orderNo: string) {
    const payment = await this.findByOrderNo(orderNo);
    if (payment.status === "PAID") return payment;
    if (payment.expiresAt < new Date()) {
      throw new BadRequestException("QR Code หมดอายุแล้ว กรุณาสร้างคำสั่งซื้อใหม่");
    }

    const [updatedPayment] = await this.prisma.$transaction([
      this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: "PAID", paidAt: new Date() },
      }),
      this.prisma.order.update({
        where: { id: payment.orderId },
        data: { status: "PAID" },
      }),
    ]);
    return updatedPayment;
  }

  private async findByOrderNo(orderNo: string) {
    const order = await this.prisma.order.findUnique({ where: { orderNo }, include: { payment: true } });
    if (!order || !order.payment) throw new NotFoundException("ไม่พบข้อมูลการชำระเงินของคำสั่งซื้อนี้");
    return order.payment;
  }

  private async expire(paymentId: string, orderId: string) {
    const [payment] = await this.prisma.$transaction([
      this.prisma.payment.update({ where: { id: paymentId }, data: { status: "EXPIRED" } }),
      this.prisma.order.update({ where: { id: orderId }, data: { status: "EXPIRED" } }),
    ]);
    return payment;
  }
}
