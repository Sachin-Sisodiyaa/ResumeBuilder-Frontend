import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ResumeTemplate } from '../../../core/models';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-templates-admin',
  standalone: false,
  template: `
    <section class="page-shell">
      <app-header
        eyebrow="Admin"
        title="Template management"
        subtitle="Create, update, activate, deactivate, and remove resume templates."
        [showBack]="true"
        backLabel="Admin"
        backLink="/admin">
      </app-header>

      <div class="admin-grid">
        <mat-card class="panel">
          <h3>{{ editing ? 'Edit template' : 'Add template' }}</h3>
          <form [formGroup]="form" (ngSubmit)="save()" novalidate>
            <mat-form-field appearance="outline">
              <mat-label>Name</mat-label>
              <input matInput formControlName="name">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Category</mat-label>
              <input matInput formControlName="category">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Description</mat-label>
              <textarea matInput rows="3" formControlName="description"></textarea>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Thumbnail URL</mat-label>
              <input matInput formControlName="thumbnailUrl">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>HTML layout</mat-label>
              <textarea matInput rows="12" formControlName="htmlLayout"></textarea>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>CSS styles</mat-label>
              <textarea matInput rows="10" formControlName="cssStyles"></textarea>
            </mat-form-field>
            <div class="check-row">
              <label><input type="checkbox" formControlName="premium"> Premium</label>
              <label><input type="checkbox" formControlName="active"> Active</label>
            </div>
            <div class="actions">
              <button mat-flat-button color="primary" type="submit" [disabled]="loading || form.invalid">
                {{ editing ? 'Update template' : 'Create template' }}
              </button>
              <button mat-button type="button" (click)="resetForm()" *ngIf="editing">Cancel</button>
              <button mat-stroked-button type="button" (click)="loadTemplateA()">Load Template A</button>
            </div>
          </form>
        </mat-card>

        <mat-card class="panel preview-panel">
          <h3>Live preview</h3>
          <iframe class="preview-frame" title="Live resume template preview" [srcdoc]="livePreviewHtml()"></iframe>
        </mat-card>
      </div>

      <mat-card class="panel templates-panel">
        <h3>Templates</h3>
          <div class="template-list">
            <div class="template-item" *ngFor="let template of templates">
              <div>
                <h4>{{ template.name }}</h4>
                <p class="muted">{{ template.category || 'Uncategorized' }} · {{ template.premium ? 'Premium' : 'Free' }}</p>
                <span class="status-pill" [class.status-off]="!template.active">{{ template.active ? 'Active' : 'Inactive' }}</span>
              </div>
              <div class="row-actions">
                <button mat-stroked-button type="button" (click)="edit(template)">Edit</button>
                <button mat-stroked-button type="button" (click)="toggleActive(template)">
                  {{ template.active ? 'Deactivate' : 'Activate' }}
                </button>
                <button mat-button color="warn" type="button" (click)="delete(template)">Delete</button>
              </div>
            </div>
          </div>
      </mat-card>
    </section>
  `,
  styles: [`
    .admin-grid {
      display: grid;
      gap: 1rem;
      grid-template-columns: minmax(320px, 0.8fr) minmax(0, 1.2fr);
    }

    .templates-panel {
      margin-top: 1rem;
    }

    form {
      display: grid;
      gap: 0.9rem;
    }

    .preview-panel {
      position: sticky;
      top: 1rem;
      align-self: start;
    }

    .preview-frame {
      width: 100%;
      min-height: 680px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: #fff;
      display: block;
    }

    .check-row {
      display: flex;
      gap: 1rem;
    }

    .template-list {
      display: grid;
      gap: 0.85rem;
    }

    .template-item {
      align-items: center;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--panel-strong);
      display: flex;
      gap: 1rem;
      justify-content: space-between;
      padding: 1rem;
    }

    .template-item h4 {
      margin: 0 0 0.25rem;
    }

    .row-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      justify-content: flex-end;
    }

    .status-pill {
      background: color-mix(in srgb, var(--accent) 16%, var(--panel));
      border: 1px solid color-mix(in srgb, var(--accent) 34%, var(--border));
      border-radius: 999px;
      color: var(--accent-strong);
      display: inline-flex;
      font-size: 0.8rem;
      font-weight: 800;
      padding: 0.25rem 0.6rem;
    }

    .status-off {
      background: color-mix(in srgb, var(--danger) 14%, var(--panel));
      border-color: color-mix(in srgb, var(--danger) 34%, var(--border));
      color: var(--danger);
    }

    :host-context(.dark-theme) .status-pill {
      background: rgba(34, 197, 94, 0.18);
      border-color: rgba(34, 197, 94, 0.42);
      color: #bbf7d0;
    }

    :host-context(.dark-theme) .status-off {
      background: rgba(251, 113, 133, 0.16);
      border-color: rgba(251, 113, 133, 0.42);
      color: #fecdd3;
    }

    @media (max-width: 900px) {
      .admin-grid {
        grid-template-columns: 1fr;
      }

      .template-item {
        align-items: flex-start;
        flex-direction: column;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TemplatesAdminComponent implements OnInit {
  templates: ResumeTemplate[] = [];
  editing: ResumeTemplate | null = null;
  loading = false;

  readonly form = this.formBuilder.group({
    name: ['', Validators.required],
    category: ['GENERAL'],
    description: [''],
    thumbnailUrl: [''],
    htmlLayout: [this.templateAHtml()],
    cssStyles: [this.templateACss()],
    premium: [false],
    active: [true]
  });

  constructor(
    private readonly apiService: ApiService,
    private readonly formBuilder: FormBuilder,
    private readonly cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    void this._initAsync();
  }

  private async _initAsync(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    this.templates = await firstValueFrom(this.apiService.listTemplates({ activeOnly: false }));
    this.cdr.markForCheck();
  }

  edit(template: ResumeTemplate): void {
    this.editing = template;
    this.form.patchValue({
      name: template.name,
      category: template.category || 'GENERAL',
      description: template.description || '',
      thumbnailUrl: template.thumbnailUrl || '',
      htmlLayout: template.htmlLayout || this.templateAHtml(),
      cssStyles: template.cssStyles || this.templateACss(),
      premium: template.premium,
      active: template.active
    });
  }

  resetForm(): void {
    this.editing = null;
    this.form.reset({
      name: '',
      category: 'GENERAL',
      description: '',
      thumbnailUrl: '',
      htmlLayout: this.templateAHtml(),
      cssStyles: this.templateACss(),
      premium: false,
      active: true
    });
  }

  loadTemplateA(): void {
    this.form.patchValue({
      name: this.form.value.name || 'Template A',
      category: 'ATS_OPTIMISED',
      description: this.form.value.description || 'Pre-designed ATS-friendly resume layout with clean typography.',
      htmlLayout: this.templateAHtml(),
      cssStyles: this.templateACss()
    });
  }

  async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading = true;
    this.cdr.markForCheck();
    try {
      const payload = this.form.getRawValue();
      if (this.editing) {
        await firstValueFrom(this.apiService.updateTemplate(this.editing.templateId, payload));
      } else {
        await firstValueFrom(this.apiService.createTemplate(payload));
      }
      this.resetForm();
      await this.load();
    } finally {
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  async toggleActive(template: ResumeTemplate): Promise<void> {
    await firstValueFrom(this.apiService.updateTemplate(template.templateId, { active: !template.active }));
    await this.load();
  }

  async delete(template: ResumeTemplate): Promise<void> {
    if (!confirm(`Delete template "${template.name}"?`)) {
      return;
    }
    await firstValueFrom(this.apiService.deleteTemplate(template.templateId));
    await this.load();
  }

  livePreviewHtml(): string {
    const value = this.form.getRawValue();
    return this.composePreview(value.htmlLayout || '', value.cssStyles || '');
  }

  private composePreview(htmlLayout: string, cssStyles: string): string {
    const styleBlock = `<style>${cssStyles}</style>`;
    const sample = {
      fullName: 'Aarav Sharma',
      jobTitle: 'Software Engineer',
      email: 'aarav.sharma@example.com',
      phone: '+91 98765 43210',
      location: 'Bengaluru, India',
      summary: 'Software engineer focused on building reliable web products, improving performance, and shipping practical user-facing features.',
      experience: 'Built resume workflow features, reduced API latency by 28%, and collaborated across design, product, and backend teams.',
      education: 'B.Tech in Computer Science, 2024',
      skills: 'Java, Spring Boot, Angular, TypeScript, SQL, REST APIs'
    };
    let html = htmlLayout || this.templateAHtml();
    html = html.replace(/<\/head>/i, `${styleBlock}</head>`);
    if (!/<\/head>/i.test(html)) {
      html = `<!DOCTYPE html><html lang="en"><head>${styleBlock}</head><body>${html}</body></html>`;
    }
    Object.entries(sample).forEach(([key, value]) => {
      html = html
        .replaceAll(`{{${key}}}`, value)
        .replaceAll(`th:text="\${${key}}"`, '')
        .replaceAll(`th:text="\${${key}}"`, '');
    });
    return html;
  }

  private templateAHtml(): string {
    return '<!DOCTYPE html><html lang="en" xmlns:th="http://www.thymeleaf.org"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Template A Resume</title></head><body class="resume-template-a"><main class="resume-page"><header class="resume-header"><div><h1 th:text="${fullName}">Aarav Sharma</h1><p th:text="${jobTitle}">Software Engineer</p></div><ul><li th:text="${email}">aarav.sharma@example.com</li><li th:text="${phone}">+91 98765 43210</li><li th:text="${location}">Bengaluru, India</li></ul></header><section><h2>Profile</h2><p th:text="${summary}">Summary</p></section><section><h2>Experience</h2><p th:text="${experience}">Experience</p></section><section><h2>Education</h2><p th:text="${education}">Education</p></section><section><h2>Skills</h2><p th:text="${skills}">Skills</p></section></main></body></html>';
  }

  private templateACss(): string {
    return 'body{margin:0;background:#eef3f7;color:#172033;font-family:Inter,Arial,sans-serif}.resume-page{max-width:820px;min-height:1050px;margin:0 auto;background:#fff;padding:48px;box-sizing:border-box}.resume-header{display:flex;justify-content:space-between;gap:32px;border-bottom:3px solid #0b6b5c;padding-bottom:20px;margin-bottom:28px}h1{font-size:34px;line-height:1.1;margin:0 0 8px;color:#0c1f33}header p{margin:0;color:#0b6b5c;font-weight:700}ul{list-style:none;margin:0;padding:0;text-align:right;color:#54657a;font-size:13px;line-height:1.7}section{margin:0 0 22px}h2{font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#0b6b5c;margin:0 0 8px}section p{font-size:15px;line-height:1.6;margin:0;color:#26364a}';
  }
}
