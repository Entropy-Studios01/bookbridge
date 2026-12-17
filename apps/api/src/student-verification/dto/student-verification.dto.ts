import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StudentVerificationStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

const emptyStringToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

export class SubmitVerificationDto {
  @ApiPropertyOptional({ description: 'UUID of the college or university' })
  @Transform(emptyStringToUndefined)
  @IsOptional()
  @IsUUID()
  collegeId?: string;

  @ApiPropertyOptional({ example: 'student@iitb.ac.in' })
  @Transform(emptyStringToUndefined)
  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  studentEmail?: string;

  @ApiPropertyOptional({ example: '21B030042' })
  @Transform(emptyStringToUndefined)
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  enrollmentNumber?: string;
}

export class ReviewVerificationDto {
  @ApiProperty({
    enum: [StudentVerificationStatus.APPROVED, StudentVerificationStatus.REJECTED],
  })
  @IsIn([StudentVerificationStatus.APPROVED, StudentVerificationStatus.REJECTED])
  status!: typeof StudentVerificationStatus.APPROVED | typeof StudentVerificationStatus.REJECTED;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reviewNote?: string;
}
