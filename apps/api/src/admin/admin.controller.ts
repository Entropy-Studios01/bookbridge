import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ReportStatus, UserRole } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AdminService } from './admin.service';
import { ModerateListingDto, ModerateReportDto, ModerateUserDto } from './dto/admin.dto';

@ApiTags('Admin & Moderation')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Platform overview counts for admin dashboard' })
  getOverview() {
    return this.adminService.getOverview();
  }

  @Get('reports')
  @ApiOperation({ summary: 'List user/listing reports for moderation' })
  listReports(@Query('status') status?: ReportStatus) {
    return this.adminService.listReports(status);
  }

  @Patch('reports/:id')
  @ApiOperation({ summary: 'Update report status with audit log entry' })
  moderateReport(
    @CurrentUser('id') adminId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ModerateReportDto,
  ) {
    return this.adminService.moderateReport(adminId, id, dto);
  }

  @Patch('listings/:id/status')
  @ApiOperation({ summary: 'Moderate listing status with audit log entry' })
  moderateListing(
    @CurrentUser('id') adminId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ModerateListingDto,
  ) {
    return this.adminService.moderateListing(adminId, id, dto);
  }

  @Patch('users/:id/status')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Suspend or activate user account (SUPER_ADMIN only)' })
  moderateUser(
    @CurrentUser('id') adminId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ModerateUserDto,
  ) {
    return this.adminService.moderateUser(adminId, id, dto);
  }

  @Get('audit-logs')
  @ApiOperation({ summary: 'List recent admin moderation audit logs' })
  listAuditLogs() {
    return this.adminService.listAuditLogs();
  }
}
