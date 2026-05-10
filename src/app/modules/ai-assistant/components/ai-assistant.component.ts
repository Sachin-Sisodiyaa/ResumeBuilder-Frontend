import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { AiQuota, AiRequest, Resume } from '../../../core/models';
import { AiService } from '../../../core/services/ai.service';
import { AuthService } from '../../../core/services/auth.service';
import { ResumeService } from '../../../core/services/resume.service';

type AiAction = 'summary' | 'coverLetter' | 'skills' | 'translate';

@Component({
  selector: 'app-ai-assistant',
  standalone: false,
  template: `
    <section class="page-shell ai-workspace">
      <app-header
        eyebrow="AI assistant"
        title="Generate application-ready content"
        subtitle="Use the same AI service your backend exposes: summary, cover letter, skills, and translation with quota tracking.">
        <div class="header-actions">
          <span class="status up" *ngIf="quota">{{ quotaLabel }}</span>
          <span class="status warn" *ngIf="isPremiumActionBlocked">Premium tools locked</span>
        </div>
      </app-header>

      <div class="ai-layout">
        <mat-card class="panel prompt-panel">
          <div class="panel-title">
            <div>
              <h3>Prompt setup</h3>
              <p class="muted">Select a resume, describe the target role, then run a focused AI operation.</p>
            </div>
          </div>

          <form [formGroup]="form" (ngSubmit)="run('summary')" novalidate>
            <div class="form-grid">
              <mat-form-field appearance="outline">
                <mat-label>Resume</mat-label>
                <mat-select formControlName="resumeId">
                  <mat-option *ngFor="let resume of resumes" [value]="resume.resumeId">
                    {{ resume.title }} - {{ resume.targetJobTitle || 'No target role' }}
                  </mat-option>
                </mat-select>
                <mat-error *ngIf="form.controls.resumeId.hasError('required')">Choose a resume.</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Target job title</mat-label>
                <input matInput formControlName="jobTitle" autocomplete="off">
                <mat-error *ngIf="form.controls.jobTitle.hasError('required')">Job title is required.</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Years of experience</mat-label>
                <input matInput type="number" formControlName="yearsOfExperience">
                <mat-error *ngIf="form.controls.yearsOfExperience.hasError('min')">Use 0 or more.</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Language</mat-label>
                <mat-select formControlName="language">
                  <mat-option value="English">English</mat-option>
                  <mat-option value="Hindi">Hindi</mat-option>
                  <mat-option value="French">French</mat-option>
                  <mat-option value="German">German</mat-option>
                </mat-select>
              </mat-form-field>
            </div>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Instruction</mat-label>
              <textarea matInput rows="2" formControlName="prompt"></textarea>
              <mat-error *ngIf="form.controls.prompt.hasError('required')">Instruction is required.</mat-error>
              <mat-error *ngIf="form.controls.prompt.hasError('minlength')">Use at least 12 characters.</mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Resume section or job description</mat-label>
              <textarea matInput rows="3" formControlName="sectionContent"></textarea>
              <mat-error *ngIf="form.controls.sectionContent.hasError('required')">Content is required.</mat-error>
              <mat-error *ngIf="form.controls.sectionContent.hasError('minlength')">Use at least 20 characters.</mat-error>
            </mat-form-field>

            <div class="actions">
              <button mat-flat-button color="primary" type="submit" [disabled]="loading">
                <span class="button-badge">AI</span>
                Summary
              </button>
              <button mat-stroked-button type="button" (click)="run('skills')" [disabled]="loading">
                <span class="button-badge">SK</span>
                Skills
              </button>
              <button mat-stroked-button type="button" (click)="run('coverLetter')" [disabled]="loading || isPremiumActionBlocked">
                <span class="button-badge">CL</span>
                Cover letter
              </button>
              <button mat-stroked-button type="button" (click)="run('translate')" [disabled]="loading || isPremiumActionBlocked">
                <span class="button-badge">TR</span>
                Translate
              </button>
            </div>
          </form>
        </mat-card>

        <aside class="side-stack">
          <mat-card class="panel quota-panel">
            <h3>Usage</h3>
            <div class="metric-grid">
              <div>
                <span class="metric-label">Plan</span>
                <strong>{{ quota?.subscriptionPlan || currentPlan }}</strong>
              </div>
              <div>
                <span class="metric-label">AI used</span>
                <strong>{{ quota?.aiCallsUsed || 0 }}</strong>
              </div>
              <div>
                <span class="metric-label">AI remaining</span>
                <strong>{{ remainingAiLabel }}</strong>
              </div>
              <div>
                <span class="metric-label">ATS remaining</span>
                <strong>{{ remainingAtsLabel }}</strong>
              </div>
            </div>
          </mat-card>

          <mat-card class="panel history-panel">
            <h3>Recent AI requests</h3>
            <div class="empty" *ngIf="!history.length">No AI requests yet.</div>
            <div class="history-list" *ngIf="history.length">
              <div class="history-item" *ngFor="let item of history.slice(0, 3)">
                <strong>{{ item.requestType }}</strong>
                <span>{{ item.model || 'model pending' }}</span>
                <small>{{ item.createdAt || 'recent' }}</small>
              </div>
            </div>
          </mat-card>
        </aside>

        <mat-card class="panel result-panel" *ngIf="output || error || loading">
          <div class="panel-title">
            <div>
              <span class="section-kicker">AI Response</span>
              <h3>{{ lastActionLabel }}</h3>
            </div>
            <div class="header-actions">
              <span class="status warn" *ngIf="loading">Generating...</span>
              <button mat-icon-button *ngIf="output && !loading" (click)="copyToClipboard()" matTooltip="Copy to clipboard">
                <mat-icon>content_copy</mat-icon>
              </button>
            </div>
          </div>
          
          <mat-progress-bar *ngIf="loading" mode="indeterminate" class="output-loader"></mat-progress-bar>
          
          <div class="result-container" *ngIf="output || error">
            <p class="error-text" *ngIf="error">{{ error }}</p>
            <div class="output-content" *ngIf="output">
              {{ output }}
            </div>
          </div>
        </mat-card>
      </div>
    </section>
  `,
  styles: [`
    .header-actions {
      display: flex;
      gap: 0.5rem;
      align-items: center;
      flex-wrap: wrap;
    }

    .ai-layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 360px;
      gap: 1rem;
      align-items: start;
    }

    .result-panel {
      grid-column: 1 / -1;
    }

    .panel-title {
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      align-items: flex-start;
      margin-bottom: 1rem;
    }

    .panel-title h3,
    .quota-panel h3,
    .history-panel h3 {
      margin: 0 0 0.35rem;
    }

    .full-width {
      width: 100%;
    }

    .actions button {
      min-height: 48px;
    }

    .button-badge {
      align-items: center;
      background: var(--accent-soft);
      border-radius: 999px;
      color: var(--accent-strong);
      display: inline-flex;
      font-size: 0.76rem;
      font-weight: 800;
      height: 24px;
      justify-content: center;
      margin-right: 0.45rem;
      min-width: 24px;
      padding: 0 0.35rem;
    }

    .side-stack {
      display: grid;
      gap: 1rem;
    }

    .metric-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.75rem;
    }

    .metric-grid div {
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 0.85rem;
      background: var(--surface-soft);
    }

    .metric-label {
      display: block;
      color: var(--muted);
      font-size: 0.78rem;
      margin-bottom: 0.35rem;
    }

    .history-list {
      display: grid;
      gap: 0.65rem;
    }

    .history-item {
      display: grid;
      gap: 0.2rem;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 0.8rem;
      background: var(--surface-soft);
    }

    .history-item span,
    .history-item small {
      color: var(--muted);
    }

     .result-panel {
      position: relative;
      overflow: hidden;
    }

    .result-container {
      margin-top: 0.5rem;
      padding: 1.25rem;
      border: 1px solid var(--border);
      border-radius: 12px;
      background: linear-gradient(145deg, var(--surface-soft), var(--panel));
      min-height: 120px;
    }

    .output-content {
      white-space: pre-wrap;
      line-height: 1.8;
      font-size: 1.05rem;
      color: var(--foreground);
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
    }

    .output-loader {
      margin: 1rem 0;
      height: 2px;
    }

    .section-kicker {
      display: block;
      font-size: 0.68rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--accent);
      margin-bottom: 0.15rem;
    }

    .error-text {
      color: var(--danger);
      font-weight: 600;
    }

    @media (max-width: 1100px) {
      .ai-layout {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 640px) {
      .actions {
        display: grid;
        grid-template-columns: 1fr;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AiAssistantComponent implements OnInit {
  resumes: Resume[] = [];
  quota: AiQuota | null = null;
  history: AiRequest[] = [];
  output = '';
  error = '';
  loading = false;
  lastActionLabel = 'Generated text will appear here after the provider responds.';

  readonly form = this.formBuilder.group({
    resumeId: [null as number | null, Validators.required],
    jobTitle: ['Software Engineer', Validators.required],
    yearsOfExperience: [3, [Validators.required, Validators.min(0)]],
    language: ['English', Validators.required],
    prompt: ['Write a sharp professional summary for a modern frontend engineer.', [Validators.required, Validators.minLength(12)]],
    sectionContent: ['Built responsive Angular applications, integrated REST APIs, improved UI performance, and collaborated with backend teams.', [Validators.required, Validators.minLength(20)]]
  });

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly aiService: AiService,
    private readonly authService: AuthService,
    private readonly resumeService: ResumeService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  get currentPlan(): string {
    return this.authService.getCurrentUser()?.subscriptionPlan || 'FREE';
  }

  get isPremiumActionBlocked(): boolean {
    return this.currentPlan.toUpperCase() === 'FREE';
  }

  get quotaLabel(): string {
    return this.currentPlan.toUpperCase() === 'PREMIUM'
      ? 'Unlimited Premium AI'
      : `${this.remainingAiLabel} AI calls left`;
  }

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
    await this.loadWorkspace();
  }

  async run(action: AiAction): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.error = '';
    this.output = '';
    this.lastActionLabel = this.actionLabel(action);
    this.cdr.markForCheck();

    try {
      const payload = this.form.getRawValue();
      if (action === 'summary') {
        this.output = await this.aiService.generateSummary(payload as Record<string, unknown>);
      } else if (action === 'coverLetter') {
        this.output = await this.aiService.generateCoverLetter(payload as Record<string, unknown>);
      } else if (action === 'skills') {
        this.output = (await this.aiService.suggestSkills(payload as Record<string, unknown>)).join('\n');
      } else {
        this.output = await this.aiService.translateResume(payload as Record<string, unknown>);
      }
      await this.refreshAiState();
    } catch (err: unknown) {
      this.error = this.aiService.friendlyErrorMessage(err);
    } finally {
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  private async loadWorkspace(): Promise<void> {
    this.resumes = await this.resumeService.loadResumes();
    const firstResume = this.resumes[0];
    if (firstResume) {
      this.form.patchValue({
        resumeId: firstResume.resumeId,
        jobTitle: firstResume.targetJobTitle || 'Software Engineer'
      });
    }
    await this.refreshAiState();
    this.cdr.markForCheck();
  }

  private async refreshAiState(): Promise<void> {
    this.quota = await this.aiService.getQuota();
    this.history = await this.aiService.getHistory();
  }

  private formatQuota(value: number | undefined): string {
    if (value === undefined || value === null) {
      return '0';
    }
    return value > 1000000 ? 'Unlimited' : String(value);
  }

  private actionLabel(action: AiAction): string {
    const labels: Record<AiAction, string> = {
      summary: 'Professional summary',
      coverLetter: 'Tailored cover letter',
      skills: 'Skill suggestions',
      translate: 'Resume translation'
    };
    return labels[action];
  }

  async copyToClipboard(): Promise<void> {
    if (!this.output) return;
    try {
      await navigator.clipboard.writeText(this.output);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  }
}
