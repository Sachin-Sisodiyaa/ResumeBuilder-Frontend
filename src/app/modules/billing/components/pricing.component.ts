import { ChangeDetectionStrategy, ChangeDetectorRef, Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { PaymentService } from '../../../core/services/payment.service';

type BillingCycle = 'MONTHLY' | 'YEARLY';

interface PlanOffer {
  name: string;
  eyebrow: string;
  price: string;
  period: string;
  note: string;
  accent: string;
  features: string[];
  billingCycle?: BillingCycle;
  amountPaise?: number;
}

@Component({
  selector: 'app-pricing',
  standalone: false,
  template: `
    <section class="page-shell pricing-shell">
      <app-header
        eyebrow="Upgrade"
        title="Choose your plan"
        subtitle="Pick a Premium offer first, then continue securely with Razorpay Checkout.">
      </app-header>

      <div class="plans-grid">
        <article class="plan-card" *ngFor="let offer of offers" [class.featured]="offer.billingCycle === 'YEARLY'">
          <div class="plan-top">
            <span class="section-kicker">{{ offer.eyebrow }}</span>
            <span class="offer-tag" *ngIf="offer.billingCycle === 'YEARLY'">Best value</span>
          </div>
          <h3>{{ offer.name }}</h3>
          <div class="price-row">
            <strong>{{ offer.price }}</strong>
            <span>{{ offer.period }}</span>
          </div>
          <p class="muted">{{ offer.note }}</p>
          <ul>
            <li *ngFor="let feature of offer.features">
              <span class="check-mark" aria-hidden="true"></span>
              <span>{{ feature }}</span>
            </li>
          </ul>
          <button
            class="plan-action"
            mat-flat-button
            color="primary"
            type="button"
            [disabled]="loading || isCurrentPlan(offer)"
            (click)="selectOffer(offer)">
            {{ buttonLabel(offer) }}
          </button>
          <small class="charge-note" *ngIf="offer.billingCycle">
            Razorpay checkout will open for {{ offer.price }}.
          </small>
          <p
            class="card-feedback"
            [class.error]="messageType === 'error'"
            *ngIf="activeOfferName === offer.name && message">
            {{ message }}
          </p>
        </article>
      </div>

      <mat-card class="panel access-panel">
        <div>
          <span class="section-kicker">Premium access</span>
          <h3>What unlocks after payment</h3>
        </div>
        <div class="access-grid">
          <span>Premium templates</span>
          <span>Advanced AI tools</span>
          <span>DOCX and JSON exports</span>
          <span>Job matching workflow</span>
          <span>Higher monthly AI limits</span>
          <span>Admin-upgraded users get the same access</span>
        </div>
      </mat-card>
    </section>
  `,
  styles: [`
    .plans-grid {
      display: grid;
      gap: 1rem;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      align-items: stretch;
    }

    .plan-card {
      display: grid;
      gap: 1rem;
      grid-template-rows: auto auto auto auto 1fr auto;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--panel);
      padding: 1.35rem;
      min-height: 460px;
      box-shadow: var(--shadow-sm);
      position: relative;
      overflow: hidden;
    }

    .plan-card::before {
      content: '';
      display: block;
      height: 5px;
      position: absolute;
      inset: 0 0 auto;
      background: #dbe8e6;
    }

    .plan-card:nth-child(2)::before {
      background: linear-gradient(90deg, #0f766e, #2563eb);
    }

    .plan-card.featured::before {
      background: linear-gradient(90deg, #0f766e, #f59e0b);
    }

    .plan-card.featured {
      border-color: color-mix(in srgb, var(--accent) 45%, var(--border));
      box-shadow: 0 18px 42px rgba(15, 118, 110, 0.12);
    }

    .plan-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      min-height: 28px;
    }

    .section-kicker {
      color: #006c67;
      font-size: 0.75rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .offer-tag {
      border-radius: 999px;
      background: #fff4cc;
      border: 1px solid #f2cf74;
      color: #533600 !important;
      display: inline-flex;
      font-size: 0.75rem;
      font-weight: 800;
      line-height: 1;
      padding: 0.25rem 0.55rem;
      text-shadow: none;
      white-space: nowrap;
    }

    :host-context(.dark-theme) .offer-tag {
      background: #fff4cc !important;
      border-color: #f2cf74 !important;
      color: #533600 !important;
    }

    h3 {
      margin: 0;
      font-size: 1.35rem;
    }

    .price-row {
      display: flex;
      align-items: baseline;
      gap: 0.45rem;
    }

    .price-row strong {
      color: var(--text);
      font-size: 2.25rem;
      line-height: 1;
      letter-spacing: 0;
    }

    .price-row span,
    .muted {
      color: var(--muted);
      line-height: 1.45;
      margin: 0;
    }

    ul {
      display: grid;
      gap: 0.7rem;
      list-style: none;
      margin: 0;
      padding: 0;
    }

    li {
      display: grid;
      grid-template-columns: 20px minmax(0, 1fr);
      gap: 0.55rem;
      align-items: start;
      color: var(--text);
      line-height: 1.4;
    }

    .check-mark {
      align-items: center;
      background: color-mix(in srgb, var(--accent) 14%, var(--panel));
      border: 1px solid color-mix(in srgb, var(--accent) 28%, var(--border));
      border-radius: 999px;
      display: inline-flex;
      height: 20px;
      justify-content: center;
      margin-top: 0.05rem;
      width: 20px;
    }

    .check-mark::after {
      border: solid var(--accent);
      border-width: 0 2px 2px 0;
      content: '';
      display: block;
      height: 8px;
      transform: rotate(45deg) translate(-1px, -1px);
      width: 4px;
    }

    .plan-action {
      align-self: end;
      background: #006c67 !important;
      color: #ffffff !important;
      font-weight: 800;
      min-height: 48px;
      width: 100%;
    }

    .plan-action:hover:not(:disabled) {
      background: #005651 !important;
      box-shadow: 0 10px 22px rgba(0, 108, 103, 0.22);
    }

    .plan-action:disabled {
      background: #d9e6e4 !important;
      color: #35514f !important;
      opacity: 1;
    }

    .charge-note {
      color: var(--muted);
      display: block;
      font-size: 0.82rem;
      line-height: 1.35;
      margin-top: -0.4rem;
      text-align: center;
    }

    .card-feedback {
      border: 1px solid color-mix(in srgb, var(--accent) 24%, var(--border));
      border-radius: 8px;
      background: color-mix(in srgb, var(--accent) 8%, var(--panel));
      color: var(--accent-strong);
      font-size: 0.86rem;
      line-height: 1.4;
      margin: -0.2rem 0 0;
      padding: 0.75rem;
      overflow-wrap: anywhere;
    }

    .card-feedback.error {
      border-color: color-mix(in srgb, var(--danger) 32%, var(--border));
      background: color-mix(in srgb, var(--danger) 8%, var(--panel));
      color: var(--danger);
    }

    .access-panel {
      margin-top: 1rem;
      display: grid;
      gap: 1rem;
      border-color: color-mix(in srgb, var(--accent) 20%, var(--border));
    }

    .access-grid {
      display: grid;
      gap: 0.75rem;
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .access-grid span {
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--surface-soft);
      color: var(--text);
      font-weight: 700;
      padding: 0.8rem 0.9rem;
    }

    .feedback {
      margin-top: 1rem;
    }

    @media (max-width: 980px) {
      .plans-grid,
      .access-grid {
        grid-template-columns: 1fr;
      }

      .plan-card {
        min-height: auto;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PricingComponent {
  loading = false;
  message = '';
  messageType: 'info' | 'error' = 'info';
  activeOfferName = '';

  readonly offers: PlanOffer[] = [
    {
      name: 'Free',
      eyebrow: 'Starter',
      price: 'Rs 0',
      period: 'forever',
      note: 'For simple resumes and basic workspace use.',
      accent: 'free',
      features: [
        'Create and manage resumes',
        'Use free templates',
        'Basic ATS checks and limited AI',
        'Standard account tools'
      ]
    },
    {
      name: 'Premium Monthly',
      eyebrow: 'Flexible',
      price: 'Rs 499',
      period: 'per month',
      note: 'Unlock Premium tools without a long commitment.',
      accent: 'monthly',
      billingCycle: 'MONTHLY',
      amountPaise: 49900,
      features: [
        'Premium templates and styling',
        'Advanced AI cover letters and rewrites',
        'DOCX and JSON exports',
        'Job matching and recommendations'
      ]
    },
    {
      name: 'Premium Yearly',
      eyebrow: 'Offer',
      price: 'Rs 4,999',
      period: 'per year',
      note: 'Same Premium access with a lower yearly price.',
      accent: 'yearly',
      billingCycle: 'YEARLY',
      amountPaise: 499900,
      features: [
        'Everything in Premium Monthly',
        'Lower annual effective price',
        'Full-year access after one payment',
        'Best option for active job searches'
      ]
    }
  ];

  constructor(
    readonly authService: AuthService,
    private readonly paymentService: PaymentService,
    private readonly router: Router,
    private readonly cdr: ChangeDetectorRef
  ) {}

  async selectOffer(offer: PlanOffer): Promise<void> {
    this.message = '';
    this.messageType = 'info';
    this.activeOfferName = offer.name;
    if (!offer.billingCycle) {
      await this.router.navigate(['/dashboard']);
      return;
    }

    this.loading = true;
    this.message = `Creating ${offer.name} order for ${offer.price}...`;
    this.cdr.markForCheck();
    try {
      const result = await this.paymentService.upgradeToPremium(offer.billingCycle, offer.amountPaise);
      this.message = result.message;
      this.messageType = 'info';
      if (result.status === 'PAID') {
        await this.router.navigate(['/settings']);
      }
    } catch (error) {
      this.message = error instanceof Error ? error.message : 'Payment could not be completed.';
      this.messageType = 'error';
    } finally {
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  isCurrentPlan(offer: PlanOffer): boolean {
    const user = this.authService.getCurrentUser();
    const isPremium = (user?.subscriptionPlan || '').toUpperCase() === 'PREMIUM'
      || (user?.role || '').toUpperCase() === 'ADMIN';
    return (!offer.billingCycle && !isPremium) || (!!offer.billingCycle && isPremium);
  }

  buttonLabel(offer: PlanOffer): string {
    if (this.loading && this.activeOfferName === offer.name) {
      return 'Opening checkout...';
    }
    if (this.isCurrentPlan(offer)) {
      return offer.billingCycle ? 'Premium active' : 'Current plan';
    }
    return offer.billingCycle ? `Pay ${offer.price}` : 'Go to dashboard';
  }
}
