import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { memoryStorage } from 'multer';
import { AuthenticatedUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../common/guards/optional-jwt-auth.guard';
import {
  CreateListingDto,
  ListingImageResponseDto,
  ListingResponseDto,
  MetadataSuggestionResponseDto,
  PaginatedListingsResponseDto,
  QueryListingsDto,
  SuggestListingMetadataDto,
  UpdateListingDto,
} from './dto/listings.dto';
import { ListingsService } from './listings.service';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

@ApiTags('Listings & Discovery')
@Controller()
export class ListingsController {
  constructor(private readonly listingsService: ListingsService) {}

  @Get('listings')
  @ApiOperation({ summary: 'Discover, search, filter, and sort book listings' })
  @ApiOkResponse({ type: PaginatedListingsResponseDto })
  discover(@Query() query: QueryListingsDto): Promise<PaginatedListingsResponseDto> {
    return this.listingsService.discover(query);
  }

  @Get('listings/recommendations')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Get personalized or popular book listing recommendations' })
  @ApiOkResponse({ type: [ListingResponseDto] })
  getRecommendations(
    @CurrentUser('id') viewerUserId?: string,
    @Query('limit') limit?: string,
  ): Promise<ListingResponseDto[]> {
    return this.listingsService.getRecommendations(viewerUserId, limit ? Number(limit) : 6);
  }

  @Post('listings/suggest-metadata')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary:
      'Suggest subject, exam tag, condition checklist, and market price range from live listings',
  })
  @ApiOkResponse({ type: MetadataSuggestionResponseDto })
  suggestMetadata(@Body() dto: SuggestListingMetadataDto): Promise<MetadataSuggestionResponseDto> {
    return this.listingsService.suggestMetadata(dto);
  }

  @Get('listings/:id')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Get single listing detail by ID' })
  @ApiOkResponse({ type: ListingResponseDto })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') viewerUserId?: string,
  ): Promise<ListingResponseDto> {
    return this.listingsService.findOne(id, viewerUserId);
  }

  @Get('me/listings')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get all listings created by authenticated user' })
  @ApiOkResponse({ type: [ListingResponseDto] })
  findMyListings(@CurrentUser('id') userId: string): Promise<ListingResponseDto[]> {
    return this.listingsService.findMyListings(userId);
  }

  @Get('me/recently-viewed')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get recently viewed available listings for current user' })
  @ApiOkResponse({ type: [ListingResponseDto] })
  findRecentlyViewed(@CurrentUser('id') userId: string): Promise<ListingResponseDto[]> {
    return this.listingsService.findRecentlyViewed(userId);
  }

  @Post('listings')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Create a sale, donation, or exchange listing' })
  @ApiCreatedResponse({ type: ListingResponseDto })
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateListingDto,
  ): Promise<ListingResponseDto> {
    return this.listingsService.create(userId, dto);
  }

  @Patch('listings/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update own listing (owner or admin/moderator)' })
  @ApiOkResponse({ type: ListingResponseDto })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateListingDto,
  ): Promise<ListingResponseDto> {
    return this.listingsService.update(id, user, dto);
  }

  @Delete('listings/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Soft-delete a listing (owner or admin/moderator)' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<{ message: string }> {
    return this.listingsService.remove(id, user);
  }

  @Post('listings/:id/images')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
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
        file: { type: 'string', format: 'binary' },
      },
      required: ['file'],
    },
  })
  @ApiOperation({ summary: 'Upload an image (JPEG/PNG/WebP, max 5MB) to a listing' })
  @ApiCreatedResponse({ type: ListingImageResponseDto })
  uploadImage(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<ListingImageResponseDto> {
    return this.listingsService.addImage(id, user, file);
  }

  @Delete('listings/:id/images/:imageId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Remove an image from a listing' })
  removeImage(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('imageId', ParseUUIDPipe) imageId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<{ message: string }> {
    return this.listingsService.removeImage(id, imageId, user);
  }
}
