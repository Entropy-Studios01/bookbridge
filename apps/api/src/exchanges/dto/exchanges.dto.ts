import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ExchangeProposalStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateExchangeProposalDto {
  @ApiProperty({ description: 'Listing ID offered by the proposer in exchange' })
  @IsUUID()
  offeredListingId!: string;

  @ApiPropertyOptional({ example: 'Happy to swap in person near FC Road, Pune.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  message?: string;
}

export class UpdateExchangeProposalStatusDto {
  @ApiProperty({ enum: ExchangeProposalStatus })
  @IsEnum(ExchangeProposalStatus)
  status!: ExchangeProposalStatus;
}
