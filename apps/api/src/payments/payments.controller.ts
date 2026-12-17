import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Request } from 'express';
import { AuthenticatedUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { InitiatePaymentDto, RefundPaymentDto, VerifyPaymentDto } from './dto/payments.dto';
import { PaymentsService } from './payments.service';

@ApiTags('Payments & Refunds')
@Controller()
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('payments/orders/:orderId/initiate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Initiate payment for a purchase order' })
  @ApiHeader({ name: 'idempotency-key', required: false })
  @ApiCreatedResponse({ description: 'Payment transaction created or returned idempotently' })
  initiateOrderPayment(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @CurrentUser('id') userId: string,
    @Headers('idempotency-key') headerIdempotencyKey: string | undefined,
    @Body() dto?: InitiatePaymentDto,
  ) {
    const idempotencyKey = headerIdempotencyKey?.trim() || dto?.idempotencyKey?.trim();
    return this.paymentsService.initiateOrderPayment(orderId, userId, idempotencyKey);
  }

  @Post('payments/verify')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify gateway payment signature and confirm order' })
  @ApiOkResponse({ description: 'Payment verified and order confirmed' })
  verifyPayment(@CurrentUser('id') userId: string, @Body() dto: VerifyPaymentDto) {
    return this.paymentsService.verifyPayment(userId, dto);
  }

  @Post('payments/webhooks/razorpay')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Public webhook receiver for Razorpay payment events' })
  @ApiHeader({ name: 'x-razorpay-signature', required: true })
  @ApiOkResponse({ description: 'Webhook accepted' })
  handleRazorpayWebhook(
    @Req() req: Request & { rawBody?: Buffer | string },
    @Headers('x-razorpay-signature') signature = '',
    @Body() payload: Record<string, unknown>,
  ) {
    const rawBody = req.rawBody
      ? Buffer.isBuffer(req.rawBody)
        ? req.rawBody.toString('utf8')
        : String(req.rawBody)
      : typeof req.body === 'string'
        ? req.body
        : Buffer.isBuffer(req.body)
          ? req.body.toString('utf8')
          : JSON.stringify(payload ?? {});

    return this.paymentsService.handleRazorpayWebhook(rawBody, signature, payload ?? {});
  }

  @Post('payments/:id/refund')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Refund a captured payment (seller or admin)' })
  @ApiCreatedResponse({ description: 'Refund created' })
  refundPayment(
    @Param('id', ParseUUIDPipe) paymentId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: RefundPaymentDto,
  ) {
    return this.paymentsService.refundPayment(paymentId, actor, dto);
  }

  @Get('me/payments')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'List payment transactions and refunds for current user' })
  @ApiOkResponse({ description: 'List of user payment transactions' })
  listMyPayments(@CurrentUser('id') userId: string) {
    return this.paymentsService.listMyPayments(userId);
  }
}
