import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReportTargetType } from '@prisma/client';
import { IsEnum, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class CreateReportDto {
  @ApiProperty({ enum: ReportTargetType })
  @IsEnum(ReportTargetType)
  targetType!: ReportTargetType;

  @ApiProperty()
  @IsUUID()
  targetId!: string;

  @ApiProperty({ example: 'Suspected pirated copy or misleading description' })
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  reason!: string;

  @ApiPropertyOptional({ example: 'Photos show photocopied pages.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  details?: string;
}
