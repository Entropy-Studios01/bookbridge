import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateOrderRequestDto, UpdateOrderRequestStatusDto } from './dto/orders.dto';
import { OrdersService } from './orders.service';

@ApiTags('Orders & Requests')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller()
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('listings/:id/requests')
  @ApiOperation({ summary: 'Create a purchase or donation request for a listing' })
  @ApiCreatedResponse({ description: 'Request created' })
  createRequest(
    @Param('id', ParseUUIDPipe) listingId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateOrderRequestDto,
  ) {
    return this.ordersService.createRequest(listingId, userId, dto);
  }

  @Get('me/requests')
  @ApiOperation({ summary: 'List requests/orders initiated by current user' })
  @ApiOkResponse({ description: 'List of outgoing requests' })
  listMyRequests(@CurrentUser('id') userId: string) {
    return this.ordersService.listMyRequests(userId);
  }

  @Get('me/incoming-requests')
  @ApiOperation({ summary: 'List purchase/donation requests received by listing owner' })
  @ApiOkResponse({ description: 'List of incoming requests' })
  listIncomingRequests(@CurrentUser('id') userId: string) {
    return this.ordersService.listIncomingRequests(userId);
  }

  @Patch('requests/:id/status')
  @ApiOperation({ summary: 'Transition order/donation request status' })
  @ApiOkResponse({ description: 'Updated request status' })
  updateStatus(
    @Param('id', ParseUUIDPipe) requestId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateOrderRequestStatusDto,
  ) {
    return this.ordersService.updateStatus(requestId, userId, dto);
  }
}
