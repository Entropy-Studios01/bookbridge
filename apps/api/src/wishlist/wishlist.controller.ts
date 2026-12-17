import { Controller, Delete, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { WishlistService } from './wishlist.service';

@ApiTags('Wishlist')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('me/wishlist')
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @Get()
  @ApiOperation({ summary: 'List saved wishlist listings' })
  listMine(@CurrentUser('id') userId: string) {
    return this.wishlistService.listMine(userId);
  }

  @Post(':listingId')
  @ApiOperation({ summary: 'Save a listing to wishlist' })
  add(@CurrentUser('id') userId: string, @Param('listingId', ParseUUIDPipe) listingId: string) {
    return this.wishlistService.add(userId, listingId);
  }

  @Delete(':listingId')
  @ApiOperation({ summary: 'Remove a listing from wishlist' })
  remove(@CurrentUser('id') userId: string, @Param('listingId', ParseUUIDPipe) listingId: string) {
    return this.wishlistService.remove(userId, listingId);
  }
}
