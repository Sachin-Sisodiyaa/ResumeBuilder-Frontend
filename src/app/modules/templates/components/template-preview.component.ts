import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, firstValueFrom } from 'rxjs';
import { ResumeTemplate } from '../../../core/models';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-template-preview',
  standalone: false,
  template: `
    <section class="page-shell">
      <app-header
        eyebrow="Template preview"
        [title]="template?.name || (loading ? 'Loading preview' : 'Preview unavailable')"
        [subtitle]="template?.description || 'Review template details before using it.'"
        [showBack]="true"
        backLabel="Templates"
        backLink="/templates">
      </app-header>

      <mat-card class="panel empty" *ngIf="loading">
        Loading template preview...
      </mat-card>

      <mat-card class="panel empty warn-note" *ngIf="!loading && errorMessage">
        <p>{{ errorMessage }}</p>
        <div class="actions">
          <a mat-flat-button color="primary" routerLink="/templates">Back to templates</a>
        </div>
      </mat-card>

      <mat-card class="panel preview-meta" *ngIf="!loading && template">
        <div>
          <span class="meta-label">Category</span>
          <strong>{{ template.category || 'General' }}</strong>
        </div>
        <div>
          <span class="meta-label">Plan</span>
          <strong>{{ template.premium ? 'Premium' : 'Free' }}</strong>
        </div>
        <div>
          <span class="meta-label">Usage</span>
          <strong>{{ template.usageCount }}</strong>
        </div>
        <button mat-flat-button color="primary" type="button" (click)="goBack()">Back to gallery</button>
      </mat-card>

      <div class="preview-layout">
        <mat-card class="panel preview-card" *ngIf="!loading && template">
          <h3>Resume preview</h3>
          <iframe class="preview-frame" title="Rendered resume template preview" [srcdoc]="previewHtml"></iframe>
        </mat-card>
      </div>
    </section>
  `,
  styles: [`
    .warn-note {
      border-color: #f1c36d;
      color: #7a4100;
    }

    .preview-card {
      overflow: hidden;
    }

    .preview-meta {
      align-items: center;
      display: grid;
      gap: 1rem;
      grid-template-columns: repeat(3, minmax(0, 1fr)) auto;
      margin-bottom: 1rem;
    }

    .preview-meta > div {
      border: 1px solid var(--border);
      border-radius: 8px;
      display: grid;
      gap: 0.25rem;
      min-height: 70px;
      padding: 0.9rem 1rem;
    }

    .meta-label {
      color: var(--muted);
      font-size: 0.78rem;
      font-weight: 800;
      text-transform: uppercase;
    }

    .preview-layout {
      display: grid;
    }

    .preview-frame {
      width: 100%;
      min-height: 760px;
      border: 1px solid #d9e0e8;
      border-radius: 8px;
      background: #eef3f7;
      display: block;
    }

    @media (max-width: 760px) {
      .preview-meta {
        grid-template-columns: 1fr;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TemplatePreviewComponent implements OnInit, OnDestroy {
  template: ResumeTemplate | null = null;
  previewHtml: SafeHtml | string = '';
  loading = true;
  errorMessage = '';
  private routeSubscription?: Subscription;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly apiService: ApiService,
    private readonly sanitizer: DomSanitizer,
    private readonly changeDetectorRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.routeSubscription = this.route.paramMap.subscribe((params) => {
      const templateId = Number(params.get('templateId'));
      void this.loadTemplate(templateId);
    });
  }

  ngOnDestroy(): void {
    this.routeSubscription?.unsubscribe();
  }

  private async loadTemplate(templateId: number): Promise<void> {
    this.loading = true;
    this.errorMessage = '';
    this.template = null;
    this.previewHtml = '';
    this.changeDetectorRef.markForCheck();

    if (!Number.isFinite(templateId) || templateId <= 0) {
      this.loading = false;
      this.errorMessage = 'This template link is invalid.';
      this.changeDetectorRef.markForCheck();
      return;
    }

    try {
      const [template, previewHtml] = await Promise.all([
        firstValueFrom(this.apiService.getTemplate(templateId)),
        firstValueFrom(this.apiService.getTemplatePreviewHtml(templateId))
      ]);
      this.template = template;
      this.previewHtml = this.sanitizer.bypassSecurityTrustHtml(previewHtml);
    } catch {
      this.errorMessage = 'Could not load this template preview. The template service may need to be restarted.';
    } finally {
      this.loading = false;
      this.changeDetectorRef.markForCheck();
    }
  }

  goBack(): void {
    void this.router.navigate(['/templates']);
  }
}
