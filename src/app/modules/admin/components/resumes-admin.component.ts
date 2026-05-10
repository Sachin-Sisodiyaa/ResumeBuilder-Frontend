import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Resume } from '../../../core/models';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-resumes-admin',
  standalone: false,
  template: `
    <section class="page-shell">
      <app-header
        eyebrow="Admin"
        title="Resume management"
        subtitle="Review, publish, unpublish, and delete resume records across the platform."
        [showBack]="true"
        backLabel="Admin"
        backLink="/admin">
      </app-header>
      <mat-card class="panel">
        <div class="users-summary">
          <div>
            <span class="muted">Total resumes</span>
            <strong>{{ resumes.length }}</strong>
          </div>
          <div>
            <span class="muted">Published</span>
            <strong>{{ publishedCount }}</strong>
          </div>
        </div>

        <div class="table-wrap">
          <table class="app-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>User</th>
                <th>Target</th>
                <th>Status</th>
                <th>ATS</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let resume of resumes">
                <td>{{ resume.title }}</td>
                <td>{{ resume.userId }}</td>
                <td>{{ resume.targetJobTitle || 'Any role' }}</td>
                <td>{{ resume.public || resume.isPublic ? 'Published' : resume.status }}</td>
                <td>{{ resume.atsScore ?? '-' }}</td>
                <td>
                  <button mat-stroked-button type="button" (click)="togglePublished(resume)">
                    {{ resume.public || resume.isPublic ? 'Unpublish' : 'Publish' }}
                  </button>
                  <button mat-button color="warn" type="button" (click)="delete(resume)">Delete</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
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
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ResumesAdminComponent implements OnInit {
  resumes: Resume[] = [];

  constructor(
    private readonly apiService: ApiService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    void this._initAsync();
  }

  private async _initAsync(): Promise<void> {
    await this.load();
  }

  get publishedCount(): number {
    return this.resumes.filter((resume) => resume.public || resume.isPublic).length;
  }

  async load(): Promise<void> {
    this.resumes = await firstValueFrom(this.apiService.listResumes({}));
    this.cdr.markForCheck();
  }

  async togglePublished(resume: Resume): Promise<void> {
    if (resume.public || resume.isPublic) {
      await firstValueFrom(this.apiService.unpublishResume(resume.resumeId));
    } else {
      await firstValueFrom(this.apiService.publishResume(resume.resumeId));
    }
    await this.load();
  }

  async delete(resume: Resume): Promise<void> {
    if (!confirm(`Delete resume "${resume.title}"?`)) {
      return;
    }
    await firstValueFrom(this.apiService.deleteResume(resume.resumeId));
    await this.load();
  }
}
