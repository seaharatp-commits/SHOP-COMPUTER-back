import { Controller, Get, Param, Post } from "@nestjs/common";
import { PaymentsService } from "./payments.service";

@Controller("payments")
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get(":orderNo/status")
  getStatus(@Param("orderNo") orderNo: string) {
    return this.paymentsService.getStatus(orderNo);
  }

  @Post(":orderNo/confirm")
  confirm(@Param("orderNo") orderNo: string) {
    return this.paymentsService.confirmPayment(orderNo);
  }
}
