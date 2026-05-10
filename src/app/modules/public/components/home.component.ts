import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ResumeTemplate } from '../../../core/models';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-home',
  standalone: false,
  template: `
    <section class="landing-page">
      <div class="hero-band">
        <div class="hero-content">
          <div class="hero-copy">
            <p class="eyebrow">ResumeAI workspace</p>
            <h1>AI resume builder for serious job searches</h1>
            <p class="hero-text">
              Write targeted resumes, tune every section with AI, compare job matches, and export polished documents from one focused workspace.
            </p>
            <div class="hero-actions">
              <a mat-flat-button color="primary" [routerLink]="startBuildingRoute">Start building</a>
              <a mat-stroked-button routerLink="/templates">View templates</a>
              <a mat-stroked-button routerLink="/gallery">Browse gallery</a>
            </div>
            <div class="proof-row" aria-label="Platform highlights">
              <div>
                <strong>ATS-ready</strong>
                <span>keyword checks</span>
              </div>
              <div>
                <strong>All-in-one</strong>
                <span>resume workflow</span>
              </div>
              <div>
                <strong>PDF/DOCX</strong>
                <span>clean exports</span>
              </div>
            </div>
          </div>

          <div class="product-visual" aria-label="ResumeAI product preview">
            <div class="workspace-window">
              <div class="window-bar">
                <span></span>
                <span></span>
                <span></span>
                <strong>Resume editor</strong>
              </div>
              <div class="workspace-grid">
                <aside class="editor-panel">
                  <span class="panel-label">Sections</span>
                  <div class="section-row active">
                    <span>Profile</span>
                    <small>AI tuned</small>
                  </div>
                  <div class="section-row">
                    <span>Experience</span>
                    <small>3 roles</small>
                  </div>
                  <div class="section-row">
                    <span>Skills</span>
                    <small>ATS matched</small>
                  </div>
                  <div class="score-card">
                    <span>ATS score</span>
                    <strong>92</strong>
                  </div>
                </aside>

                <main class="resume-preview">
                  <div class="paper">
                    <div class="paper-head">
                      <span></span>
                      <span></span>
                    </div>
                    <div class="paper-line wide"></div>
                    <div class="paper-line"></div>
                    <div class="paper-split">
                      <div></div>
                      <div></div>
                    </div>
                    <div class="paper-line wide"></div>
                    <div class="paper-line short"></div>
                  </div>
                </main>
              </div>
            </div>

            <div class="floating-note">
              <span>AI suggestion</span>
              <strong>Quantify your latest impact with revenue, scale, or time saved.</strong>
            </div>
          </div>
        </div>
      </div>

      <div class="section-wrap">
        <div class="section-heading">
          <p class="eyebrow">Workflow</p>
          <h2>Everything a resume workflow needs, without tool hopping</h2>
        </div>

        <div class="workflow-grid">
          <article class="workflow-card primary">
            <span class="step">01</span>
            <h3>Build with structure</h3>
            <p>Keep profile, experience, education, projects, and skills organized while the live preview stays in sync.</p>
          </article>
          <article class="workflow-card">
            <span class="step">02</span>
            <h3>Improve with AI</h3>
            <p>Generate summaries, rewrite bullet points, check ATS fit, and tailor the resume to a specific job.</p>
          </article>
          <article class="workflow-card">
            <span class="step">03</span>
            <h3>Track opportunities</h3>
            <p>Compare job matches, review recommendations, and keep notifications tied to the work that created them.</p>
          </article>
          <article class="workflow-card">
            <span class="step">04</span>
            <h3>Export confidently</h3>
            <p>Download production-ready files, review export history, and share clean template-based documents.</p>
          </article>
        </div>
      </div>

      <div class="gallery-callout">
        <div>
          <p class="eyebrow">Published resumes</p>
          <h2>See resumes shared from the workspace</h2>
          <p>Browse public examples, review published resume cards, and use them as inspiration before building your own.</p>
        </div>
        <a mat-flat-button color="primary" routerLink="/gallery">Open gallery</a>
      </div>

      <div class="plans-band">
        <div class="section-heading compact">
          <p class="eyebrow">Plans</p>
          <h2>Choose the access level that fits your job search</h2>
          <a mat-stroked-button routerLink="/pricing">Compare plans</a>
        </div>

        <div class="landing-plans-grid">
          <article class="landing-plan">
            <span class="plan-kicker">Starter</span>
            <h3>Free</h3>
            <div class="landing-price">
              <strong>Rs 0</strong>
              <span>forever</span>
            </div>
            <p>Create resumes, use free templates, and run basic checks while you get started.</p>
            <a mat-stroked-button [routerLink]="startBuildingRoute">Start free</a>
          </article>

          <article class="landing-plan premium">
            <span class="plan-kicker">Flexible</span>
            <h3>Premium Monthly</h3>
            <div class="landing-price">
              <strong>Rs 499</strong>
              <span>per month</span>
            </div>
            <p>Unlock premium templates, advanced AI tools, DOCX exports, and job matching.</p>
            <a mat-flat-button color="primary" routerLink="/pricing">Choose monthly</a>
          </article>

          <article class="landing-plan featured">
            <div class="plan-topline">
              <span class="plan-kicker">Offer</span>
              <span class="value-tag">Best value</span>
            </div>
            <h3>Premium Yearly</h3>
            <div class="landing-price">
              <strong>Rs 4,999</strong>
              <span>per year</span>
            </div>
            <p>Get the full Premium workflow for a full year with a lower effective price.</p>
            <a mat-flat-button color="primary" routerLink="/pricing">Choose yearly</a>
          </article>
        </div>
      </div>

      <div class="template-band">
        <div class="section-heading compact">
          <p class="eyebrow">Templates</p>
          <h2>Start from a layout that already feels polished</h2>
          <a mat-stroked-button routerLink="/templates">Browse all templates</a>
        </div>

        <div class="template-grid" *ngIf="popularTemplates.length; else fallbackTemplates">
          <article class="template-card" *ngFor="let template of popularTemplates.slice(0, 3); let index = index">
            <div class="template-preview">
              <img
                [src]="templatePreviewImage(template, index)"
                [alt]="template.name + ' resume template preview'"
                (error)="useFallbackTemplateImage($event, index)"
                loading="lazy">
            </div>
            <div>
              <h3>{{ template.name }}</h3>
              <p>{{ template.description || 'A clean, production-ready resume layout for modern applications.' }}</p>
            </div>
          </article>
        </div>

        <ng-template #fallbackTemplates>
          <div class="template-grid">
            <article class="template-card">
              <div class="template-preview executive">
                <img src="/assets/resume-previews/executive-resume.svg" alt="Executive resume template preview" loading="lazy">
              </div>
              <div>
                <h3>Executive</h3>
                <p>Confident hierarchy for leadership, strategy, and senior operator roles.</p>
              </div>
            </article>
            <article class="template-card">
              <div class="template-preview technical">
                <img src="/assets/resume-previews/ats-resume.svg" alt="Technical resume template preview" loading="lazy">
              </div>
              <div>
                <h3>Technical</h3>
                <p>Dense, scannable structure for engineering, product, and data resumes.</p>
              </div>
            </article>
            <article class="template-card">
              <div class="template-preview modern">
                <img src="/assets/resume-previews/software-resume.svg" alt="Modern resume template preview" loading="lazy">
              </div>
              <div>
                <h3>Modern</h3>
                <p>Balanced layout with clean spacing for general professional applications.</p>
              </div>
            </article>
          </div>
        </ng-template>
      </div>
    </section>
  `,
  styles: [`
    .landing-page {
      background:
        linear-gradient(180deg, color-mix(in srgb, var(--surface-soft) 74%, transparent), transparent 520px),
        var(--bg);
      min-height: 100%;
      overflow: hidden;
    }

    .hero-band,
    .section-wrap,
    .gallery-callout,
    .plans-band,
    .template-band {
      width: min(1500px, calc(100% - 3rem));
      margin: 0 auto;
    }

    .hero-band {
      padding: clamp(2.5rem, 6vw, 5.25rem) 0 clamp(2rem, 4vw, 3.5rem);
    }

    .hero-content {
      align-items: center;
      display: grid;
      gap: clamp(2rem, 5vw, 4.5rem);
      grid-template-columns: minmax(0, 0.96fr) minmax(420px, 1.04fr);
    }

    .hero-copy {
      min-width: 0;
    }

    .eyebrow {
      color: var(--accent-strong);
      font-size: 0.78rem;
      font-weight: 900;
      letter-spacing: 0.12em;
      margin: 0 0 0.75rem;
      text-transform: uppercase;
    }

    h1,
    h2,
    h3,
    p {
      margin-top: 0;
    }

    h1 {
      color: var(--text);
      font-size: clamp(2.65rem, 5.2vw, 5.4rem);
      line-height: 0.96;
      margin-bottom: 1.1rem;
      max-width: 760px;
    }

    .hero-text {
      color: var(--muted);
      font-size: clamp(1.05rem, 1.5vw, 1.24rem);
      line-height: 1.65;
      margin-bottom: 1.45rem;
      max-width: 650px;
    }

    .hero-actions,
    .section-heading.compact {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    .hero-actions a {
      min-height: 48px;
      min-width: 150px;
      justify-content: center;
    }

    .proof-row {
      display: grid;
      gap: 0.75rem;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      margin-top: clamp(1.75rem, 4vw, 3rem);
      max-width: 650px;
    }

    .proof-row div {
      border-left: 2px solid color-mix(in srgb, var(--accent) 38%, var(--border));
      padding-left: 0.85rem;
    }

    .proof-row strong,
    .proof-row span {
      display: block;
    }

    .proof-row strong {
      color: var(--text);
      font-size: 1.08rem;
      margin-bottom: 0.2rem;
    }

    .proof-row span {
      color: var(--muted);
      font-size: 0.9rem;
    }

    .product-visual {
      min-height: 520px;
      position: relative;
    }

    .workspace-window {
      background: color-mix(in srgb, var(--panel) 95%, var(--accent) 5%);
      border: 1px solid color-mix(in srgb, var(--border) 78%, var(--accent) 22%);
      border-radius: 8px;
      box-shadow: 0 28px 70px rgba(15, 23, 42, 0.16);
      overflow: hidden;
      position: relative;
    }

    .window-bar {
      align-items: center;
      background: var(--panel-strong);
      border-bottom: 1px solid var(--border);
      display: flex;
      gap: 0.45rem;
      min-height: 42px;
      padding: 0 1rem;
    }

    .window-bar span {
      background: #ef6f6c;
      border-radius: 999px;
      display: inline-flex;
      height: 0.62rem;
      width: 0.62rem;
    }

    .window-bar span:nth-child(2) {
      background: #f4bf4f;
    }

    .window-bar span:nth-child(3) {
      background: #45b97c;
    }

    .window-bar strong {
      color: var(--muted);
      font-size: 0.8rem;
      margin-left: 0.55rem;
    }

    .workspace-grid {
      display: grid;
      grid-template-columns: 220px minmax(0, 1fr);
      min-height: 430px;
    }

    .editor-panel {
      background: color-mix(in srgb, var(--surface-soft) 72%, var(--panel));
      border-right: 1px solid var(--border);
      display: grid;
      gap: 0.75rem;
      align-content: start;
      padding: 1.1rem;
    }

    .panel-label,
    .floating-note span {
      color: var(--accent-strong);
      font-size: 0.72rem;
      font-weight: 900;
      letter-spacing: 0.1em;
      text-transform: uppercase;
    }

    .section-row,
    .score-card {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 0.85rem;
    }

    .section-row {
      display: grid;
      gap: 0.2rem;
    }

    .section-row.active {
      border-color: color-mix(in srgb, var(--accent) 48%, var(--border));
      box-shadow: inset 3px 0 0 var(--accent);
    }

    .section-row span {
      color: var(--text);
      font-weight: 800;
    }

    .section-row small,
    .template-card p,
    .workflow-card p {
      color: var(--muted);
    }

    .score-card {
      align-items: end;
      display: flex;
      justify-content: space-between;
      margin-top: 0.55rem;
    }

    .score-card span {
      color: var(--muted);
      font-size: 0.86rem;
      font-weight: 700;
    }

    .score-card strong {
      color: var(--accent-strong);
      font-size: 2.2rem;
      line-height: 1;
    }

    .resume-preview {
      display: grid;
      place-items: center;
      padding: clamp(1.25rem, 3vw, 2rem);
    }

    .paper {
      aspect-ratio: 0.76;
      background: #ffffff;
      border: 1px solid #d8dee8;
      border-radius: 8px;
      box-shadow: 0 18px 48px rgba(15, 23, 42, 0.14);
      display: grid;
      gap: 0.8rem;
      max-width: 315px;
      padding: 1.4rem;
      width: min(78%, 315px);
    }

    .paper-head {
      display: grid;
      gap: 0.55rem;
    }

    .paper-head span,
    .paper-line,
    .paper-split div {
      background: #dce6f3;
      border-radius: 999px;
      display: block;
      height: 0.62rem;
    }

    .paper-head span:first-child {
      background: #0f766e;
      height: 1rem;
      width: 68%;
    }

    .paper-head span:last-child {
      width: 46%;
    }

    .paper-line {
      width: 82%;
    }

    .paper-line.wide {
      width: 100%;
    }

    .paper-line.short {
      width: 55%;
    }

    .paper-split {
      display: grid;
      gap: 0.7rem;
      grid-template-columns: 0.7fr 1fr;
    }

    .paper-split div {
      height: 7.2rem;
      border-radius: 8px;
    }

    .floating-note {
      background: #ffffff;
      border: 1px solid #cfd8e6;
      border-radius: 8px;
      bottom: 1.2rem;
      box-shadow: 0 18px 44px rgba(15, 23, 42, 0.18);
      display: grid;
      gap: 0.4rem;
      max-width: 300px;
      padding: 1rem;
      position: absolute;
      right: 0.9rem;
    }

    .floating-note strong {
      color: #172033;
      font-size: 0.94rem;
      line-height: 1.4;
    }

    .section-wrap,
    .template-band {
      padding: clamp(2rem, 4vw, 3.2rem) 0;
    }

    .section-heading {
      margin-bottom: 1.2rem;
      max-width: 760px;
    }

    .section-heading.compact {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      justify-content: space-between;
      max-width: none;
    }

    .section-heading.compact h2,
    .section-heading.compact .eyebrow {
      grid-column: 1;
    }

    .section-heading h2 {
      font-size: clamp(1.8rem, 3vw, 3rem);
      line-height: 1.06;
      margin: 0;
    }

    .section-heading.compact h2 {
      font-size: clamp(1.7rem, 2.6vw, 2.65rem);
      max-width: 820px;
    }

    .section-heading.compact a {
      align-self: end;
      grid-column: 2;
      grid-row: 1 / span 2;
      justify-content: center;
      min-height: 44px;
      min-width: 170px;
    }

    .workflow-grid {
      display: grid;
      gap: 1rem;
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }

    .workflow-card,
    .template-card {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 8px;
      box-shadow: 0 14px 34px rgba(15, 23, 42, 0.07);
    }

    .workflow-card {
      display: grid;
      gap: 0.8rem;
      min-height: 245px;
      padding: 1.25rem;
    }

    .workflow-card.primary {
      background: color-mix(in srgb, var(--accent) 9%, var(--panel));
      border-color: color-mix(in srgb, var(--accent) 38%, var(--border));
    }

    .step {
      align-items: center;
      background: var(--accent-soft);
      border: 1px solid color-mix(in srgb, var(--accent) 30%, var(--border));
      border-radius: 999px;
      color: var(--accent-strong);
      display: inline-flex;
      font-weight: 900;
      height: 2.3rem;
      justify-content: center;
      width: 2.8rem;
    }

    .workflow-card h3,
    .template-card h3 {
      font-size: 1.15rem;
      line-height: 1.25;
      margin: 0;
    }

    .workflow-card p,
    .template-card p {
      line-height: 1.55;
      margin: 0;
    }

    .gallery-callout {
      align-items: center;
      background:
        linear-gradient(135deg, color-mix(in srgb, var(--accent) 13%, transparent), transparent 58%),
        var(--panel);
      border: 1px solid color-mix(in srgb, var(--accent) 28%, var(--border));
      border-radius: 8px;
      box-shadow: 0 16px 36px rgba(15, 23, 42, 0.08);
      display: flex;
      gap: 1.5rem;
      justify-content: space-between;
      padding: clamp(1.25rem, 3vw, 2rem);
    }

    .gallery-callout h2 {
      font-size: clamp(1.45rem, 2.3vw, 2.3rem);
      line-height: 1.08;
      margin-bottom: 0.55rem;
    }

    .gallery-callout p:last-child {
      color: var(--muted);
      line-height: 1.55;
      margin: 0;
      max-width: 680px;
    }

    .gallery-callout a {
      flex: 0 0 auto;
      min-height: 44px;
      min-width: 140px;
      justify-content: center;
    }

    .plans-band {
      padding: clamp(2rem, 4vw, 3.2rem) 0;
    }

    .landing-plans-grid {
      display: grid;
      gap: 1rem;
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .landing-plan {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 8px;
      box-shadow: 0 14px 34px rgba(15, 23, 42, 0.07);
      display: grid;
      gap: 0.9rem;
      grid-template-rows: auto auto auto 1fr auto;
      min-height: 330px;
      overflow: hidden;
      padding: 1.25rem;
      position: relative;
    }

    .landing-plan::before {
      background: #dbe8e6;
      content: '';
      height: 5px;
      inset: 0 0 auto;
      position: absolute;
    }

    .landing-plan.premium::before {
      background: linear-gradient(90deg, #0f766e, #2563eb);
    }

    .landing-plan.featured {
      border-color: color-mix(in srgb, var(--accent) 44%, var(--border));
      box-shadow: 0 18px 42px rgba(15, 118, 110, 0.13);
    }

    .landing-plan.featured::before {
      background: linear-gradient(90deg, #0f766e, #f59e0b);
    }

    .plan-topline {
      align-items: center;
      display: flex;
      justify-content: space-between;
      gap: 0.75rem;
    }

    .plan-kicker {
      color: var(--accent-strong);
      font-size: 0.74rem;
      font-weight: 900;
      letter-spacing: 0.1em;
      text-transform: uppercase;
    }

    .value-tag {
      background: #fff4cc;
      border: 1px solid #f2cf74;
      border-radius: 999px;
      color: #533600 !important;
      display: inline-flex;
      font-size: 0.74rem;
      font-weight: 900;
      line-height: 1;
      padding: 0.25rem 0.55rem;
      text-shadow: none;
      white-space: nowrap;
    }

    :host-context(.dark-theme) .value-tag {
      background: #fff4cc !important;
      border-color: #f2cf74 !important;
      color: #533600 !important;
    }

    .landing-price {
      align-items: baseline;
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
    }

    .landing-price strong {
      color: var(--text);
      font-size: 2rem;
      line-height: 1;
    }

    .landing-price span,
    .landing-plan p {
      color: var(--muted);
      line-height: 1.5;
      margin: 0;
    }

    .landing-plan a {
      align-self: end;
      justify-content: center;
      min-height: 44px;
      width: 100%;
    }

    .template-band {
      background: linear-gradient(180deg, transparent, color-mix(in srgb, var(--surface-soft) 78%, transparent));
      padding-bottom: clamp(3rem, 5vw, 5rem);
    }

    .template-grid {
      display: grid;
      gap: 1.15rem;
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .template-card {
      display: grid;
      gap: 0;
      overflow: hidden;
      transition: border-color 160ms ease, box-shadow 160ms ease, transform 160ms ease;
    }

    .template-card:hover {
      border-color: color-mix(in srgb, var(--accent) 34%, var(--border));
      box-shadow: 0 20px 46px rgba(15, 23, 42, 0.12);
      transform: translateY(-2px);
    }

    .template-card > div:last-child {
      padding: 1.1rem;
    }

    .template-preview {
      align-items: center;
      aspect-ratio: 16 / 10;
      background: #f8fafc;
      display: flex;
      justify-content: center;
      overflow: hidden;
    }

    .template-preview img {
      display: block;
      height: 100%;
      object-fit: cover;
      width: 100%;
    }

    :host-context(.dark-theme) .landing-page {
      background: #0b1120;
    }

    :host-context(.dark-theme) .workspace-window,
    :host-context(.dark-theme) .workflow-card,
    :host-context(.dark-theme) .landing-plan,
    :host-context(.dark-theme) .template-card {
      box-shadow: 0 22px 52px rgba(0, 0, 0, 0.34);
    }

    :host-context(.dark-theme) .paper,
    :host-context(.dark-theme) .floating-note {
      box-shadow: 0 22px 52px rgba(0, 0, 0, 0.38);
    }

    @media (max-width: 1100px) {
      .hero-content {
        grid-template-columns: 1fr;
      }

      .product-visual {
        min-height: auto;
      }

      .workflow-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .landing-plans-grid {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 760px) {
      .hero-band,
      .section-wrap,
      .gallery-callout,
      .plans-band,
      .template-band {
        width: min(100% - 1rem, 1500px);
      }

      .proof-row,
      .landing-plans-grid,
      .template-grid,
      .workflow-grid,
      .workspace-grid {
        grid-template-columns: 1fr;
      }

      .workspace-grid {
        min-height: auto;
      }

      .editor-panel {
        border-right: 0;
        border-bottom: 1px solid var(--border);
      }

      .floating-note {
        margin-top: 1rem;
        max-width: none;
        position: static;
      }

      .paper {
        width: min(88%, 300px);
      }

      .section-heading.compact {
        align-items: flex-start;
        display: flex;
        flex-direction: column;
      }

      .gallery-callout {
        align-items: stretch;
        flex-direction: column;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HomeComponent implements OnInit {
  popularTemplates: ResumeTemplate[] = [];
  private readonly landingTemplateImages = [
    '/assets/resume-previews/executive-resume.svg',
    '/assets/resume-previews/ats-resume.svg',
    '/assets/resume-previews/software-resume.svg'
  ];

  constructor(
    private readonly apiService: ApiService,
    private readonly authService: AuthService
  ) {}

  ngOnInit(): void {
    void this._initAsync();
  }

  private async _initAsync(): Promise<void> {
    try {
      this.popularTemplates = await firstValueFrom(this.apiService.getPopularTemplates());
    } catch {
      this.popularTemplates = [];
    }
  }

  landingTemplateImage(index: number): string {
    return this.landingTemplateImages[index % this.landingTemplateImages.length];
  }

  templatePreviewImage(template: ResumeTemplate, index: number): string {
    return template.thumbnailUrl?.trim() || this.landingTemplateImage(index);
  }

  useFallbackTemplateImage(event: Event, index: number): void {
    const image = event.target as HTMLImageElement | null;
    if (!image) {
      return;
    }
    const fallback = this.landingTemplateImage(index);
    if (image.src.endsWith(fallback)) {
      return;
    }
    image.src = fallback;
  }

  get startBuildingRoute(): string {
    return this.authService.checkAuth() ? '/builder' : '/auth/register';
  }
}
