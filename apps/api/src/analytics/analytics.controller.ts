import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AnalyticsService, MyDashboardSummary, PlatformAnalytics } from './analytics.service';

@ApiTags('Analytics & Dashboards')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller()
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('me/dashboard')
  @ApiOperation({ summary: 'Personal buyer, seller, and donor dashboard metrics' })
  getMyDashboardSummary(@CurrentUser('id') userId: string): Promise<MyDashboardSummary> {
    return this.analyticsService.getMyDashboardSummary(userId);
  }

  @Get('admin/analytics')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Platform-wide live analytics and moderation summary for admins' })
  getPlatformAnalytics(): Promise<PlatformAnalytics> {
    return this.analyticsService.getPlatformAnalytics();
  }
}
