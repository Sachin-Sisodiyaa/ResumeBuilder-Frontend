import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ExportJob, isResumePublished, Resume } from '../../../core/models';
import { ResumeService } from '../../../core/services/resume.service';

@Component({
  selector: 'app-resume-detail',
  standalone: false,
  template: `
    <section class="page-shell" *ngIf="resume">
      <app-header
        eyebrow="Resume detail"
        [title]="resume.title"
        [subtitle]="resume.targetJobTitle || 'No target role yet'"
        [showBack]="true"
        backLabel="Resumes"
        backLink="/resumes">
      </app-header>

      <div class="grid two">
        <mat-card class="panel">
          <h3>Resume metadata</h3>
          <table class="app-table">
            <tr><th>Status</th><td>{{ resume.status }}</td></tr>
            <tr><th>Visibility</th><td>{{ isPublished(resume) ? 'Published' : 'Private' }}</td></tr>
            <tr><th>ATS</th><td>{{ resume.atsScore || 0 }}</td></tr>
            <tr><th>Language</th><td>{{ resume.language || 'en' }}</td></tr>
            <tr><th>Views</th><td>{{ resume.viewCount }}</td></tr>
          </table>
          <div class="actions">
            <a mat-flat-button color="primary" [routerLink]="['/builder', resume.resumeId]">Open builder</a>
            <button mat-stroked-button type="button" (click)="togglePublish()">
              {{ isPublished(resume) ? 'Unpublish' : 'Publish' }}
            </button>
          </div>
        </mat-card>

        <mat-card class="panel">
          <h3>Exports</h3>
          <div class="list">
            <div class="list-item" *ngFor="let job of exports">
              <h4>{{ job.format | uppercase }}</h4>
              <p class="muted">{{ exportStatusText(job) }}</p>
              <div class="export-actions">
                <a
                  *ngIf="job.status === 'COMPLETED' && job.fileUrl"
                  mat-stroked-button
                  [href]="job.fileUrl"
                  [download]="job.fileName || 'resume.' + job.format.toLowerCase()">
                  Download
                </a>
                <button mat-stroked-button type="button" (click)="deleteExport(job.jobId)">Delete</button>
              </div>
            </div>
            <div class="empty" *ngIf="!exports.length">No exports yet.</div>
          </div>
        </mat-card>
      </div>
    </section>
  `,
  styles: [`
    .export-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
      margin-top: 12px;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ResumeDetailComponent implements OnInit, OnDestroy {
  resume: Resume | null = null;
  exports: ExportJob[] = [];
  private exportPollTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly resumeService: ResumeService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    void this._initAsync();
  }

  private async _initAsync(): Promise<void> {
    const resumeId = Number(this.route.snapshot.paramMap.get('resumeId'));
    this.resume = await this.resumeService.loadResume(resumeId);
    await this.refreshExports();
    this.startExportPolling();
    this.cdr.markForCheck();
  }

  ngOnDestroy(): void {
    this.stopExportPolling();
  }

  async togglePublish(): Promise<void> {
    if (!this.resume) {
      return;
    }
    if (this.isPublished(this.resume)) {
      await this.resumeService.unpublishResume(this.resume.resumeId);
    } else {
      await this.resumeService.publishResume(this.resume.resumeId);
    }
    this.resume = await this.resumeService.loadResume(this.resume.resumeId);
    this.cdr.markForCheck();
  }

  isPublished(resume: Resume): boolean {
    return isResumePublished(resume);
  }

  exportStatusText(job: ExportJob): string {
    if (job.status === 'COMPLETED') {
      return `COMPLETED - ${job.fileName || 'resume.' + job.format.toLowerCase()}`;
    }
    if (job.status === 'FAILED') {
      return 'FAILED - export failed';
    }
    return `${job.status} - file preparing`;
  }

  async deleteExport(jobId: string): Promise<void> {
    await this.resumeService.deleteExport(jobId);
    await this.refreshExports();
    this.cdr.markForCheck();
  }

  private async refreshExports(): Promise<void> {
    if (!this.resume) {
      this.exports = [];
      return;
    }
    const jobs = await this.resumeService.loadExports();
    this.exports = jobs.filter((job) => job.resumeId === this.resume?.resumeId);
  }

  private startExportPolling(): void {
    this.stopExportPolling();
    this.exportPollTimer = setInterval(async () => {
      if (!this.exports.some((job) => job.status === 'QUEUED' || job.status === 'PROCESSING')) {
        this.stopExportPolling();
        return;
      }
      await this.refreshExports();
      this.cdr.markForCheck();
    }, 3000);
  }

  private stopExportPolling(): void {
    if (this.exportPollTimer) {
      clearInterval(this.exportPollTimer);
      this.exportPollTimer = null;
    }
  }
}
