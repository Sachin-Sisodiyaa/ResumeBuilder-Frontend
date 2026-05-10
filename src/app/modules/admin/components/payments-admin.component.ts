import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { PaymentHistoryItem } from '../../../core/models';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-payments-admin',
  standalone: false,
  template: `
    <section class="page-shell">
      <app-header
        eyebrow="Admin"
        title="Payment history"
        [subtitle]="userId ? 'Payments recorded for the selected user.' : 'All Razorpay orders and verified subscription payments.'"
        [showBack]="true"
        backLabel="Admin"
        backLink="/admin">
      </app-header>

      <mat-card class="panel">
        <div class="users-summary">
          <div>
            <span class="muted">Total records</span>
            <strong>{{ payments.length }}</strong>
          </div>
          <div>
            <span class="muted">Paid</span>
            <strong>{{ paidCount }}</strong>
          </div>
          <div>
            <span class="muted">Revenue</span>
            <strong>{{ revenueLabel }}</strong>
          </div>
        </div>

        <div class="table-wrap" *ngIf="payments.length; else emptyState">
          <table class="app-table">
            <thead>
              <tr>
                <th>User ID</th>
                <th>Order</th>
                <th>Payment</th>
                <th>Plan</th>
                <th>Cycle</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let payment of payments">
                <td>{{ payment.userId }}</td>
                <td class="mono">{{ payment.razorpayOrderId }}</td>
                <td class="mono">{{ payment.razorpayPaymentId || '-' }}</td>
                <td>{{ payment.plan }}</td>
                <td>{{ payment.billingCycle || 'MONTHLY' }}</td>
                <td>{{ formatAmount(payment) }}</td>
                <td>
                  <span class="status-pill" [class.status-off]="payment.status !== 'PAID'">
                    {{ payment.status }}
                  </span>
                </td>
                <td>{{ payment.createdAt | date:'short' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <ng-template #emptyState>
          <p class="empty">No payment records found.</p>
        </ng-template>
      </mat-card>
    </section>
  `,
  styles: [`
    .users-summary {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;
      margin-bottom: 1rem;
    }

    .users-summary > div {
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--surface-soft);
      display: grid;
      gap: 0.25rem;
      min-width: 150px;
      padding: 0.9rem 1rem;
    }

    .users-summary strong {
      font-size: 1.5rem;
    }

    .table-wrap {
      overflow-x: auto;
    }

    .status-pill {
      background: color-mix(in srgb, var(--accent) 16%, var(--panel));
      border: 1px solid color-mix(in srgb, var(--accent) 34%, var(--border));
      border-radius: 999px;
      color: var(--accent-strong);
      display: inline-flex;
      font-size: 0.85rem;
      font-weight: 900;
      padding: 0.25rem 0.65rem;
    }

    .status-off {
      background: color-mix(in srgb, var(--danger) 14%, var(--panel));
      border-color: color-mix(in srgb, var(--danger) 34%, var(--border));
      color: var(--danger);
    }

    :host-context(.dark-theme) .status-pill {
      background: rgba(34, 197, 94, 0.18);
      border-color: rgba(34, 197, 94, 0.42);
      color: #bbf7d0;
    }

    :host-context(.dark-theme) .status-off {
      background: rgba(251, 113, 133, 0.16);
      border-color: rgba(251, 113, 133, 0.42);
      color: #fecdd3;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PaymentsAdminComponent implements OnInit {
  payments: PaymentHistoryItem[] = [];
  userId: number | null = null;

  constructor(
    private readonly apiService: ApiService,
    private readonly route: ActivatedRoute,
    private readonly cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    void this._initAsync();
  }

  private async _initAsync(): Promise<void> {
    const rawUserId = this.route.snapshot.queryParamMap.get('userId');
    this.userId = rawUserId ? Number(rawUserId) : null;
    this.payments = this.userId
      ? await firstValueFrom(this.apiService.listAdminUserPayments(this.userId))
      : await firstValueFrom(this.apiService.listAdminPayments());
    this.cdr.markForCheck();
  }

  get paidCount(): number {
    return this.payments.filter((payment) => payment.status === 'PAID').length;
  }

  get revenueLabel(): string {
    const paid = this.payments.filter((payment) => payment.status === 'PAID');
    const amount = paid.reduce((total, payment) => total + payment.amount, 0) / 100;
    return `₹${amount.toLocaleString('en-IN')}`;
  }

  formatAmount(payment: PaymentHistoryItem): string {
    return `${payment.currency || 'INR'} ${(payment.amount / 100).toLocaleString('en-IN')}`;
  }
}
