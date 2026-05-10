import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, firstValueFrom } from 'rxjs';
import { ExportJob, Resume, ResumeSection, ResumeTemplate } from '../models';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class ResumeService {
  private readonly resumesSubject = new BehaviorSubject<Resume[]>([]);
  private readonly currentResumeSubject = new BehaviorSubject<Resume | null>(null);
  private readonly sectionsSubject = new BehaviorSubject<ResumeSection[]>([]);
  private readonly exportsSubject = new BehaviorSubject<ExportJob[]>([]);

  readonly resumes$ = this.resumesSubject.asObservable();
  readonly currentResume$ = this.currentResumeSubject.asObservable();
  readonly resumeSections$ = this.sectionsSubject.asObservable();
  readonly exports$ = this.exportsSubject.asObservable();

  constructor(
    private readonly apiService: ApiService,
    private readonly authService: AuthService
  ) {}

  async loadResumes(): Promise<Resume[]> {
    const userId = this.authService.getCurrentUser()?.userId;
    if (!userId) {
      this.resumesSubject.next([]);
      return [];
    }

    const resumes = await firstValueFrom(this.apiService.listResumes({ userId }));
    this.resumesSubject.next(resumes);
    return resumes;
  }

  async loadResume(resumeId: number): Promise<Resume | null> {
    const resume = await firstValueFrom(this.apiService.getResume(resumeId));
    this.currentResumeSubject.next(resume);
    try {
      const sections = await firstValueFrom(this.apiService.listSections(resumeId));
      this.sectionsSubject.next(sections.sort((left, right) => left.displayOrder - right.displayOrder));
    } catch {
      this.sectionsSubject.next([]);
    }
    return resume;
  }

  async createResume(payload: Record<string, unknown>): Promise<Resume> {
    const userId = this.authService.getCurrentUser()?.userId;
    const subscriptionPlan = this.authService.getCurrentUser()?.subscriptionPlan || 'FREE';
    const resume = await firstValueFrom(this.apiService.createResume({ ...payload, userId, subscriptionPlan }));
    await this.loadResumes();
    return resume;
  }

  async createResumeWithStarterSections(payload: Record<string, unknown>): Promise<Resume> {
    const resume = await this.createResume(payload);
    await this.loadResume(resume.resumeId);
    await this.addStarterSections(resume.resumeId, String(payload['targetJobTitle'] || resume.targetJobTitle || 'Target role'));
    return resume;
  }

  async createResumeFromUpload(payload: Record<string, unknown>, file: File): Promise<Resume> {
    const resume = await this.createResume(payload);
    const extracted = await firstValueFrom(this.apiService.extractResumeText(file));
    const extractedText = String(extracted?.text || '').trim();
    const targetJobTitle = String(payload['targetJobTitle'] || resume.targetJobTitle || 'Professional');
    const sections = this.buildImportedSections(extractedText, targetJobTitle);

    for (const section of sections) {
      await firstValueFrom(this.apiService.createSection({
        ...section,
        resumeId: resume.resumeId
      }));
    }

    await this.loadResume(resume.resumeId);
    return resume;
  }

  async addStarterSections(resumeId: number, targetJobTitle = 'Target role'): Promise<ResumeSection[]> {
    for (const section of this.buildStarterSections(targetJobTitle)) {
      await firstValueFrom(this.apiService.createSection({ ...section, resumeId }));
    }
    await this.loadResume(resumeId);
    return this.sectionsSnapshot;
  }

  async updateResume(resumeId: number, payload: Record<string, unknown>): Promise<Resume> {
    const resume = await firstValueFrom(this.apiService.updateResume(resumeId, payload));
    this.currentResumeSubject.next(resume);
    await this.loadResumes();
    return resume;
  }

  async updateAtsScore(resumeId: number, atsScore: number): Promise<Resume> {
    const resume = await firstValueFrom(this.apiService.updateResumeAtsScore(resumeId, atsScore));
    this.currentResumeSubject.next(resume);
    await this.loadResumes();
    return resume;
  }

  async deleteResume(resumeId: number): Promise<void> {
    try {
      await firstValueFrom(this.apiService.deleteSectionsForResume(resumeId));
    } catch {
      // Resume deletion should still proceed if section-service is temporarily unavailable.
    }
    await firstValueFrom(this.apiService.deleteResume(resumeId));
    await this.loadResumes();
  }

  async addSection(payload: Record<string, unknown>): Promise<ResumeSection> {
    const resume = this.currentResumeSubject.value;
    const section = await firstValueFrom(this.apiService.createSection({ ...payload, resumeId: resume?.resumeId }));
    if (resume) {
      await this.loadResume(resume.resumeId);
    }
    return section;
  }

  async updateSection(sectionId: number, payload: Record<string, unknown>): Promise<ResumeSection> {
    const section = await firstValueFrom(this.apiService.updateSection(sectionId, payload));
    const resume = this.currentResumeSubject.value;
    if (resume) {
      await this.loadResume(resume.resumeId);
    }
    return section;
  }

  async deleteSection(sectionId: number): Promise<void> {
    await firstValueFrom(this.apiService.deleteSection(sectionId));
    const resume = this.currentResumeSubject.value;
    if (resume) {
      await this.loadResume(resume.resumeId);
    }
  }

  async reorderSections(resumeId: number, orderedSectionIds: number[]): Promise<ResumeSection[]> {
    const sections = await firstValueFrom(this.apiService.reorderSections(resumeId, orderedSectionIds));
    this.sectionsSubject.next(sections);
    return sections;
  }

  async publishResume(resumeId: number): Promise<Resume> {
    const resume = await firstValueFrom(this.apiService.publishResume(resumeId));
    await this.loadResumes();
    return resume;
  }

  async unpublishResume(resumeId: number): Promise<Resume> {
    const resume = await firstValueFrom(this.apiService.unpublishResume(resumeId));
    await this.loadResumes();
    return resume;
  }

  async duplicateResume(resumeId: number): Promise<Resume> {
    const subscriptionPlan = this.authService.getCurrentUser()?.subscriptionPlan || 'FREE';
    let sourceSections: ResumeSection[] = [];
    try {
      sourceSections = await firstValueFrom(this.apiService.listSections(resumeId));
    } catch {
      sourceSections = [];
    }
    const resume = await firstValueFrom(this.apiService.duplicateResume(resumeId, subscriptionPlan));
    if (sourceSections.length) {
      for (const section of sourceSections) {
        await firstValueFrom(this.apiService.createSection({
          resumeId: resume.resumeId,
          sectionType: section.sectionType,
          title: section.title,
          content: section.content,
          displayOrder: section.displayOrder,
          visible: section.visible,
          aiGenerated: section.aiGenerated
        }));
      }
    }
    await this.loadResumes();
    return resume;
  }

  async exportTo(format: 'pdf' | 'docx' | 'json', resumeId: number,
                 options: { customFont?: string; customColor?: string } = {}): Promise<ExportJob> {
    const user = this.authService.getCurrentUser();
    const canExportAll = this.authService.isPremium() || this.authService.isAdmin();
    if (format !== 'pdf' && !canExportAll) {
      throw new Error('Upgrade to Premium to export in this format.');
    }

    let sections: ResumeSection[] = [];
    try {
      sections = await firstValueFrom(this.apiService.listSections(resumeId));
    } catch {
      sections = [];
    }

    let resume = this.currentResumeSubject.value?.resumeId === resumeId ? this.currentResumeSubject.value : null;
    if (!resume) {
      try {
        resume = await firstValueFrom(this.apiService.getResume(resumeId));
      } catch {
        resume = null;
      }
    }
    let template: ResumeTemplate | null = null;
    if (resume?.templateId) {
      try {
        template = await firstValueFrom(this.apiService.getTemplate(resume.templateId));
      } catch {
        template = null;
      }
    }
    const exportRequest = {
      resumeId,
      userId: user?.userId || 0,
      templateId: resume?.templateId || null,
      subscriptionPlan: user?.subscriptionPlan || 'FREE',
      customizations: JSON.stringify({
        resumeId,
        title: resume?.title || 'Resume',
        templateName: template?.name || null,
        templateCategory: template?.category || null,
        fullName: user?.fullName || user?.email || 'Resume',
        email: user?.email || null,
        phone: user?.phone || null,
        targetJobTitle: resume?.targetJobTitle || null,
        customFont: options.customFont || null,
        customColor: options.customColor || null,
        sections: sections.map(s => ({ title: s.title, content: s.content }))
      })
    };

    const job = await firstValueFrom(this.apiService.exportResume(format, exportRequest));
    const completedJob = await this.waitForExport(job);
    await this.loadExports();
    if (completedJob.status === 'COMPLETED') {
      await this.downloadExportFile(completedJob);
    } else {
      throw new Error(`${format.toUpperCase()} export ${completedJob.status.toLowerCase()}.`);
    }
    return completedJob;
  }

  async loadExports(): Promise<ExportJob[]> {
    const userId = this.authService.getCurrentUser()?.userId;
    if (!userId) {
      this.exportsSubject.next([]);
      return [];
    }

    const jobs = await firstValueFrom(this.apiService.listExports(userId));
    this.exportsSubject.next(jobs);
    return jobs;
  }

  async deleteExport(jobId: string): Promise<void> {
    await firstValueFrom(this.apiService.deleteExport(jobId));
    await this.loadExports();
  }

  get sectionsSnapshot(): ResumeSection[] {
    return this.sectionsSubject.value;
  }

  private buildStarterSections(targetJobTitle: string): Array<Record<string, unknown>> {
    return [
      {
        sectionType: 'SUMMARY',
        title: 'Professional Summary',
        content: `Results-driven ${targetJobTitle} with experience delivering reliable products, improving workflows, and collaborating across teams. Skilled at turning business goals into clean, measurable outcomes.`,
        displayOrder: 1,
        visible: true,
        aiGenerated: false
      },
      {
        sectionType: 'SKILLS',
        title: 'Core Skills',
        content: 'Leadership, communication, problem solving, project delivery, stakeholder collaboration, documentation, analytics, process improvement',
        displayOrder: 2,
        visible: true,
        aiGenerated: false
      },
      {
        sectionType: 'EXPERIENCE',
        title: 'Professional Experience',
        content: '- Delivered high-impact work aligned with team goals and deadlines.\n- Improved existing processes through structured analysis and clear execution.\n- Collaborated with cross-functional partners to solve user and business problems.',
        displayOrder: 3,
        visible: true,
        aiGenerated: false
      },
      {
        sectionType: 'PROJECTS',
        title: 'Selected Projects',
        content: '- Built a practical project that demonstrates ownership, measurable results, and role-relevant skills.',
        displayOrder: 4,
        visible: true,
        aiGenerated: false
      },
      {
        sectionType: 'EDUCATION',
        title: 'Education',
        content: 'Degree or certification, Institution name, Graduation year',
        displayOrder: 5,
        visible: true,
        aiGenerated: false
      }
    ];
  }

  private buildImportedSections(resumeText: string, targetJobTitle: string): Array<Record<string, unknown>> {
    const normalizedText = this.normalizeImportedText(resumeText);
    const parsedSections = this.parseSectionsByHeading(normalizedText);

    if (parsedSections.length) {
      return parsedSections.map((section, index) => ({
        sectionType: section.sectionType,
        title: section.title,
        content: section.content,
        displayOrder: index + 1,
        visible: true,
        aiGenerated: false
      }));
    }

    return this.buildFallbackImportedSections(normalizedText, targetJobTitle).map((section, index) => ({
      ...section,
      displayOrder: index + 1,
      visible: true,
      aiGenerated: false
    }));
  }

  private normalizeImportedText(rawText: string): string {
    return rawText
      .split(String.fromCharCode(0)).join('')
      .replace(/\r\n?/g, '\n')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  private parseSectionsByHeading(text: string): Array<{ sectionType: string; title: string; content: string }> {
    const lines = text.split('\n').map((line) => line.trim());
    const sections: Array<{ sectionType: string; title: string; content: string }> = [];
    let currentType = '';
    let currentTitle = '';
    let currentContent: string[] = [];

    const flushCurrent = (): void => {
      const content = currentContent.join('\n').trim();
      if (!currentType || !content) {
        return;
      }
      sections.push({
        sectionType: currentType,
        title: currentTitle || this.defaultTitleForType(currentType),
        content
      });
      currentContent = [];
    };

    for (const line of lines) {
      if (!line) {
        if (currentContent.length) {
          currentContent.push('');
        }
        continue;
      }

      const heading = this.matchSectionHeading(line);
      if (heading) {
        flushCurrent();
        currentType = heading.sectionType;
        currentTitle = heading.title;
        continue;
      }

      if (currentType) {
        currentContent.push(line);
      }
    }

    flushCurrent();
    return sections.filter((section) => section.content.trim().length > 0);
  }

  private matchSectionHeading(line: string): { sectionType: string; title: string } | null {
    const normalized = line
      .replace(/[:\-]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();

    if (!normalized || normalized.length > 42) {
      return null;
    }

    const headingMap: Array<{ keywords: string[]; sectionType: string; title: string }> = [
      { keywords: ['summary', 'professional summary', 'profile', 'objective', 'about me'], sectionType: 'SUMMARY', title: 'Professional Summary' },
      { keywords: ['experience', 'work experience', 'professional experience', 'employment history'], sectionType: 'EXPERIENCE', title: 'Professional Experience' },
      { keywords: ['education', 'academic background'], sectionType: 'EDUCATION', title: 'Education' },
      { keywords: ['skills', 'technical skills', 'core skills', 'competencies'], sectionType: 'SKILLS', title: 'Skills' },
      { keywords: ['projects', 'project experience'], sectionType: 'PROJECTS', title: 'Projects' },
      { keywords: ['certifications', 'certificates'], sectionType: 'CERTIFICATIONS', title: 'Certifications' },
      { keywords: ['languages'], sectionType: 'LANGUAGES', title: 'Languages' },
      { keywords: ['awards', 'achievements', 'honors'], sectionType: 'CUSTOM', title: 'Achievements' },
      { keywords: ['contact', 'contact details'], sectionType: 'CUSTOM', title: 'Contact' }
    ];

    const found = headingMap.find((item) => item.keywords.some((keyword) => keyword === normalized));
    return found ? { sectionType: found.sectionType, title: found.title } : null;
  }

  private buildFallbackImportedSections(text: string, targetJobTitle: string): Array<Record<string, unknown>> {
    const paragraphs = text.split(/\n{2,}/).map((item) => item.trim()).filter(Boolean);
    const first = paragraphs[0] || '';
    const rest = paragraphs.slice(1).join('\n\n').trim();
    const skills = this.extractSkills(text);

    const sections: Array<Record<string, unknown>> = [
      {
        sectionType: 'SUMMARY',
        title: 'Professional Summary',
        content: first || `Experienced ${targetJobTitle} with a focus on impact, quality, and delivery.`
      }
    ];

    if (skills) {
      sections.push({
        sectionType: 'SKILLS',
        title: 'Skills',
        content: skills
      });
    }

    if (rest) {
      sections.push({
        sectionType: 'EXPERIENCE',
        title: 'Professional Experience',
        content: rest
      });
    }

    return sections;
  }

  private extractSkills(text: string): string {
    const skillKeywords = [
      'java', 'spring', 'react', 'angular', 'node', 'sql', 'python', 'aws', 'docker', 'kubernetes',
      'javascript', 'typescript', 'rest', 'microservices', 'html', 'css', 'git', 'ci/cd'
    ];

    const lower = text.toLowerCase();
    const found = skillKeywords.filter((skill) => lower.includes(skill));
    return found.length ? Array.from(new Set(found)).join(', ') : '';
  }

  private defaultTitleForType(sectionType: string): string {
    switch (sectionType) {
      case 'SUMMARY':
        return 'Professional Summary';
      case 'EXPERIENCE':
        return 'Professional Experience';
      case 'EDUCATION':
        return 'Education';
      case 'SKILLS':
        return 'Skills';
      case 'PROJECTS':
        return 'Projects';
      case 'CERTIFICATIONS':
        return 'Certifications';
      case 'LANGUAGES':
        return 'Languages';
      default:
        return 'Section';
    }
  }

  private async waitForExport(job: ExportJob): Promise<ExportJob> {
    if (job.status !== 'QUEUED' && job.status !== 'PROCESSING') {
      return job;
    }

    const maxAttempts = 60;
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const nextJob = await firstValueFrom(this.apiService.getExportJob(job.jobId));
      if (nextJob.status !== 'QUEUED' && nextJob.status !== 'PROCESSING') {
        return nextJob;
      }
    }

    // Check once more before giving up.
    return await firstValueFrom(this.apiService.getExportJob(job.jobId));
  }

  private async downloadExportFile(job: ExportJob): Promise<void> {
    if (!job.jobId) {
      return;
    }

    try {
      const response = await firstValueFrom(this.apiService.downloadExportFile(job.jobId));
      const blob = response.body;
      if (blob && blob.size > 0) {
        const fileName = this.filenameFromResponse(response) || job.fileName || `resume.${job.format.toLowerCase()}`;
        this.saveBlob(blob, fileName);
        return;
      }
    } catch {
      // If blob download fails, fallback to direct URL if available.
    }

    if (job.fileUrl) {
      this.openUrl(job.fileUrl, job.fileName || `resume.${job.format.toLowerCase()}`);
    }
  }

  private filenameFromResponse(response: import('@angular/common/http').HttpResponse<Blob>): string | undefined {
    const contentDisposition = response.headers.get('content-disposition') || '';
    const match = /filename="?(.*?)"?(;|$)/i.exec(contentDisposition);
    return match ? match[1] : undefined;
  }

  private saveBlob(blob: Blob, fileName: string): void {
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.URL.revokeObjectURL(url);
  }

  private openUrl(url: string, fileName?: string): void {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener';
    if (fileName) {
      anchor.download = fileName;
    }
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }
}
