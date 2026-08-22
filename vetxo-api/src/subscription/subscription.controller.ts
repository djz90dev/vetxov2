import { Controller, Get, Post, Body, UseGuards, Headers } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SubscriptionService } from './subscription.service';
import { PayPalService } from './paypal.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { CurrentClinicaId } from '@/common/decorators/current-clinica.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { IsString, IsOptional, IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

class PayPalCreateDto {
  @ApiProperty({ example: 29 })
  @IsNumber()
  amount!: number;

  @ApiProperty({ example: 'USD', required: false })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiProperty()
  @IsString()
  planId!: string;
}

class PayPalCaptureDto {
  @ApiProperty()
  @IsString()
  orderId!: string;

  @ApiProperty()
  @IsString()
  planId!: string;
}

@ApiTags('Subscription')
@Controller('subscription')
export class SubscriptionController {
  constructor(
    private subscriptionService: SubscriptionService,
    private paypalService: PayPalService,
  ) {}

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('current')
  @ApiOperation({ summary: 'Get current plan for the clinic' })
  getCurrent(@CurrentClinicaId() clinicaId: string) {
    return this.subscriptionService.getCurrent(clinicaId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('usage')
  @ApiOperation({ summary: 'Get current usage stats vs plan limits' })
  getUsage(@CurrentClinicaId() clinicaId: string) {
    return this.subscriptionService.getUsage(clinicaId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('cancel')
  @ApiOperation({ summary: 'Cancel subscription' })
  cancel(@CurrentClinicaId() clinicaId: string) {
    return this.subscriptionService.cancel(clinicaId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('paypal/create-order')
  @ApiOperation({ summary: 'Create a PayPal order' })
  async createPayPalOrder(@Body() dto: PayPalCreateDto) {
    const order = await this.paypalService.createOrder(dto.amount, dto.currency);
    return { orderId: order.id, status: order.status, links: order.links };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('paypal/capture-order')
  @ApiOperation({ summary: 'Capture PayPal order and activate plan' })
  async capturePayPalOrder(
    @CurrentClinicaId() clinicaId: string,
    @Body() dto: PayPalCaptureDto,
  ) {
    const capture = await this.paypalService.captureOrder(dto.orderId);

    if (capture.status !== 'COMPLETED') {
      return { status: capture.status };
    }

    const subscription = await this.subscriptionService.processPayPalPayment(
      clinicaId,
      dto.planId,
      dto.orderId,
    );

    return {
      status: 'completed',
      captureId: capture.purchase_units[0]?.payments?.captures[0]?.id,
      subscription,
    };
  }

  @Public()
  @Post('paypal/webhook')
  @ApiOperation({ summary: 'PayPal webhook endpoint' })
  async paypalWebhook(
    @Headers() headers: Record<string, string>,
    @Body() body: Record<string, unknown>,
  ) {
    const verified = await this.paypalService.verifyWebhook(headers, body);
    if (!verified) return { status: 'verification_failed' };

    const eventType = body.event_type as string;

    if (eventType === 'PAYMENT.CAPTURE.COMPLETED') {
      const resource = body.resource as Record<string, unknown>;
      const customId = resource?.custom_id as string;
      if (customId) {
        const [clinicaId, planId] = customId.split(':');
        await this.subscriptionService.processPayPalPayment(clinicaId, planId, '');
      }
    }

    return { status: 'ok' };
  }
}
