import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { isResumePublished, Resume } from '../../../core/models';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { ResumeService } from '../../../core/services/resume.service';

@Component({
  selector: 'app-gallery',
  standalone: false,
  template: `
    <section class="page-shell gallery-shell">
      <app-header
        eyebrow="Public"
        title="Shared resume gallery"
        subtitle="Published resumes from the workspace appear here for public review and sharing.">
      </app-header>

      <div class="gallery-toolbar">
        <div>
          <strong>{{ resumes.length }}</strong>
          <span>published resume{{ resumes.length === 1 ? '' : 's' }}</span>
        </div>
        <button mat-stroked-button type="button" (click)="loadGallery()">Refresh</button>
      </div>

      <mat-card class="panel public-detail" *ngIf="selectedResume">
        <button mat-button type="button" class="back-link" (click)="clearSelectedResume()">Back to gallery</button>
        <div class="detail-layout">
          <div class="resume-sheet large">
            <div class="sheet-head">
              <span></span>
              <span></span>
            </div>
            <div class="sheet-line wide"></div>
            <div class="sheet-line"></div>
            <div class="sheet-block"></div>
            <div class="sheet-line wide"></div>
            <div class="sheet-line short"></div>
          </div>
          <div>
            <span class="status-pill">Published</span>
            <h2>{{ selectedResume.title }}</h2>
            <p class="muted">{{ selectedResume.targetJobTitle || 'General professional resume' }}</p>
            <div class="meta-grid">
              <div>
                <span>ATS score</span>
                <strong>{{ selectedResume.atsScore || 0 }}</strong>
              </div>
              <div>
                <span>Views</span>
                <strong>{{ selectedResume.viewCount || 0 }}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{{ selectedResume.status || 'Published' }}</strong>
              </div>
            </div>
            <div class="actions">
              <button mat-flat-button color="primary" type="button" (click)="copyPublicLink(selectedResume)">Copy public link</button>
              <button
                mat-stroked-button
                type="button"
                [disabled]="creatingFromResumeId === selectedResume.resumeId"
                (click)="startFromPublishedResume(selectedResume)">
                {{ galleryActionLabel(selectedResume) }}
              </button>
            </div>
          </div>
        </div>
      </mat-card>

      <mat-card class="panel gallery-state" *ngIf="loading">
        <app-loading-spinner label="Loading published resumes"></app-loading-spinner>
      </mat-card>

      <mat-card class="panel gallery-state error-state" *ngIf="!loading && galleryError">
        <h3>Published resumes could not be loaded</h3>
        <p class="muted">{{ galleryError }}</p>
        <button mat-flat-button color="primary" type="button" (click)="loadGallery()">Try again</button>
      </mat-card>

      <mat-card class="panel detail-note error-state" *ngIf="!loading && !galleryError && detailError">
        <div>
          <h3>Resume preview is not available</h3>
          <p class="muted">{{ detailError }}</p>
        </div>
        <button mat-stroked-button type="button" (click)="clearSelectedResume()">Back to gallery</button>
      </mat-card>

      <mat-card class="panel gallery-state" *ngIf="!loading && !galleryError && !resumes.length">
        <h3>No published resumes yet</h3>
        <p class="muted">When a resume is published from My resumes or Resume detail, it will appear in this gallery.</p>
        <a mat-flat-button color="primary" routerLink="/resumes">Go to My resumes</a>
      </mat-card>

      <div class="gallery-grid" *ngIf="!loading && !galleryError && resumes.length">
        <article class="resume-card" *ngFor="let resume of resumes">
          <div class="resume-sheet">
            <div class="sheet-head">
              <span></span>
              <span></span>
            </div>
            <div class="sheet-line wide"></div>
            <div class="sheet-line"></div>
            <div class="sheet-block"></div>
            <div class="sheet-line wide"></div>
            <div class="sheet-line short"></div>
          </div>

          <div class="card-body">
            <div class="card-topline">
              <span class="status-pill">Published</span>
              <span>{{ resume.viewCount || 0 }} views</span>
            </div>
            <h3>{{ resume.title }}</h3>
            <p>{{ resume.targetJobTitle || 'General professional resume' }}</p>
            <div class="chip-row">
              <mat-chip-set>
                <mat-chip>ATS {{ resume.atsScore || 0 }}</mat-chip>
                <mat-chip>{{ resume.status || 'Active' }}</mat-chip>
              </mat-chip-set>
            </div>
            <div class="card-actions">
              <button mat-flat-button color="primary" type="button" (click)="openResume(resume)">View</button>
              <button mat-stroked-button type="button" (click)="copyPublicLink(resume)">Copy link</button>
            </div>
          </div>
        </article>
      </div>
    </section>
  `,
  styles: [`
    .gallery-shell {
      display: grid;
      gap: 1rem;
    }

    .gallery-toolbar {
      align-items: center;
      display: flex;
      justify-content: space-between;
      gap: 1rem;
    }

    .gallery-toolbar div {
      align-items: baseline;
      display: flex;
      gap: 0.4rem;
    }

    .gallery-toolbar strong {
      font-size: 1.75rem;
      line-height: 1;
    }

    .gallery-toolbar span,
    .card-topline span:last-child {
      color: var(--muted);
    }

    .gallery-grid {
      display: grid;
      gap: 1rem;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    }

    .resume-card {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 8px;
      box-shadow: 0 14px 34px rgba(15, 23, 42, 0.07);
      display: grid;
      grid-template-columns: 0.74fr 1fr;
      min-height: 260px;
      overflow: hidden;
    }

    .resume-sheet {
      background:
        linear-gradient(135deg, color-mix(in srgb, var(--accent) 14%, transparent), transparent),
        var(--surface-soft);
      border-right: 1px solid var(--border);
      display: grid;
      gap: 0.65rem;
      padding: 1.15rem;
    }

    .resume-sheet.large {
      aspect-ratio: 0.74;
      border: 1px solid var(--border);
      border-radius: 8px;
      max-width: 280px;
      min-height: 360px;
      width: 100%;
    }

    .sheet-head {
      display: grid;
      gap: 0.45rem;
      align-content: start;
    }

    .sheet-head span,
    .sheet-line,
    .sheet-block {
      background: color-mix(in srgb, var(--text) 14%, transparent);
      border-radius: 999px;
      display: block;
      height: 0.52rem;
    }

    .sheet-head span:first-child {
      background: var(--accent);
      height: 0.9rem;
      width: 72%;
    }

    .sheet-head span:last-child {
      width: 48%;
    }

    .sheet-line {
      width: 78%;
    }

    .sheet-line.wide {
      width: 100%;
    }

    .sheet-line.short {
      width: 56%;
    }

    .sheet-block {
      border-radius: 8px;
      height: 5rem;
      width: 100%;
    }

    .card-body {
      display: grid;
      gap: 0.8rem;
      padding: 1rem;
    }

    .card-topline {
      align-items: center;
      display: flex;
      justify-content: space-between;
      gap: 0.75rem;
    }

    .status-pill {
      background: color-mix(in srgb, var(--accent) 14%, var(--panel));
      border: 1px solid color-mix(in srgb, var(--accent) 32%, var(--border));
      border-radius: 999px;
      color: var(--accent-strong);
      display: inline-flex;
      font-size: 0.75rem;
      font-weight: 900;
      letter-spacing: 0.08em;
      padding: 0.28rem 0.62rem;
      text-transform: uppercase;
      width: fit-content;
    }

    .resume-card h3,
    .public-detail h2,
    .gallery-state h3 {
      margin: 0;
    }

    .resume-card p {
      color: var(--muted);
      line-height: 1.5;
      margin: 0;
    }

    .card-actions {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 0.55rem;
      margin-top: auto;
    }

    .gallery-state {
      align-items: start;
      display: grid;
      gap: 0.75rem;
      justify-items: start;
      min-height: 220px;
    }

    .detail-note {
      align-items: center;
      display: flex;
      justify-content: space-between;
      gap: 1rem;
    }

    .detail-note h3,
    .detail-note p {
      margin: 0;
    }

    .detail-note p {
      margin-top: 0.3rem;
    }

    .detail-layout {
      align-items: center;
      display: grid;
      gap: 2rem;
      grid-template-columns: minmax(220px, 0.48fr) minmax(0, 1fr);
    }

    .back-link {
      justify-self: start;
      margin-bottom: 1rem;
    }

    .meta-grid {
      display: grid;
      gap: 0.75rem;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      margin: 1.25rem 0;
    }

    .meta-grid div {
      background: var(--surface-soft);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 0.85rem;
    }

    .meta-grid span,
    .meta-grid strong {
      display: block;
    }

    .meta-grid span {
      color: var(--muted);
      font-size: 0.8rem;
      margin-bottom: 0.25rem;
    }

    .meta-grid strong {
      font-size: 1.2rem;
    }

    @media (max-width: 760px) {
      .gallery-toolbar,
      .detail-layout {
        align-items: stretch;
        grid-template-columns: 1fr;
      }

      .gallery-toolbar {
        flex-direction: column;
      }

      .resume-card {
        grid-template-columns: 1fr;
      }

      .resume-sheet {
        border-right: 0;
        border-bottom: 1px solid var(--border);
        min-height: 190px;
      }

      .meta-grid {
        grid-template-columns: 1fr;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class GalleryComponent implements OnInit {
  resumes: Resume[] = [];
  selectedResume: Resume | null = null;
  loading = false;
  galleryError = '';
  detailError = '';
  creatingFromResumeId: number | null = null;

  constructor(
    private readonly apiService: ApiService,
    private readonly authService: AuthService,
    private readonly resumeService: ResumeService,
    private readonly cdr: ChangeDetectorRef,
    private readonly route: ActivatedRoute,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    void this._initAsync();
  }

  private async _initAsync(): Promise<void> {
    await this.loadGallery();
    const resumeId = Number(this.route.snapshot.paramMap.get('resumeId'));
    if (resumeId) {
      await this.openResumeById(resumeId);
    }
  }

  async loadGallery(): Promise<void> {
    this.loading = true;
    this.galleryError = '';
    this.cdr.markForCheck();
    try {
      const resumes = await firstValueFrom(this.apiService.listResumes({ publicOnly: true }));
      this.resumes = resumes.filter((resume) => this.isPublished(resume));
    } catch {
      this.resumes = [];
      this.galleryError = 'Check that gateway-service and resume-service are running, then refresh this page.';
    } finally {
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  async openResume(resume: Resume): Promise<void> {
    await this.router.navigate(['/gallery', resume.resumeId]);
    await this.openResumeById(resume.resumeId);
  }

  async openResumeById(resumeId: number): Promise<void> {
    this.detailError = '';
    try {
      const resume = await firstValueFrom(this.apiService.getResume(resumeId, { public: true }));
      if (!this.isPublished(resume)) {
        throw new Error('Resume is private');
      }
      this.selectedResume = resume;
      void firstValueFrom(this.apiService.incrementResumeViewCount(resumeId, { public: true })).then((updated) => {
        this.selectedResume = updated;
        this.resumes = this.resumes.map((item) => item.resumeId === updated.resumeId ? updated : item);
        this.cdr.markForCheck();
      }).catch(() => undefined);
    } catch {
      this.selectedResume = null;
      this.detailError = 'That resume is private or no longer available.';
    } finally {
      this.cdr.markForCheck();
    }
  }

  async clearSelectedResume(): Promise<void> {
    this.selectedResume = null;
    this.detailError = '';
    await this.router.navigate(['/gallery']);
    this.cdr.markForCheck();
  }

  async copyPublicLink(resume: Resume): Promise<void> {
    const url = `${window.location.origin}/gallery/${resume.resumeId}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt('Copy public resume link', url);
    }
  }

  galleryActionLabel(resume: Resume): string {
    if (this.creatingFromResumeId === resume.resumeId) {
      return 'Creating...';
    }
    return this.authService.checkAuth() ? 'Use this template' : 'Create your resume';
  }

  async startFromPublishedResume(resume: Resume): Promise<void> {
    if (!this.authService.checkAuth()) {
      await this.router.navigate(['/auth/register']);
      return;
    }

    if (!resume.templateId) {
      await this.router.navigate(['/templates']);
      return;
    }

    this.creatingFromResumeId = resume.resumeId;
    this.cdr.markForCheck();
    try {
      const created = await this.resumeService.createResumeWithStarterSections({
        title: `${resume.title || 'Published'} Template Resume`,
        targetJobTitle: resume.targetJobTitle || 'Target role',
        templateId: resume.templateId,
        language: resume.language || 'en'
      });
      await this.router.navigate(['/builder', created.resumeId]);
    } finally {
      this.creatingFromResumeId = null;
      this.cdr.markForCheck();
    }
  }

  private isPublished(resume: Resume): boolean {
    return isResumePublished(resume);
  }
}
