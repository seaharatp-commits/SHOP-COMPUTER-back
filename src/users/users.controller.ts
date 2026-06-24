import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { CurrentUser, type AuthUser } from "../common/decorators/current-user.decorator";
import { UsersService } from "./users.service";
import { UpdateProfileDto } from "./dto/update-profile.dto";
import { UpsertAddressDto } from "./dto/upsert-address.dto";

@UseGuards(JwtAuthGuard)
@Controller("users/me")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Patch()
  updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(user.id, dto);
  }

  @Get("addresses")
  listAddresses(@CurrentUser() user: AuthUser) {
    return this.usersService.listAddresses(user.id);
  }

  @Post("addresses")
  createAddress(@CurrentUser() user: AuthUser, @Body() dto: UpsertAddressDto) {
    return this.usersService.createAddress(user.id, dto);
  }

  @Patch("addresses/:id")
  updateAddress(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: UpsertAddressDto) {
    return this.usersService.updateAddress(user.id, id, dto);
  }

  @Delete("addresses/:id")
  deleteAddress(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.usersService.deleteAddress(user.id, id);
  }
}
