import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, firstValueFrom, of } from 'rxjs';
import { isResumePublished, Resume, ResumeTemplate } from '../../../core/models';
import { ApiService } from '../../../core/services/api.service';
import { ResumeService } from '../../../core/services/resume.service';

@Component({
  selector: 'app-resume-list',
  standalone: false,
  template: `
    <section class="page-shell">
      <app-header
        eyebrow="Resumes"
        title="Create and manage resumes"
        subtitle="Start from a template, generate starter sections, then continue in the builder with preview, ATS checks, and export tools.">
      </app-header>

      <mat-card class="panel create-panel resume-launch">
        <div class="launch-copy">
          <span class="section-kicker">Quick start</span>
          <h3>Build a resume draft</h3>
          <p class="muted">
            Pick a role and layout. ResumeAI creates editable sections immediately, so the builder opens with real content instead of a blank page.
          </p>
          <div class="launch-steps">
            <span>1. Choose template</span>
            <span>2. Add role</span>
            <span>3. Edit in builder</span>
          </div>
          <a mat-stroked-button routerLink="/templates">Browse templates</a>
        </div>

        <form [formGroup]="createForm" (ngSubmit)="createResume()" novalidate class="start-form">
          <div class="form-grid compact-form">
            <mat-form-field appearance="outline">
              <mat-label>Target job title</mat-label>
              <input matInput formControlName="targetJobTitle" autocomplete="off">
              <mat-error *ngIf="createForm.controls.targetJobTitle.hasError('required')">Target role is required.</mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Resume title</mat-label>
              <input matInput formControlName="title" autocomplete="off">
              <mat-error *ngIf="createForm.controls.title.hasError('required')">Title is required.</mat-error>
              <mat-error *ngIf="createForm.controls.title.hasError('minlength')">Use at least 3 characters.</mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Template</mat-label>
              <mat-select formControlName="templateId">
                <mat-option [value]="null">Simple starter</mat-option>
                <mat-option *ngFor="let template of templates" [value]="template.templateId">
                  {{ template.name }} - {{ template.premium ? 'Premium' : 'Free' }}
                </mat-option>
              </mat-select>
              <mat-hint *ngIf="!templates.length">Templates are optional. You can choose one later.</mat-hint>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Language</mat-label>
              <mat-select formControlName="language">
                <mat-option value="en">English</mat-option>
                <mat-option value="hi">Hindi</mat-option>
                <mat-option value="fr">French</mat-option>
              </mat-select>
            </mat-form-field>
          </div>

          <div class="import-upload-control">
            <span class="upload-label">Import existing resume</span>
            <div class="upload-row">
              <button mat-stroked-button type="button" (click)="resumeImportInput.click()" [disabled]="loading || importLoading">
                Upload resume
              </button>
              <span class="selected-file">{{ uploadedResumeFileName || 'No file selected' }}</span>
            </div>
            <input
              #resumeImportInput
              type="file"
              accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown"
              (change)="selectImportResumeFile($event)">
            <p class="upload-help">PDF, DOCX, TXT, or MD. Max 8 MB.</p>
          </div>

          <p class="status-note" *ngIf="importMessage">{{ importMessage }}</p>

          <div class="actions">
            <button mat-flat-button color="primary" class="primary-create" type="submit" [disabled]="loading || createForm.invalid">
              {{ loading ? 'Creating...' : 'Create resume' }}
            </button>
            <button mat-stroked-button type="button" (click)="createFromUpload()"
              [disabled]="loading || importLoading || createForm.invalid || !hasUploadedResumeFile">
              {{ importLoading ? 'Importing...' : 'Upload and edit resume' }}
            </button>
            <span class="muted create-hint">Create starter sections automatically, or import from your uploaded resume.</span>
          </div>
        </form>
      </mat-card>

      <mat-card class="panel empty" *ngIf="!resumes.length">
        No resumes yet. Create your first resume above to open the builder.
      </mat-card>

      <mat-card class="panel empty warn-note" *ngIf="templateWarning">
        {{ templateWarning }}
      </mat-card>

      <div class="library-heading" *ngIf="resumes.length">
        <div>
          <span class="section-kicker">Library</span>
          <h3>Your resumes</h3>
        </div>
        <span class="count-pill">{{ resumes.length }} total</span>
      </div>

      <div class="resume-grid" *ngIf="resumes.length">
        <mat-card class="panel resume-card" *ngFor="let resume of resumes">
          <div class="resume-card-top">
            <div>
              <span class="section-kicker">{{ resume.status || 'Draft' }}</span>
              <h3>{{ resume.title }}</h3>
              <p class="muted">{{ resume.targetJobTitle || 'No target job title yet' }}</p>
            </div>
            <span class="score-pill">ATS {{ resume.atsScore || 0 }}</span>
          </div>
          <div class="chip-row">
            <mat-chip-set>
              <mat-chip>{{ resume.viewCount }} views</mat-chip>
              <mat-chip>{{ isPublished(resume) ? 'Published' : 'Private' }}</mat-chip>
            </mat-chip-set>
          </div>
          <div class="actions card-actions">
            <a mat-flat-button color="primary" [routerLink]="['/builder', resume.resumeId]">Continue</a>
            <a mat-stroked-button [routerLink]="[resume.resumeId]">Details</a>
            <button mat-stroked-button type="button" (click)="duplicate(resume)">Duplicate</button>
            <button mat-stroked-button type="button" (click)="export(resume, 'pdf')">Export PDF</button>
            <button mat-button color="warn" type="button" (click)="delete(resume)">Delete</button>
          </div>
        </mat-card>
      </div>
    </section>
  `,
  styles: [`
    .resume-launch {
      align-items: stretch;
      display: grid;
      gap: 1.25rem;
      grid-template-columns: minmax(280px, 0.75fr) minmax(420px, 1.25fr);
      margin-bottom: 1rem;
    }

    .launch-copy {
      background: color-mix(in srgb, var(--accent) 8%, var(--panel));
      border: 1px solid color-mix(in srgb, var(--accent) 18%, var(--border));
      border-radius: 8px;
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
      padding: 1.25rem;
    }

    .launch-copy h3,
    .library-heading h3 {
      margin: 0;
    }

    .launch-copy p {
      margin: 0;
    }

    .launch-steps {
      display: grid;
      gap: 0.55rem;
      margin: 0.25rem 0;
    }

    .launch-steps span {
      background: color-mix(in srgb, var(--panel) 76%, transparent);
      border: 1px solid var(--border);
      border-radius: 8px;
      color: var(--text);
      font-weight: 700;
      padding: 0.65rem 0.75rem;
    }

    .start-form {
      align-content: space-between;
      display: grid;
      gap: 1rem;
      min-width: 0;
    }

    .compact-form {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .primary-create {
      min-width: 180px;
    }

    .import-upload-control {
      border: 1px solid var(--border);
      border-radius: 8px;
      display: grid;
      gap: 0.45rem;
      padding: 0.85rem 0.9rem;
    }

    .import-upload-control input[type='file'] {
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
      gap: 0.7rem;
    }

    .selected-file,
    .upload-help,
    .status-note {
      color: var(--muted);
      font-size: 0.9rem;
    }

    .upload-help,
    .status-note {
      margin: 0;
    }

    .create-hint {
      align-self: center;
    }

    .library-heading {
      align-items: center;
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      margin: 1.35rem 0 0.75rem;
    }

    .section-kicker {
      color: var(--accent-strong);
      display: inline-block;
      font-size: 0.75rem;
      font-weight: 900;
      letter-spacing: 0.09em;
      margin-bottom: 0.35rem;
      text-transform: uppercase;
    }

    .count-pill,
    .score-pill {
      background: var(--accent-soft);
      border: 1px solid color-mix(in srgb, var(--accent) 28%, var(--border));
      border-radius: 999px;
      color: var(--accent-strong);
      font-weight: 800;
      padding: 0.35rem 0.65rem;
      white-space: nowrap;
    }

    .resume-grid {
      display: grid;
      gap: 1rem;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    }

    .resume-card {
      display: grid;
      gap: 1rem;
      align-content: space-between;
    }

    .resume-card h3 {
      margin-bottom: 0.25rem;
    }

    .resume-card-top {
      align-items: flex-start;
      display: flex;
      justify-content: space-between;
      gap: 1rem;
    }

    .card-actions {
      border-top: 1px solid var(--border);
      padding-top: 0.9rem;
    }

    .card-actions a,
    .card-actions button {
      min-height: 40px;
    }

    .warn-note {
      border-color: color-mix(in srgb, var(--warn) 55%, var(--border));
      color: var(--text);
      margin-top: 1rem;
    }

    @media (max-width: 1040px) {
      .resume-launch {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 720px) {
      .compact-form {
        grid-template-columns: 1fr;
      }

      .library-heading,
      .resume-card-top {
        align-items: flex-start;
        flex-direction: column;
      }
    }

    @media (max-width: 560px) {
      .resume-grid {
        grid-template-columns: 1fr;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ResumeListComponent implements OnInit {
  resumes: Resume[] = [];
  templates: ResumeTemplate[] = [];
  loading = false;
  importLoading = false;
  templateWarning = '';
  importMessage = '';
  uploadedResumeFileName = '';
  private uploadedResumeFile?: File;

  readonly createForm = this.formBuilder.group({
    title: ['New Resume', [Validators.required, Validators.minLength(3)]],
    targetJobTitle: ['Software Engineer', Validators.required],
    templateId: [null as number | null],
    language: ['en', Validators.required]
  });

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly resumeService: ResumeService,
    private readonly apiService: ApiService,
    private readonly router: Router,
    private readonly cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    void this._initAsync();
  }

  private async _initAsync(): Promise<void> {
    this.templates = await firstValueFrom(
      this.apiService.listTemplates({ activeOnly: true }).pipe(
        catchError(() => {
          this.templateWarning = 'Template service is not available right now, but you can still create a resume without a template.';
          return of([]);
        })
      )
    );
    if (this.templates.length) {
      this.createForm.patchValue({ templateId: this.templates[0].templateId });
    }
    this.resumes = await this.resumeService.loadResumes();
    this.cdr.markForCheck();
  }

  async createResume(): Promise<void> {
    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      return;
    }
    this.loading = true;
    this.cdr.markForCheck();
    try {
      const value = this.createForm.getRawValue();
      const resume = await this.resumeService.createResumeWithStarterSections({
        title: value.title,
        targetJobTitle: value.targetJobTitle,
        templateId: value.templateId || null,
        language: value.language
      });
      await this.router.navigate(['/builder', resume.resumeId]);
    } finally {
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  async selectImportResumeFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    if (!this.isAllowedResumeFile(file)) {
      this.importMessage = 'Please upload a PDF, DOCX, TXT, or MD file.';
      this.uploadedResumeFile = undefined;
      this.uploadedResumeFileName = '';
      input.value = '';
      this.cdr.markForCheck();
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      this.importMessage = 'File size must be 8 MB or smaller.';
      this.uploadedResumeFile = undefined;
      this.uploadedResumeFileName = '';
      input.value = '';
      this.cdr.markForCheck();
      return;
    }
    this.uploadedResumeFile = file;
    this.uploadedResumeFileName = file.name;
    this.importMessage = 'Uploading and preparing your resume...';
    this.cdr.markForCheck();

    if (!this.createForm.invalid && !this.loading && !this.importLoading) {
      await this.createFromUpload();
      return;
    }

    this.importMessage = 'File ready. Complete required fields, then click "Upload and edit resume".';
    this.cdr.markForCheck();
  }

  async createFromUpload(): Promise<void> {
    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      return;
    }
    if (!this.uploadedResumeFile) {
      this.importMessage = 'Select a resume file first.';
      this.cdr.markForCheck();
      return;
    }

    this.importLoading = true;
    this.importMessage = '';
    this.cdr.markForCheck();

    try {
      const value = this.createForm.getRawValue();
      const resume = await this.resumeService.createResumeFromUpload({
        title: value.title,
        targetJobTitle: value.targetJobTitle,
        templateId: value.templateId || null,
        language: value.language
      }, this.uploadedResumeFile);

      this.uploadedResumeFile = undefined;
      this.uploadedResumeFileName = '';
      this.importMessage = 'Resume imported successfully.';
      await this.router.navigate(['/builder', resume.resumeId]);
    } catch (err: any) {
      const status = Number(err?.status || 0);
      if (status === 405 || status === 503) {
        this.importMessage = 'Resume import service is unavailable. Please restart gateway and resume-service, then try again.';
      } else {
        this.importMessage = err?.error?.message || err?.message || 'Unable to import this resume right now.';
      }
    } finally {
      this.importLoading = false;
      this.cdr.markForCheck();
    }
  }

  async duplicate(resume: Resume): Promise<void> {
    await this.resumeService.duplicateResume(resume.resumeId);
    this.resumes = await this.resumeService.loadResumes();
  }

  async export(resume: Resume, format: 'pdf' | 'docx' | 'json'): Promise<void> {
    await this.resumeService.exportTo(format, resume.resumeId);
  }

  async delete(resume: Resume): Promise<void> {
    if (!confirm(`Delete "${resume.title}"?`)) {
      return;
    }
    await this.resumeService.deleteResume(resume.resumeId);
    this.resumes = await this.resumeService.loadResumes();
    this.cdr.markForCheck();
  }

  isPublished(resume: Resume): boolean {
    return isResumePublished(resume);
  }

  get hasUploadedResumeFile(): boolean {
    return Boolean(this.uploadedResumeFile);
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
}
