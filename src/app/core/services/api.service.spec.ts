import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { ApiService } from './api.service';

describe('ApiService', () => {
  let service: ApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ApiService
      ]
    });

    service = TestBed.inject(ApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('posts export requests to the selected format endpoint', () => {
    service.exportResume('pdf', {
      resumeId: 10,
      userId: 4,
      templateId: 2,
      subscriptionPlan: 'FREE'
    }).subscribe((job) => {
      expect(job.jobId).toBe('job-1');
      expect(job.status).toBe('QUEUED');
    });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/api/v1/exports/pdf`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.resumeId).toBe(10);
    req.flush({
      jobId: 'job-1',
      resumeId: 10,
      userId: 4,
      format: 'PDF',
      status: 'QUEUED'
    });
  });

  it('omits empty filter values when listing templates', () => {
    service.listTemplates({
      category: 'Modern',
      plan: '',
      premium: false,
      inactive: undefined
    }).subscribe();

    const req = httpMock.expectOne((request) => request.url === `${environment.apiBaseUrl}/api/v1/templates`);
    expect(req.request.params.get('category')).toBe('Modern');
    expect(req.request.params.get('premium')).toBe('false');
    expect(req.request.params.has('plan')).toBeFalse();
    expect(req.request.params.has('inactive')).toBeFalse();
    req.flush([]);
  });

  it('routes core backend endpoints through the gateway', () => {
    const base = environment.apiBaseUrl;
    const file = new File(['resume'], 'resume.pdf', { type: 'application/pdf' });
    const cases: Array<{
      label: string;
      call: () => void;
      method: string;
      url: string;
      flush?: unknown;
      assert?: (req: ReturnType<HttpTestingController['expectOne']>) => void;
    }> = [
      {
        label: 'register',
        call: () => service.register({ email: 'a@b.com' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/auth/register`,
        flush: authResponse()
      },
      {
        label: 'login',
        call: () => service.login({ email: 'a@b.com', password: 'secret' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/auth/login`,
        flush: authResponse()
      },
      {
        label: 'refresh',
        call: () => service.refresh({ refreshToken: 'refresh' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/auth/refresh`,
        flush: authResponse()
      },
      {
        label: 'logout',
        call: () => service.logout({ refreshToken: 'refresh' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/auth/logout`,
        flush: { message: 'ok' }
      },
      {
        label: 'forgot password direct',
        call: () => service.forgotPasswordDirect({ email: 'a@b.com' }).subscribe(),
        method: 'POST',
        url: `${base.replace(':8090', ':8081')}/api/v1/auth/forgot-password`,
        flush: { message: 'sent' }
      },
      {
        label: 'reset password',
        call: () => service.resetPassword({ email: 'a@b.com', otp: '123456' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/auth/reset-password`,
        flush: { message: 'reset' }
      },
      {
        label: 'reset password direct',
        call: () => service.resetPasswordDirect({ email: 'a@b.com', otp: '123456' }).subscribe(),
        method: 'POST',
        url: `${base.replace(':8090', ':8081')}/api/v1/auth/reset-password`,
        flush: { message: 'reset' }
      },
      {
        label: 'validate session',
        call: () => service.validateSession().subscribe(),
        method: 'GET',
        url: `${base}/api/v1/auth/validate`,
        flush: { valid: true }
      },
      {
        label: 'profile by id',
        call: () => service.getProfile(1).subscribe(),
        method: 'GET',
        url: `${base}/api/v1/auth/profile/1`,
        flush: userResponse()
      },
      {
        label: 'own profile',
        call: () => service.getOwnProfile().subscribe(),
        method: 'GET',
        url: `${base}/api/v1/auth/profile`,
        flush: userResponse()
      },
      {
        label: 'update profile by id',
        call: () => service.updateProfile(1, { fullName: 'New Name' }).subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/auth/profile/1`,
        flush: userResponse()
      },
      {
        label: 'update own profile',
        call: () => service.updateOwnProfile({ fullName: 'New Name' }).subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/auth/profile`,
        flush: userResponse()
      },
      {
        label: 'upload profile picture',
        call: () => service.uploadOwnProfilePicture(file).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/auth/profile/picture`,
        flush: userResponse(),
        assert: (req) => expect(req.request.body instanceof FormData).toBeTrue()
      },
      {
        label: 'update subscription by id',
        call: () => service.updateSubscription(1, { subscriptionPlan: 'PREMIUM' }).subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/auth/subscription/1`,
        flush: userResponse()
      },
      {
        label: 'update own subscription',
        call: () => service.updateOwnSubscription({ subscriptionPlan: 'PREMIUM' }).subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/auth/subscription`,
        flush: userResponse()
      },
      {
        label: 'update user role',
        call: () => service.updateUserRole(1, { role: 'ADMIN' }).subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/auth/users/1/role`,
        flush: userResponse()
      },
      {
        label: 'change password by id',
        call: () => service.changePassword(1, { currentPassword: 'old', newPassword: 'new' }).subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/auth/password/1`,
        flush: userResponse()
      },
      {
        label: 'change own password',
        call: () => service.changeOwnPassword({ currentPassword: 'old', newPassword: 'new' }).subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/auth/password`,
        flush: userResponse()
      },
      {
        label: 'deactivate account by id',
        call: () => service.deactivateAccount(1).subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/auth/deactivate/1`,
        flush: userResponse()
      },
      {
        label: 'deactivate own account',
        call: () => service.deactivateOwnAccount().subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/auth/deactivate`,
        flush: userResponse()
      },
      {
        label: 'reactivate account',
        call: () => service.reactivateAccount(1).subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/auth/reactivate/1`,
        flush: userResponse()
      },
      {
        label: 'delete user',
        call: () => service.deleteUser(1).subscribe(),
        method: 'DELETE',
        url: `${base}/api/v1/auth/users/1`
      },
      {
        label: 'admin ai analytics',
        call: () => service.getAdminAiAnalytics().subscribe(),
        method: 'GET',
        url: `${base}/api/v1/web/admin/analytics/ai`,
        flush: { payload: {} }
      },
      {
        label: 'admin users',
        call: () => service.getUsers('PREMIUM').subscribe(),
        method: 'GET',
        url: `${base}/api/v1/auth/users/by-plan?plan=PREMIUM`,
        flush: [userResponse()]
      },
      {
        label: 'all users',
        call: () => service.getUsers().subscribe(),
        method: 'GET',
        url: `${base}/api/v1/auth/users`,
        flush: [userResponse()]
      },
      {
        label: 'audit logs',
        call: () => service.getAuditLogs({ actorId: 1, action: '' }).subscribe(),
        method: 'GET',
        url: `${base}/api/v1/auth/audit-logs?actorId=1`,
        flush: []
      },
      {
        label: 'broadcast',
        call: () => service.broadcast({ title: 'Hello' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/auth/broadcast`,
        flush: { sentToCount: 3 }
      },
      {
        label: 'oauth providers',
        call: () => service.getOauthProviders().subscribe(),
        method: 'GET',
        url: `${base}/api/v1/auth/oauth2/providers`,
        flush: [{ provider: 'google', loginUrl: 'http://google' }]
      },
      {
        label: 'popular templates',
        call: () => service.getPopularTemplates().subscribe(),
        method: 'GET',
        url: `${base}/api/v1/templates/popular`,
        flush: [templateResponse()]
      },
      {
        label: 'template details',
        call: () => service.getTemplate(5).subscribe(),
        method: 'GET',
        url: `${base}/api/v1/templates/5`,
        flush: templateResponse()
      },
      {
        label: 'template preview',
        call: () => service.getTemplatePreviewHtml(5).subscribe(),
        method: 'GET',
        url: `${base}/api/v1/templates/5/preview`,
        flush: '<main>Preview</main>'
      },
      {
        label: 'create template',
        call: () => service.createTemplate({ name: 'Modern' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/templates`,
        flush: templateResponse()
      },
      {
        label: 'update template',
        call: () => service.updateTemplate(5, { name: 'Classic' }).subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/templates/5`,
        flush: templateResponse()
      },
      {
        label: 'delete template',
        call: () => service.deleteTemplate(5).subscribe(),
        method: 'DELETE',
        url: `${base}/api/v1/templates/5`
      },
      {
        label: 'list resumes',
        call: () => service.listResumes({ userId: 1, status: 'DRAFT' }).subscribe(),
        method: 'GET',
        url: `${base}/api/v1/resumes?userId=1&status=DRAFT`,
        flush: [resumeResponse()]
      },
      {
        label: 'get resume public',
        call: () => service.getResume(9, { public: true }).subscribe(),
        method: 'GET',
        url: `${base}/api/v1/resumes/9?public=true`,
        flush: resumeResponse()
      },
      {
        label: 'create resume',
        call: () => service.createResume({ title: 'Resume' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/resumes`,
        flush: resumeResponse()
      },
      {
        label: 'update resume',
        call: () => service.updateResume(9, { title: 'Updated' }).subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/resumes/9`,
        flush: resumeResponse()
      },
      {
        label: 'delete resume',
        call: () => service.deleteResume(9).subscribe(),
        method: 'DELETE',
        url: `${base}/api/v1/resumes/9`
      },
      {
        label: 'duplicate resume',
        call: () => service.duplicateResume(9, 'FREE').subscribe(),
        method: 'POST',
        url: `${base}/api/v1/resumes/9/duplicate?subscriptionPlan=FREE`,
        flush: resumeResponse()
      },
      {
        label: 'publish resume',
        call: () => service.publishResume(9).subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/resumes/9/publish`,
        flush: resumeResponse()
      },
      {
        label: 'unpublish resume',
        call: () => service.unpublishResume(9).subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/resumes/9/unpublish`,
        flush: resumeResponse()
      },
      {
        label: 'update ats score',
        call: () => service.updateResumeAtsScore(9, 88).subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/resumes/9/ats-score`,
        flush: resumeResponse()
      },
      {
        label: 'share link',
        call: () => service.getShareLink(9).subscribe(),
        method: 'GET',
        url: `${base}/api/v1/resumes/9/share-link`,
        flush: { shareUrl: 'http://share', resumeId: '9', title: 'Resume' }
      },
      {
        label: 'increment resume views',
        call: () => service.incrementResumeViewCount(9, { public: true }).subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/resumes/9/views/increment?public=true`,
        flush: resumeResponse()
      },
      {
        label: 'list sections',
        call: () => service.listSections(9, 'SKILLS').subscribe(),
        method: 'GET',
        url: `${base}/api/v1/sections?resumeId=9&sectionType=SKILLS`,
        flush: [sectionResponse()]
      },
      {
        label: 'create section',
        call: () => service.createSection({ resumeId: 9 }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/sections`,
        flush: sectionResponse()
      },
      {
        label: 'update section',
        call: () => service.updateSection(3, { title: 'Updated' }).subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/sections/3`,
        flush: sectionResponse()
      },
      {
        label: 'reorder sections',
        call: () => service.reorderSections(9, [3, 2, 1]).subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/sections/reorder/9`,
        flush: [sectionResponse()]
      },
      {
        label: 'toggle section visibility',
        call: () => service.toggleSectionVisibility(3, false).subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/sections/3/visibility`,
        flush: sectionResponse()
      },
      {
        label: 'delete section',
        call: () => service.deleteSection(3).subscribe(),
        method: 'DELETE',
        url: `${base}/api/v1/sections/3`
      },
      {
        label: 'delete resume sections',
        call: () => service.deleteSectionsForResume(9).subscribe(),
        method: 'DELETE',
        url: `${base}/api/v1/sections/resume/9`
      },
      {
        label: 'generate summary',
        call: () => service.generateSummary({ jobTitle: 'Engineer' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/ai/generate-summary`,
        flush: 'Summary'
      },
      {
        label: 'generate bullets',
        call: () => service.generateBullets({ role: 'Engineer' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/ai/generate-bullets`,
        flush: ['Built APIs']
      },
      {
        label: 'improve section',
        call: () => service.improveSection({ content: 'Built APIs' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/ai/improve-section`,
        flush: 'Improved'
      },
      {
        label: 'cover letter',
        call: () => service.generateCoverLetter({ jobDescription: 'Java' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/ai/generate-cover-letter`,
        flush: 'Cover letter'
      },
      {
        label: 'tailor resume',
        call: () => service.tailorResume({ resume: {}, jobDescription: 'Java' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/ai/tailor-for-job`,
        flush: '{}'
      },
      {
        label: 'check ats',
        call: () => service.checkAts({ resumeText: 'Java', jobDescription: 'Java' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/ai/check-ats`,
        flush: { score: 80, missingKeywords: [], feedback: 'Good' }
      },
      {
        label: 'suggest skills',
        call: () => service.suggestSkills({ jobTitle: 'Engineer' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/ai/suggest-skills`,
        flush: { skills: ['Java'] }
      },
      {
        label: 'translate',
        call: () => service.translate({ language: 'Hindi' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/ai/translate`,
        flush: 'Translated'
      },
      {
        label: 'quota',
        call: () => service.getQuota(1, 'FREE').subscribe(),
        method: 'GET',
        url: `${base}/api/v1/ai/quota/1/FREE`,
        flush: {
          aiCallsUsed: 1,
          atsChecksUsed: 1,
          remainingAiCalls: 4,
          remainingAtsChecks: 2,
          subscriptionPlan: 'FREE',
          month: '2026-05'
        }
      },
      {
        label: 'ai history',
        call: () => service.getAiHistory(1).subscribe(),
        method: 'GET',
        url: `${base}/api/v1/ai/history/1`,
        flush: []
      },
      {
        label: 'job list',
        call: () => service.listJobs({ userId: 1, title: 'Java' }).subscribe(),
        method: 'GET',
        url: `${base}/api/v1/job-matches?userId=1&title=Java`,
        flush: [jobResponse()]
      },
      {
        label: 'top jobs',
        call: () => service.getTopJobs(1).subscribe(),
        method: 'GET',
        url: `${base}/api/v1/job-matches/top/1`,
        flush: [jobResponse()]
      },
      {
        label: 'job details',
        call: () => service.getJob('m1').subscribe(),
        method: 'GET',
        url: `${base}/api/v1/job-matches/m1`,
        flush: jobResponse()
      },
      {
        label: 'analyze job fit',
        call: () => service.analyzeJobFit({ resumeId: 9 }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/job-matches/analyze`,
        flush: jobResponse()
      },
      {
        label: 'fetch linkedin',
        call: () => service.fetchLinkedIn({ jobTitle: 'Engineer' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/job-matches/fetch-linkedin`,
        flush: [jobResponse()]
      },
      {
        label: 'fetch naukri',
        call: () => service.fetchNaukri({ jobTitle: 'Engineer' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/job-matches/fetch-naukri`,
        flush: [jobResponse()]
      },
      {
        label: 'fetch linkedin with resume',
        call: () => service.fetchLinkedInWithResume(file, { jobTitle: 'Engineer' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/job-matches/fetch-linkedin/upload`,
        flush: [jobResponse()],
        assert: (req) => expect(req.request.body instanceof FormData).toBeTrue()
      },
      {
        label: 'fetch naukri with resume',
        call: () => service.fetchNaukriWithResume(file, { jobTitle: 'Engineer', location: '' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/job-matches/fetch-naukri/upload`,
        flush: [jobResponse()],
        assert: (req) => expect(req.request.body instanceof FormData).toBeTrue()
      },
      {
        label: 'extract resume text',
        call: () => service.extractResumeText(file).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/resumes/extract-text`,
        flush: { text: 'Resume text' },
        assert: (req) => expect(req.request.body instanceof FormData).toBeTrue()
      },
      {
        label: 'bookmark job',
        call: () => service.bookmarkJob('m1', true).subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/job-matches/m1/bookmark?bookmarked=true`,
        flush: jobResponse()
      },
      {
        label: 'delete job',
        call: () => service.deleteJob('m1').subscribe(),
        method: 'DELETE',
        url: `${base}/api/v1/job-matches/m1`
      },
      {
        label: 'job recommendations',
        call: () => service.getRecommendations('m1').subscribe(),
        method: 'GET',
        url: `${base}/api/v1/job-matches/m1/recommendations`,
        flush: { recommendations: 'Improve Java keywords' }
      },
      {
        label: 'notifications',
        call: () => service.listNotifications({ recipientId: 1, read: false }).subscribe(),
        method: 'GET',
        url: `${base}/api/v1/notifications?recipientId=1&read=false`,
        flush: [notificationResponse()]
      },
      {
        label: 'unread count',
        call: () => service.getUnreadCount(1).subscribe(),
        method: 'GET',
        url: `${base}/api/v1/notifications/unread-count/1`,
        flush: { unreadCount: 2 }
      },
      {
        label: 'create notification',
        call: () => service.createNotification({ recipientId: 1 }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/notifications`,
        flush: notificationResponse()
      },
      {
        label: 'mark notification read',
        call: () => service.markNotificationRead('n1').subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/notifications/n1/read`,
        flush: notificationResponse()
      },
      {
        label: 'mark all notifications read',
        call: () => service.markAllNotificationsRead(1).subscribe(),
        method: 'PUT',
        url: `${base}/api/v1/notifications/read-all/1`,
        flush: { marked: 3 }
      },
      {
        label: 'delete notification',
        call: () => service.deleteNotification('n1').subscribe(),
        method: 'DELETE',
        url: `${base}/api/v1/notifications/n1`
      },
      {
        label: 'exports by user',
        call: () => service.listExports(1).subscribe(),
        method: 'GET',
        url: `${base}/api/v1/exports?userId=1`,
        flush: [exportJobResponse()]
      },
      {
        label: 'export status',
        call: () => service.getExportJob('job-1').subscribe(),
        method: 'GET',
        url: `${base}/api/v1/exports/job-1`,
        flush: exportJobResponse()
      },
      {
        label: 'download export',
        call: () => service.downloadExport('pdf', { resumeId: 9 }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/exports/download/pdf`,
        flush: new Blob(['pdf'])
      },
      {
        label: 'download export file',
        call: () => service.downloadExportFile('job-1').subscribe(),
        method: 'GET',
        url: `${base}/api/v1/exports/job-1/file`,
        flush: new Blob(['pdf'])
      },
      {
        label: 'delete export',
        call: () => service.deleteExport('job-1').subscribe(),
        method: 'DELETE',
        url: `${base}/api/v1/exports/job-1`
      },
      {
        label: 'export stats',
        call: () => service.getExportStats().subscribe(),
        method: 'GET',
        url: `${base}/api/v1/exports/stats/summary`,
        flush: { totalExports: 1 }
      },
      {
        label: 'payment order',
        call: () => service.createPaymentOrder({ plan: 'PREMIUM' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/payments/orders`,
        flush: {
          keyId: 'key',
          orderId: 'order',
          amount: 49900,
          currency: 'INR',
          plan: 'PREMIUM',
          billingCycle: 'MONTHLY',
          status: 'CREATED'
        }
      },
      {
        label: 'verify payment',
        call: () => service.verifyPayment({ orderId: 'order' }).subscribe(),
        method: 'POST',
        url: `${base}/api/v1/payments/verify`,
        flush: {
          orderId: 'order',
          paymentId: 'payment',
          userId: 1,
          plan: 'PREMIUM',
          billingCycle: 'MONTHLY',
          amount: 49900,
          currency: 'INR',
          status: 'PAID',
          message: 'ok'
        }
      },
      {
        label: 'admin payments',
        call: () => service.listAdminPayments().subscribe(),
        method: 'GET',
        url: `${base}/api/v1/payments/admin`,
        flush: []
      },
      {
        label: 'admin payments',
        call: () => service.listAdminUserPayments(1).subscribe(),
        method: 'GET',
        url: `${base}/api/v1/payments/admin/users/1`,
        flush: []
      }
    ];

    cases.forEach((testCase) => {
      testCase.call();
      const req = httpMock.expectOne(testCase.url, testCase.label);
      expect(req.request.method).withContext(testCase.label).toBe(testCase.method);
      testCase.assert?.(req);
      req.flush(testCase.flush ?? {});
    });
  });
});

function authResponse() {
  return {
    accessToken: 'token',
    refreshToken: 'refresh',
    user: userResponse()
  };
}

function userResponse() {
  return {
    userId: 1,
    fullName: 'Sachin Sisodiya',
    email: 'sachin@example.com',
    role: 'USER',
    active: true,
    subscriptionPlan: 'FREE'
  };
}

function templateResponse() {
  return {
    templateId: 5,
    name: 'Modern',
    premium: false,
    active: true,
    usageCount: 0
  };
}

function resumeResponse() {
  return {
    resumeId: 9,
    userId: 1,
    title: 'Resume',
    status: 'DRAFT',
    viewCount: 0,
    isPublic: true
  };
}

function sectionResponse() {
  return {
    sectionId: 3,
    resumeId: 9,
    sectionType: 'SKILLS',
    title: 'Skills',
    displayOrder: 1,
    visible: true,
    aiGenerated: false
  };
}

function jobResponse() {
  return {
    matchId: 'm1',
    resumeId: 9,
    userId: 1,
    jobTitle: 'Engineer',
    matchScore: 90,
    source: 'NAUKRI',
    bookmarked: false
  };
}

function notificationResponse() {
  return {
    notificationId: 'n1',
    recipientId: 1,
    type: 'EXPORT_READY',
    title: 'Export ready',
    channel: 'IN_APP',
    readStatus: false
  };
}

function exportJobResponse() {
  return {
    jobId: 'job-1',
    resumeId: 9,
    userId: 1,
    format: 'PDF',
    status: 'COMPLETED'
  };
}
