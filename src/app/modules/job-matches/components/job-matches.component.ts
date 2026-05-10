import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { JobMatch } from '../../../core/models';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-job-matches',
  standalone: false,
  template: `
    <section class="page-shell">
      <app-header
        eyebrow="Job matches"
        title="Search and analyze matches"
        subtitle="Fetch jobs, run a manual fit check, and review tailoring recommendations.">
      </app-header>

      <mat-card class="panel" *ngIf="!canUseJobMatches">
        <h3>Premium required</h3>
        <p class="muted">Upgrade to Premium to fetch jobs and analyze resume fit.</p>
      </mat-card>

      <mat-card class="panel search-panel" *ngIf="canUseJobMatches">
        <h3>Search job boards</h3>
        <form [formGroup]="form" class="form-grid">
          <mat-form-field appearance="outline">
            <mat-label>Job title</mat-label>
            <input matInput formControlName="jobTitle">
            <mat-error *ngIf="form.controls.jobTitle.hasError('required')">Job title is required.</mat-error>
            <mat-error *ngIf="form.controls.jobTitle.hasError('minlength')">Use at least 3 characters.</mat-error>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Location</mat-label>
            <input matInput formControlName="location">
          </mat-form-field>
        </form>
        <div class="search-upload-grid">
          <div class="upload-control">
            <span class="upload-label">Resume file*</span>
            <div class="upload-row">
              <button mat-stroked-button type="button" (click)="resumeFileInput.click()">
                Upload resume
              </button>
              <span class="selected-file">{{ uploadedResumeFileName || 'No resume uploaded' }}</span>
            </div>
            <input
              #resumeFileInput
              type="file"
              accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown"
              (change)="selectResumeFile($event)">
            <p class="upload-help">Upload PDF, DOCX, TXT, or MD. Max 8 MB.</p>
          </div>
        </div>
        <div class="actions">
          <button mat-flat-button color="primary" type="button" (click)="fetch('linkedin')" [disabled]="loading">
            Fetch LinkedIn
          </button>
          <button mat-stroked-button type="button" (click)="fetch('naukri')" [disabled]="loading">
            Fetch Naukri
          </button>
        </div>
        <mat-progress-bar *ngIf="loading" mode="indeterminate"></mat-progress-bar>
      </mat-card>

      <mat-card class="panel analysis-panel" *ngIf="canUseJobMatches">
        <h3>Analyze a pasted job</h3>
        <form [formGroup]="analysisForm" class="form-grid analysis-grid">
          <mat-form-field appearance="outline">
            <mat-label>Resume text</mat-label>
            <textarea matInput rows="7" formControlName="resumeText"></textarea>
            <mat-error *ngIf="analysisForm.controls.resumeText.hasError('required')">Resume text is required.</mat-error>
          </mat-form-field>
          <div>
            <mat-form-field appearance="outline">
              <mat-label>Job title</mat-label>
              <input matInput formControlName="jobTitle">
              <mat-error *ngIf="analysisForm.controls.jobTitle.hasError('required')">Job title is required.</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Job description</mat-label>
              <textarea matInput rows="4" formControlName="jobDescription"></textarea>
              <mat-error *ngIf="analysisForm.controls.jobDescription.hasError('required')">Job description is required.</mat-error>
            </mat-form-field>
          </div>
        </form>
        <div class="actions">
          <button mat-flat-button color="primary" type="button" (click)="analyze()" [disabled]="loading">
            Analyze fit
          </button>
        </div>
      </mat-card>

      <p class="muted status-line" *ngIf="statusMessage">{{ statusMessage }}</p>

      <div class="jobs-toolbar" *ngIf="canUseJobMatches && matches.length">
        <div>
          <h3>Fetched jobs</h3>
          <p class="muted">Unsaved fetched jobs are automatically removed after 5 days.</p>
        </div>
        <span class="result-count">{{ matches.length }} results</span>
      </div>

      <div class="jobs-list" *ngIf="canUseJobMatches">
        <mat-card class="job-card" *ngFor="let match of matches">
          <div class="job-score">
            <strong>{{ match.matchScore }}%</strong>
            <span>match</span>
          </div>
          <div class="job-main">
            <div class="match-heading">
              <div>
                <h3>{{ displayTitle(match) }}</h3>
                <p class="muted">{{ match.source }} - {{ match.matchedAt | date:'mediumDate' }}</p>
              </div>
              <span class="saved-pill" *ngIf="match.bookmarked">Saved</span>
            </div>
            <p class="description" *ngIf="displayDescription(match)">{{ displayDescription(match) }}</p>
            <p *ngIf="match.missingSkills" class="muted">Missing: {{ match.missingSkills }}</p>
            <div class="job-actions">
              <a mat-flat-button color="primary" [routerLink]="[match.matchId]">
                Details
              </a>
              <a
                mat-stroked-button
                *ngIf="applyUrlFor(match)"
                [href]="applyUrlFor(match)"
                target="_blank"
                rel="noopener noreferrer">
                Apply
              </a>
              <button mat-stroked-button type="button" (click)="toggleBookmark(match)">
                {{ match.bookmarked ? 'Unsave' : 'Save' }}
              </button>
              <button mat-stroked-button color="warn" type="button" (click)="removeMatch(match)" [disabled]="deletingMatchId === match.matchId">
                Remove
              </button>
            </div>
          </div>
        </mat-card>
      </div>
    </section>
  `,
  styles: [`
    .analysis-grid {
      align-items: start;
    }

    .search-panel {
      margin-bottom: 1.25rem;
    }

    .analysis-panel {
      margin-top: 0.25rem;
    }

    .search-upload-grid {
      display: grid;
      gap: 1rem;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      margin-top: 0.75rem;
    }

    .upload-control {
      display: grid;
      gap: 0.45rem;
      margin-top: 0.75rem;
    }

    .upload-control input[type='file'] {
      display: none;
    }

    .upload-label {
      color: var(--muted);
      font-size: 0.82rem;
      font-weight: 700;
    }

    .upload-row {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    .selected-file,
    .upload-help {
      color: var(--muted);
      font-size: 0.9rem;
    }

    .upload-help {
      margin: 0;
    }

    .jobs-toolbar {
      align-items: center;
      display: flex;
      gap: 1rem;
      justify-content: space-between;
      margin-top: 1rem;
    }

    .jobs-toolbar h3,
    .match-heading {
      margin: 0;
    }

    .result-count,
    .saved-pill {
      border-radius: 999px;
      font-size: 0.82rem;
      font-weight: 800;
      padding: 0.35rem 0.65rem;
      white-space: nowrap;
    }

    .result-count {
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--muted);
    }

    .saved-pill {
      background: var(--accent-soft);
      color: var(--accent-strong);
    }

    .jobs-list {
      display: grid;
      gap: 0.85rem;
      margin-top: 0.75rem;
    }

    .job-card {
      align-items: stretch;
      border: 1px solid var(--border);
      box-shadow: 0 8px 22px rgba(15, 23, 42, 0.05);
      display: grid;
      gap: 1rem;
      grid-template-columns: 92px minmax(0, 1fr);
      padding: 1rem;
    }

    .job-score {
      align-items: center;
      background: linear-gradient(180deg, var(--accent-soft), #fff);
      border: 1px solid color-mix(in srgb, var(--accent-strong) 18%, transparent);
      border-radius: 8px;
      color: var(--accent-strong);
      display: flex;
      flex-direction: column;
      justify-content: center;
      min-height: 92px;
    }

    .job-score strong {
      font-size: 1.45rem;
      line-height: 1;
    }

    .job-score span {
      font-size: 0.78rem;
      font-weight: 800;
      margin-top: 0.25rem;
      text-transform: uppercase;
    }

    .job-main {
      min-width: 0;
    }

    .match-heading {
      display: flex;
      justify-content: space-between;
      gap: 0.75rem;
      align-items: flex-start;
    }

    .match-heading h3 {
      margin: 0 0 0.25rem;
    }

    .description {
      color: var(--text);
      display: -webkit-box;
      line-height: 1.55;
      margin: 0.75rem 0;
      overflow: hidden;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
    }

    .job-actions {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 0.6rem;
      margin-top: 0.9rem;
    }

    .job-actions a,
    .job-actions button {
      min-height: 38px;
    }

    .status-line {
      margin: 1rem 0 0;
    }

    mat-progress-bar {
      margin-top: 1rem;
    }

    @media (max-width: 760px) {
      .search-upload-grid {
        grid-template-columns: 1fr;
      }

      .jobs-toolbar {
        align-items: flex-start;
        flex-direction: column;
      }

      .job-card {
        grid-template-columns: 1fr;
      }

      .job-score {
        align-items: flex-start;
        min-height: auto;
        padding: 0.8rem;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class JobMatchesComponent implements OnInit {
  matches: JobMatch[] = [];
  loading = false;
  statusMessage = '';
  deletingMatchId = '';
  uploadedResumeFileName = '';
  private uploadedResumeFile?: File;

  readonly form = this.formBuilder.group({
    jobTitle: ['', [Validators.required, Validators.minLength(3)]],
    location: ['Remote']
  });

  readonly analysisForm = this.formBuilder.group({
    resumeText: ['', Validators.required],
    jobTitle: ['', Validators.required],
    jobDescription: ['', Validators.required]
  });

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly apiService: ApiService,
    private readonly authService: AuthService,
    private readonly changeDetectorRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    void this._initAsync();
  }

  private async _initAsync(): Promise<void> {
    if (!this.canUseJobMatches) {
      return;
    }
    const userId = this.authService.getCurrentUser()?.userId;
    if (userId) {
      try {
        this.matches = await firstValueFrom(this.apiService.listJobs({ userId }));
      } catch {
        this.matches = [];
        this.statusMessage = 'Job matches will load after the backend gateway is available.';
      }
      this.changeDetectorRef.markForCheck();
    }
  }

  async selectResumeFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    const fileName = file.name.toLowerCase();
    if (!this.isAllowedResumeFile(file)) {
      this.statusMessage = 'Please upload a PDF, DOCX, TXT, or MD resume file.';
      input.value = '';
      this.changeDetectorRef.markForCheck();
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      this.statusMessage = 'Resume file must be 8 MB or smaller.';
      input.value = '';
      this.changeDetectorRef.markForCheck();
      return;
    }

    this.uploadedResumeFile = file;
    this.uploadedResumeFileName = file.name;
    this.analysisForm.patchValue({ resumeText: '' });

    if (fileName.endsWith('.txt') || fileName.endsWith('.md') || file.type.startsWith('text/')) {
      const text = (await file.text()).trim();
      if (text) {
        this.analysisForm.patchValue({ resumeText: text });
      }
    }

    this.statusMessage = 'Resume uploaded. Enter job title and location, then fetch jobs.';
    this.changeDetectorRef.markForCheck();
  }

  async fetch(source: 'linkedin' | 'naukri'): Promise<void> {
    if (!this.canUseJobMatches) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (!this.uploadedResumeFile) {
      this.statusMessage = 'Upload a PDF, DOCX, TXT, or MD resume before fetching jobs.';
      this.changeDetectorRef.markForCheck();
      return;
    }
    const user = this.authService.getCurrentUser();
    if (!user) {
      return;
    }

    this.loading = true;
    this.statusMessage = '';
    this.changeDetectorRef.markForCheck();
    const payload = {
      userId: user.userId,
      jobTitle: String(this.form.getRawValue().jobTitle || ''),
      location: String(this.form.getRawValue().location || ''),
      recipientEmail: user.email
    };

    try {
      this.matches =
        source === 'linkedin'
          ? await firstValueFrom(this.apiService.fetchLinkedInWithResume(this.uploadedResumeFile, payload))
          : await firstValueFrom(this.apiService.fetchNaukriWithResume(this.uploadedResumeFile, payload));
      this.statusMessage = `${this.matches.length} matches loaded. A notification was created for the best result.`;
    } catch (err: any) {
      this.statusMessage = err?.error?.message || err?.message || 'Unable to fetch jobs right now.';
      this.matches = [];
    } finally {
      this.loading = false;
      this.changeDetectorRef.markForCheck();
    }
  }

  async analyze(): Promise<void> {
    if (!this.canUseJobMatches) {
      return;
    }
    if (this.analysisForm.invalid) {
      this.analysisForm.markAllAsTouched();
      return;
    }
    const user = this.authService.getCurrentUser();
    if (!user) {
      return;
    }

    this.loading = true;
    this.statusMessage = '';
    this.changeDetectorRef.markForCheck();
    const payload = {
      userId: user.userId,
      resumeId: null,
      resumeText: String(this.analysisForm.getRawValue().resumeText || ''),
      jobTitle: String(this.analysisForm.getRawValue().jobTitle || ''),
      jobDescription: String(this.analysisForm.getRawValue().jobDescription || ''),
      source: 'MANUAL',
      recipientEmail: user.email
    };

    try {
      const match = await firstValueFrom(this.apiService.analyzeJobFit(payload));
      this.matches = [match, ...this.matches.filter((item) => item.matchId !== match.matchId)];
      this.statusMessage = `Manual analysis complete: ${match.matchScore}% match.`;
      this.analysisForm.patchValue({ jobTitle: '', jobDescription: '' });
    } catch (err: any) {
      this.statusMessage = err?.error?.message || err?.message || 'Unable to analyze this job right now.';
    } finally {
      this.loading = false;
      this.changeDetectorRef.markForCheck();
    }
  }

  async toggleBookmark(match: JobMatch): Promise<void> {
    const updated = await firstValueFrom(this.apiService.bookmarkJob(match.matchId, !match.bookmarked));
    if (!updated) {
      return;
    }
    this.matches = this.matches.map((item) => (item.matchId === updated.matchId ? updated : item));
    this.changeDetectorRef.markForCheck();
  }

  async removeMatch(match: JobMatch): Promise<void> {
    if (!confirm(`Remove "${match.jobTitle}" from fetched jobs?`)) {
      return;
    }

    this.deletingMatchId = match.matchId;
    this.statusMessage = '';
    this.changeDetectorRef.markForCheck();
    try {
      await firstValueFrom(this.apiService.deleteJob(match.matchId));
      this.matches = this.matches.filter((item) => item.matchId !== match.matchId);
      this.statusMessage = 'Job removed.';
    } catch (err: any) {
      this.statusMessage = err?.error?.message || err?.message || 'Unable to remove this job right now.';
    } finally {
      this.deletingMatchId = '';
      this.changeDetectorRef.markForCheck();
    }
  }

  displayTitle(match: JobMatch): string {
    return (match.jobTitle || '')
      .replace(/\s*@\s*(null|unknown)\b/gi, '')
      .replace(/\s*\((?:\s*null\s*,?\s*)+\)/gi, '')
      .replace(/\s*\(\s*,\s*\)/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  get canUseJobMatches(): boolean {
    return this.authService.isPremium() || this.authService.isAdmin();
  }

  displayDescription(match: JobMatch): string {
    const description = (match.jobDescription || '').trim();
    if (!description) {
      return 'Open the original job post to review the full responsibilities, requirements, and application instructions.';
    }
    return description
      .replace(/^(linkedin|naukri)\.com\s+/i, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  applyUrlFor(match: JobMatch): string {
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

  private isAllowedResumeFile(file: File): boolean {
    const fileName = file.name.toLowerCase();
    return fileName.endsWith('.pdf')
      || fileName.endsWith('.docx')
      || fileName.endsWith('.txt')
      || fileName.endsWith('.md')
      || file.type === 'application/pdf'
      || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      || file.type.startsWith('text/');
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
}
