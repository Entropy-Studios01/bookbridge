import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class InitiatePaymentDto {
  @ApiPropertyOptional({
    description: 'Optional idempotency key to prevent duplicate payment initiation',
    example: 'order-init-123e4567',
  })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  idempotencyKey?: string;
}

export class VerifyPaymentDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  orderId!: string;

  @ApiProperty({ example: 'order_P1234567890' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  providerOrderId!: string;

  @ApiProperty({ example: 'pay_P1234567890' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  providerPaymentId!: string;

  @ApiProperty({ example: '9ef4dffbfd84f1318f6739a3ce19f9d85851857ae648f114332d8401e0949a3d' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  signature!: string;
}

export class RefundPaymentDto {
  @ApiPropertyOptional({
    description: 'Optional partial refund amount in INR; defaults to remaining refundable amount',
    example: 250,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  amountInr?: number;

  @ApiProperty({ minLength: 3, maxLength: 300, example: 'Order cancelled prior to dispatch' })
  @IsString()
  @MinLength(3)
  @MaxLength(300)
  reason!: string;
}
