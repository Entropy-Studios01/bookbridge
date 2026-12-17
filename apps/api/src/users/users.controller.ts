import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PrivateUserProfileDto, PublicUserProfileDto, UpdateProfileDto } from './dto/users.dto';
import { UsersService } from './users.service';

@ApiTags('Users & Profiles')
@Controller()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me/profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get authenticated user profile' })
  @ApiOkResponse({ type: PrivateUserProfileDto })
  getMyProfile(@CurrentUser('id') userId: string): Promise<PrivateUserProfileDto> {
    return this.usersService.getMyProfile(userId);
  }

  @Patch('me/profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update authenticated user profile and preferences' })
  @ApiOkResponse({ type: PrivateUserProfileDto })
  updateMyProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ): Promise<PrivateUserProfileDto> {
    return this.usersService.updateMyProfile(userId, dto);
  }

  @Get('users/:id')
  @ApiOperation({ summary: 'Get public seller/donor profile without private contact info' })
  @ApiOkResponse({ type: PublicUserProfileDto })
  getPublicProfile(@Param('id', ParseUUIDPipe) id: string): Promise<PublicUserProfileDto> {
    return this.usersService.getPublicProfile(id);
  }
}
