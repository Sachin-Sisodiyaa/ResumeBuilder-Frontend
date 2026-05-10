import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription, firstValueFrom } from 'rxjs';
import { ResumeTemplate } from '../../../core/models';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { ResumeService } from '../../../core/services/resume.service';

@Component({
  selector: 'app-templates',
  standalone: false,
  template: `
    <section class="page-shell">
      <app-header eyebrow="Templates" title="Template gallery" subtitle="Filter by category and premium tier, then preview layout details."></app-header>

      <mat-card class="panel template-filters">
        <form [formGroup]="filters" class="form-grid">
          <label class="filter-field">
            <span>Category</span>
            <select formControlName="category">
              <option [ngValue]="null">All categories</option>
              <option *ngFor="let category of categoryOptions" [ngValue]="category.value">
                {{ category.label }}
              </option>
            </select>
          </label>
          <label class="filter-field">
            <span>Plan</span>
            <select formControlName="premium">
              <option [ngValue]="null">All templates</option>
              <option [ngValue]="false">Free templates</option>
              <option [ngValue]="true">Premium templates</option>
            </select>
          </label>
        </form>
      </mat-card>

      <div class="grid two">
        <mat-card
          class="panel template-card"
          [ngClass]="templateVisualClass(template)"
          [class.premium-card]="template.premium"
          *ngFor="let template of templates">
          <div class="template-mini" aria-hidden="true">
            <div class="thumb-page">
              <header class="thumb-header">
                <strong>RAPHAEL SCOTT</strong>
                <small>{{ template.name }}</small>
                <span>raphael.scott&#64;email.com | 555-555-5555 | New York, NY</span>
              </header>
              <div class="thumb-body">
                <aside class="thumb-sidebar">
                  <section>
                    <b>DETAILS</b>
                    <p>raphael.scott&#64;email.com<br>555-555-5555<br>New York, NY</p>
                  </section>
                  <section>
                    <b>SKILLS</b>
                    <p>Leadership<br>Analytics<br>Communication<br>SQL</p>
                  </section>
                </aside>
                <main class="thumb-main">
                  <section>
                    <b>SUMMARY</b>
                    <p>Experienced professional with measurable impact, strong communication, and role-focused achievements.</p>
                  </section>
                  <section>
                    <b>EXPERIENCE</b>
                    <p>Amazon - Technical Product Manager<br>Led product roadmap and improved customer workflows.</p>
                  </section>
                  <section>
                    <b>EDUCATION</b>
                    <p>Stevens Institute of Technology<br>Master of Business Administration</p>
                  </section>
                </main>
              </div>
            </div>
          </div>
          <div class="template-card-head">
            <div>
              <p class="template-category">{{ displayCategory(template.category) }}</p>
              <h3>{{ template.name }}</h3>
            </div>
            <span class="tier-badge" [class.premium]="template.premium">
              {{ template.premium ? 'Premium' : 'Free' }}
            </span>
          </div>
          <p class="muted">{{ template.description }}</p>
          <p class="template-meta">{{ template.usageCount }} users started here</p>
          <div class="actions">
            <a mat-stroked-button [routerLink]="[template.templateId]">Preview</a>
            <button
              mat-flat-button
              color="primary"
              type="button"
              [disabled]="creatingTemplateId === template.templateId || isPremiumLocked(template)"
              (click)="useTemplate(template)">
              {{ templateActionLabel(template) }}
            </button>
          </div>
        </mat-card>
      </div>
    </section>
  `,
  styles: [`
    .template-filters {
      margin-bottom: 1rem;
    }

    .template-filters .form-grid {
      align-items: start;
    }

    .filter-field {
      display: grid;
      gap: 0.35rem;
    }

    .filter-field span {
      color: var(--muted);
      font-size: 0.86rem;
      font-weight: 800;
    }

    .filter-field select {
      width: 100%;
      min-height: 56px;
      padding: 0 0.9rem;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: #fff;
      color: var(--text);
      cursor: pointer;
    }

    .filter-field select:focus {
      border-color: #0b63ce;
      box-shadow: 0 0 0 2px rgba(11, 99, 206, 0.14);
      outline: none;
    }

    .template-card {
      display: grid;
      gap: 0.85rem;
      min-height: 390px;
      border-top: 4px solid #2c9a7f;
    }

    .template-mini {
      height: 205px;
      border: 1px solid #d8e1eb;
      border-radius: 6px;
      background: #eef3f8;
      overflow: hidden;
      position: relative;
    }

    .thumb-page {
      background: #fff;
      box-shadow: 0 10px 28px rgba(15, 23, 42, 0.12);
      display: grid;
      grid-template-rows: auto minmax(0, 1fr);
      height: 240px;
      left: 50%;
      overflow: hidden;
      padding: 0;
      position: absolute;
      top: 0.85rem;
      transform: translateX(-50%);
      width: 168px;
    }

    .thumb-header {
      border-bottom: 1px solid #111827;
      color: #111827;
      display: grid;
      gap: 0.12rem;
      padding: 0.75rem 0.8rem 0.45rem;
      text-align: center;
    }

    .thumb-header strong {
      font-family: Georgia, 'Times New Roman', serif;
      font-size: 0.58rem;
      line-height: 1;
      text-transform: uppercase;
    }

    .thumb-header small {
      color: #334155;
      font-size: 0.32rem;
      font-weight: 700;
      line-height: 1.2;
    }

    .thumb-header span {
      color: #64748b;
      font-size: 0.24rem;
      line-height: 1.2;
    }

    .thumb-body {
      display: grid;
      gap: 0.55rem;
      padding: 0.6rem 0.8rem 0.8rem;
    }

    .thumb-sidebar {
      display: none;
    }

    .thumb-main,
    .thumb-sidebar {
      align-content: start;
      display: grid;
      gap: 0.5rem;
    }

    .thumb-sidebar {
      display: none;
    }

    .thumb-main section,
    .thumb-sidebar section {
      display: grid;
      gap: 0.16rem;
    }

    .thumb-main b,
    .thumb-sidebar b {
      border-bottom: 1px solid #111827;
      color: #111827;
      font-family: Georgia, 'Times New Roman', serif;
      font-size: 0.35rem;
      line-height: 1.2;
      text-align: center;
    }

    .thumb-main p,
    .thumb-sidebar p {
      color: #243044;
      font-size: 0.27rem;
      line-height: 1.45;
      margin: 0;
    }

    .visual-sidebar .thumb-page,
    .visual-creative .thumb-page,
    .visual-infographic .thumb-page,
    .visual-healthcare .thumb-page,
    .visual-corporate .thumb-page {
      width: 184px;
    }

    .visual-sidebar .thumb-body,
    .visual-creative .thumb-body,
    .visual-infographic .thumb-body,
    .visual-healthcare .thumb-body,
    .visual-corporate .thumb-body {
      grid-template-columns: 58px 1fr;
      gap: 0.55rem;
    }

    .visual-sidebar .thumb-sidebar,
    .visual-creative .thumb-sidebar,
    .visual-infographic .thumb-sidebar,
    .visual-healthcare .thumb-sidebar,
    .visual-corporate .thumb-sidebar {
      background: #f8fafc;
      border-right: 1px solid #cbd5e1;
      display: grid;
      margin: -0.6rem 0 -0.8rem -0.8rem;
      padding: 0.6rem 0.45rem;
    }

    .visual-sidebar .thumb-header,
    .visual-sidebar .thumb-main b,
    .visual-sidebar .thumb-sidebar b {
      border-color: #0f766e;
      color: #0f766e;
    }

    .visual-structured .thumb-header {
      background: #f7d9d7;
      border-bottom: 2px solid #64748b;
      padding: 0.75rem 1rem 0.55rem;
    }

    .visual-structured .thumb-body {
      padding: 0.65rem 1rem 0.8rem;
    }

    .visual-structured .thumb-main section {
      grid-template-columns: 46px 1fr;
      gap: 0.45rem;
    }

    .visual-structured .thumb-main b {
      border-top: 3px solid #f2d1cf;
      border-bottom: 0;
      padding-top: 0.14rem;
      text-align: left;
    }

    .visual-classic .thumb-page {
      font-family: Georgia, serif;
    }

    .visual-classic .thumb-header {
      border-top: 2px solid #44403c;
    }

    .visual-compact .thumb-header,
    .visual-compact .thumb-main b {
      border-color: #0f766e;
      color: #0f766e;
      font-family: Arial, sans-serif;
      text-align: left;
    }

    .visual-creative .thumb-header {
      background: #155e75;
      border-bottom: 0;
      text-align: left;
    }

    .visual-creative .thumb-header strong,
    .visual-creative .thumb-header small,
    .visual-creative .thumb-header span {
      color: #fff;
    }

    .visual-creative .thumb-sidebar {
      background: #f0fdfa;
      border-right: 0;
    }

    .visual-creative .thumb-main b,
    .visual-creative .thumb-sidebar b {
      border-color: #155e75;
      color: #155e75;
      font-family: Arial, sans-serif;
      letter-spacing: 0.08em;
    }

    .visual-executive .thumb-page {
      background: radial-gradient(circle at 85% 7%, rgba(15, 23, 42, 0.12), transparent 4rem), #fff;
    }

    .visual-executive .thumb-header {
      border-bottom: 2px solid #111827;
    }

    .visual-infographic .thumb-header,
    .visual-infographic .thumb-main b,
    .visual-infographic .thumb-sidebar b {
      border-color: #f59e0b;
      color: #92400e;
    }

    .visual-infographic .thumb-sidebar {
      border-left: 6px solid #f59e0b;
    }

    .visual-healthcare .thumb-header,
    .visual-healthcare .thumb-main b,
    .visual-healthcare .thumb-sidebar b {
      border-color: #16a34a;
      color: #166534;
    }

    .visual-corporate .thumb-header,
    .visual-corporate .thumb-main b,
    .visual-corporate .thumb-sidebar b {
      border-color: #2563eb;
      color: #1d4ed8;
    }

    .visual-engineering .thumb-page {
      border-top: 8px solid #111827;
    }

    .visual-engineering .thumb-header {
      text-align: left;
    }

    .template-card.premium-card {
      border-top-color: #b7791f;
    }

    .template-card-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;
    }

    .template-card h3 {
      margin: 0.2rem 0 0;
    }

    .template-category {
      margin: 0;
      color: var(--muted);
      font-size: 0.75rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .tier-badge {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      min-height: 28px;
      padding: 0 0.7rem;
      border-radius: 999px;
      background: color-mix(in srgb, var(--accent) 16%, var(--panel));
      color: var(--accent-strong);
      border: 1px solid color-mix(in srgb, var(--accent) 34%, var(--border));
      font-size: 0.78rem;
      font-weight: 900;
    }

    .tier-badge.premium {
      background: color-mix(in srgb, var(--warn) 18%, var(--panel));
      border-color: color-mix(in srgb, var(--warn) 42%, var(--border));
      color: var(--warn);
    }

    .template-meta {
      margin: auto 0 0;
      color: var(--muted);
      font-size: 0.86rem;
      font-weight: 700;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TemplatesComponent implements OnInit, OnDestroy {
  templates: ResumeTemplate[] = [];
  creatingTemplateId: number | null = null;
  private filterSubscription?: Subscription;
  private loadSequence = 0;

  readonly categoryOptions = [
    { value: 'ATS_OPTIMISED', label: 'ATS optimised' },
    { value: 'PROFESSIONAL', label: 'Professional' },
    { value: 'TECHNOLOGY', label: 'Technology' },
    { value: 'DATA', label: 'Data and analytics' },
    { value: 'ENGINEERING', label: 'Engineering' },
    { value: 'ACADEMIC', label: 'Academic' },
    { value: 'ENTRY_LEVEL', label: 'Entry level' },
    { value: 'MANAGEMENT', label: 'Management' },
    { value: 'MARKETING', label: 'Marketing' },
    { value: 'CORPORATE', label: 'Corporate' },
    { value: 'CREATIVE', label: 'Creative' },
    { value: 'EXECUTIVE', label: 'Executive' },
    { value: 'EDUCATION', label: 'Education' },
    { value: 'HEALTHCARE', label: 'Healthcare' },
    { value: 'SALES', label: 'Sales' },
    { value: 'MINIMAL', label: 'Minimal' },
    { value: 'CLASSIC', label: 'Classic' },
    { value: 'MODERN', label: 'Modern' },
    { value: 'INFOGRAPHIC', label: 'Infographic' }
  ];

  readonly filters = this.formBuilder.group({
    category: [null as string | null],
    premium: [null as boolean | null]
  });

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly apiService: ApiService,
    private readonly authService: AuthService,
    private readonly resumeService: ResumeService,
    private readonly router: Router,
    private readonly changeDetectorRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    void this._initAsync();
  }

  private async _initAsync(): Promise<void> {
    this.filterSubscription = this.filters.valueChanges.subscribe(() => {
      void this.load();
    });
    await this.load();
  }

  ngOnDestroy(): void {
    this.filterSubscription?.unsubscribe();
  }

  async load(): Promise<void> {
    const sequence = ++this.loadSequence;
    const templates = await firstValueFrom(this.apiService.listTemplates(this.filters.getRawValue()));
    if (sequence === this.loadSequence) {
      this.templates = templates;
      this.changeDetectorRef.markForCheck();
    }
  }

  displayCategory(category?: string): string {
    const normalized = category?.toUpperCase();
    return this.categoryOptions.find((item) => item.value === normalized)?.label || category || 'General';
  }

  templateVisualClass(template: ResumeTemplate): Record<string, boolean> {
    const label = `${template.name || ''} ${template.category || ''}`.toLowerCase();
    return {
      'visual-structured': label.includes('professional') || label.includes('management') || label.includes('project'),
      'visual-sidebar': label.includes('software') || label.includes('data') || label.includes('technology'),
      'visual-classic': label.includes('classic') || label.includes('minimal') || label.includes('teacher') || label.includes('healthcare'),
      'visual-compact': label.includes('compact') || label.includes('sales') || label.includes('fresher'),
      'visual-creative': label.includes('creative'),
      'visual-executive': label.includes('executive') || label.includes('ats') || label.includes('template a'),
      'visual-infographic': label.includes('infographic'),
      'visual-healthcare': label.includes('healthcare'),
      'visual-corporate': label.includes('corporate') || label.includes('blue'),
      'visual-engineering': label.includes('engineering') || label.includes('process')
    };
  }

  templateCardPreview(template: ResumeTemplate): string {
    const design = this.thumbnailDesign(template);
    const html = design.html;
    const css = design.css;
    const sample: Record<string, string> = {
      fullName: 'RAPHAEL SCOTT',
      jobTitle: template.name,
      email: 'raphael.scott@gmail.com',
      phone: '555-555-5555',
      location: 'New York, NY',
      summary: 'Experienced professional with measurable achievements and strong cross-functional impact.',
      experience: 'Amazon - Technical Product Manager\\n- Created product roadmap and improved revenue.\\n- Led teams and streamlined operations.',
      education: 'Stevens Institute of Technology\\nMaster of Business Administration',
      skills: 'Analytical Thinking, Communication, Problem Solving, Java, SQL, Leadership'
    };
    let preview = html.replace(/<\/head>/i, `<style>${css}${this.thumbnailCss()}</style></head>`);
    if (!/<\/head>/i.test(preview)) {
      preview = `<!DOCTYPE html><html lang="en"><head><style>${css}${this.thumbnailCss()}</style></head><body>${preview}</body></html>`;
    }
    Object.entries(sample).forEach(([key, value]) => {
      preview = preview
        .replaceAll(`{{${key}}}`, value)
        .replaceAll(`th:text="\${${key}}"`, '');
    });
    return preview;
  }

  private fallbackPreviewHtml(template: ResumeTemplate): string {
    return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${template.name}</title></head><body><main><h1>{{fullName}}</h1><p>{{jobTitle}}</p><section><h2>Summary</h2><p>{{summary}}</p></section><section><h2>Experience</h2><p>{{experience}}</p></section><section><h2>Skills</h2><p>{{skills}}</p></section></main></body></html>`;
  }

  private thumbnailCss(): string {
    return 'html,body{overflow:hidden!important}body{min-width:760px!important}.resume-page,.page,main{box-shadow:none!important;margin:0!important}';
  }

  private thumbnailDesign(template: ResumeTemplate): { html: string; css: string } {
    const label = `${template.name || ''} ${template.category || ''}`.toLowerCase();
    if (label.includes('process engineer dense')) {
      return {
        html: '<!DOCTYPE html><html><head></head><body><main class="faith"><header><h1>FAITH ELEANOR</h1><p>PROCESS ENGINEER</p><small>{{phone}} | {{email}} | {{location}}</small></header><section><h2>Summary</h2><p>{{summary}}</p></section><section><h2>Professional Experience</h2><p>{{experience}}</p></section><section><h2>Projects</h2><p>{{skills}}</p></section><section><h2>Education</h2><p>{{education}}</p></section></main></body></html>',
        css: 'body{margin:0;background:#111;font-family:Arial,sans-serif}.faith{width:790px;min-height:1040px;background:#fff;padding:34px 44px;border-top:9px solid #111;box-sizing:border-box}.faith header{border-bottom:2px solid #111}.faith h1{font-size:30px;margin:0;text-transform:uppercase}.faith header p{font-size:16px;font-weight:800;margin:4px 0}.faith small{font-size:11px}.faith h2{font-size:12px;border-bottom:1px solid #111;text-transform:uppercase}.faith p{font-size:11px;line-height:1.35;margin:0}'
      };
    }
    if (label.includes('academic cv serif')) {
      return {
        html: '<!DOCTYPE html><html><head></head><body><main class="academic"><header><h1>First M. Last</h1><p>1 Address First Line • San Francisco, CA | {{phone}} | {{email}}</p></header><section><h2>Education</h2><p>{{education}}</p></section><section><h2>Research Move on University</h2><p>{{experience}}</p></section><section><h2>Leadership and Work Experience</h2><p>{{summary}}</p></section><section><h2>Skills, Activities and Interests</h2><p>{{skills}}</p></section></main></body></html>',
        css: 'body{margin:0;background:#111}.academic{width:790px;min-height:1040px;background:#fff;padding:34px 50px;font-family:"Times New Roman",serif;box-sizing:border-box}.academic header{text-align:center;border-bottom:1px solid #111}.academic h1{font-size:24px;margin:0}.academic header p{font-size:10px}.academic h2{font-size:12px;border-bottom:1px solid #111;text-transform:uppercase;margin:12px 0 4px}.academic p{font-size:10.8px;line-height:1.25;margin:0}'
      };
    }
    if (label.includes('developer portrait')) {
      return {
        html: '<!DOCTYPE html><html><head></head><body><main class="dev"><header><h1>DANI SCHWAIGER</h1><p>WEB DEVELOPER</p></header><div><aside><h2>Contact</h2><p>{{phone}}<br>{{email}}<br>{{location}}</p><h2>Skills</h2><p>{{skills}}</p><h2>Education</h2><p>{{education}}</p></aside><article><h2>Profile</h2><p>{{summary}}</p><h2>Experience</h2><p>{{experience}}</p></article></div></main></body></html>',
        css: 'body{margin:0;background:#111;font-family:Inter,Arial,sans-serif}.dev{width:790px;min-height:1040px;background:#fff}.dev header{background:#f3f4f6;padding:42px 42px;position:relative}.dev header:after{content:"";position:absolute;right:54px;top:24px;width:110px;height:110px;border-radius:50%;background:linear-gradient(135deg,#94a3b8,#111827)}.dev h1{font-size:40px;letter-spacing:.22em;font-weight:500;margin:0}.dev header p{letter-spacing:.35em}.dev div{display:grid;grid-template-columns:235px 1fr}.dev aside{border-right:1px solid #d1d5db;padding:30px}.dev article{padding:30px}.dev h2{letter-spacing:.22em;font-size:14px}.dev p{font-size:12px;line-height:1.45}'
      };
    }
    if (label.includes('balanced professional')) {
      return {
        html: '<!DOCTYPE html><html><head></head><body><main class="balanced"><header><h1>JONATHAN WRIGHT</h1><p>{{phone}} • {{email}} • Dallas, TX</p></header><section><h2>Summary</h2><p>{{summary}}</p></section><section><h2>Skills</h2><p>{{skills}}</p></section><section><h2>Experience</h2><p>{{experience}}</p></section><section><h2>Education</h2><p>{{education}}</p></section></main></body></html>',
        css: 'body{margin:0;background:#111}.balanced{width:790px;min-height:1040px;background:#fff;padding:40px 58px;font-family:Georgia,serif;box-sizing:border-box}.balanced header{text-align:center;border-bottom:1px solid #111}.balanced h1{font-size:18px;margin:0}.balanced header p{font-size:10px}.balanced h2{text-align:center;font-size:14px;border-bottom:1px solid #111;text-transform:none}.balanced p{font-size:11.5px;line-height:1.38}'
      };
    }
    if (label.includes('timeline marketing')) {
      return {
        html: '<!DOCTYPE html><html><head></head><body><main class="timeline"><header><h1>AHMDD SAAH</h1><p>MARKETING MANAGER</p></header><div><aside><h2>Contact</h2><p>{{email}}<br>{{phone}}</p><h2>Skills</h2><p>{{skills}}</p></aside><article><section><h2>Profile</h2><p>{{summary}}</p></section><section><h2>Work Experience</h2><p>{{experience}}</p></section><section><h2>Education</h2><p>{{education}}</p></section></article></div></main></body></html>',
        css: 'body{margin:0;background:#111;font-family:Arial,sans-serif}.timeline{width:790px;min-height:1040px;background:#fff;padding:44px;box-sizing:border-box}.timeline header{border-bottom:3px solid #64748b}.timeline h1{font-size:30px;color:#334155}.timeline div{display:grid;grid-template-columns:215px 1fr;gap:26px}.timeline aside{border-right:2px solid #d1d5db;padding-right:22px}.timeline article section{border-left:2px solid #94a3b8;padding-left:22px;position:relative}.timeline h2{font-size:14px;color:#334155}.timeline p{font-size:12px;line-height:1.42}'
      };
    }
    if (label.includes('blue corporate split')) {
      return {
        html: '<!DOCTYPE html><html><head></head><body><main class="blue"><header><h1>John Aarts</h1><p>Customer Success Manager</p><small>{{phone}} • {{email}} • linkedin.com/in/name</small></header><div><article><h2>Summary</h2><p>{{summary}}</p><h2>Experience</h2><p>{{experience}}</p></article><aside><h2>Education</h2><p>{{education}}</p><h2>Skills</h2><p>{{skills}}</p><h2>Languages</h2><p>English •••••<br>Dutch ••••○</p></aside></div></main></body></html>',
        css: 'body{margin:0;background:#111;font-family:Arial,sans-serif}.blue{width:790px;min-height:1040px;background:#fff;padding:40px;box-sizing:border-box}.blue header{border-bottom:3px solid #2563eb}.blue h1{font-size:34px;color:#2563eb;margin:0}.blue header p{color:#2563eb;font-weight:700}.blue div{display:grid;grid-template-columns:1.25fr .75fr;gap:34px}.blue h2{color:#1d4ed8;border-bottom:2px solid #2563eb;font-size:15px}.blue p{font-size:12px;line-height:1.45}'
      };
    }
    if (label.includes('professional') || label.includes('management') || label.includes('project')) {
      return {
        html: '<!DOCTYPE html><html><head></head><body><main class="structured"><header><small>{{location}}</small><h1>{{fullName}}</h1><p>{{jobTitle}}</p></header><section><h2>Summary</h2><p>{{summary}}</p></section><section><h2>Experience</h2><p>{{experience}}</p></section><section><h2>Education</h2><p>{{education}}</p></section></main></body></html>',
        css: 'body{margin:0;background:#f5f7fb;font-family:Arial,sans-serif}.structured{width:760px;min-height:980px;background:#fff}.structured header{background:#f8d9d7;border-bottom:2px solid #7d8795;text-align:center;padding:28px 46px}.structured h1{font-size:30px;font-weight:500;letter-spacing:.06em;margin:16px 0 8px}.structured p,.structured small{font-size:13px;color:#1f2937}.structured section{display:grid;grid-template-columns:150px 1fr;gap:26px;border-top:1px solid #8792a0;margin:0 48px;padding:20px 0}.structured h2{border-top:7px solid #f2d1cf;font-size:14px;margin:0;padding-top:8px;text-transform:uppercase}'
      };
    }
    if (label.includes('software') || label.includes('data') || label.includes('technology')) {
      return {
        html: '<!DOCTYPE html><html><head></head><body><main class="sidebar"><header><h1>{{fullName}}</h1><p>{{jobTitle}}</p></header><div><aside><section><h2>Details</h2><p>{{email}}</p><p>{{phone}}</p></section><section><h2>Skills</h2><p>{{skills}}</p></section></aside><article><section><h2>Summary</h2><p>{{summary}}</p></section><section><h2>Experience</h2><p>{{experience}}</p></section><section><h2>Education</h2><p>{{education}}</p></section></article></div></main></body></html>',
        css: 'body{margin:0;background:#f5f7fb;font-family:Inter,Arial,sans-serif}.sidebar{width:760px;min-height:980px;background:#fff;padding:50px;box-sizing:border-box}.sidebar header{border-bottom:1px solid #c7cdd5;padding-bottom:28px;margin-bottom:28px}.sidebar h1{font-size:46px;line-height:.9;margin:0;text-transform:uppercase;max-width:260px}.sidebar header p{font-size:14px}.sidebar div{display:grid;grid-template-columns:185px 1fr;gap:32px}.sidebar aside{border-right:1px solid #c7cdd5;padding-right:24px}.sidebar h2{display:inline-block;border-bottom:3px solid #111827;font-size:18px;text-transform:uppercase}.sidebar p{font-size:13px;line-height:1.45}'
      };
    }
    if (label.includes('creative')) {
      return {
        html: '<!DOCTYPE html><html><head></head><body><main class="creative"><header><h1>{{fullName}}</h1><p>{{jobTitle}}</p></header><div><aside><h2>Skills</h2><p>{{skills}}</p></aside><article><h2>Profile</h2><p>{{summary}}</p><h2>Experience</h2><p>{{experience}}</p></article></div></main></body></html>',
        css: 'body{margin:0;background:#ecfeff;font-family:Inter,Arial,sans-serif}.creative{width:760px;min-height:980px;background:#fff}.creative header{background:#155e75;color:#fff;padding:48px}.creative h1{font-size:48px;line-height:.9;margin:0;text-transform:uppercase}.creative header p{color:#cffafe}.creative div{display:grid;grid-template-columns:230px 1fr}.creative aside{background:#f0fdfa;min-height:760px;padding:34px}.creative article{padding:34px}.creative h2{color:#155e75;font-size:14px;letter-spacing:.16em;text-transform:uppercase}.creative p{font-size:13px;line-height:1.5}'
      };
    }
    if (label.includes('infographic')) {
      return {
        html: '<!DOCTYPE html><html><head></head><body><main class="info"><header><h1>{{fullName}}</h1><p>{{jobTitle}}</p></header><div><aside><section><h2>Strengths</h2><p>{{skills}}</p></section></aside><article><section><h2>Experience</h2><p>{{experience}}</p></section><section><h2>Education</h2><p>{{education}}</p></section></article></div></main></body></html>',
        css: 'body{margin:0;background:#f8fafc;font-family:Arial,sans-serif}.info{width:760px;min-height:980px;background:#fff;padding:42px;box-sizing:border-box}.info header{background:#111827;color:white;margin:-42px -42px 32px;padding:36px 42px}.info h1{font-size:40px;margin:0;text-transform:uppercase}.info div{display:grid;grid-template-columns:245px 1fr;gap:30px}.info aside section{background:#f1f5f9;border-left:8px solid #f59e0b;padding:18px}.info article section{border-left:4px solid #111827;padding-left:20px}.info h2{font-size:14px;letter-spacing:.14em;text-transform:uppercase}.info p{font-size:13px;line-height:1.5}'
      };
    }
    if (label.includes('compact') || label.includes('sales') || label.includes('fresher')) {
      return {
        html: '<!DOCTYPE html><html><head></head><body><main class="compact"><header><h1>{{fullName}}</h1><p>{{jobTitle}}</p><small>{{email}} / {{phone}}</small></header><section><h2>Profile</h2><p>{{summary}}</p></section><section><h2>Experience</h2><p>{{experience}}</p></section><section><h2>Skills</h2><p>{{skills}}</p></section></main></body></html>',
        css: 'body{margin:0;background:#eef2f7;font-family:Arial,sans-serif}.compact{width:760px;min-height:920px;background:#fff;padding:38px 52px;box-sizing:border-box}.compact header{display:grid;grid-template-columns:1fr auto;border-bottom:5px solid #0f766e;padding-bottom:16px}.compact h1{font-size:32px;margin:0;text-transform:uppercase}.compact header p{color:#0f766e;font-weight:800}.compact small{grid-column:1/-1;color:#64748b}.compact h2{font-size:13px;color:#0f766e;letter-spacing:.16em;text-transform:uppercase}.compact p{font-size:12px;line-height:1.42}'
      };
    }
    if (label.includes('minimal') || label.includes('classic') || label.includes('teacher') || label.includes('healthcare')) {
      const sans = label.includes('minimal');
      return {
        html: '<!DOCTYPE html><html><head></head><body><main class="classic"><header><h1>{{fullName}}</h1><p>{{jobTitle}} | {{email}} | {{phone}}</p></header><section><h2>Summary</h2><p>{{summary}}</p></section><section><h2>Experience</h2><p>{{experience}}</p></section><section><h2>Education</h2><p>{{education}}</p></section><section><h2>Skills</h2><p>{{skills}}</p></section></main></body></html>',
        css: `body{margin:0;background:#f8fafc;font-family:${sans ? 'Inter,Arial,sans-serif' : 'Georgia,serif'}}.classic{width:760px;min-height:980px;background:#fff;padding:58px;box-sizing:border-box}.classic header{border-bottom:2px solid #334155;padding-bottom:16px}.classic h1{font-size:${sans ? '34px' : '25px'};margin:0 0 10px}.classic header p{font-size:12px;color:#334155}.classic h2{border-bottom:1px solid #334155;font-size:16px}.classic p{font-size:13px;line-height:1.55}`
      };
    }
    if (label.includes('executive') || label.includes('ats') || label.includes('template a')) {
      return {
        html: '<!DOCTYPE html><html><head></head><body><main class="exec"><header><h1>{{fullName}}</h1><p>{{jobTitle}}</p><small>{{email}} • {{phone}} • {{location}}</small></header><section><h2>Summary</h2><p>{{summary}}</p></section><section><h2>Professional Experience</h2><p>{{experience}}</p></section><section><h2>Technical Skills</h2><p>{{skills}}</p></section><section><h2>Education</h2><p>{{education}}</p></section></main></body></html>',
        css: 'body{margin:0;background:#e5e7eb;font-family:Georgia,serif}.exec{width:790px;min-height:1020px;background:radial-gradient(circle at 86% 6%,rgba(15,23,42,.1),transparent 250px),#fff;padding:56px;box-sizing:border-box}.exec header{text-align:center;border-bottom:2px solid #111827;padding-bottom:18px}.exec h1{font-size:27px;margin:0;text-transform:uppercase}.exec h2{text-align:center;border-bottom:1px solid #111827;font-size:16px}.exec p{font-size:13px;line-height:1.55}'
      };
    }
    return { html: this.fallbackPreviewHtml(template), css: template.cssStyles || '' };
  }

  canUseTemplate(template: ResumeTemplate): boolean {
    const user = this.authService.getCurrentUser();
    if (!user) {
      return true;
    }
    return !template.premium || user.subscriptionPlan?.toUpperCase() === 'PREMIUM';
  }

  isPremiumLocked(template: ResumeTemplate): boolean {
    const user = this.authService.getCurrentUser();
    return !!user && template.premium && user.subscriptionPlan?.toUpperCase() !== 'PREMIUM';
  }

  templateActionLabel(template: ResumeTemplate): string {
    if (this.creatingTemplateId === template.templateId) {
      return 'Creating...';
    }
    if (!this.authService.checkAuth()) {
      return 'Login to use';
    }
    if (this.isPremiumLocked(template)) {
      return 'Premium only';
    }
    return 'Use template';
  }

  async useTemplate(template: ResumeTemplate): Promise<void> {
    if (!this.authService.checkAuth()) {
      await this.router.navigate(['/auth/login']);
      return;
    }
    if (!this.canUseTemplate(template)) {
      await this.router.navigate(['/settings']);
      return;
    }

    this.creatingTemplateId = template.templateId;
    try {
      const resume = await this.resumeService.createResumeWithStarterSections({
        title: `${template.name} Resume`,
        targetJobTitle: 'Target role',
        templateId: template.templateId,
        language: 'en'
      });
      await this.router.navigate(['/builder', resume.resumeId]);
    } finally {
      this.creatingTemplateId = null;
    }
  }
}
