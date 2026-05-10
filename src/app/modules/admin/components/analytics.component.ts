import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { catchError, firstValueFrom, interval, of, Subject } from 'rxjs';
import { startWith, takeUntil } from 'rxjs/operators';
import { AiRequest, User } from '../../../core/models';
import { ApiService } from '../../../core/services/api.service';

interface ExportStatsSummary {
  totalExports: number;
  queued: number;
  completed: number;
  failed: number;
}

interface AuditLog {
  action?: string;
  entityType?: string;
  actorEmail?: string;
  userEmail?: string;
  timestamp?: string;
  [key: string]: unknown;
}

interface AiAnalyticsSummary {
  totalRequests: number;
  totalTokensConsumed: number;
  callsByModel: Record<string, number>;
  tokensByModel: Record<string, number>;
  quotaUtilisationByUser: Record<string, number>;
  models?: string[];
}

@Component({
  selector: 'app-analytics',
  standalone: false,
  template: `
    <section class="page-shell">
      <app-header
        eyebrow="Admin"
        title="Platform analytics"
        subtitle="Export, AI usage, and audit summaries for the admin area."
        [showBack]="true"
        backLabel="Admin"
        backLink="/admin">
      </app-header>

      <div class="analytics-toolbar">
        <span class="last-updated">Last updated: {{ lastRefresh | date:'shortTime' }}</span>
        <button mat-stroked-button type="button" class="refresh-button" (click)="refreshAnalytics()">
          Refresh data
        </button>
      </div>

      <div class="analytics-grid">
        <mat-card class="panel export-card">
          <div class="metric-card-head">
            <span class="metric-label">Export service</span>
            <span class="status-pill" [class.available]="!!exportStats" [class.empty]="!exportStats">
              {{ exportStats ? 'Connected' : 'No data' }}
            </span>
          </div>
          <strong>{{ exportStatus }}</strong>
          <p class="muted">{{ exportSummary }}</p>

          <div class="export-summary-grid" *ngIf="exportStats">
            <div class="export-metric">
              <span>Total exports</span>
              <strong>{{ exportStats.totalExports }}</strong>
            </div>
            <div class="export-metric">
              <span>Queued</span>
              <strong>{{ exportStats.queued }}</strong>
            </div>
            <div class="export-metric">
              <span>Completed</span>
              <strong>{{ exportStats.completed }}</strong>
            </div>
            <div class="export-metric">
              <span>Failed</span>
              <strong>{{ exportStats.failed }}</strong>
            </div>
          </div>
        </mat-card>

        <mat-card class="panel audit-card">
          <div class="metric-card-head">
            <span class="metric-label">Audit events</span>
            <span class="audit-pill">{{ auditLogs.length ? 'Live feed' : 'Empty' }}</span>
          </div>
          <strong>{{ auditLogs.length }}</strong>
          <p class="muted">{{ auditLogs.length ? 'Auth and admin activity is available.' : 'No audit events found yet.' }}</p>

          <div class="audit-summary" *ngIf="latestAudit">
            <span class="small-label">Latest audit event</span>
            <p class="audit-action">{{ displayAuditAction(latestAudit) }}</p>
            <small class="muted">This is an auth/admin audit log, not an export download.</small>
            <small>{{ latestAudit.actorEmail || latestAudit.userEmail || 'System' }} · {{ latestAudit.timestamp | date:'medium' }}</small>
          </div>
        </mat-card>

        <mat-card class="panel ai-card">
          <div class="metric-card-head">
            <span class="metric-label">AI usage</span>
            <span class="status-pill" [class.available]="!!aiAnalytics" [class.empty]="!aiAnalytics">
              {{ aiAnalytics ? 'Tracked' : 'No data' }}
            </span>
          </div>
          <strong>{{ aiAnalytics?.totalRequests || 0 }}</strong>
          <p class="muted">Total AI requests across users, including generation, ATS, tailoring, and translation activity.</p>

          <div class="export-summary-grid">
            <div class="export-metric">
              <span>Tokens used</span>
              <strong>{{ aiAnalytics?.totalTokensConsumed || 0 }}</strong>
            </div>
            <div class="export-metric">
              <span>Active users</span>
              <strong>{{ aiUserRows.length }}</strong>
            </div>
            <div class="export-metric">
              <span>Models used</span>
              <strong>{{ modelRows.length }}</strong>
            </div>
            <div class="export-metric">
              <span>Top user calls</span>
              <strong>{{ aiUserRows[0]?.calls || 0 }}</strong>
            </div>
          </div>
        </mat-card>

        <mat-card class="panel ai-breakdown-panel">
          <div class="panel-title-row">
            <div>
              <h3>AI usage breakdown</h3>
              <p class="muted">Calls and token usage grouped by model, plus quota usage by user.</p>
            </div>
          </div>
          <div class="breakdown-grid">
            <div class="breakdown-list">
              <span class="small-label">By model</span>
              <div class="empty-state compact" *ngIf="!modelRows.length">
                <strong>No model usage yet</strong>
                <p class="muted">AI calls will appear here after users run AI tools.</p>
              </div>
              <div class="metric-row" *ngFor="let row of modelRows">
                <span>{{ row.model }}</span>
                <strong>{{ row.calls }} calls</strong>
                <small>{{ row.tokens }} tokens</small>
              </div>
            </div>
            <div class="breakdown-list">
              <span class="small-label">By user</span>
              <div class="empty-state compact" *ngIf="!aiUserRows.length">
                <strong>No user quota activity yet</strong>
                <p class="muted">Per-user usage appears after history exists in ai-service.</p>
              </div>
              <div class="metric-row" *ngFor="let row of aiUserRows.slice(0, 8)">
                <span>{{ row.displayName }}</span>
                <strong>{{ row.calls }} calls</strong>
                <small>{{ usageShare(row.calls) }} of AI calls</small>
              </div>
            </div>
          </div>
        </mat-card>

        <mat-card class="panel audit-panel">
          <h3>Recent audit activity</h3>
          <div class="empty-state" *ngIf="!auditLogs.length">
            <strong>No audit logs yet</strong>
            <p class="muted">Admin actions and auth events will appear here after activity is recorded.</p>
          </div>
          <div class="list" *ngIf="auditLogs.length">
            <div class="list-item" *ngFor="let item of auditLogs.slice(0, 8)">
              <pre class="mono">{{ item | json }}</pre>
            </div>
          </div>
        </mat-card>
      </div>
    </section>
  `,
  styles: [`
    .analytics-toolbar {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 0.75rem;
      margin: 1rem 0 1.5rem;
    }

    .last-updated {
      color: var(--muted);
      font-size: 0.92rem;
    }

    .refresh-button {
      min-width: 140px;
    }

    .analytics-grid {
      display: grid;
      gap: 1rem;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      align-items: stretch;
    }

    .export-card,
    .audit-card,
    .ai-card {
      display: grid;
      gap: 1rem;
      min-height: 220px;
    }

    .metric-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }

    .metric-label {
      color: #006c67;
      font-size: 0.78rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .metric-card strong {
      font-size: 2rem;
      line-height: 1;
    }

    .status-pill,
    .audit-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0.3rem 0.75rem;
      border-radius: 999px;
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      border: 1px solid transparent;
    }

    .status-pill.available {
      color: #0f766e;
      background: rgba(15, 118, 110, 0.08);
      border-color: rgba(15, 118, 110, 0.16);
    }

    .status-pill.empty {
      color: #5f6c7f;
      background: rgba(99, 115, 129, 0.08);
      border-color: rgba(99, 115, 129, 0.16);
    }

    .audit-pill {
      color: #64748b;
      background: rgba(100, 116, 139, 0.08);
      border-color: rgba(100, 116, 139, 0.16);
    }

    .export-summary-grid {
      display: grid;
      gap: 0.75rem;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .export-metric {
      padding: 0.85rem 1rem;
      border-radius: 14px;
      background: color-mix(in srgb, var(--surface-soft) 88%, transparent);
      border: 1px solid var(--border);
      display: grid;
      gap: 0.2rem;
    }

    .export-metric span {
      color: var(--muted);
      font-size: 0.82rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }

    .export-metric strong {
      font-size: 1.55rem;
      line-height: 1.1;
    }

    .audit-summary {
      display: grid;
      gap: 0.35rem;
      padding: 0.75rem 1rem;
      border-radius: 12px;
      background: color-mix(in srgb, var(--surface-soft) 88%, transparent);
      border: 1px solid var(--border);
    }

    .small-label {
      color: var(--muted);
      font-size: 0.75rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      font-weight: 800;
    }

    .audit-action {
      margin: 0;
      color: var(--text);
      font-weight: 700;
      line-height: 1.35;
    }

    .audit-panel {
      grid-column: 1 / -1;
      display: grid;
      gap: 1rem;
    }

    .ai-breakdown-panel {
      display: grid;
      gap: 1rem;
      grid-column: 1 / -1;
    }

    .panel-title-row h3,
    .panel-title-row p {
      margin: 0;
    }

    .panel-title-row p {
      margin-top: 0.25rem;
    }

    .breakdown-grid {
      display: grid;
      gap: 1rem;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .breakdown-list {
      border: 1px solid var(--border);
      border-radius: 8px;
      display: grid;
      gap: 0.65rem;
      padding: 1rem;
    }

    .metric-row {
      align-items: center;
      border-top: 1px solid var(--border);
      display: grid;
      gap: 0.25rem;
      grid-template-columns: minmax(0, 1fr) auto;
      padding-top: 0.65rem;
    }

    .metric-row span {
      font-weight: 800;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .metric-row small {
      color: var(--muted);
      grid-column: 1 / -1;
    }

    .empty-state {
      border: 1px dashed #cfd8e3;
      border-radius: 8px;
      padding: 1.25rem;
      background: color-mix(in srgb, var(--surface) 96%, transparent);
    }

    .empty-state.compact {
      padding: 0.9rem;
    }

    .empty-state.compact p {
      margin: 0.25rem 0 0;
    }

    .list {
      display: grid;
      gap: 0.85rem;
    }

    .list-item {
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
      background: color-mix(in srgb, var(--surface) 96%, transparent);
    }

    .mono {
      margin: 0;
      padding: 1rem;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace;
      font-size: 0.88rem;
      line-height: 1.5;
      color: var(--text);
      white-space: pre-wrap;
      word-break: break-word;
    }

    @media (max-width: 1000px) {
      .analytics-grid {
        grid-template-columns: 1fr;
      }

      .breakdown-grid {
        grid-template-columns: 1fr;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AnalyticsComponent implements OnInit, OnDestroy {
  exportStats: ExportStatsSummary | null = null;
  aiAnalytics: AiAnalyticsSummary | null = null;
  private userLabels = new Map<string, string>();
  auditLogs: AuditLog[] = [];
  lastRefresh = new Date();
  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly apiService: ApiService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    void this._initAsync();
  }

  private async _initAsync(): Promise<void> {
    await this.loadAnalytics();
    interval(15000)
      .pipe(startWith(0), takeUntil(this.destroy$))
      .subscribe(() => {
        void this.loadAnalytics();
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  async refreshAnalytics(): Promise<void> {
    await this.loadAnalytics();
  }

  private async loadAnalytics(): Promise<void> {
    this.exportStats = await firstValueFrom(
      this.apiService.getExportStats().pipe(catchError(() => of(null)))
    ) as ExportStatsSummary | null;

    this.auditLogs = await firstValueFrom(
      this.apiService.getAuditLogs({}).pipe(catchError(() => of([])))
    ) as AuditLog[];

    this.aiAnalytics = await this.loadAiAnalytics();

    this.lastRefresh = new Date();
    this.cdr.markForCheck();
  }

  private async loadAiAnalytics(): Promise<AiAnalyticsSummary | null> {
    const users = await firstValueFrom(
      this.apiService.getUsers().pipe(catchError(() => of([] as User[])))
    );

    if (users.length) {
      this.userLabels = new Map(
        users.map((user) => [
          String(user.userId),
          user.fullName || user.email || `User ${user.userId}`
        ])
      );
      const histories = await Promise.all(
        users.map((user) => firstValueFrom(
          this.apiService.getAiHistory(user.userId).pipe(catchError(() => of([] as AiRequest[])))
        ))
      );
      return this.summarizeAiRequests(histories.flat());
    }

    const aiOverview = await firstValueFrom(
      this.apiService.getAdminAiAnalytics().pipe(catchError(() => of(null)))
    );
    return (aiOverview?.payload || null) as AiAnalyticsSummary | null;
  }

  private summarizeAiRequests(requests: AiRequest[]): AiAnalyticsSummary {
    const callsByModel: Record<string, number> = {};
    const tokensByModel: Record<string, number> = {};
    const quotaUtilisationByUser: Record<string, number> = {};

    for (const request of requests) {
      const model = request.model || 'unknown';
      const tokens = Number(request.tokensUsed) || 0;
      const userId = String(request.userId || 'unknown');
      callsByModel[model] = (callsByModel[model] || 0) + 1;
      tokensByModel[model] = (tokensByModel[model] || 0) + tokens;
      quotaUtilisationByUser[userId] = (quotaUtilisationByUser[userId] || 0) + 1;
    }

    return {
      totalRequests: requests.length,
      totalTokensConsumed: requests.reduce((total, request) => total + (Number(request.tokensUsed) || 0), 0),
      callsByModel,
      tokensByModel,
      quotaUtilisationByUser,
      models: Object.keys(callsByModel)
    };
  }

  get latestAudit(): AuditLog | null {
    return this.auditLogs.length ? this.auditLogs[0] : null;
  }

  get exportStatus(): string {
    return this.exportStats ? 'Available' : 'No data';
  }

  get exportSummary(): string {
    return this.exportStats
      ? 'Export summary is connected and ready.'
      : 'Export stats are not available yet. Start export-service or create export activity.';
  }

  get modelRows(): Array<{ model: string; calls: number; tokens: number }> {
    const calls = this.aiAnalytics?.callsByModel || {};
    const tokens = this.aiAnalytics?.tokensByModel || {};
    return Object.keys({ ...calls, ...tokens })
      .map((model) => ({ model, calls: calls[model] || 0, tokens: tokens[model] || 0 }))
      .sort((left, right) => right.calls - left.calls || right.tokens - left.tokens);
  }

  get aiUserRows(): Array<{ userId: string; calls: number }> {
    const usage = this.aiAnalytics?.quotaUtilisationByUser || {};
    return Object.entries(usage)
      .map(([userId, calls]) => ({
        userId,
        displayName: this.userLabels.get(userId) || `User ${userId}`,
        calls: Number(calls) || 0
      }))
      .sort((left, right) => right.calls - left.calls);
  }

  usageShare(calls: number): string {
    const total = this.aiAnalytics?.totalRequests || 0;
    if (!total) {
      return '0%';
    }
    return `${Math.round((calls / total) * 100)}%`;
  }

  displayAuditAction(item: AuditLog): string {
    const action = item.action || item.entityType || 'Activity recorded';
    return String(action)
      .toLowerCase()
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }
}
