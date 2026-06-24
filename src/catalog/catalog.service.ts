import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  listCategories() {
    return this.prisma.componentCategory.findMany({ orderBy: { sortOrder: "asc" } });
  }

  listComponents(categoryCode?: string) {
    return this.prisma.component.findMany({
      where: {
        isActive: true,
        category: categoryCode ? { code: categoryCode } : undefined,
      },
      include: { category: true },
      orderBy: { price: "asc" },
    });
  }

  async listPrebuiltSets() {
    const sets = await this.prisma.prebuiltSet.findMany({
      where: { isActive: true },
      include: { items: { include: { component: true, category: true } } },
    });
    return sets.map((set) => ({
      ...set,
      price: set.items.reduce((sum, item) => sum + Number(item.component.price), 0),
    }));
  }

  async getPrebuiltSet(id: string) {
    const set = await this.prisma.prebuiltSet.findUnique({
      where: { id },
      include: { items: { include: { component: true, category: true } } },
    });
    if (!set) throw new NotFoundException("ไม่พบคอมเซทนี้");
    return {
      ...set,
      price: set.items.reduce((sum, item) => sum + Number(item.component.price), 0),
    };
  }
}
