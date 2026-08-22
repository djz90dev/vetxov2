import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { SubscriptionController } from './subscription.controller';
import { SubscriptionService } from './subscription.service';
import { PayPalService } from './paypal.service';

@Module({
  imports: [HttpModule],
  controllers: [SubscriptionController],
  providers: [SubscriptionService, PayPalService],
  exports: [SubscriptionService, PayPalService],
})
export class SubscriptionModule {}
