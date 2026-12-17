import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { BooksService } from './books.service';
import {
  BookResponseDto,
  CreateBookDto,
  IsbnLookupResponseDto,
  PaginatedBooksResponseDto,
  QueryBooksDto,
  UpdateBookDto,
} from './dto/books.dto';

@ApiTags('Books & Categories')
@Controller()
export class BooksController {
  constructor(private readonly booksService: BooksService) {}

  @Get('categories')
  @ApiOperation({ summary: 'List book categories' })
  listCategories() {
    return this.booksService.listCategories();
  }

  @Get('books')
  @ApiOperation({ summary: 'Search and browse books catalog' })
  @ApiOkResponse({ type: PaginatedBooksResponseDto })
  findAll(@Query() query: QueryBooksDto): Promise<PaginatedBooksResponseDto> {
    return this.booksService.findAll(query);
  }

  @Get('books/isbn/:isbn')
  @ApiOperation({
    summary: 'Lookup book metadata by ISBN-10 or ISBN-13 (local catalog + Open Library)',
  })
  @ApiOkResponse({ type: IsbnLookupResponseDto })
  lookupByIsbn(@Param('isbn') isbn: string): Promise<IsbnLookupResponseDto> {
    return this.booksService.lookupByIsbn(isbn);
  }

  @Get('books/:id')
  @ApiOperation({ summary: 'Get book catalog entry by ID' })
  @ApiOkResponse({ type: BookResponseDto })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<BookResponseDto> {
    return this.booksService.findOne(id);
  }

  @Post('books')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Create a manual book catalog entry' })
  @ApiCreatedResponse({ type: BookResponseDto })
  create(@Body() dto: CreateBookDto): Promise<BookResponseDto> {
    return this.booksService.create(dto);
  }

  @Patch('books/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update a book catalog entry (admin only)' })
  @ApiOkResponse({ type: BookResponseDto })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBookDto,
  ): Promise<BookResponseDto> {
    return this.booksService.update(id, dto);
  }
}
