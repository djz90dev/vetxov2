import { Injectable, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

interface PayPalOrderResponse {
  id: string;
  status: string;
  links: { href: string; rel: string; method: string }[];
}

interface PayPalCaptureResponse {
  id: string;
  status: string;
  purchase_units: {
    payments: {
      captures: { id: string; status: string; amount: { value: string; currency_code: string } }[];
    };
  }[];
}

@Injectable()
export class PayPalService {
  private baseURL: string;
  private clientId: string;
  private clientSecret: string;

  constructor(private http: HttpService) {
    this.clientId = process.env.PAYPAL_CLIENT_ID || '';
    this.clientSecret = process.env.PAYPAL_CLIENT_SECRET || '';
    this.baseURL = process.env.PAYPAL_SANDBOX === 'true'
      ? 'https://api-m.sandbox.paypal.com'
      : 'https://api-m.paypal.com';
  }

  private async getAccessToken(): Promise<string> {
    const auth = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');

    try {
      const { data } = await firstValueFrom(
        this.http.post(
          `${this.baseURL}/v1/oauth2/token`,
          'grant_type=client_credentials',
          {
            headers: {
              Authorization: `Basic ${auth}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
          },
        ),
      );
      return data.access_token;
    } catch {
      throw new InternalServerErrorException('Failed to authenticate with PayPal');
    }
  }

  async createOrder(amount: number, currency: string = 'USD'): Promise<PayPalOrderResponse> {
    const token = await this.getAccessToken();

    try {
      const { data } = await firstValueFrom(
        this.http.post<PayPalOrderResponse>(
          `${this.baseURL}/v2/checkout/orders`,
          {
            intent: 'CAPTURE',
            purchase_units: [
              {
                amount: {
                  currency_code: currency,
                  value: amount.toFixed(2),
                },
                description: 'Suscripción Vetxo',
              },
            ],
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          },
        ),
      );
      return data;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'PayPal error';
      throw new BadRequestException(`Error creating PayPal order: ${msg}`);
    }
  }

  async captureOrder(orderId: string): Promise<PayPalCaptureResponse> {
    const token = await this.getAccessToken();

    try {
      const { data } = await firstValueFrom(
        this.http.post<PayPalCaptureResponse>(
          `${this.baseURL}/v2/checkout/orders/${orderId}/capture`,
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          },
        ),
      );
      return data;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'PayPal error';
      throw new BadRequestException(`Error capturing PayPal order: ${msg}`);
    }
  }

  async verifyWebhook(
    headers: Record<string, string>,
    body: Record<string, unknown>,
  ): Promise<boolean> {
    const token = await this.getAccessToken();

    try {
      const { data } = await firstValueFrom(
        this.http.post<{ verification_status: string }>(
          `${this.baseURL}/v1/notifications/verify-webhook-signature`,
          {
            auth_algo: headers['paypal-auth-algo'],
            cert_url: headers['paypal-cert-url'],
            transmission_id: headers['paypal-transmission-id'],
            transmission_sig: headers['paypal-transmission-sig'],
            transmission_time: headers['paypal-transmission-time'],
            webhook_id: process.env.PAYPAL_WEBHOOK_ID || '',
            webhook_event: body,
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          },
        ),
      );
      return data.verification_status === 'SUCCESS';
    } catch {
      return false;
    }
  }
}
