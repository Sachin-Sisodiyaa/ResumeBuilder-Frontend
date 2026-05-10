import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AiQuota,
  AiRequest,
  AtsResponse,
  AuthResponse,
  ExportJob,
  JobMatch,
  normalizeNotification,
  normalizeNotifications,
  normalizeResume,
  normalizeResumes,
  Notification,
  PaymentOrderResponse,
  PaymentHistoryItem,
  PaymentVerificationResponse,
  Resume,
  ResumeSection,
  ResumeTemplate,
  User,
  WebOverview
} from '../models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly baseUrl = environment.apiBaseUrl;
  private readonly directAuthUrl = this.baseUrl.replace(':8090', ':8081');

  constructor(private readonly http: HttpClient) {}

  apiBaseUrlForEvents(): string {
    return this.baseUrl;
  }

  register(body: Record<string, unknown>): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/api/v1/auth/register`, body);
  }

  login(body: Record<string, unknown>): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/api/v1/auth/login`, body);
  }

  refresh(body: Record<string, unknown>): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/api/v1/auth/refresh`, body);
  }

  logout(body: Record<string, unknown>): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.baseUrl}/api/v1/auth/logout`, body);
  }

  forgotPassword(body: Record<string, unknown>): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.baseUrl}/api/v1/auth/forgot-password`, body);
  }

  forgotPasswordDirect(body: Record<string, unknown>): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.directAuthUrl}/api/v1/auth/forgot-password`, body);
  }

  resetPassword(body: Record<string, unknown>): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.baseUrl}/api/v1/auth/reset-password`, body);
  }

  resetPasswordDirect(body: Record<string, unknown>): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.directAuthUrl}/api/v1/auth/reset-password`, body);
  }

  validateSession(): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(`${this.baseUrl}/api/v1/auth/validate`);
  }

  getProfile(userId: number): Observable<User> {
    return this.http.get<User>(`${this.baseUrl}/api/v1/auth/profile/${userId}`);
  }

  getOwnProfile(): Observable<User> {
    return this.http.get<User>(`${this.baseUrl}/api/v1/auth/profile`);
  }

  updateProfile(userId: number, body: Record<string, unknown>): Observable<User> {
    return this.http.put<User>(`${this.baseUrl}/api/v1/auth/profile/${userId}`, body);
  }

  updateOwnProfile(body: Record<string, unknown>): Observable<User> {
    return this.http.put<User>(`${this.baseUrl}/api/v1/auth/profile`, body);
  }

  uploadOwnProfilePicture(file: File): Observable<User> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<User>(`${this.baseUrl}/api/v1/auth/profile/picture`, formData);
  }

  updateSubscription(userId: number, body: Record<string, unknown>): Observable<User> {
    return this.http.put<User>(`${this.baseUrl}/api/v1/auth/subscription/${userId}`, body);
  }

  updateOwnSubscription(body: Record<string, unknown>): Observable<User> {
    return this.http.put<User>(`${this.baseUrl}/api/v1/auth/subscription`, body);
  }

  updateUserRole(userId: number, body: Record<string, unknown>): Observable<User> {
    return this.http.put<User>(`${this.baseUrl}/api/v1/auth/users/${userId}/role`, body);
  }

  changePassword(userId: number, body: Record<string, unknown>): Observable<User> {
    return this.http.put<User>(`${this.baseUrl}/api/v1/auth/password/${userId}`, body);
  }

  changeOwnPassword(body: Record<string, unknown>): Observable<User> {
    return this.http.put<User>(`${this.baseUrl}/api/v1/auth/password`, body);
  }

  deactivateAccount(userId: number): Observable<User> {
    return this.http.put<User>(`${this.baseUrl}/api/v1/auth/deactivate/${userId}`, {});
  }

  deactivateOwnAccount(): Observable<User> {
    return this.http.put<User>(`${this.baseUrl}/api/v1/auth/deactivate`, {});
  }

  reactivateAccount(userId: number): Observable<User> {
    return this.http.put<User>(`${this.baseUrl}/api/v1/auth/reactivate/${userId}`, {});
  }

  deleteUser(userId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/api/v1/auth/users/${userId}`);
  }

  getUsers(plan?: string): Observable<User[]> {
    const path = plan ? `/api/v1/auth/users/by-plan?plan=${encodeURIComponent(plan)}` : '/api/v1/auth/users';
    return this.http.get<User[]>(`${this.baseUrl}${path}`);
  }

  getAuditLogs(filters: Record<string, unknown>): Observable<unknown[]> {
    return this.http.get<unknown[]>(`${this.baseUrl}/api/v1/auth/audit-logs`, { params: this.toParams(filters) });
  }

  getAdminAiAnalytics(): Observable<WebOverview> {
    return this.http.get<WebOverview>(`${this.baseUrl}/api/v1/web/admin/analytics/ai`);
  }

  broadcast(body: Record<string, unknown>): Observable<{ sentToCount: number; failedCount?: number; targetCount?: number; deliveryMessage?: string }> {
    return this.http.post<{ sentToCount: number; failedCount?: number; targetCount?: number; deliveryMessage?: string }>(
      `${this.baseUrl}/api/v1/auth/broadcast`,
      body
    );
  }

  getOauthProviders(): Observable<Array<{ provider: string; loginUrl: string }>> {
    return this.http.get<Array<{ provider: string; loginUrl: string }>>(`${this.baseUrl}/api/v1/auth/oauth2/providers`);
  }

  listTemplates(filters: Record<string, unknown>): Observable<ResumeTemplate[]> {
    return this.http.get<ResumeTemplate[]>(`${this.baseUrl}/api/v1/templates`, { params: this.toParams(filters) });
  }

  getTemplate(templateId: number): Observable<ResumeTemplate> {
    return this.http.get<ResumeTemplate>(`${this.baseUrl}/api/v1/templates/${templateId}`);
  }

  getTemplatePreviewHtml(templateId: number): Observable<string> {
    return this.http.get(`${this.baseUrl}/api/v1/templates/${templateId}/preview`, { responseType: 'text' });
  }

  getPopularTemplates(): Observable<ResumeTemplate[]> {
    return this.http.get<ResumeTemplate[]>(`${this.baseUrl}/api/v1/templates/popular`);
  }

  createTemplate(body: Record<string, unknown>): Observable<ResumeTemplate> {
    return this.http.post<ResumeTemplate>(`${this.baseUrl}/api/v1/templates`, body);
  }

  updateTemplate(templateId: number, body: Record<string, unknown>): Observable<ResumeTemplate> {
    return this.http.put<ResumeTemplate>(`${this.baseUrl}/api/v1/templates/${templateId}`, body);
  }

  deleteTemplate(templateId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/api/v1/templates/${templateId}`);
  }

  listResumes(filters: Record<string, unknown>): Observable<Resume[]> {
    return this.http.get<Resume[]>(`${this.baseUrl}/api/v1/resumes`, { params: this.toParams(filters) }).pipe(
      map((resumes) => normalizeResumes(resumes))
    );
  }

  getResume(resumeId: number, options: { public?: boolean } = {}): Observable<Resume> {
    return this.http.get<Resume>(`${this.baseUrl}/api/v1/resumes/${resumeId}`, {
      params: this.toParams({ public: options.public ? true : undefined })
    }).pipe(map((resume) => normalizeResume(resume)));
  }

  createResume(body: Record<string, unknown>): Observable<Resume> {
    return this.http.post<Resume>(`${this.baseUrl}/api/v1/resumes`, body).pipe(map((resume) => normalizeResume(resume)));
  }

  updateResume(resumeId: number, body: Record<string, unknown>): Observable<Resume> {
    return this.http.put<Resume>(`${this.baseUrl}/api/v1/resumes/${resumeId}`, body).pipe(
      map((resume) => normalizeResume(resume))
    );
  }

  deleteResume(resumeId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/api/v1/resumes/${resumeId}`);
  }

  duplicateResume(resumeId: number, subscriptionPlan: string): Observable<Resume> {
    return this.http.post<Resume>(`${this.baseUrl}/api/v1/resumes/${resumeId}/duplicate`, null, {
      params: this.toParams({ subscriptionPlan })
    }).pipe(map((resume) => normalizeResume(resume)));
  }

  publishResume(resumeId: number): Observable<Resume> {
    return this.http.put<Resume>(`${this.baseUrl}/api/v1/resumes/${resumeId}/publish`, {}).pipe(
      map((resume) => normalizeResume(resume))
    );
  }

  unpublishResume(resumeId: number): Observable<Resume> {
    return this.http.put<Resume>(`${this.baseUrl}/api/v1/resumes/${resumeId}/unpublish`, {}).pipe(
      map((resume) => normalizeResume(resume))
    );
  }

  updateResumeAtsScore(resumeId: number, atsScore: number): Observable<Resume> {
    return this.http.put<Resume>(`${this.baseUrl}/api/v1/resumes/${resumeId}/ats-score`, { atsScore }).pipe(
      map((resume) => normalizeResume(resume))
    );
  }

  getShareLink(resumeId: number): Observable<{ shareUrl: string; resumeId: string; title: string }> {
    return this.http.get<{ shareUrl: string; resumeId: string; title: string }>(
      `${this.baseUrl}/api/v1/resumes/${resumeId}/share-link`
    );
  }

  incrementResumeViewCount(resumeId: number, options: { public?: boolean } = {}): Observable<Resume> {
    return this.http.put<Resume>(`${this.baseUrl}/api/v1/resumes/${resumeId}/views/increment`, {}, {
      params: this.toParams({ public: options.public ? true : undefined })
    }).pipe(map((resume) => normalizeResume(resume)));
  }

  listSections(resumeId: number, sectionType?: string): Observable<ResumeSection[]> {
    return this.http.get<ResumeSection[]>(`${this.baseUrl}/api/v1/sections`, {
      params: this.toParams({ resumeId, sectionType })
    });
  }

  createSection(body: Record<string, unknown>): Observable<ResumeSection> {
    return this.http.post<ResumeSection>(`${this.baseUrl}/api/v1/sections`, body);
  }

  updateSection(sectionId: number, body: Record<string, unknown>): Observable<ResumeSection> {
    return this.http.put<ResumeSection>(`${this.baseUrl}/api/v1/sections/${sectionId}`, body);
  }

  reorderSections(resumeId: number, orderedSectionIds: number[]): Observable<ResumeSection[]> {
    return this.http.put<ResumeSection[]>(`${this.baseUrl}/api/v1/sections/reorder/${resumeId}`, { orderedSectionIds });
  }

  toggleSectionVisibility(sectionId: number, visible: boolean): Observable<ResumeSection> {
    return this.http.put<ResumeSection>(`${this.baseUrl}/api/v1/sections/${sectionId}/visibility`, { visible });
  }

  deleteSection(sectionId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/api/v1/sections/${sectionId}`);
  }

  deleteSectionsForResume(resumeId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/api/v1/sections/resume/${resumeId}`);
  }

  generateSummary(body: Record<string, unknown>): Observable<string> {
    return this.http.post(`${this.baseUrl}/api/v1/ai/generate-summary`, body, { responseType: 'text' });
  }

  generateBullets(body: Record<string, unknown>): Observable<string[]> {
    return this.http.post<string[]>(`${this.baseUrl}/api/v1/ai/generate-bullets`, body);
  }

  improveSection(body: Record<string, unknown>): Observable<string> {
    return this.http.post(`${this.baseUrl}/api/v1/ai/improve-section`, body, { responseType: 'text' });
  }

  generateCoverLetter(body: Record<string, unknown>): Observable<string> {
    return this.http.post(`${this.baseUrl}/api/v1/ai/generate-cover-letter`, body, { responseType: 'text' });
  }

  tailorResume(body: Record<string, unknown>): Observable<string> {
    return this.http.post(`${this.baseUrl}/api/v1/ai/tailor-for-job`, body, { responseType: 'text' });
  }

  checkAts(body: Record<string, unknown>): Observable<AtsResponse> {
    return this.http.post<AtsResponse>(`${this.baseUrl}/api/v1/ai/check-ats`, body);
  }

  suggestSkills(body: Record<string, unknown>): Observable<{ skills: string[] }> {
    return this.http.post<{ skills: string[] }>(`${this.baseUrl}/api/v1/ai/suggest-skills`, body);
  }

  translate(body: Record<string, unknown>): Observable<string> {
    return this.http.post(`${this.baseUrl}/api/v1/ai/translate`, body, { responseType: 'text' });
  }

  getQuota(userId: number, subscriptionPlan: string): Observable<AiQuota> {
    return this.http.get<AiQuota>(`${this.baseUrl}/api/v1/ai/quota/${userId}/${subscriptionPlan}`);
  }

  getAiHistory(userId: number): Observable<AiRequest[]> {
    return this.http.get<AiRequest[]>(`${this.baseUrl}/api/v1/ai/history/${userId}`);
  }

  listJobs(filters: Record<string, unknown>): Observable<JobMatch[]> {
    return this.http.get<JobMatch[]>(`${this.baseUrl}/api/v1/job-matches`, { params: this.toParams(filters) });
  }

  getTopJobs(userId: number): Observable<JobMatch[]> {
    return this.http.get<JobMatch[]>(`${this.baseUrl}/api/v1/job-matches/top/${userId}`);
  }

  getJob(matchId: string): Observable<JobMatch> {
    return this.http.get<JobMatch>(`${this.baseUrl}/api/v1/job-matches/${matchId}`);
  }

  analyzeJobFit(body: Record<string, unknown>): Observable<JobMatch> {
    return this.http.post<JobMatch>(`${this.baseUrl}/api/v1/job-matches/analyze`, body);
  }

  fetchLinkedIn(body: Record<string, unknown>): Observable<JobMatch[]> {
    return this.http.post<JobMatch[]>(`${this.baseUrl}/api/v1/job-matches/fetch-linkedin`, body);
  }

  fetchNaukri(body: Record<string, unknown>): Observable<JobMatch[]> {
    return this.http.post<JobMatch[]>(`${this.baseUrl}/api/v1/job-matches/fetch-naukri`, body);
  }

  fetchLinkedInWithResume(file: File, body: Record<string, unknown>): Observable<JobMatch[]> {
    return this.http.post<JobMatch[]>(`${this.baseUrl}/api/v1/job-matches/fetch-linkedin/upload`, this.toFormData(file, body));
  }

  fetchNaukriWithResume(file: File, body: Record<string, unknown>): Observable<JobMatch[]> {
    return this.http.post<JobMatch[]>(`${this.baseUrl}/api/v1/job-matches/fetch-naukri/upload`, this.toFormData(file, body));
  }

  extractResumeText(file: File): Observable<{ text: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ text: string }>(`${this.baseUrl}/api/v1/resumes/extract-text`, formData);
  }

  bookmarkJob(matchId: string, bookmarked: boolean): Observable<JobMatch> {
    return this.http.put<JobMatch>(`${this.baseUrl}/api/v1/job-matches/${matchId}/bookmark`, null, {
      params: this.toParams({ bookmarked })
    });
  }

  deleteJob(matchId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/api/v1/job-matches/${matchId}`);
  }

  getRecommendations(matchId: string): Observable<{ recommendations: string }> {
    return this.http.get<{ recommendations: string }>(`${this.baseUrl}/api/v1/job-matches/${matchId}/recommendations`);
  }

  listNotifications(filters: Record<string, unknown>): Observable<Notification[]> {
    return this.http.get<Notification[]>(`${this.baseUrl}/api/v1/notifications`, { params: this.toParams(filters) }).pipe(
      map((notifications) => normalizeNotifications(notifications))
    );
  }

  getUnreadCount(recipientId: number): Observable<{ unreadCount: number }> {
    return this.http.get<{ unreadCount: number }>(`${this.baseUrl}/api/v1/notifications/unread-count/${recipientId}`);
  }

  createNotification(body: Record<string, unknown>): Observable<Notification> {
    return this.http.post<Notification>(`${this.baseUrl}/api/v1/notifications`, body).pipe(
      map((notification) => normalizeNotification(notification))
    );
  }

  markNotificationRead(notificationId: string): Observable<Notification> {
    return this.http.put<Notification>(`${this.baseUrl}/api/v1/notifications/${notificationId}/read`, {}).pipe(
      map((notification) => normalizeNotification(notification))
    );
  }

  markAllNotificationsRead(recipientId: number): Observable<{ marked: number }> {
    return this.http.put<{ marked: number }>(`${this.baseUrl}/api/v1/notifications/read-all/${recipientId}`, {});
  }

  deleteNotification(notificationId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/api/v1/notifications/${notificationId}`);
  }

  listExports(userId: number): Observable<ExportJob[]> {
    return this.http.get<ExportJob[]>(`${this.baseUrl}/api/v1/exports`, {
      params: this.toParams({ userId })
    });
  }

  getExportJob(jobId: string): Observable<ExportJob> {
    return this.http.get<ExportJob>(`${this.baseUrl}/api/v1/exports/${jobId}`);
  }

  exportResume(format: 'pdf' | 'docx' | 'json', body: Record<string, unknown>): Observable<ExportJob> {
    return this.http.post<ExportJob>(`${this.baseUrl}/api/v1/exports/${format}`, body);
  }

  downloadExport(format: 'pdf' | 'docx' | 'json', body: Record<string, unknown>): Observable<HttpResponse<Blob>> {
    return this.http.post(`${this.baseUrl}/api/v1/exports/download/${format}`, body, {
      responseType: 'blob',
      observe: 'response'
    });
  }

  downloadExportFile(jobId: string): Observable<HttpResponse<Blob>> {
    return this.http.get(`${this.baseUrl}/api/v1/exports/${jobId}/file`, {
      responseType: 'blob',
      observe: 'response'
    });
  }

  deleteExport(jobId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/api/v1/exports/${jobId}`);
  }

  getExportStats(): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(`${this.baseUrl}/api/v1/exports/stats/summary`);
  }

  createPaymentOrder(body: Record<string, unknown>): Observable<PaymentOrderResponse> {
    return this.http.post<PaymentOrderResponse>(`${this.baseUrl}/api/v1/payments/orders`, body);
  }

  verifyPayment(body: Record<string, unknown>): Observable<PaymentVerificationResponse> {
    return this.http.post<PaymentVerificationResponse>(`${this.baseUrl}/api/v1/payments/verify`, body);
  }

  listAdminPayments(): Observable<PaymentHistoryItem[]> {
    return this.http.get<PaymentHistoryItem[]>(`${this.baseUrl}/api/v1/payments/admin`);
  }

  listAdminUserPayments(userId: number): Observable<PaymentHistoryItem[]> {
    return this.http.get<PaymentHistoryItem[]>(`${this.baseUrl}/api/v1/payments/admin/users/${userId}`);
  }

  private toParams(filters: Record<string, unknown>): HttpParams {
    let params = new HttpParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    });
    return params;
  }

  private toFormData(file: File, body: Record<string, unknown>): FormData {
    const formData = new FormData();
    Object.entries(body).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        formData.append(key, String(value));
      }
    });
    formData.append('file', file);
    return formData;
  }

}
