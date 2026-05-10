export interface WebOverview {
  payload: Record<string, any>;
}

export interface User {
  userId: number;
  fullName: string;
  email: string;
  phone?: string;
  role: string;
  provider?: string;
  pictureUrl?: string;
  active: boolean;
  subscriptionPlan: string;
  createdAt?: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface Resume {
  resumeId: number;
  userId: number;
  title: string;
  targetJobTitle?: string;
  templateId?: number;
  atsScore?: number;
  status: string;
  language?: string;
  public?: boolean;
  isPublic?: boolean;
  viewCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export function normalizeResume(resume: Resume): Resume {
  const published = isResumePublished(resume);
  return {
    ...resume,
    public: published,
    isPublic: published
  };
}

export function normalizeResumes(resumes: Resume[]): Resume[] {
  return resumes.map((resume) => normalizeResume(resume));
}

export function isResumePublished(resume: Pick<Resume, 'public' | 'isPublic'> | null | undefined): boolean {
  if (!resume) {
    return false;
  }
  return toBoolean((resume as Record<string, unknown>)['public'])
    || toBoolean((resume as Record<string, unknown>)['isPublic'])
    || toBoolean((resume as Record<string, unknown>)['is_public']);
}

function toBoolean(value: unknown): boolean {
  return value === true || String(value).toLowerCase() === 'true';
}

export interface ResumeSection {
  sectionId: number;
  resumeId: number;
  sectionType: string;
  title: string;
  content?: string;
  displayOrder: number;
  visible: boolean;
  aiGenerated: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ResumeTemplate {
  templateId: number;
  name: string;
  description?: string;
  thumbnailUrl?: string;
  htmlLayout?: string;
  cssStyles?: string;
  category?: string;
  premium: boolean;
  active: boolean;
  usageCount: number;
  createdAt?: string;
}

export interface AiQuota {
  aiCallsUsed: number;
  atsChecksUsed: number;
  remainingAiCalls: number;
  remainingAtsChecks: number;
  subscriptionPlan: string;
  month: string;
}

export interface AtsResponse {
  score: number;
  missingKeywords: string[];
  feedback: string;
}

export interface AiRequest {
  requestId: string;
  userId: number;
  resumeId?: number;
  requestType: string;
  inputPrompt?: string;
  aiResponse?: string;
  model?: string;
  tokensUsed: number;
  status?: string;
  createdAt?: string;
}

export interface JobMatch {
  matchId: string;
  resumeId: number;
  userId: number;
  jobTitle: string;
  jobDescription?: string;
  matchScore: number;
  missingSkills?: string;
  recommendations?: string;
  source: string;
  applyUrl?: string;
  matchedAt?: string;
  bookmarked: boolean;
}

export interface Notification {
  notificationId: string;
  recipientId: number;
  type: string;
  title: string;
  message?: string;
  channel: string;
  relatedId?: string;
  relatedType?: string;
  actionUrl?: string;
  recipientEmail?: string;
  read: boolean;
  readStatus?: boolean;
  sentAt?: string;
}

export function normalizeNotification(notification: Notification): Notification {
  return {
    ...notification,
    read: notification.read ?? Boolean(notification.readStatus)
  };
}

export function normalizeNotifications(notifications: Notification[]): Notification[] {
  return notifications.map((notification) => normalizeNotification(notification));
}

export interface ExportJob {
  jobId: string;
  resumeId: number;
  userId: number;
  format: string;
  status: string;
  fileUrl?: string;
  fileName?: string;
  contentType?: string;
  fileSizeKb?: number;
  requestedAt?: string;
  completedAt?: string;
  expiresAt?: string;
  templateId?: number;
  customizations?: string;
}

export interface PaymentOrderResponse {
  keyId: string;
  orderId: string;
  amount: number;
  currency: string;
  plan: string;
  billingCycle: 'MONTHLY' | 'YEARLY';
  status: string;
}

export interface PaymentVerificationResponse {
  orderId: string;
  paymentId: string;
  userId: number;
  plan: string;
  billingCycle: 'MONTHLY' | 'YEARLY';
  amount: number;
  currency: string;
  status: 'CREATED' | 'PAID' | 'FAILED';
  message: string;
}

export interface PaymentHistoryItem {
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  userId: number;
  plan: string;
  billingCycle?: 'MONTHLY' | 'YEARLY';
  amount: number;
  currency: string;
  status: 'CREATED' | 'PAID' | 'FAILED';
  failureReason?: string;
  createdAt?: string;
  updatedAt?: string;
}
