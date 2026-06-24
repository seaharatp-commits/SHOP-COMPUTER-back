import { Type } from "class-transformer";
import {
  IsArray,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Min,
  ValidateIf,
  ValidateNested,
} from "class-validator";

export class OrderItemInputDto {
  @IsIn(["PREBUILT", "CUSTOM"])
  itemType!: "PREBUILT" | "CUSTOM";

  @ValidateIf((dto: OrderItemInputDto) => dto.itemType === "PREBUILT")
  @IsString()
  prebuiltSetId?: string;

  // For CUSTOM items: map of categoryCode -> componentId, e.g. { cpu: "cpu-i7-14700k", gpu: "gpu-rtx4070" }
  @ValidateIf((dto: OrderItemInputDto) => dto.itemType === "CUSTOM")
  @IsObject()
  build?: Record<string, string>;

  @IsInt()
  @Min(1)
  quantity!: number;
}

export class CreateOrderDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  items!: OrderItemInputDto[];

  @IsString()
  shippingFullName!: string;

  @IsString()
  shippingPhone!: string;

  @IsString()
  shippingAddress!: string;

  @IsOptional()
  @IsString()
  guestEmail?: string;
}
