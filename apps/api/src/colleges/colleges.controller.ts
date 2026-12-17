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
import { UserRole } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CollegesService } from './colleges.service';
import {
  CollegeResponseDto,
  CreateCollegeDto,
  PaginatedCollegesResponseDto,
  QueryCollegesDto,
} from './dto/colleges.dto';

@ApiTags('Colleges & Universities')
@Controller('colleges')
export class CollegesController {
  constructor(private readonly collegesService: CollegesService) {}

  @Get()
  @ApiOperation({ summary: 'Search and browse colleges and universities' })
  @ApiOkResponse({ type: PaginatedCollegesResponseDto })
  findAll(@Query() query: QueryCollegesDto): Promise<PaginatedCollegesResponseDto> {
    return this.collegesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get college or university details by ID' })
  @ApiOkResponse({ type: CollegeResponseDto })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<CollegeResponseDto> {
    return this.collegesService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Create a college or university entry (admin only)' })
  @ApiCreatedResponse({ type: CollegeResponseDto })
  create(@Body() dto: CreateCollegeDto): Promise<CollegeResponseDto> {
    return this.collegesService.create(dto);
  }
}
