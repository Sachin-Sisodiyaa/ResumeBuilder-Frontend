import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { JobMatch } from '../../../core/models';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-job-match-detail',
  standalone: false,
  template: `
    <section class="page-shell">
      <app-header
        eyebrow="Job detail"
        [title]="displayTitle(match) || 'Job details'"
        [subtitle]="match ? match.source + ' - ' + match.matchScore + '% match' : 'Review the saved match and tailoring notes.'"
        [showBack]="true"
        backLabel="Jobs"
        backLink="/jobs">
      </app-header>

      <mat-card class="panel state-panel" *ngIf="loading">
        <mat-progress-bar mode="indeterminate"></mat-progress-bar>
        <p class="muted">Loading job details...</p>
      </mat-card>

      <mat-card class="panel state-panel" *ngIf="!loading && error">
        <h3>Unable to open this job</h3>
        <p class="muted">{{ error }}</p>
        <a mat-flat-button color="primary" routerLink="/jobs">Back to jobs</a>
      </mat-card>

      <div class="detail-layout" *ngIf="!loading && !error && match">
        <mat-card class="hero-card">
          <div class="hero-copy">
            <div class="meta-row">
              <span class="source-pill">{{ match.source }}</span>
              <span class="muted">Fetched {{ match.matchedAt | date:'medium' }}</span>
            </div>
            <h2>{{ displayTitle(match) }}</h2>
            <p class="muted">Save strong matches to keep them past the 5-day cleanup window.</p>
          </div>
          <div class="score-card">
            <div class="score-ring" [style.--score]="match.matchScore">
              <strong>{{ match.matchScore }}%</strong>
            </div>
            <span>Resume match</span>
          </div>
        </mat-card>

        <div class="detail-grid">
          <mat-card class="detail-card description-card">
            <h3>Description</h3>
            <p>{{ displayDescription(match) }}</p>
          </mat-card>

          <aside class="side-stack">
            <mat-card class="detail-card">
              <h3>Tailoring recommendations</h3>
              <p>{{ recommendations || 'No recommendations are available for this job yet.' }}</p>
            </mat-card>

            <mat-card class="detail-card" *ngIf="skills(match).length">
              <h3>Missing skills</h3>
              <div class="skill-list">
                <span *ngFor="let skill of skills(match)">{{ skill }}</span>
              </div>
            </mat-card>
          </aside>
        </div>

        <div class="detail-actions">
          <a
            mat-flat-button
            color="primary"
            *ngIf="applyUrlFor(match)"
            [href]="applyUrlFor(match)"
            target="_blank"
            rel="noopener noreferrer">
            Apply on {{ match.source | titlecase }}
          </a>
          <button mat-stroked-button type="button" (click)="toggleBookmark()">
            {{ match.bookmarked ? 'Unsave job' : 'Save job' }}
          </button>
          <button mat-stroked-button color="warn" type="button" (click)="removeMatch()" [disabled]="deleting">
            Remove
          </button>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .state-panel {
      display: grid;
      gap: 1rem;
    }

    .detail-layout {
      display: grid;
      gap: 1.1rem;
    }

    .hero-card {
      align-items: center;
      background: #fff;
      border: 1px solid var(--border);
      border-radius: 8px;
      box-shadow: 0 10px 28px rgba(15, 23, 42, 0.06);
      display: flex;
      gap: 1rem;
      justify-content: space-between;
      padding: 1.25rem;
    }

    .hero-copy {
      min-width: 0;
    }

    .meta-row {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      margin-bottom: 0.65rem;
    }

    .source-pill {
      background: var(--accent-soft);
      border-radius: 999px;
      color: var(--accent-strong);
      font-size: 0.76rem;
      font-weight: 800;
      padding: 0.28rem 0.6rem;
      text-transform: uppercase;
    }

    .hero-card h2 {
      font-size: clamp(1.45rem, 2.2vw, 2rem);
      line-height: 1.18;
      margin: 0 0 0.4rem;
    }

    .score-card {
      align-items: center;
      background: linear-gradient(180deg, #f5fbfa 0%, #e8f5f4 100%);
      border: 1px solid color-mix(in srgb, var(--accent-strong) 24%, transparent);
      border-radius: 8px;
      color: var(--accent-strong);
      display: flex;
      flex: 0 0 156px;
      flex-direction: column;
      justify-content: center;
      min-height: 124px;
      padding: 0.9rem;
    }

    .score-ring {
      align-items: center;
      background:
        radial-gradient(circle at center, #fff 58%, transparent 59%),
        conic-gradient(var(--accent-strong) calc(var(--score) * 1%), #d7e7e6 0);
      border-radius: 50%;
      display: flex;
      height: 76px;
      justify-content: center;
      width: 76px;
    }

    .score-ring strong {
      font-size: 1.35rem;
      line-height: 1;
    }

    .score-card span {
      color: #0f5f5c;
      font-size: 0.8rem;
      font-weight: 800;
      margin-top: 0.55rem;
      text-transform: uppercase;
    }

    .detail-grid {
      align-items: start;
      display: grid;
      gap: 1rem;
      grid-template-columns: minmax(0, 1.35fr) minmax(320px, 0.65fr);
    }

    .side-stack {
      display: grid;
      gap: 1rem;
    }

    .detail-card {
      background: #fff;
      border: 1px solid var(--border);
      border-radius: 8px;
      box-shadow: 0 8px 22px rgba(15, 23, 42, 0.05);
      padding: 1.1rem;
    }

    .detail-card h3 {
      margin: 0 0 0.85rem;
    }

    .detail-card p {
      line-height: 1.65;
      margin: 0;
      white-space: pre-line;
    }

    .description-card p {
      max-height: 520px;
      overflow: auto;
      padding-right: 0.4rem;
    }

    .skill-list {
      display: flex;
      flex-wrap: wrap;
      gap: 0.55rem;
    }

    .skill-list span {
      background: #f8fafc;
      border: 1px solid var(--border);
      border-radius: 999px;
      color: var(--text);
      font-size: 0.9rem;
      padding: 0.35rem 0.65rem;
    }

    .detail-actions {
      align-items: center;
      background: #fff;
      border: 1px solid var(--border);
      border-radius: 8px;
      box-shadow: 0 8px 22px rgba(15, 23, 42, 0.05);
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
      padding: 1rem;
    }

    .detail-actions a,
    .detail-actions button {
      min-height: 40px;
      min-width: 126px;
    }

    @media (max-width: 760px) {
      .hero-card {
        align-items: stretch;
        flex-direction: column;
      }

      .detail-grid {
        grid-template-columns: 1fr;
      }

      .score-card {
        align-items: center;
        flex-basis: auto;
        min-height: auto;
        padding: 0.85rem;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class JobMatchDetailComponent implements OnInit {
  match: JobMatch | null = null;
  recommendations = '';
  loading = true;
  error = '';
  deleting = false;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly apiService: ApiService,
    private readonly changeDetectorRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    void this._initAsync();
  }

  private async _initAsync(): Promise<void> {
    const matchId = this.route.snapshot.paramMap.get('matchId');
    if (!matchId) {
      this.error = 'This job link is missing an id.';
      this.loading = false;
      this.changeDetectorRef.markForCheck();
      return;
    }

    try {
      this.match = await firstValueFrom(this.apiService.getJob(matchId));
      try {
        this.recommendations = (await firstValueFrom(this.apiService.getRecommendations(matchId))).recommendations || '';
      } catch {
        this.recommendations = this.match.recommendations || '';
      }
    } catch (err: any) {
      this.error = err?.error?.message || err?.message || 'The job may have been removed or expired.';
    } finally {
      this.loading = false;
      this.changeDetectorRef.markForCheck();
    }
  }

  async toggleBookmark(): Promise<void> {
    if (!this.match) {
      return;
    }
    const updated = await firstValueFrom(this.apiService.bookmarkJob(this.match.matchId, !this.match.bookmarked));
    this.match = updated;
    this.changeDetectorRef.markForCheck();
  }

  displayTitle(match: JobMatch | null): string {
    if (!match?.jobTitle) {
      return '';
    }
    return match.jobTitle
      .replace(/\s*@\s*(null|unknown)\b/gi, '')
      .replace(/\s*\((?:\s*null\s*,?\s*)+\)/gi, '')
      .replace(/\s*\(\s*,\s*\)/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  skills(match: JobMatch | null): string[] {
    return (match?.missingSkills || '')
      .split(',')
      .map((skill) => skill.trim())
      .filter(Boolean)
      .slice(0, 12);
  }

  displayDescription(match: JobMatch | null): string {
    const description = (match?.jobDescription || '').trim();
    if (!description) {
      return 'Open the original job post to review the full responsibilities, requirements, and application instructions.';
    }
    return description
      .replace(/^(linkedin|naukri)\.com\s+/i, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  applyUrlFor(match: JobMatch | null): string {
    if (!match) {
      return '';
    }
    if (this.isSafeExternalUrl(match.applyUrl)) {
      return match.applyUrl || '';
    }

    const query = encodeURIComponent(this.displayTitle(match) || match.jobTitle || '');
    if (match.source?.toLowerCase().includes('linkedin')) {
      return `https://www.linkedin.com/jobs/search/?keywords=${query}`;
    }
    if (match.source?.toLowerCase().includes('naukri')) {
      return `https://www.naukri.com/${query.replace(/%20/g, '-')}-jobs`;
    }
    return '';
  }

  private isSafeExternalUrl(value: string | undefined): boolean {
    if (!value) {
      return false;
    }
    try {
      const url = new URL(value);
      return url.protocol === 'https:' || url.protocol === 'http:';
    } catch {
      return false;
    }
  }

  async removeMatch(): Promise<void> {
    if (!this.match || !confirm(`Remove "${this.match.jobTitle}" from fetched jobs?`)) {
      return;
    }
    this.deleting = true;
    this.changeDetectorRef.markForCheck();
    try {
      await firstValueFrom(this.apiService.deleteJob(this.match.matchId));
      await this.router.navigate(['/jobs']);
    } catch (err: any) {
      this.error = err?.error?.message || err?.message || 'Unable to remove this job right now.';
      this.deleting = false;
      this.changeDetectorRef.markForCheck();
    }
  }
}
