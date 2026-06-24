import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats() {
    const [totalUsers, totalOrders, paidOrders, revenue, ordersByStatus] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.order.count(),
      this.prisma.order.count({ where: { status: "PAID" } }),
      this.prisma.order.aggregate({ where: { status: { in: ["PAID", "PROCESSING", "SHIPPED", "COMPLETED"] } }, _sum: { total: true } }),
      this.prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
    ]);

    return {
      totalUsers,
      totalOrders,
      paidOrders,
      totalRevenue: revenue._sum.total ?? 0,
      ordersByStatus: ordersByStatus.map((row) => ({ status: row.status, count: row._count._all })),
    };
  }

  listOrders(page = 1, pageSize = 20) {
    return this.prisma.order.findMany({
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { user: { select: { id: true, email: true, fullName: true } }, payment: true },
      orderBy: { createdAt: "desc" },
    });
  }

  listUsers(page = 1, pageSize = 20) {
    return this.prisma.user.findMany({
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: { id: true, email: true, fullName: true, phone: true, role: true, createdAt: true, lastLoginAt: true },
      orderBy: { createdAt: "desc" },
    });
  }
}
