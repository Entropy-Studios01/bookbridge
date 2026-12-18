import {
  Body,
  Controller,
  Delete,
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
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  CreateAddressDto,
  PrivateUserProfileDto,
  PublicUserProfileDto,
  UpdateProfileDto,
} from './dto/users.dto';
import { UsersService } from './users.service';

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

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

  @Post('me/avatar')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_AVATAR_BYTES },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
      required: ['file'],
    },
  })
  @ApiOperation({ summary: 'Upload or replace profile avatar image (JPEG/PNG/WebP, max 5MB)' })
  @ApiOkResponse({ type: PrivateUserProfileDto })
  uploadMyAvatar(
    @CurrentUser('id') userId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<PrivateUserProfileDto> {
    return this.usersService.uploadMyAvatar(userId, file);
  }

  @Get('me/addresses')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'List private saved addresses for current user' })
  listMyAddresses(@CurrentUser('id') userId: string) {
    return this.usersService.listMyAddresses(userId);
  }

  @Post('me/addresses')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Add a private delivery/pickup address' })
  addMyAddress(@CurrentUser('id') userId: string, @Body() dto: CreateAddressDto) {
    return this.usersService.addMyAddress(userId, dto);
  }

  @Delete('me/addresses/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete a private saved address' })
  removeMyAddress(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.removeMyAddress(userId, id);
  }

  @Post('users/:id/block')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Block a user from messaging you' })
  blockUser(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) targetId: string) {
    return this.usersService.blockUser(userId, targetId);
  }

  @Delete('users/:id/block')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Unblock a previously blocked user' })
  unblockUser(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) targetId: string) {
    return this.usersService.unblockUser(userId, targetId);
  }

  @Get('users/:id')
  @ApiOperation({ summary: 'Get public seller/donor profile without private contact info' })
  @ApiOkResponse({ type: PublicUserProfileDto })
  getPublicProfile(@Param('id', ParseUUIDPipe) id: string): Promise<PublicUserProfileDto> {
    return this.usersService.getPublicProfile(id);
  }
}
