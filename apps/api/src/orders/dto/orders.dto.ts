import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FulfilmentMethod, OrderStatus } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateOrderRequestDto {
  @ApiPropertyOptional({ enum: FulfilmentMethod, default: FulfilmentMethod.PICKUP })
  @IsOptional()
  @IsEnum(FulfilmentMethod)
  fulfilmentMethod?: FulfilmentMethod;

  @ApiPropertyOptional({ example: 'Preparing for JEE, can pick up on Saturday.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;

  @ApiPropertyOptional({ description: 'Optional offered price for negotiable SALE listings' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offeredPriceInr?: number;
}

export class UpdateOrderRequestStatusDto {
  @ApiProperty({ enum: OrderStatus })
  @IsEnum(OrderStatus)
  status!: OrderStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
