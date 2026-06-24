import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import { DashboardService } from "./dashboard.service";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { Roles } from "../common/decorators/roles.decorator";

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller("dashboard")
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get("stats")
  getStats() {
    return this.dashboardService.getStats();
  }

  @Get("orders")
  listOrders(@Query("page") page?: string, @Query("pageSize") pageSize?: string) {
    return this.dashboardService.listOrders(Number(page) || 1, Number(pageSize) || 20);
  }

  @Get("users")
  listUsers(@Query("page") page?: string, @Query("pageSize") pageSize?: string) {
    return this.dashboardService.listUsers(Number(page) || 1, Number(pageSize) || 20);
  }
}
