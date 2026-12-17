import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FulfilmentMethod, OrderRequestStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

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
}

export class UpdateOrderRequestStatusDto {
  @ApiProperty({ enum: OrderRequestStatus })
  @IsEnum(OrderRequestStatus)
  status!: OrderRequestStatus;
}
