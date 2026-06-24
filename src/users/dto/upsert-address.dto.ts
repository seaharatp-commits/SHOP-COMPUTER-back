import { IsBoolean, IsOptional, IsString } from "class-validator";

export class UpsertAddressDto {
  @IsOptional()
  @IsString()
  label?: string;

  @IsString()
  fullName!: string;

  @IsString()
  phone!: string;

  @IsString()
  addressLine!: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
