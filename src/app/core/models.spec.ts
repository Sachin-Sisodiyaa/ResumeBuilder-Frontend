import { isResumePublished, normalizeNotification, normalizeResume } from './models';

describe('model normalizers', () => {
  it('normalizes public resume flags from either API shape', () => {
    const normalized = normalizeResume({
      resumeId: 1,
      userId: 2,
      title: 'Backend Resume',
      status: 'DRAFT',
      isPublic: true,
      viewCount: 0
    });

    expect(normalized.public).toBeTrue();
    expect(normalized.isPublic).toBeTrue();
    expect(isResumePublished({ public: 'true' } as any)).toBeTrue();
  });

  it('normalizes notification read state from readStatus fallback', () => {
    const normalized = normalizeNotification({
      notificationId: 'n1',
      recipientId: 7,
      type: 'EXPORT_READY',
      title: 'Ready',
      channel: 'IN_APP',
      read: undefined as any,
      readStatus: true
    });

    expect(normalized.read).toBeTrue();
  });
});
