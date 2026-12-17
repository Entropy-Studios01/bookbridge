import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ReviewVerificationDto, SubmitVerificationDto } from './dto/student-verification.dto';
import { StudentVerificationService } from './student-verification.service';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

@ApiTags('Student Verification')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller()
export class StudentVerificationController {
  constructor(private readonly studentVerificationService: StudentVerificationService) {}

  @Post('me/student-verification')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_UPLOAD_BYTES },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        collegeId: { type: 'string', format: 'uuid' },
        studentEmail: { type: 'string', format: 'email' },
        enrollmentNumber: { type: 'string' },
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiOperation({
    summary:
      'Submit a student verification request with student email, enrollment number, and/or ID card image',
  })
  submit(
    @CurrentUser('id') userId: string,
    @Body() dto: SubmitVerificationDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.studentVerificationService.submit(userId, dto, file);
  }

  @Get('me/student-verification')
  @ApiOperation({ summary: 'List current user student verification requests' })
  getMine(@CurrentUser('id') userId: string) {
    return this.studentVerificationService.getMine(userId);
  }

  @Get('admin/student-verifications')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'List all pending student verification requests (admin)' })
  listPending() {
    return this.studentVerificationService.listPending();
  }

  @Patch('admin/student-verifications/:id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Approve or reject a pending student verification request (admin)' })
  review(
    @CurrentUser('id') adminId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewVerificationDto,
  ) {
    return this.studentVerificationService.review(adminId, id, dto);
  }
}
