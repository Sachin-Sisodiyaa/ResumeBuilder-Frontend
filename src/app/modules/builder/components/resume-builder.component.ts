import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ExportJob, AtsResponse, Resume, ResumeSection, ResumeTemplate, User } from '../../../core/models';
import { AiService } from '../../../core/services/ai.service';
import { ApiService } from '../../../core/services/api.service';
import { ResumeService } from '../../../core/services/resume.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-resume-builder',
  standalone: false,
  template: `
    <section class="page-shell builder-shell">
      <app-header
        eyebrow="Builder"
        [title]="resume?.title || 'Resume builder'"
        subtitle="Update resume details, edit sections, use AI help, and watch the live resume preview from one focused workspace."
        [showBack]="true"
        backLabel="Resumes"
        backLink="/resumes">
      </app-header>

      <mat-card class="panel empty-builder" *ngIf="!loading && !resume">
        <h3>No resume selected</h3>
        <p class="muted">
          Create a new resume here, or open an existing resume so the builder can load sections,
          AI tools, ATS scoring, and export controls.
        </p>
        <p class="error-text" *ngIf="error">{{ error }}</p>
        <div class="actions">
          <button mat-flat-button color="primary" type="button" (click)="createResume()" [disabled]="saving">
            {{ saving ? 'Creating...' : 'Create new resume' }}
          </button>
          <a mat-stroked-button routerLink="/resumes">Open library</a>
        </div>
      </mat-card>

      <mat-card class="panel empty-builder" *ngIf="loading">
        <mat-progress-bar mode="indeterminate"></mat-progress-bar>
        <p class="muted">Loading resume workspace...</p>
      </mat-card>

      <div class="builder-layout pro-builder" *ngIf="!loading && resume">
        <mat-card class="panel column sections-column">
          <div class="row-between column-heading">
            <div>
              <h3>Sections</h3>
              <p class="muted">{{ sections.length }} blocks</p>
            </div>
            <button mat-stroked-button type="button" (click)="startNewSection()">Add</button>
          </div>
          <p class="error-text" *ngIf="sectionError">{{ sectionError }}</p>
          <div class="empty-section-note" *ngIf="!sections.length">
            <p class="muted">This resume has no sections yet.</p>
            <button mat-flat-button color="primary" type="button" (click)="addStarterSections()" [disabled]="saving">
              Add starter sections
            </button>
          </div>
          <div cdkDropList cdkDropListOrientation="horizontal" class="section-list" (cdkDropListDropped)="drop($event)">
            <div
              cdkDrag
              class="section-item"
              [class.selected]="selectedSection?.sectionId === section.sectionId"
              *ngFor="let section of sections"
              (click)="selectSection(section)">
              <div class="row-between">
                <strong>{{ section.title }}</strong>
                <mat-slide-toggle
                  [checked]="section.visible"
                  (click)="$event.stopPropagation()"
                  (change)="toggleVisibility(section)">
                </mat-slide-toggle>
              </div>
              <div class="section-meta">
                <span>{{ section.sectionType }}</span>
                <span>Order {{ section.displayOrder }}</span>
              </div>
              <div class="section-actions">
                <button mat-button color="warn" type="button" (click)="$event.stopPropagation(); deleteSection(section)">Delete</button>
              </div>
            </div>
          </div>
        </mat-card>

        <mat-card class="panel column editor-column">
          <form class="resume-basics" *ngIf="resumeForm as basicsForm" [formGroup]="basicsForm" (ngSubmit)="saveResumeDetails()" novalidate>
            <div class="row-between basics-heading">
              <div>
                <span class="section-kicker">Resume info</span>
                <h3>Basics</h3>
              </div>
              <button mat-stroked-button type="submit" [disabled]="saving || basicsForm.invalid">Save info</button>
            </div>
            <div class="form-grid basics-grid">
              <mat-form-field appearance="outline">
                <mat-label>Resume title</mat-label>
                <input matInput formControlName="title" autocomplete="off">
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Target job title</mat-label>
                <input matInput formControlName="targetJobTitle" autocomplete="off">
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
          </form>

          <div class="editor-heading">
            <div>
              <span class="section-kicker">Content</span>
              <h3>{{ selectedSection ? 'Edit section' : 'New section' }}</h3>
            </div>
            <div class="editor-nav">
              <span class="section-position" *ngIf="sections.length && selectedSection">
                {{ selectedSectionPosition }} / {{ sections.length }}
              </span>
              <button mat-stroked-button type="button" (click)="selectPreviousSection()" [disabled]="!hasPreviousSection || saving">
                Previous
              </button>
              <button mat-stroked-button type="button" (click)="selectNextSection()" [disabled]="!hasNextSection || saving">
                Next
              </button>
              <span class="save-state" *ngIf="saving">Saving...</span>
            </div>
          </div>
          <form [formGroup]="sectionForm" (ngSubmit)="saveSection()">
            <div class="form-grid">
              <mat-form-field appearance="outline">
                <mat-label>Section type</mat-label>
                <mat-select formControlName="sectionType">
                  <mat-option value="SUMMARY">Summary</mat-option>
                  <mat-option value="EXPERIENCE">Experience</mat-option>
                  <mat-option value="EDUCATION">Education</mat-option>
                  <mat-option value="SKILLS">Skills</mat-option>
                  <mat-option value="CERTIFICATIONS">Certifications</mat-option>
                  <mat-option value="PROJECTS">Projects</mat-option>
                  <mat-option value="LANGUAGES">Languages</mat-option>
                  <mat-option value="VOLUNTEER">Volunteer</mat-option>
                  <mat-option value="CUSTOM">Custom</mat-option>
                </mat-select>
                <mat-error *ngIf="sectionForm.controls.sectionType.hasError('required')">Section type is required.</mat-error>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Title</mat-label>
                <input matInput formControlName="title">
                <mat-error *ngIf="sectionForm.controls.title.hasError('required')">Title is required.</mat-error>
              </mat-form-field>
            </div>
            <mat-form-field appearance="outline" class="full-width content-field">
              <mat-label>Section content</mat-label>
              <textarea matInput rows="9" formControlName="content"></textarea>
              <mat-error *ngIf="sectionForm.controls.content.hasError('required')">Content is required.</mat-error>
            </mat-form-field>
            <div class="actions">
              <button mat-flat-button color="primary" type="submit" [disabled]="saving">
                {{ selectedSection ? 'Save section' : 'Create section' }}
              </button>
              <button mat-stroked-button type="button" (click)="generateSummary()" [disabled]="saving">AI summary</button>
              <button mat-stroked-button type="button" (click)="generateBullets()" [disabled]="saving">AI bullets</button>
              <button mat-stroked-button type="button" (click)="improveSection()" [disabled]="saving">
                {{ canUsePremiumAi ? 'Improve' : 'Improve locked' }}
              </button>
            </div>
          </form>
        </mat-card>

        <mat-card class="panel column preview-column">
          <div class="row-between preview-header">
            <div>
              <h3>Resume preview</h3>
              <p class="muted">{{ template?.name || 'Clean resume layout' }}</p>
            </div>
            <span class="score-pill">ATS {{ resume.atsScore || 0 }}</span>
          </div>
          <div class="paper-scroll">
            <div class="resume-paper" [ngClass]="previewTemplateClass">
              <header class="paper-header">
                <h2
                  contenteditable="true"
                  spellcheck="true"
                  (blur)="saveResumeTextField('title', $event)">
                  {{ liveResumeTitle }}
                </h2>
                <p
                  contenteditable="true"
                  spellcheck="true"
                  (blur)="saveResumeTextField('targetJobTitle', $event)">
                  {{ liveTargetJobTitle }}
                </p>
                <div class="paper-contact">
                  <span *ngIf="currentUser?.phone">{{ currentUser?.phone }}</span>
                  <span *ngIf="currentUser?.email">{{ currentUser?.email }}</span>
                  <span>{{ currentUser?.fullName || currentUser?.email || 'New York, NY' }}</span>
                </div>
              </header>
              <div class="paper-body">
                <aside class="paper-sidebar" *ngIf="usesSidebarLayout">
                  <section class="paper-section" *ngFor="let section of sidebarSections">
                    <h4
                      contenteditable="true"
                      spellcheck="true"
                      (blur)="savePreviewSectionTitle(section, $event)">
                      {{ section.title }}
                    </h4>
                    <p
                      contenteditable="true"
                      spellcheck="true"
                      (focus)="selectPreviewSection(section)"
                      (blur)="savePreviewSectionContent(section, $event)">
                      {{ section.content }}
                    </p>
                  </section>
                </aside>
                <main class="paper-main">
                  <section class="paper-section" *ngFor="let section of mainSections">
                    <h4
                      contenteditable="true"
                      spellcheck="true"
                      (blur)="savePreviewSectionTitle(section, $event)">
                      {{ section.title }}
                    </h4>
                    <p
                      contenteditable="true"
                      spellcheck="true"
                      (focus)="selectPreviewSection(section)"
                      (blur)="savePreviewSectionContent(section, $event)">
                      {{ section.content }}
                    </p>
                  </section>
                </main>
              </div>
            </div>
          </div>
          <div class="preview-tools ai-preview-tools">
            <div class="tool-card preview-output">
              <strong>AI output</strong>
              <p class="error-text" *ngIf="error">{{ error }}</p>
              <mat-progress-bar *ngIf="saving" mode="indeterminate"></mat-progress-bar>
              <pre class="preview-pre">{{ aiOutput }}</pre>
            </div>
          </div>
        </mat-card>
      </div>

      <mat-card class="panel tool-card score-tool ats-row-card" *ngIf="!loading && resume">
        <div class="score-copy">
          <span class="section-kicker">Review</span>
          <strong>ATS score</strong>
          <p class="muted">Paste a job description to check how well your resume matches.</p>
          <mat-form-field appearance="outline" class="full-width ats-jd-compact">
            <mat-label>Paste job description</mat-label>
            <textarea matInput rows="2" [(ngModel)]="atsJobDescription" placeholder="Paste job description for ATS analysis..."></textarea>
          </mat-form-field>
          <button mat-flat-button color="primary" class="ats-check-btn" type="button" [disabled]="saving" (click)="checkAts()">Check ATS</button>
        </div>
        <div class="score-meter" [class.strong]="(resume.atsScore || 0) >= 80" [class.medium]="(resume.atsScore || 0) >= 50 && (resume.atsScore || 0) < 80">
          <span>{{ resume.atsScore || 0 }}</span>
          <small>/100</small>
        </div>
        <div class="score-footer">
          <span>{{ atsScoreLabel }}</span>
        </div>
        <div class="ats-feedback-compact" *ngIf="atsResult">
          <p class="ats-fb-text">{{ atsResult.feedback }}</p>
          <div class="ats-missing" *ngIf="atsResult.missingKeywords?.length">
            <span class="ats-keyword" *ngFor="let kw of atsResult.missingKeywords.slice(0, 8)">{{ kw }}</span>
          </div>
        </div>
      </mat-card>

      <div class="builder-tools-pair" *ngIf="!loading && resume">
        <mat-card class="panel tool-card">
          <span class="section-kicker">Download</span>
          <strong>Exports</strong>
          <p class="muted">{{ exportMessage || 'Generate files from the current resume.' }}</p>
          <div class="actions compact-actions" [class.single-export]="!canExportAll">
            <button mat-stroked-button type="button" (click)="exportResume('pdf')">PDF</button>
            <button mat-stroked-button type="button" (click)="exportResume('docx')" *ngIf="canExportAll">DOCX</button>
            <button mat-stroked-button type="button" (click)="exportResume('json')" *ngIf="canExportAll">JSON</button>
          </div>
          <div class="export-actions">
            <a *ngIf="latestExport?.fileUrl" mat-stroked-button color="primary" [href]="latestExport?.fileUrl" target="_blank" rel="noopener">Download file</a>
          </div>
        </mat-card>

        <mat-card class="panel tool-card">
          <span class="section-kicker">AI tools</span>
          <strong>Premium tools</strong>
          <p class="muted">Generate supporting documents or adapt this resume for another role.</p>
          <div class="actions compact-actions">
            <button mat-stroked-button type="button" (click)="generateCoverLetter()">Cover letter</button>
            <button mat-stroked-button type="button" (click)="tailorForJob()">Tailor resume</button>
            <button mat-stroked-button type="button" (click)="translateResume()">Translate</button>
          </div>
        </mat-card>
      </div>

      <div class="upgrade-backdrop" *ngIf="showUpgradePrompt" (click)="closeUpgradePrompt()"></div>
      <section
        class="upgrade-dialog panel"
        *ngIf="showUpgradePrompt"
        role="dialog"
        aria-modal="true"
        aria-labelledby="upgrade-title"
        (click)="$event.stopPropagation()">
        <span class="section-kicker">Premium required</span>
        <h3 id="upgrade-title">Upgrade to Premium</h3>
        <p class="muted">
          {{ upgradePromptMessage }}
        </p>
        <div class="upgrade-actions">
          <button mat-flat-button color="primary" type="button" (click)="goToPlans()">View plans</button>
          <button mat-stroked-button type="button" (click)="closeUpgradePrompt()">Not now</button>
        </div>
      </section>
    </section>
  `,
  styles: [`
    .builder-layout {
      display: grid;
      grid-template-areas:
        "editor preview"
        "sections sections";
      grid-template-columns: minmax(520px, 0.95fr) minmax(560px, 1.05fr);
      grid-template-rows: minmax(650px, calc(100vh - 260px)) auto;
      gap: 1rem;
      align-items: start;
      min-height: 0;
      min-width: 0;
      width: 100%;
    }

    .builder-shell {
      max-width: 100%;
      overflow-x: hidden;
    }

    .column {
      height: 100%;
      min-width: 0;
      overflow: hidden;
    }

    .sections-column,
    .editor-column,
    .preview-column {
      display: flex;
      flex-direction: column;
    }

    .sections-column {
      grid-area: sections;
      min-height: 0;
    }

    .editor-column {
      grid-area: editor;
    }

    .preview-column {
      grid-area: preview;
      padding: 1rem;
      min-width: 0;
    }

    .preview-column h3 {
      margin: 0;
    }

    .preview-header {
      flex: 0 0 auto;
      margin-bottom: 1rem;
    }

    .preview-header .muted {
      margin: 0.25rem 0 0;
    }

    .score-pill {
      background: var(--accent-soft);
      border: 1px solid color-mix(in srgb, var(--accent) 28%, var(--border));
      border-radius: 999px;
      color: var(--accent-strong);
      font-weight: 800;
      padding: 0.35rem 0.65rem;
    }

    .section-list {
      display: flex;
      flex: 1 1 auto;
      gap: 0.55rem;
      margin-bottom: 0;
      min-width: 0;
      overflow-x: auto;
      overflow-y: hidden;
      padding: 0.15rem 0.25rem 0.35rem;
      scroll-snap-type: x proximity;
    }

    .column-heading {
      flex: 0 0 auto;
      margin-bottom: 0.85rem;
    }

    .column-heading h3,
    .column-heading p,
    .basics-heading h3,
    .editor-heading h3 {
      margin: 0;
    }

    .column-heading button,
    .basics-heading button {
      min-height: 36px;
    }

    .section-item {
      border: 1px solid var(--border);
      border-radius: 8px;
      cursor: pointer;
      display: grid;
      flex: 0 0 260px;
      gap: 0.35rem;
      min-height: 142px;
      padding: 0.72rem;
      scroll-snap-align: start;
      transition: background 160ms ease, border-color 160ms ease, transform 160ms ease;
    }

    .section-item:hover,
    .section-item.selected {
      background: var(--accent-soft);
      border-color: color-mix(in srgb, var(--accent) 38%, var(--border));
    }

    .section-item:hover {
      transform: translateY(-1px);
    }

    .section-item strong {
      line-height: 1.25;
    }

    .section-meta {
      color: var(--muted);
      display: flex;
      flex-wrap: wrap;
      font-size: 0.82rem;
      gap: 0.5rem;
    }

    .section-actions {
      display: flex;
      justify-content: flex-end;
    }

    .section-actions button {
      min-height: 30px;
      padding-inline: 0.45rem;
    }

    .resume-basics {
      border-bottom: 1px solid var(--border);
      display: grid;
      flex: 0 0 auto;
      gap: 0.85rem;
      margin-bottom: 1rem;
      padding-bottom: 1rem;
    }

    .basics-grid {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 150px;
    }

    .editor-column {
      overflow: auto;
    }

    .editor-heading {
      align-items: flex-start;
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 0.8rem;
    }

    .editor-nav {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      justify-content: flex-end;
    }

    .editor-nav button {
      min-height: 34px;
      padding-inline: 0.7rem;
    }

    .save-state {
      color: var(--muted);
      font-size: 0.9rem;
      font-weight: 700;
    }

    .section-position {
      color: var(--muted);
      font-size: 0.86rem;
      font-weight: 800;
      white-space: nowrap;
    }

    .section-kicker {
      color: var(--accent-strong);
      display: inline-block;
      font-size: 0.72rem;
      font-weight: 900;
      letter-spacing: 0.09em;
      margin-bottom: 0.25rem;
      text-transform: uppercase;
    }

    .content-field textarea {
      line-height: 1.55;
      resize: vertical;
    }

    .empty-section-note {
      border: 1px dashed var(--border);
      border-radius: 8px;
      display: grid;
      gap: 0.85rem;
      margin-bottom: 1rem;
      padding: 1rem;
    }

    .empty-section-note p {
      margin: 0;
    }

    .row-between {
      display: flex;
      justify-content: space-between;
      gap: 0.75rem;
      align-items: center;
    }

    .full-width {
      width: 100%;
    }

    .preview-pre {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      margin: 0;
    }

    .actions button,
    .actions a {
      min-height: 44px;
    }

    .compact-action {
      min-height: 38px !important;
      padding-inline: 0.85rem !important;
      white-space: nowrap;
    }

    .compact-actions {
      gap: 0.45rem;
    }

    .compact-actions button,
    .compact-actions a {
      min-height: 36px;
      padding-inline: 0.7rem;
      font-size: 0.88rem;
    }

    .single-export {
      justify-content: center;
    }

    .single-export button {
      min-width: 120px;
    }

    .ats-score {
      margin: 0.45rem 0 0;
      color: var(--muted);
      font-size: 1.15rem;
      font-weight: 700;
    }

    .ats-missing {
      display: flex;
      flex-wrap: wrap;
      gap: 0.3rem;
      align-items: center;
    }

    .ats-keyword {
      display: inline-block;
      padding: 0.15rem 0.45rem;
      border-radius: 999px;
      background: rgba(239, 68, 68, 0.1);
      color: var(--danger);
      font-size: 0.72rem;
      font-weight: 600;
    }

    .preview-tools {
      display: grid;
      flex: 0 0 auto;
      gap: 0.45rem;
      margin-top: 0.85rem;
    }

    .ai-preview-tools {
      max-height: 112px;
      overflow: auto;
    }

    .tool-card {
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 0.85rem;
    }

    .preview-output {
      min-height: 80px;
    }

    .paper-scroll {
      flex: 1 1 auto;
      overflow: auto;
      padding-right: 0.25rem;
    }

    .resume-paper {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 2px;
      box-shadow: 0 18px 36px rgba(15, 23, 42, 0.16);
      color: #121826;
      display: grid;
      margin-top: 0.25rem;
      min-height: 860px;
      padding: 2.1rem 2.4rem;
      width: min(100%, 760px);
      margin-inline: auto;
    }

    .builder-tools-pair {
      display: grid;
      gap: 1rem;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      margin-top: 1rem;
    }

    .builder-tools-pair .tool-card {
      align-content: start;
      display: grid;
      gap: 0.45rem;
    }

    .ats-row-card {
      margin-top: 1rem;
    }

    .ats-jd-compact {
      margin-top: 0.25rem;
      margin-bottom: -0.5rem;
    }

    .ats-check-btn {
      min-height: 36px;
    }

    .ats-feedback-compact {
      grid-column: 1 / -1;
      padding: 0.6rem;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--surface-soft);
    }

    .ats-fb-text {
      margin: 0 0 0.35rem;
      font-size: 0.82rem;
      line-height: 1.4;
    }

    .score-tool {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: start;
      gap: 0.75rem;
      position: relative;
    }

    .score-copy {
      min-width: 0;
    }

    .score-copy p {
      margin: 0.35rem 0 0;
    }

    .score-meter {
      align-items: baseline;
      background: color-mix(in srgb, var(--danger) 12%, var(--panel));
      border: 1px solid color-mix(in srgb, var(--danger) 28%, var(--border));
      border-radius: 999px;
      color: var(--danger);
      display: flex;
      gap: 0.15rem;
      justify-content: center;
      min-width: 92px;
      padding: 0.75rem 0.9rem;
    }

    .score-meter.medium {
      background: color-mix(in srgb, var(--warn) 14%, var(--panel));
      border-color: color-mix(in srgb, var(--warn) 32%, var(--border));
      color: var(--warn);
    }

    .score-meter.strong {
      background: color-mix(in srgb, var(--accent) 16%, var(--panel));
      border-color: color-mix(in srgb, var(--accent) 38%, var(--border));
      color: var(--accent-strong);
    }

    .score-meter span {
      font-size: 2rem;
      font-weight: 900;
      line-height: 1;
    }

    .score-meter small {
      color: var(--muted);
      font-weight: 800;
    }

    .score-footer {
      align-items: center;
      border-top: 1px solid var(--border);
      color: var(--muted);
      display: flex;
      font-weight: 700;
      gap: 0.75rem;
      grid-column: 1 / -1;
      justify-content: space-between;
      padding-top: 0.75rem;
    }

    .upgrade-backdrop {
      background: rgba(3, 7, 18, 0.62);
      inset: 0;
      position: fixed;
      z-index: 1200;
    }

    .upgrade-dialog {
      box-shadow: 0 28px 80px rgba(3, 7, 18, 0.35);
      display: grid;
      gap: 0.85rem;
      left: 50%;
      max-width: calc(100vw - 2rem);
      padding: 1.35rem;
      position: fixed;
      top: 50%;
      transform: translate(-50%, -50%);
      width: 420px;
      z-index: 1201;
    }

    .upgrade-dialog h3,
    .upgrade-dialog p {
      margin: 0;
    }

    .upgrade-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      margin-top: 0.25rem;
    }

    .upgrade-actions button {
      min-height: 42px;
    }

    .paper-header {
      border-bottom: 1px solid #1f2937;
      margin-bottom: 0.95rem;
      padding-bottom: 0.75rem;
      text-align: center;
    }

    .paper-header h2 {
      color: #0f172a;
      font-family: Georgia, 'Times New Roman', serif;
      font-size: 1.7rem;
      font-weight: 800;
      line-height: 1.05;
      margin: 0;
      text-transform: uppercase;
    }

    .paper-header p {
      color: #263244;
      font-size: 0.92rem;
      font-weight: 600;
      margin: 0.2rem 0 0;
    }

    .paper-contact {
      color: #4b5563;
      display: flex;
      flex-wrap: wrap;
      font-size: 0.72rem;
      gap: 0.45rem;
      justify-content: center;
      margin-top: 0.35rem;
    }

    .paper-contact span:not(:last-child)::after {
      content: '•';
      margin-left: 0.45rem;
    }

    .paper-body {
      display: grid;
      gap: 0.75rem;
    }

    .paper-main,
    .paper-sidebar {
      display: grid;
      align-content: start;
      gap: 0.75rem;
    }

    .paper-section {
      break-inside: avoid;
    }

    .paper-section h4 {
      border-bottom: 1px solid #1f2937;
      color: #111827;
      font-family: Georgia, 'Times New Roman', serif;
      font-size: 0.92rem;
      letter-spacing: 0;
      margin: 0 0 0.4rem;
      padding-bottom: 0.18rem;
      text-align: center;
      text-transform: uppercase;
    }

    .paper-section p {
      color: #263244;
      font-size: 0.78rem;
      line-height: 1.45;
      margin: 0;
      white-space: pre-line;
    }

    .paper-header h2:focus,
    .paper-header p:focus,
    .paper-section h4:focus,
    .paper-section p:focus {
      background: rgba(11, 99, 206, 0.08);
      box-shadow: 0 0 0 2px rgba(11, 99, 206, 0.14);
      outline: none;
    }

    .resume-paper.template-structured {
      padding: 0;
    }

    .resume-paper.template-structured .paper-header {
      background: #f7d9d7;
      border-bottom: 1px solid #4b5563;
      margin: 0;
      padding: 1.1rem 2.2rem 0.9rem;
    }

    .resume-paper.template-structured .paper-body {
      padding: 1.5rem 2.2rem 2.2rem;
    }

    .resume-paper.template-structured .paper-section {
      display: grid;
      grid-template-columns: 130px minmax(0, 1fr);
      gap: 1rem;
      border-top: 1px solid #8d96a3;
      padding-top: 0.75rem;
    }

    .resume-paper.template-structured .paper-section h4 {
      border-top: 4px solid #f1d5d3;
      border-bottom: 0;
      font-family: Arial, sans-serif;
      font-size: 0.75rem;
      margin: 0;
      padding-top: 0.35rem;
      text-align: left;
    }

    .resume-paper.template-structured .paper-section p {
      font-size: 0.76rem;
    }

    .resume-paper.template-sidebar {
      padding: 2.15rem;
    }

    .resume-paper.template-sidebar .paper-header {
      border-bottom: 1px solid #c8cdd4;
      text-align: left;
    }

    .resume-paper.template-sidebar .paper-header h2 {
      font-family: Arial, sans-serif;
      font-size: 2rem;
      max-width: 240px;
    }

    .resume-paper.template-sidebar .paper-contact {
      justify-content: flex-start;
    }

    .resume-paper.template-sidebar .paper-body {
      grid-template-columns: 150px minmax(0, 1fr);
      gap: 1.4rem;
    }

    .resume-paper.template-sidebar .paper-sidebar {
      border-right: 1px solid #c8cdd4;
      padding-right: 1rem;
    }

    .resume-paper.template-sidebar .paper-section h4 {
      border-bottom: 2px solid #111827;
      display: inline-block;
      font-family: Arial, sans-serif;
      font-size: 0.9rem;
      text-align: left;
    }

    .resume-paper.template-sidebar .paper-section p {
      font-size: 0.76rem;
    }

    .resume-paper.template-minimal .paper-header {
      text-align: left;
    }

    .resume-paper.template-minimal .paper-header h2,
    .resume-paper.template-minimal .paper-section h4 {
      font-family: Georgia, 'Times New Roman', serif;
      text-transform: none;
    }

    .resume-paper.template-minimal .paper-contact {
      justify-content: space-between;
    }

    .resume-paper.template-classic {
      font-family: Georgia, 'Times New Roman', serif;
      padding: 2.35rem;
    }

    .resume-paper.template-classic .paper-header h2 {
      font-size: 1.35rem;
      text-transform: none;
    }

    .resume-paper.template-classic .paper-section h4 {
      font-size: 0.82rem;
      text-align: left;
      text-transform: uppercase;
    }

    .resume-paper.template-compact .paper-header {
      border-bottom: 4px solid #0f766e;
      text-align: left;
    }

    .resume-paper.template-compact .paper-header h2,
    .resume-paper.template-compact .paper-section h4 {
      color: #0f766e;
      font-family: Arial, sans-serif;
    }

    .resume-paper.template-compact .paper-section h4 {
      border-bottom-color: #99f6e4;
      font-size: 0.76rem;
      letter-spacing: 0.08em;
      text-align: left;
    }

    .resume-paper.template-creative {
      padding: 0;
    }

    .resume-paper.template-creative .paper-header {
      background: #155e75;
      border-bottom: 0;
      color: #fff;
      margin: 0;
      padding: 1.6rem 2rem;
      text-align: left;
    }

    .resume-paper.template-creative .paper-header h2,
    .resume-paper.template-creative .paper-header p,
    .resume-paper.template-creative .paper-contact {
      color: #fff;
    }

    .resume-paper.template-creative .paper-body {
      padding: 1.4rem 2rem 2rem;
    }

    .resume-paper.template-infographic .paper-header {
      background: #111827;
      border-bottom: 0;
      margin: -1.8rem -1.8rem 1.2rem;
      padding: 1.4rem 1.8rem;
      text-align: left;
    }

    .resume-paper.template-infographic .paper-header h2,
    .resume-paper.template-infographic .paper-header p,
    .resume-paper.template-infographic .paper-contact {
      color: #fff;
    }

    .resume-paper.template-infographic .paper-section {
      border-left: 4px solid #f59e0b;
      padding-left: 0.85rem;
    }

    .resume-paper.template-clinical .paper-sidebar {
      background: #f0fdf4;
      border-right: 0;
      border-left: 5px solid #16a34a;
      padding: 1rem;
    }

    .resume-paper.template-clinical .paper-header,
    .resume-paper.template-clinical .paper-section h4 {
      border-color: #166534;
    }

    .resume-paper.template-clinical .paper-header h2,
    .resume-paper.template-clinical .paper-section h4 {
      color: #14532d;
      text-align: left;
    }

    .resume-paper.template-corporate .paper-header {
      border-bottom: 3px solid #2563eb;
      text-align: left;
    }

    .resume-paper.template-corporate .paper-header h2,
    .resume-paper.template-corporate .paper-section h4 {
      color: #1d4ed8;
      font-family: Arial, sans-serif;
      text-align: left;
    }

    .resume-paper.template-corporate .paper-section h4 {
      border-bottom: 2px solid #2563eb;
    }

    .resume-paper.template-engineering {
      border-top: 8px solid #111827;
      font-family: Arial, sans-serif;
      padding-top: 1.55rem;
    }

    .resume-paper.template-engineering .paper-header,
    .resume-paper.template-engineering .paper-section h4 {
      border-color: #111827;
      text-align: left;
    }

    .resume-paper.template-engineering .paper-section p {
      font-size: 0.72rem;
      line-height: 1.36;
    }

    .resume-paper.template-executive {
      background:
        radial-gradient(circle at 85% 8%, rgba(15, 23, 42, 0.08), transparent 18rem),
        #fff;
    }

    @media (max-width: 1280px) {
      .builder-layout {
        grid-template-columns: minmax(420px, 0.95fr) minmax(460px, 1.05fr);
        grid-template-rows: auto auto;
        min-height: 0;
      }

      .column {
        height: auto;
      }

      .section-list {
        max-height: none;
      }

      .builder-tools-row {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 920px) {
      .builder-layout {
        grid-template-areas:
          "editor"
          "preview"
          "sections";
        grid-template-columns: 1fr;
      }

      .basics-grid {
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
export class ResumeBuilderComponent implements OnInit {
  resume: Resume | null = null;
  template: ResumeTemplate | null = null;
  sections: ResumeSection[] = [];
  selectedSection: ResumeSection | null = null;
  currentUser: User | null = null;
  aiOutput = '';
  exportMessage = '';
  error = '';
  sectionError = '';
  loading = true;
  atsJobDescription = '';
  atsResult: AtsResponse | null = null;
  saving = false;
  showUpgradePrompt = false;
  premiumFeatureName = 'This feature';
  upgradePromptMessage = 'This feature is available on Premium. Upgrade your plan to use it.';
  latestExport: ExportJob | null = null;

  readonly sectionForm = this.formBuilder.group({
    sectionType: ['SUMMARY', Validators.required],
    title: ['Professional Summary', Validators.required],
    content: ['', Validators.required],
    displayOrder: [1],
    visible: [true],
    aiGenerated: [false]
  });

  readonly resumeForm = this.formBuilder.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    targetJobTitle: ['', Validators.required],
    language: ['en', Validators.required]
  });

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly formBuilder: FormBuilder,
    private readonly resumeService: ResumeService,
    private readonly aiService: AiService,
    private readonly apiService: ApiService,
    private readonly authService: AuthService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  get liveResumeTitle(): string {
    return this.resumeForm.getRawValue().title?.trim() || this.resume?.title || 'Untitled resume';
  }

  get liveTargetJobTitle(): string {
    return this.resumeForm.getRawValue().targetJobTitle?.trim() || this.resume?.targetJobTitle || 'Target role';
  }

  get liveSections(): ResumeSection[] {
    const sections = this.sections.map((section) => {
      if (this.selectedSection?.sectionId !== section.sectionId) {
        return section;
      }
      return { ...section, ...this.normalizedSectionDraft(section) };
    });

    if (!this.selectedSection && this.hasSectionDraftContent) {
      sections.push({
        sectionId: -1,
        resumeId: this.resume?.resumeId || 0,
        sectionType: this.sectionForm.getRawValue().sectionType || 'CUSTOM',
        title: this.sectionForm.getRawValue().title || 'New Section',
        content: this.sectionForm.getRawValue().content || '',
        displayOrder: this.sections.length + 1,
        visible: this.sectionForm.getRawValue().visible ?? true,
        aiGenerated: false
      });
    }

    return sections;
  }

  get visibleSections(): ResumeSection[] {
    return this.liveSections.filter((section) => section.visible);
  }

  get isTwoColumnTemplate(): boolean {
    const label = `${this.template?.name || ''} ${this.template?.category || ''}`.toLowerCase();
    return label.includes('blue') || label.includes('studio') || label.includes('two') || label.includes('data') || label.includes('healthcare') || label.includes('technology') || label.includes('software') || label.includes('infographic');
  }

  get previewTemplateClass(): Record<string, boolean> {
    const label = `${this.template?.name || ''} ${this.template?.category || ''}`.toLowerCase();
    return {
      'template-sidebar': this.usesSidebarLayout,
      'template-structured': label.includes('professional') || label.includes('management') || label.includes('product manager') || label.includes('project'),
      'template-minimal': label.includes('minimal'),
      'template-classic': label.includes('classic') || label.includes('academic') || label.includes('teacher') || label.includes('education'),
      'template-compact': label.includes('compact') || label.includes('sales') || label.includes('fresher') || label.includes('entry'),
      'template-creative': label.includes('creative'),
      'template-infographic': label.includes('infographic'),
      'template-clinical': label.includes('healthcare') || label.includes('clinical'),
      'template-corporate': label.includes('corporate') || label.includes('blue'),
      'template-engineering': label.includes('engineering') || label.includes('process'),
      'template-executive': label.includes('executive') || label.includes('ats') || label.includes('template a')
    };
  }

  get usesSidebarLayout(): boolean {
    const label = `${this.template?.name || ''} ${this.template?.category || ''}`.toLowerCase();
    return label.includes('blue') || label.includes('studio') || label.includes('technology') || label.includes('software') || label.includes('data') || label.includes('creative') || label.includes('healthcare') || label.includes('infographic');
  }

  get sidebarSections(): ResumeSection[] {
    if (!this.usesSidebarLayout) {
      return [];
    }
    return this.visibleSections.filter((section) => this.isSidebarSection(section));
  }

  get mainSections(): ResumeSection[] {
    if (!this.usesSidebarLayout) {
      return this.visibleSections;
    }
    return this.visibleSections.filter((section) => !this.isSidebarSection(section));
  }

  get selectedSectionIndex(): number {
    if (!this.selectedSection) {
      return -1;
    }
    return this.sections.findIndex((section) => section.sectionId === this.selectedSection?.sectionId);
  }

  get selectedSectionPosition(): number {
    return this.selectedSectionIndex >= 0 ? this.selectedSectionIndex + 1 : 0;
  }

  get hasPreviousSection(): boolean {
    return this.selectedSectionIndex > 0;
  }

  get hasNextSection(): boolean {
    const index = this.selectedSectionIndex;
    return index >= 0 && index < this.sections.length - 1;
  }

  get atsScoreLabel(): string {
    const score = this.resume?.atsScore || 0;
    if (score >= 80) {
      return 'Strong match';
    }
    if (score >= 50) {
      return 'Good start';
    }
    if (score > 0) {
      return 'Needs keywords';
    }
    return 'Not checked yet';
  }

  get canUsePremiumAi(): boolean {
    return this.authService.isPremium() || this.authService.isAdmin();
  }

  get canExportAll(): boolean {
    return this.authService.isPremium() || this.authService.isAdmin();
  }

  promptUpgrade(featureName: string, message?: string): void {
    this.premiumFeatureName = featureName;
    this.upgradePromptMessage = message || `${featureName} is available on Premium. Upgrade your plan to use this feature.`;
    this.showUpgradePrompt = true;
    this.error = '';
    this.cdr.markForCheck();
  }

  closeUpgradePrompt(): void {
    this.showUpgradePrompt = false;
    this.cdr.markForCheck();
  }

  async goToPlans(): Promise<void> {
    this.closeUpgradePrompt();
    await this.router.navigate(['/pricing']);
  }

  ngOnInit(): void {
    void this._initAsync();
  }

  private async _initAsync(): Promise<void> {
    this.loading = true;
    this.currentUser = this.authService.getCurrentUser();
    try {
      const routeResumeId = Number(this.route.snapshot.paramMap.get('resumeId'));
      const resumeId = routeResumeId || await this.findFirstResumeId();
      if (!resumeId) {
        this.resume = null;
        return;
      }
      if (!routeResumeId) {
        await this.router.navigate(['/builder', resumeId], { replaceUrl: true });
      }
      this.resume = await this.resumeService.loadResume(resumeId);
      this.patchResumeForm();
      await this.loadTemplate();
      this.sections = this.resumeService.sectionsSnapshot;
      if (this.sections.length) {
        this.selectSection(this.sections[0]);
      }
    } catch (err: any) {
      this.error = err?.message || 'Unable to load this resume.';
      this.resume = null;
    } finally {
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  selectSection(section: ResumeSection): void {
    this.selectedSection = section;
    this.sectionForm.patchValue(section);
  }

  selectPreviewSection(section: ResumeSection): void {
    if (this.isDraftSection(section)) {
      return;
    }
    this.selectSection(section);
  }

  selectPreviousSection(): void {
    if (!this.hasPreviousSection) {
      return;
    }
    this.selectSection(this.sections[this.selectedSectionIndex - 1]);
  }

  selectNextSection(): void {
    if (!this.hasNextSection) {
      return;
    }
    this.selectSection(this.sections[this.selectedSectionIndex + 1]);
  }

  startNewSection(): void {
    this.selectedSection = null;
    this.sectionForm.reset({
      sectionType: 'EXPERIENCE',
      title: 'New Section',
      content: '',
      displayOrder: this.sections.length + 1,
      visible: true,
      aiGenerated: false
    });
    this.cdr.markForCheck();
  }

  async createSection(): Promise<void> {
    if (this.sectionForm.invalid) {
      this.sectionForm.markAllAsTouched();
      return;
    }
    this.saving = true;
    try {
      await this.resumeService.addSection({
        ...this.sectionForm.getRawValue(),
        displayOrder: this.sections.length + 1
      });
      await this.refresh();
    } catch {
      this.sectionError = 'Section service is not available. Please start section-service and try again.';
    } finally {
      this.saving = false;
      this.cdr.markForCheck();
    }
  }

  async saveResumeDetails(): Promise<void> {
    if (!this.resume || this.resumeForm.invalid) {
      this.resumeForm.markAllAsTouched();
      return;
    }
    this.saving = true;
    this.error = '';
    this.cdr.markForCheck();
    try {
      this.resume = await this.resumeService.updateResume(this.resume.resumeId, this.resumeForm.getRawValue());
      this.patchResumeForm();
    } catch (err: any) {
      this.error = err?.error?.message || err?.message || 'Unable to save resume details.';
    } finally {
      this.saving = false;
      this.cdr.markForCheck();
    }
  }

  async saveResumeTextField(field: 'title' | 'targetJobTitle', event: FocusEvent): Promise<void> {
    if (!this.resume) {
      return;
    }
    const value = this.readEditableText(event);
    if (!value || value === String(this.resume[field] || '')) {
      return;
    }
    this.resume = { ...this.resume, [field]: value };
    this.resumeForm.patchValue({ [field]: value }, { emitEvent: false });
    await this.saveResumeDetails();
  }

  async saveSectionTitleFromPreview(section: ResumeSection, event: FocusEvent): Promise<void> {
    const title = this.readEditableText(event);
    if (!title || title === section.title) {
      return;
    }
    await this.savePreviewSectionEdit(section, { title });
  }

  async saveSectionContentFromPreview(section: ResumeSection, event: FocusEvent): Promise<void> {
    const content = this.readEditableText(event);
    if (content === String(section.content || '')) {
      return;
    }
    await this.savePreviewSectionEdit(section, { content });
  }

  async saveSection(): Promise<void> {
    if (this.sectionForm.invalid) {
      this.sectionForm.markAllAsTouched();
      return;
    }
    this.saving = true;
    if (!this.selectedSection) {
      await this.createSection();
      return;
    }

    try {
      await this.resumeService.updateSection(this.selectedSection.sectionId, this.sectionForm.getRawValue());
      await this.refresh();
    } catch {
      this.sectionError = 'Section service is not available. Please start section-service and try again.';
    } finally {
      this.saving = false;
      this.cdr.markForCheck();
    }
  }

  async savePreviewSectionTitle(section: ResumeSection, event: FocusEvent): Promise<void> {
    const title = this.readEditableText(event);
    if (this.isDraftSection(section)) {
      this.sectionForm.patchValue({ title }, { emitEvent: false });
      this.cdr.markForCheck();
      return;
    }
    await this.saveSectionTitleFromPreview(section, event);
  }

  async savePreviewSectionContent(section: ResumeSection, event: FocusEvent): Promise<void> {
    const content = this.readEditableText(event);
    if (this.isDraftSection(section)) {
      this.sectionForm.patchValue({ content }, { emitEvent: false });
      this.cdr.markForCheck();
      return;
    }
    await this.saveSectionContentFromPreview(section, event);
  }

  async deleteSection(section: ResumeSection): Promise<void> {
    try {
      await this.resumeService.deleteSection(section.sectionId);
      await this.refresh();
    } catch {
      this.sectionError = 'Unable to delete this section right now.';
      this.cdr.markForCheck();
    }
  }

  async toggleVisibility(section: ResumeSection): Promise<void> {
    try {
      await this.resumeService.updateSection(section.sectionId, { ...section, visible: !section.visible });
      await this.refresh();
    } catch {
      this.sectionError = 'Unable to update section visibility right now.';
      this.cdr.markForCheck();
    }
  }

  async drop(event: CdkDragDrop<ResumeSection[]>): Promise<void> {
    moveItemInArray(this.sections, event.previousIndex, event.currentIndex);
    try {
      await this.resumeService.reorderSections(
        this.resume?.resumeId || 0,
        this.sections.map((section) => section.sectionId)
      );
      await this.refresh();
    } catch {
      this.sectionError = 'Unable to reorder sections right now.';
      this.cdr.markForCheck();
    }
  }

  async generateSummary(): Promise<void> {
    await this.runAi(() => this.aiService.generateSummary({
      userId: this.currentUser?.userId,
      resumeId: this.resume?.resumeId,
      subscriptionPlan: this.currentUser?.subscriptionPlan || 'FREE',
      recipientEmail: this.currentUser?.email,
      prompt: 'Write a concise, recruiter-friendly summary.',
      jobTitle: this.resume?.targetJobTitle || 'Software Engineer',
      yearsOfExperience: 3,
      sectionContent: this.sectionForm.getRawValue().content
    }));
  }

  async generateBullets(): Promise<void> {
    await this.runAi(async () => {
      const bullets = await this.aiService.generateBullets({
      userId: this.currentUser?.userId,
      resumeId: this.resume?.resumeId,
      subscriptionPlan: this.currentUser?.subscriptionPlan || 'FREE',
      recipientEmail: this.currentUser?.email,
      prompt: 'Generate high-impact experience bullets.',
      jobTitle: this.resume?.targetJobTitle || 'Software Engineer',
      yearsOfExperience: 3,
      sectionContent: this.sectionForm.getRawValue().content
      });
      return bullets.map((bullet) => `- ${bullet}`).join('\n');
    });
  }

  async improveSection(): Promise<void> {
    if (!this.canUsePremiumAi) {
      this.promptUpgrade('Improve section');
      return;
    }
    await this.runAi(() => this.aiService.improveSection({
      userId: this.currentUser?.userId,
      resumeId: this.resume?.resumeId,
      subscriptionPlan: this.currentUser?.subscriptionPlan || 'FREE',
      recipientEmail: this.currentUser?.email,
      prompt: 'Make this section sharper and more measurable.',
      sectionContent: this.sectionForm.getRawValue().content
    }));
  }

  async generateCoverLetter(): Promise<void> {
    if (!this.canUsePremiumAi) {
      this.promptUpgrade('Cover letter');
      return;
    }
    await this.runAi(() => this.aiService.generateCoverLetter({
      userId: this.currentUser?.userId,
      resumeId: this.resume?.resumeId,
      subscriptionPlan: this.currentUser?.subscriptionPlan || 'FREE',
      recipientEmail: this.currentUser?.email,
      prompt: 'Generate a tailored cover letter for this resume.',
      jobTitle: this.resume?.targetJobTitle || 'Target role',
      sectionContent: JSON.stringify(this.visibleSections)
    }));
  }

  async tailorForJob(): Promise<void> {
    if (!this.canUsePremiumAi) {
      this.promptUpgrade('Tailor resume');
      return;
    }
    await this.runAi(() => this.aiService.tailorResumeForJob({
      userId: this.currentUser?.userId,
      resumeId: this.resume?.resumeId,
      subscriptionPlan: this.currentUser?.subscriptionPlan || 'FREE',
      recipientEmail: this.currentUser?.email,
      prompt: 'Tailor this resume to the target job.',
      resumeJson: JSON.stringify({ resume: this.resume, sections: this.visibleSections }),
      jobDescription: this.resume?.targetJobTitle || 'Target job description'
    }));
  }

  async translateResume(): Promise<void> {
    if (!this.canUsePremiumAi) {
      this.promptUpgrade('Translate resume');
      return;
    }
    await this.runAi(() => this.aiService.translateResume({
      userId: this.currentUser?.userId,
      resumeId: this.resume?.resumeId,
      subscriptionPlan: this.currentUser?.subscriptionPlan || 'FREE',
      recipientEmail: this.currentUser?.email,
      prompt: 'Translate the resume while preserving a professional tone.',
      sectionContent: JSON.stringify(this.visibleSections),
      language: 'Hindi'
    }));
  }

  async checkAts(): Promise<void> {
    this.error = '';
    this.atsResult = null;
    this.saving = true;
    this.cdr.markForCheck();
    try {
      // Build clean resume text from sections instead of raw JSON
      const resumeText = this.visibleSections
        .map(s => `${s.title}:\n${s.content}`)
        .join('\n\n');

      // Use the pasted job description, fall back to target job title
      const jobDescription = this.atsJobDescription?.trim()
        || `${this.resume?.targetJobTitle || 'Software Engineer'} - Full job description not provided. Score based on job title only.`;

      const result = await this.aiService.checkAts({
        userId: this.currentUser?.userId,
        resumeId: this.resume?.resumeId,
        subscriptionPlan: this.currentUser?.subscriptionPlan || 'FREE',
        recipientEmail: this.currentUser?.email,
        resumeText,
        jobDescription
      });
      this.atsResult = result;
      if (this.resume) {
        await this.resumeService.updateAtsScore(this.resume.resumeId, result.score);
        await this.refresh();
      }
    } catch {
      this.error = 'ATS service is not available right now.';
    } finally {
      this.saving = false;
      this.cdr.markForCheck();
    }
  }

  async exportResume(format: 'pdf' | 'docx' | 'json'): Promise<void> {
    if (!this.resume) {
      return;
    }

    if (format !== 'pdf' && !this.canExportAll) {
      this.promptUpgrade(`${format.toUpperCase()} export`, 'Exporting to this format is available on Premium only.');
      return;
    }

    this.error = '';
    try {
      this.latestExport = await this.resumeService.exportTo(format, this.resume.resumeId);
      this.exportMessage = `${this.latestExport.format} export ${this.latestExport.status.toLowerCase()}`;
    } catch (err: any) {
      this.error = err?.message || 'Export service is not available right now.';
      this.cdr.markForCheck();
    }
  }

  async createResume(): Promise<void> {
    this.saving = true;
    this.error = '';
    this.cdr.markForCheck();
    try {
      const resume = await this.resumeService.createResumeWithStarterSections({
        title: 'New Resume',
        targetJobTitle: 'Software Engineer',
        templateId: null,
        language: 'en'
      });
      await this.router.navigate(['/builder', resume.resumeId], { replaceUrl: true });
      this.resume = await this.resumeService.loadResume(resume.resumeId);
      this.patchResumeForm();
      await this.loadTemplate();
      this.sections = this.resumeService.sectionsSnapshot;
    } catch (err: any) {
      this.error = err?.error?.message || err?.message || 'Unable to create a resume.';
    } finally {
      this.saving = false;
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  async addStarterSections(): Promise<void> {
    if (!this.resume) {
      return;
    }
    this.saving = true;
    this.sectionError = '';
    this.cdr.markForCheck();
    try {
      this.sections = await this.resumeService.addStarterSections(
        this.resume.resumeId,
        this.resume.targetJobTitle || 'Target role'
      );
      if (this.sections.length) {
        this.selectSection(this.sections[0]);
      }
    } catch {
      this.sectionError = 'Unable to add starter sections. Please check section-service and try again.';
    } finally {
      this.saving = false;
      this.cdr.markForCheck();
    }
  }

  private async refresh(): Promise<void> {
    if (!this.resume) {
      return;
    }
    this.resume = await this.resumeService.loadResume(this.resume.resumeId);
    this.patchResumeForm();
    await this.loadTemplate();
    this.sections = this.resumeService.sectionsSnapshot;
    if (this.selectedSection) {
      const nextSelection = this.sections.find((section) => section.sectionId === this.selectedSection?.sectionId);
      if (nextSelection) {
        this.selectSection(nextSelection);
      }
    }
    this.cdr.markForCheck();
  }

  private async savePreviewSectionEdit(section: ResumeSection, patch: Partial<ResumeSection>): Promise<void> {
    const updated = { ...section, ...patch };
    this.sections = this.sections.map((item) => item.sectionId === section.sectionId ? updated : item);
    if (this.selectedSection?.sectionId === section.sectionId) {
      this.selectedSection = updated;
      this.sectionForm.patchValue(updated, { emitEvent: false });
    }
    this.cdr.markForCheck();

    this.saving = true;
    try {
      await this.resumeService.updateSection(section.sectionId, updated);
      await this.refresh();
    } catch {
      this.sectionError = 'Unable to save this direct edit. Please check section-service and try again.';
      this.cdr.markForCheck();
    } finally {
      this.saving = false;
      this.cdr.markForCheck();
    }
  }

  private readEditableText(event: FocusEvent): string {
    return ((event.target as HTMLElement | null)?.innerText || '').trim();
  }

  private get hasSectionDraftContent(): boolean {
    const draft = this.sectionForm.getRawValue();
    return Boolean(
      draft.title?.trim() ||
      draft.content?.trim() ||
      draft.sectionType
    );
  }

  private normalizedSectionDraft(section: ResumeSection): Partial<ResumeSection> {
    const draft = this.sectionForm.getRawValue();
    return {
      sectionType: draft.sectionType || section.sectionType,
      title: draft.title || section.title,
      content: draft.content ?? section.content,
      displayOrder: draft.displayOrder || section.displayOrder,
      visible: draft.visible ?? section.visible,
      aiGenerated: draft.aiGenerated ?? section.aiGenerated
    };
  }

  private isDraftSection(section: ResumeSection): boolean {
    return section.sectionId < 0;
  }

  private isSidebarSection(section: ResumeSection): boolean {
    const type = section.sectionType.toUpperCase();
    const title = section.title.toLowerCase();
    return type === 'SKILLS'
      || type === 'LANGUAGES'
      || type === 'CERTIFICATIONS'
      || title.includes('details')
      || title.includes('strength');
  }

  private async findFirstResumeId(): Promise<number | null> {
    const resumes = await this.resumeService.loadResumes();
    return resumes[0]?.resumeId || null;
  }

  private async loadTemplate(): Promise<void> {
    if (!this.resume?.templateId) {
      this.template = null;
      return;
    }
    try {
      this.template = await firstValueFrom(this.apiService.getTemplate(this.resume.templateId));
    } catch {
      this.template = null;
    }
  }

  private patchResumeForm(): void {
    if (!this.resume) {
      return;
    }
    this.resumeForm.patchValue({
      title: this.resume.title || '',
      targetJobTitle: this.resume.targetJobTitle || '',
      language: this.resume.language || 'en'
    }, { emitEvent: false });
  }

  private async runAi(task: () => Promise<string>): Promise<void> {
    this.error = '';
    this.saving = true;
    this.cdr.markForCheck();
    try {
      this.aiOutput = await task();
    } catch (err: any) {
      this.aiOutput = '';
      if (this.isQuotaError(err)) {
        this.promptUpgrade(
          'AI quota',
          'You have used all free AI calls for this month. Upgrade to Premium to continue using AI tools.'
        );
        return;
      }
      if (this.isPlanError(err)) {
        this.promptUpgrade(
          'Premium AI tools',
          'This AI action is included with Premium. Upgrade your plan to unlock it.'
        );
        return;
      }
      this.error = this.formatAiError(err);
    } finally {
      this.saving = false;
      this.cdr.markForCheck();
    }
  }

  private isQuotaError(err: any): boolean {
    const message = `${err?.error?.message || ''} ${err?.message || ''}`.toLowerCase();
    return err?.status === 429 || message.includes('429') || message.includes('quota exhausted') || message.includes('too many requests');
  }

  private isPlanError(err: any): boolean {
    const message = `${err?.error?.message || ''} ${err?.message || ''}`.toLowerCase();
    return err?.status === 402 || err?.status === 403 || message.includes('402') || message.includes('403') || message.includes('premium');
  }

  private formatAiError(err: any): string {
    return this.aiService.friendlyErrorMessage(err);
  }
}
