import { Module } from '@nestjs/common';
import {
  PAYMENT_GATEWAY_ADAPTER,
  RazorpayGatewayAdapter,
} from './adapters/payment-gateway.adapter';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

@Module({
  controllers: [PaymentsController],
  providers: [
    RazorpayGatewayAdapter,
    {
      provide: PAYMENT_GATEWAY_ADAPTER,
      useExisting: RazorpayGatewayAdapter,
    },
    PaymentsService,
  ],
  exports: [PaymentsService],
})
export class PaymentsModule {}
