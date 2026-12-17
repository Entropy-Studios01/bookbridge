import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { BooksService } from './books.service';
import {
  BookResponseDto,
  CreateBookDto,
  PaginatedBooksResponseDto,
  QueryBooksDto,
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
}
