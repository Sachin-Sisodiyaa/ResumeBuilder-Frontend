import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { PaymentOrderResponse, PaymentVerificationResponse, User } from '../models';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => { open: () => void };
  }
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  theme?: {
    color?: string;
  };
  handler: (response: RazorpayCheckoutResponse) => void;
  modal?: {
    ondismiss?: () => void;
  };
}

interface RazorpayCheckoutResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

@Injectable({ providedIn: 'root' })
export class PaymentService {
  private scriptPromise?: Promise<void>;

  constructor(
    private readonly apiService: ApiService,
    private readonly authService: AuthService
  ) {}

  async upgradeToPremium(
    billingCycle: 'MONTHLY' | 'YEARLY' = 'MONTHLY',
    amountPaise?: number
  ): Promise<PaymentVerificationResponse> {
    const user = this.authService.getCurrentUser();
    if (!user) {
      throw new Error('Please sign in before upgrading.');
    }

    const order = await firstValueFrom(this.apiService.createPaymentOrder({
      userId: user.userId,
      plan: 'PREMIUM',
      billingCycle,
      amountPaise
    })).catch((error) => {
      throw new Error(this.toPaymentErrorMessage(error));
    });

    if (amountPaise && order.amount !== amountPaise) {
      throw new Error(`Checkout amount mismatch. Expected Rs ${(amountPaise / 100).toLocaleString('en-IN')}, received Rs ${(order.amount / 100).toLocaleString('en-IN')}. Restart payment-service and try again.`);
    }
    if (order.billingCycle && order.billingCycle !== billingCycle) {
      throw new Error(`Checkout plan mismatch. Expected ${billingCycle}, received ${order.billingCycle}.`);
    }

    await this.loadCheckoutScript();
    const verification = await this.openCheckout(order, user);
    if (verification.status === 'PAID') {
      this.authService.applySubscriptionPlan(verification.plan);
      await this.authService.loadProfile().catch(() => null);
      await this.authService.refreshSession().catch(() => null);
      await this.authService.loadProfile().catch(() => null);
    }
    return verification;
  }

  private loadCheckoutScript(): Promise<void> {
    if (window.Razorpay) {
      return Promise.resolve();
    }
    if (this.scriptPromise !== undefined) {
      return this.scriptPromise;
    }

    this.scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Unable to load Razorpay Checkout.'));
      document.body.appendChild(script);
    });
    return this.scriptPromise;
  }

  private toPaymentErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const backendMessage = typeof error.error === 'string'
        ? this.parseErrorString(error.error) || error.error
        : error.error?.message || error.error?.error;
      if (error.status === 0) {
        return 'Payment service is not reachable. Start gateway and payment-service, then try again.';
      }
      return backendMessage
        ? `Payment order failed: ${backendMessage}`
        : `Payment order failed with status ${error.status}.`;
    }
    return error instanceof Error ? error.message : 'Payment order could not be created.';
  }

  private parseErrorString(value: string): string {
    try {
      const parsed = JSON.parse(value);
      return parsed?.message || parsed?.error || '';
    } catch {
      return value;
    }
  }

  private openCheckout(order: PaymentOrderResponse, user: User): Promise<PaymentVerificationResponse> {
    return new Promise((resolve, reject) => {
      if (!window.Razorpay) {
        reject(new Error('Razorpay Checkout is unavailable.'));
        return;
      }

      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'ResumeAI',
        description: `Premium ${order.billingCycle?.toLowerCase() || 'monthly'} subscription`,
        order_id: order.orderId,
        prefill: {
          name: user.fullName,
          email: user.email,
          contact: user.phone
        },
        theme: {
          color: '#0f766e'
        },
        handler: async (response) => {
          try {
            const verified = await firstValueFrom(this.apiService.verifyPayment({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature
            }));
            resolve(verified);
          } catch (error) {
            reject(error);
          }
        },
        modal: {
          ondismiss: () => reject(new Error('Payment was cancelled.'))
        }
      });

      checkout.open();
    });
  }
}
