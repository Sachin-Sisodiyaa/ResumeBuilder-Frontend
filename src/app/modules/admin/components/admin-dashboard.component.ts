import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: false,
  template: `
    <section class="page-shell">
      <app-header eyebrow="Admin" title="Admin overview" subtitle="Manage users, account status, resume records, templates, and audit activity."></app-header>
      <div class="admin-hero panel">
        <div class="hero-copy">
          <span class="section-kicker">Workspace health</span>
          <h3>Control center</h3>
          <p class="muted">Jump into operational areas and review recent audit activity from one page.</p>
        </div>
        <div class="hero-actions">
          <a mat-stroked-button routerLink="/admin/users">Manage users</a>
          <a mat-flat-button color="primary" routerLink="/admin/analytics">Open analytics</a>
        </div>
      </div>

      <div class="admin-layout">
        <mat-card class="panel admin-nav">
          <h3>Manage</h3>
          <div class="nav-grid">
            <a class="admin-link" *ngFor="let item of navItems" [routerLink]="item.route">
              <span class="link-icon">{{ item.initial }}</span>
              <span>
                <strong>{{ item.title }}</strong>
                <small>{{ item.description }}</small>
              </span>
            </a>
          </div>
        </mat-card>

        <mat-card class="panel broadcast-panel">
          <div class="panel-heading">
            <h3>Broadcast notification</h3>
            <span class="status-pill">Announce</span>
          </div>
          <form class="broadcast-form" (submit)="sendBroadcast($event)">
            <div class="form-group">
              <label for="broadcast-title">Title</label>
              <input id="broadcast-title" type="text" name="title" [(ngModel)]="broadcastData.title" placeholder="System maintenance..." required>
            </div>
            <div class="form-group">
              <label for="broadcast-message">Message</label>
              <textarea id="broadcast-message" name="message" [(ngModel)]="broadcastData.message" placeholder="We will be performing maintenance..." required></textarea>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="broadcast-plan">Target tier</label>
                <select id="broadcast-plan" name="plan" [(ngModel)]="broadcastData.plan">
                  <option value="">All users</option>
                  <option value="FREE">Free users</option>
                  <option value="PREMIUM">Premium users</option>
                </select>
              </div>
              <button mat-flat-button color="primary" [disabled]="sending" type="submit">
                {{ sending ? 'Sending...' : 'Send broadcast' }}
              </button>
            </div>
          </form>
        </mat-card>

        <mat-card class="panel audit-panel">
          <div class="panel-heading">
            <h3>Audit snapshots</h3>
            <span class="status-pill" [class.status-off]="!auditLogs.length">{{ auditLogs.length ? 'Live' : 'Empty' }}</span>
          </div>
          <div class="list" *ngIf="auditLogs.length; else emptyAudit">
            <div class="list-item" *ngFor="let item of auditLogs.slice(0, 5)">
              <pre class="mono">{{ item | json }}</pre>
            </div>
          </div>
          <ng-template #emptyAudit>
            <p class="empty">No audit entries returned yet.</p>
          </ng-template>
        </mat-card>
      </div>
    </section>
  `,
  styles: [`
    .admin-hero {
      align-items: center;
      display: flex;
      justify-content: space-between;
      gap: 1.5rem;
      margin-bottom: 1rem;
      min-height: 150px;
      background:
        linear-gradient(135deg, color-mix(in srgb, var(--accent) 12%, transparent), transparent 46%),
        var(--panel);
    }

    .hero-copy {
      max-width: 760px;
    }

    .section-kicker {
      color: var(--accent-strong);
      display: block;
      font-size: 0.75rem;
      font-weight: 900;
      letter-spacing: 0.12em;
      margin-bottom: 0.35rem;
      text-transform: uppercase;
    }

    .admin-hero h3,
    .admin-hero p,
    .panel-heading h3 {
      margin: 0;
    }

    .admin-hero p {
      margin-top: 0.35rem;
    }

    .hero-actions {
      align-items: center;
      display: flex;
      flex: 0 0 auto;
      gap: 0.65rem;
      justify-content: flex-end;
    }

    .admin-link small {
      color: var(--muted);
      display: block;
      font-size: 0.82rem;
    }

    .hero-actions a {
      min-width: 136px;
    }

    .admin-layout {
      display: grid;
      gap: 1rem;
      grid-template-columns: minmax(360px, 0.9fr) minmax(0, 1.1fr);
    }

    .nav-grid {
      display: grid;
      gap: 0.75rem;
    }

    .admin-link {
      align-items: center;
      border: 1px solid var(--border);
      border-radius: 8px;
      display: flex;
      gap: 0.85rem;
      min-height: 72px;
      padding: 0.85rem;
      background: var(--panel-strong);
      transition: border-color 160ms ease, background 160ms ease, transform 160ms ease;
    }

    .admin-link:hover {
      background: var(--surface-soft);
      border-color: color-mix(in srgb, var(--accent) 44%, var(--border));
      transform: translateY(-1px);
    }

    .link-icon {
      align-items: center;
      background: var(--accent-soft);
      border: 1px solid color-mix(in srgb, var(--accent) 28%, var(--border));
      border-radius: 8px;
      color: var(--accent-strong);
      display: inline-flex;
      flex: 0 0 auto;
      font-weight: 900;
      height: 42px;
      justify-content: center;
      width: 42px;
    }

    .admin-link strong {
      display: block;
      margin-bottom: 0.2rem;
    }

    .panel-heading {
      align-items: center;
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 1rem;
    }

    .audit-panel .list {
      max-height: 520px;
      overflow: auto;
    }

    .audit-panel pre {
      margin: 0;
      white-space: pre-wrap;
    }

    .broadcast-form {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }

    .form-group label {
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--muted);
    }

    .form-group input,
    .form-group textarea,
    .form-group select {
      padding: 0.65rem;
      border: 1px solid var(--border);
      border-radius: 6px;
      background: var(--surface-soft);
      color: var(--foreground);
    }

    .form-group textarea {
      min-height: 100px;
      resize: vertical;
    }

    .form-row {
      display: flex;
      align-items: flex-end;
      gap: 1rem;
    }

    .form-row .form-group {
      flex: 1;
    }

    .form-row button {
      height: 42px;
    }

    .status-pill {
      background: color-mix(in srgb, var(--accent) 16%, var(--panel));
      border: 1px solid color-mix(in srgb, var(--accent) 34%, var(--border));
      border-radius: 999px;
      color: var(--accent-strong);
      display: inline-flex;
      font-size: 0.8rem;
      font-weight: 900;
      padding: 0.28rem 0.7rem;
    }

    .status-off {
      background: color-mix(in srgb, var(--warn) 16%, var(--panel));
      border-color: color-mix(in srgb, var(--warn) 34%, var(--border));
      color: var(--warn);
    }

    @media (max-width: 900px) {
      .admin-hero {
        align-items: stretch;
        flex-direction: column;
      }

      .hero-actions {
        justify-content: flex-start;
      }

      .admin-layout {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 520px) {
      .hero-actions {
        flex-direction: column;
      }

      .hero-actions a {
        width: 100%;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminDashboardComponent implements OnInit {
  auditLogs: unknown[] = [];
  readonly navItems = [
    { title: 'User management', description: 'Roles, plans, and account status', route: '/admin/users', initial: 'U' },
    { title: 'Template management', description: 'Create and edit resume layouts', route: '/admin/templates', initial: 'T' },
    { title: 'Resume management', description: 'Publish state and resume records', route: '/admin/resumes', initial: 'R' },
    { title: 'Payment history', description: 'Orders and subscription payments', route: '/admin/payments', initial: 'P' },
    { title: 'Analytics', description: 'Operational and export metrics', route: '/admin/analytics', initial: 'A' }
  ];

  constructor(
    private apiService: ApiService,
    private cdr: ChangeDetectorRef
  ) {}

  broadcastData = { title: '', message: '', plan: '' };
  sending = false;

  async sendBroadcast(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.broadcastData.title || !this.broadcastData.message) return;

    this.sending = true;
    try {
      const res = await firstValueFrom(this.apiService.broadcast(this.broadcastData));
      const failed = res.failedCount || 0;
      alert(failed > 0
        ? `Broadcast sent to ${res.sentToCount || 0} users. ${failed} failed.${res.deliveryMessage ? ' ' + res.deliveryMessage : ''}`
        : `Broadcast sent to ${res.sentToCount || 0} users!`);
      this.broadcastData = { title: '', message: '', plan: '' };
    } catch (err) {
      console.error('Broadcast failed', err);
      alert('Failed to send broadcast. Check logs.');
    } finally {
      this.sending = false;
      this.cdr.markForCheck();
    }
  }

  ngOnInit(): void {
    void this._initAsync();
  }

  private async _initAsync(): Promise<void> {
    this.auditLogs = await firstValueFrom(this.apiService.getAuditLogs({}));
  }
}
