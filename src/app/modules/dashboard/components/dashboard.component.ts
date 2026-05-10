import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, OnDestroy } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AiQuota, JobMatch, Notification, Resume } from '../../../core/models';
import { AiService } from '../../../core/services/ai.service';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { ResumeService } from '../../../core/services/resume.service';

@Component({
  selector: 'app-dashboard',
  standalone: false,
  template: `
    <section class="page-shell">
      <app-header
        eyebrow="Dashboard"
        title="Your resume workspace"
        subtitle="Track resumes, AI quota, job matches, notifications, and export activity through the gateway-backed service layer.">
      </app-header>

      <div class="stats dashboard-stats">
        <div class="stat">
          <div class="label">Resumes</div>
          <div class="value">{{ resumes.length }}</div>
        </div>
        <div class="stat">
          <div class="label">AI calls left</div>
          <div class="value">{{ remainingAiLabel }}</div>
        </div>
        <div class="stat">
          <div class="label">ATS checks left</div>
          <div class="value">{{ remainingAtsLabel }}</div>
        </div>
        <div class="stat">
          <div class="label">Notifications</div>
          <div class="value">{{ unreadCount }}</div>
        </div>
      </div>

      <div class="dashboard-grid dashboard-top-grid">
        <mat-card class="panel">
          <h3>Recent resumes</h3>
          <p class="empty" *ngIf="!resumes.length">No resumes yet. Create your first resume to start building.</p>
          <div class="list">
            <div class="list-item" *ngFor="let resume of resumes.slice(0, 3)">
              <h4>{{ resume.title }}</h4>
              <p class="muted">{{ resume.targetJobTitle || 'Untargeted resume' }}</p>
              <div class="actions">
                <a mat-stroked-button [routerLink]="['/builder', resume.resumeId]">Open builder</a>
              </div>
            </div>
          </div>
        </mat-card>

        <div class="dashboard-side-stack">
          <mat-card class="panel quick-actions-panel">
            <h3>Quick actions</h3>
            <div class="actions action-grid">
              <a mat-flat-button color="primary" routerLink="/resumes">Manage resumes</a>
              <a mat-stroked-button routerLink="/ai">Use AI assistant</a>
              <a mat-stroked-button routerLink="/jobs">Review job matches</a>
            </div>
            <p class="subtitle" *ngIf="!authService.isPremium()">Premium flows are ready when you need advanced AI and job matching.</p>
          </mat-card>

          <mat-card class="panel workspace-summary-panel">
            <h3>Workspace summary</h3>
            <div class="summary-grid">
              <div class="summary-item">
                <span class="summary-label">Published resumes</span>
                <strong class="summary-value">{{ publishedResumeCount }}</strong>
              </div>
              <div class="summary-item">
                <span class="summary-label">Average ATS</span>
                <strong class="summary-value">{{ averageAtsScore }}</strong>
              </div>
              <div class="summary-item">
                <span class="summary-label">Top match</span>
                <strong class="summary-value">{{ bestMatchScore }}</strong>
              </div>
              <div class="summary-item">
                <span class="summary-label">Unread alerts</span>
                <strong class="summary-value">{{ unreadCount }}</strong>
              </div>
            </div>
          </mat-card>
        </div>
      </div>

      <div class="dashboard-grid lower-grid">
        <mat-card class="panel dashboard-panel">
          <div class="card-heading">
            <div>
              <h3>Latest notifications</h3>
              <p class="muted">Recent updates from your workspace.</p>
            </div>
          </div>
          <p class="empty" *ngIf="!notifications.length">No notifications to show.</p>
          <div class="dashboard-list">
            <div class="dashboard-row notification-row" *ngFor="let notification of notifications.slice(0, 4)">
              <div class="mini-icon">N</div>
              <div>
                <h4>{{ notification.title }}</h4>
                <p class="muted">{{ notification.message }}</p>
              </div>
            </div>
          </div>
        </mat-card>

        <mat-card class="panel dashboard-panel">
          <div class="card-heading">
            <div>
              <h3>Top job matches</h3>
              <p class="muted">Your strongest four fetched matches.</p>
            </div>
            <a mat-stroked-button routerLink="/jobs" *ngIf="jobMatches.length">View all</a>
          </div>
          <p class="empty" *ngIf="!jobMatches.length">No job matches loaded yet.</p>
          <div class="dashboard-list">
            <a class="dashboard-row job-match-row" *ngFor="let match of jobMatches.slice(0, 4)" [routerLink]="['/jobs', match.matchId]">
              <div class="mini-score">{{ match.matchScore }}%</div>
              <div>
                <h4>{{ displayJobTitle(match) }}</h4>
                <p class="muted">{{ match.source }} - {{ match.matchedAt | date:'mediumDate' }}</p>
              </div>
            </a>
          </div>
        </mat-card>
      </div>
    </section>
  `,
  styles: [`
    .dashboard-stats {
      margin-bottom: 1rem;
    }

    .dashboard-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(320px, 0.95fr);
      gap: 1rem;
      margin-bottom: 1rem;
      align-items: start;
    }

    .dashboard-top-grid {
      align-items: stretch;
    }

    .dashboard-side-stack {
      display: grid;
      gap: 1rem;
      grid-template-rows: auto auto;
      align-content: start;
    }

    .quick-actions-panel h3,
    .workspace-summary-panel h3 {
      margin-top: 0;
      margin-bottom: 0.85rem;
    }

    .lower-grid {
      align-items: stretch;
    }

    .action-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 0.75rem;
    }

    .action-grid a {
      min-height: 44px;
      justify-content: center;
    }

    .workspace-summary-panel {
      padding-top: 1rem;
    }

    .summary-grid {
      display: grid;
      gap: 0.7rem;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .summary-item {
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 0.7rem 0.75rem;
      background: color-mix(in srgb, var(--panel) 92%, var(--surface-soft));
      min-height: 74px;
      display: grid;
      align-content: center;
      gap: 0.3rem;
    }

    .summary-label {
      color: var(--muted);
      font-size: 0.8rem;
      line-height: 1.2;
    }

    .summary-value {
      font-size: 1.05rem;
      line-height: 1.1;
      color: var(--text);
    }

    .card-heading {
      align-items: flex-start;
      display: flex;
      gap: 1rem;
      justify-content: space-between;
      margin-bottom: 0.8rem;
    }

    .card-heading h3,
    .card-heading p {
      margin: 0;
    }

    .card-heading h3 {
      margin-bottom: 0.25rem;
    }

    .dashboard-panel {
      display: flex;
      flex-direction: column;
      min-height: 0;
    }

    .dashboard-list {
      display: grid;
      gap: 0.7rem;
    }

    .dashboard-row {
      align-items: center;
      border: 1px solid var(--border);
      border-radius: 8px;
      color: inherit;
      display: grid;
      gap: 0.75rem;
      grid-template-columns: 64px minmax(0, 1fr);
      min-height: 96px;
      padding: 0.75rem;
      text-decoration: none;
      transition: border-color 160ms ease, box-shadow 160ms ease, transform 160ms ease;
    }

    .dashboard-row:hover {
      border-color: color-mix(in srgb, var(--accent-strong) 30%, var(--border));
      box-shadow: 0 8px 20px rgba(15, 23, 42, 0.06);
      transform: translateY(-1px);
    }

    .dashboard-row h4 {
      margin: 0 0 0.25rem;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .dashboard-row p {
      display: -webkit-box;
      line-height: 1.45;
      margin: 0;
      overflow: hidden;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
    }

    .mini-score,
    .mini-icon {
      align-items: center;
      background: var(--accent-soft);
      border: 1px solid color-mix(in srgb, var(--accent-strong) 20%, transparent);
      border-radius: 8px;
      color: var(--accent-strong);
      display: flex;
      font-weight: 900;
      justify-content: center;
      min-height: 52px;
    }

    .mini-icon {
      background: #f8fafc;
      border-color: var(--border);
      color: var(--muted);
    }

    @media (max-width: 920px) {
      .dashboard-grid {
        grid-template-columns: 1fr;
      }

      .action-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }

      .summary-grid {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
    }

    @media (max-width: 760px) {
      .action-grid,
      .summary-grid {
        grid-template-columns: 1fr;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardComponent implements OnInit, OnDestroy {
  resumes: Resume[] = [];
  notifications: Notification[] = [];
  jobMatches: JobMatch[] = [];
  quota: AiQuota | null = null;
  unreadCount = 0;
  private pollingInterval: ReturnType<typeof setInterval> | null = null;

  constructor(
    readonly authService: AuthService,
    private readonly resumeService: ResumeService,
    private readonly aiService: AiService,
    private readonly apiService: ApiService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  get remainingAiLabel(): string {
    return this.formatQuota(this.quota?.remainingAiCalls);
  }

  get remainingAtsLabel(): string {
    return this.formatQuota(this.quota?.remainingAtsChecks);
  }

  ngOnInit(): void {
    void this._initAsync();
  }

  private async _initAsync(): Promise<void> {
    await this.optional(() => this.authService.loadProfile(), null);
    const userId = this.authService.getCurrentUser()?.userId;
    if (!userId) {
      return;
    }

    const [resumes, notifications, unreadCount, jobMatches, quota] = await Promise.all([
      this.optional(() => this.resumeService.loadResumes(), []),
      this.optional(() => firstValueFrom(this.apiService.listNotifications({ recipientId: userId })), []),
      this.optional(() => firstValueFrom(this.apiService.getUnreadCount(userId)), { unreadCount: 0 }),
      this.optional(() => firstValueFrom(this.apiService.getTopJobs(userId)), []),
      this.optional(() => this.aiService.getQuota(), null)
    ]);

    this.resumes = resumes;
    this.notifications = notifications;
    this.jobMatches = jobMatches.slice(0, 4);
    this.quota = quota;
    this.unreadCount = unreadCount.unreadCount;
    this.cdr.markForCheck();

    this.pollingInterval = setInterval(async () => {
      try {
        const latest = await firstValueFrom(this.apiService.getUnreadCount(userId));
        if (latest.unreadCount !== this.unreadCount) {
          this.unreadCount = latest.unreadCount;
          this.cdr.markForCheck();
        }
      } catch {
        // Ignore polling errors and keep existing count.
      }
    }, 30_000);
  }

  ngOnDestroy(): void {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
  }

  private async optional<T>(task: () => Promise<T>, fallback: T): Promise<T> {
    try {
      return await task();
    } catch {
      return fallback;
    }
  }

  private formatQuota(value: number | undefined): string {
    if (value === undefined || value === null) {
      return '0';
    }
    return value > 1000000 ? 'Unlimited' : String(value);
  }

  displayJobTitle(match: JobMatch): string {
    return (match.jobTitle || '')
      .replace(/\s*@\s*(null|unknown)\b/gi, '')
      .replace(/\s*\((?:\s*null\s*,?\s*)+\)/gi, '')
      .replace(/\s*\(\s*,\s*\)/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  get publishedResumeCount(): number {
    return this.resumes.filter((resume) => resume.public || resume.isPublic).length;
  }

  get averageAtsScore(): string {
    if (!this.resumes.length) {
      return '0';
    }
    const total = this.resumes.reduce((sum, resume) => sum + Number(resume.atsScore || 0), 0);
    return String(Math.round(total / this.resumes.length));
  }

  get bestMatchScore(): string {
    if (!this.jobMatches.length) {
      return '--';
    }
    return `${Math.max(...this.jobMatches.map((match) => match.matchScore || 0))}%`;
  }
}
