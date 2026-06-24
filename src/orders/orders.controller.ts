import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { OrdersService } from "./orders.service";
import { CreateOrderDto } from "./dto/create-order.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { OptionalJwtAuthGuard } from "../common/guards/optional-jwt-auth.guard";
import { CurrentUser, type AuthUser } from "../common/decorators/current-user.decorator";

@Controller("orders")
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @UseGuards(OptionalJwtAuthGuard)
  @Post()
  create(@CurrentUser() user: AuthUser | null, @Body() dto: CreateOrderDto) {
    return this.ordersService.createOrder(user?.id ?? null, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get("mine")
  listMine(@CurrentUser() user: AuthUser) {
    return this.ordersService.listMyOrders(user.id);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get(":orderNo")
  getOne(@CurrentUser() user: AuthUser | null, @Param("orderNo") orderNo: string) {
    return this.ordersService.assertOwnership(orderNo, user?.id ?? null);
  }
}
