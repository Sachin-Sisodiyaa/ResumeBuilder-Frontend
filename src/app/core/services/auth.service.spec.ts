import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthResponse, User } from '../models';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let api: jasmine.SpyObj<ApiService>;
  let service: AuthService;

  const user: User = {
    userId: 1,
    fullName: 'Sachin Sisodiya',
    email: 'sachin@example.com',
    role: 'USER',
    active: true,
    subscriptionPlan: 'FREE'
  };

  const authResponse: AuthResponse = {
    accessToken: jwtWithExpiry(3600),
    refreshToken: jwtWithExpiry(7200),
    user
  };

  beforeEach(() => {
    localStorage.clear();
    api = jasmine.createSpyObj<ApiService>('ApiService', [
      'login',
      'register',
      'logout',
      'refresh',
      'getOwnProfile',
      'updateOwnProfile',
      'uploadOwnProfilePicture',
      'changeOwnPassword',
      'updateOwnSubscription',
      'deactivateOwnAccount',
      'forgotPassword',
      'forgotPasswordDirect',
      'resetPassword',
      'resetPasswordDirect'
    ]);

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        { provide: ApiService, useValue: api }
      ]
    });

    service = TestBed.inject(AuthService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('persists session after login', async () => {
    api.login.and.returnValue(of(authResponse));

    const response = await service.login({ email: user.email, password: 'secret' });

    expect(response.user.email).toBe(user.email);
    expect(service.getToken()).toBe(authResponse.accessToken);
    expect(service.checkAuth()).toBeTrue();
  });

  it('clears session on logout and sends refresh token to backend', async () => {
    api.login.and.returnValue(of(authResponse));
    api.logout.and.returnValue(of({ message: 'ok' }));
    await service.login({ email: user.email, password: 'secret' });

    service.logout();

    expect(api.logout).toHaveBeenCalledWith({ refreshToken: authResponse.refreshToken });
    expect(service.getCurrentUser()).toBeNull();
    expect(service.checkAuth()).toBeFalse();
  });

  it('falls back to direct auth service for password reset gateway failures', async () => {
    api.forgotPassword.and.returnValue(throwHttpLike(503));
    api.forgotPasswordDirect.and.returnValue(of({ message: 'OTP sent' }));

    await expectAsync(service.requestPasswordReset(user.email)).toBeResolvedTo('OTP sent');
    expect(api.forgotPasswordDirect).toHaveBeenCalledWith({ email: user.email });
  });

  it('persists session after register', async () => {
    api.register.and.returnValue(of(authResponse));

    await service.register({
      fullName: user.fullName,
      email: user.email,
      password: 'secret'
    });

    expect(service.getCurrentUser()?.email).toBe(user.email);
    expect(service.isPremium()).toBeFalse();
    expect(service.isAdmin()).toBeFalse();
  });

  it('updates profile-like session data only when a user is logged in', async () => {
    expect(await service.updateProfile({ fullName: 'No User' })).toBeNull();
    expect(await service.uploadProfilePicture(new File(['x'], 'x.png'))).toBeNull();
    expect(await service.changePassword({ currentPassword: 'old', newPassword: 'new' })).toBeNull();
    expect(await service.updateSubscription('PREMIUM')).toBeNull();

    api.login.and.returnValue(of(authResponse));
    api.updateOwnProfile.and.returnValue(of({ ...user, fullName: 'Updated' }));
    api.uploadOwnProfilePicture.and.returnValue(of({ ...user, pictureUrl: '/avatar.png' }));
    api.changeOwnPassword.and.returnValue(of(user));
    api.updateOwnSubscription.and.returnValue(of({ ...user, subscriptionPlan: 'PREMIUM' }));

    await service.login({ email: user.email, password: 'secret' });

    expect((await service.updateProfile({ fullName: 'Updated' }))?.fullName).toBe('Updated');
    expect((await service.uploadProfilePicture(new File(['x'], 'x.png')))?.pictureUrl).toBe('/avatar.png');
    expect((await service.changePassword({ currentPassword: 'old', newPassword: 'new' }))?.email).toBe(user.email);
    expect((await service.updateSubscription('PREMIUM'))?.subscriptionPlan).toBe('PREMIUM');
    expect(service.isPremium()).toBeTrue();
  });

  it('applies local subscription updates and deactivates the current account', async () => {
    expect(service.applySubscriptionPlan('PREMIUM')).toBeNull();

    api.login.and.returnValue(of(authResponse));
    api.deactivateOwnAccount.and.returnValue(of(user));
    await service.login({ email: user.email, password: 'secret' });

    expect(service.applySubscriptionPlan('premium')?.subscriptionPlan).toBe('PREMIUM');
    await service.deactivateAccount();

    expect(api.deactivateOwnAccount).toHaveBeenCalled();
    expect(service.getCurrentUser()).toBeNull();
  });

  it('refreshes an existing session and handles missing refresh tokens', async () => {
    expect(await service.refreshSession()).toBeNull();

    api.login.and.returnValue(of(authResponse));
    api.refresh.and.returnValue(of({
      ...authResponse,
      accessToken: jwtWithExpiry(4000)
    }));
    await service.login({ email: user.email, password: 'secret' });

    const refreshed = await service.refreshSession();

    expect(refreshed?.accessToken).toBeTruthy();
    expect(api.refresh).toHaveBeenCalledWith({ refreshToken: authResponse.refreshToken });
  });

  it('loads profile and refreshes tokens when role or plan changes', async () => {
    api.login.and.returnValue(of(authResponse));
    api.getOwnProfile.and.returnValue(of({ ...user, role: 'ADMIN', subscriptionPlan: 'PREMIUM' }));
    api.refresh.and.returnValue(of({
      ...authResponse,
      user: { ...user, role: 'ADMIN', subscriptionPlan: 'PREMIUM' }
    }));

    await service.login({ email: user.email, password: 'secret' });
    const profile = await service.loadProfile();

    expect(profile?.role).toBe('ADMIN');
    expect(service.isAdmin()).toBeTrue();
    expect(api.refresh).toHaveBeenCalled();
  });

  it('completes OAuth login from JWT claims and profile lookup', async () => {
    api.getOwnProfile.and.returnValue(of({ ...user, provider: 'OAUTH2' }));

    const profile = await service.completeOAuthLogin(jwtWithExpiry(3600), jwtWithExpiry(7200));

    expect(profile?.provider).toBe('OAUTH2');
    expect(service.getRefreshToken()).toBeTruthy();
  });

  it('uses OAuth claim defaults when optional claims are missing', async () => {
    api.getOwnProfile.and.returnValue(of({ ...user, fullName: 'OAuth User', email: '' }));

    await service.completeOAuthLogin(jwtWithPayload({ sub: 1, exp: futureExp() }), jwtWithExpiry(7200));

    expect(api.getOwnProfile).toHaveBeenCalled();
    expect(service.getCurrentUser()?.role).toBe('USER');
    expect(service.getCurrentUser()?.subscriptionPlan).toBe('FREE');
  });

  it('handles empty user state and refresh-token-only authentication branches', async () => {
    expect(await service.loadProfile()).toBeNull();
    expect(service.isPremium()).toBeFalse();
    expect(service.isAdmin()).toBeFalse();

    api.login.and.returnValue(of({
      accessToken: jwtWithExpiry(-10),
      refreshToken: jwtWithExpiry(7200),
      user
    }));
    await service.login({ email: user.email, password: 'secret' });

    expect(service.checkAuth()).toBeTrue();
  });

  it('keeps profile load stable when role and plan are unchanged or blank', async () => {
    const blankUser = { ...user, role: '', subscriptionPlan: '' };
    api.login.and.returnValue(of({
      accessToken: jwtWithExpiry(3600),
      refreshToken: jwtWithExpiry(7200),
      user: blankUser
    }));
    api.getOwnProfile.and.returnValue(of(blankUser));

    await service.login({ email: user.email, password: 'secret' });
    await service.loadProfile();

    expect(api.refresh).not.toHaveBeenCalled();
  });

  it('maps reset-password errors to user-friendly messages', async () => {
    api.resetPassword.and.returnValue(throwHttpLike(400, { message: 'Backend message' }));
    await expectAsync(service.resetPassword(user.email, 'bad', 'new')).toBeRejectedWithError('Backend message');

    api.resetPassword.and.returnValue(throwHttpLike(400));
    await expectAsync(service.resetPassword(user.email, 'bad', 'new')).toBeRejectedWithError(
      'OTP is invalid or expired. Request a new OTP and try again.'
    );

    api.forgotPassword.and.returnValue(throwHttpLike(400));
    await expectAsync(service.requestPasswordReset(user.email)).toBeRejectedWithError(
      'Please enter a valid registered email address.'
    );

    api.forgotPassword.and.returnValue(throwHttpLike(503));
    api.forgotPasswordDirect.and.returnValue(throwHttpLike(0));
    await expectAsync(service.requestPasswordReset(user.email)).toBeRejectedWithError(
      'Password service is temporarily unavailable. Please try again in a few moments.'
    );

    api.resetPassword.and.returnValue(throwHttpLike(418));
    await expectAsync(service.resetPassword(user.email, 'bad', 'new')).toBeRejectedWithError(
      'Could not reset password right now. Please try again.'
    );
  });

  it('detects expired, invalid, and non-expiring tokens', () => {
    expect(service.isTokenExpired(null)).toBeTrue();
    expect(service.isTokenExpired('not-a-token')).toBeFalse();
    expect(service.isTokenExpired(jwtWithExpiry(-1))).toBeTrue();
    expect(service.isTokenExpired('header.' + btoa(JSON.stringify({ sub: 1 })) + '.signature')).toBeFalse();
  });
});

function jwtWithExpiry(secondsFromNow: number): string {
  return jwtWithPayload({
    sub: 1,
    email: 'sachin@example.com',
    role: 'USER',
    plan: 'FREE',
    exp: Math.floor(Date.now() / 1000) + secondsFromNow
  });
}

function jwtWithPayload(payloadValue: Record<string, unknown>): string {
  const payload = btoa(JSON.stringify(payloadValue));
  return `header.${payload}.signature`;
}

function futureExp(): number {
  return Math.floor(Date.now() / 1000) + 3600;
}

function throwHttpLike(status: number, error?: any) {
  return {
    subscribe: (observer: any) => observer.error({ status, error })
  } as any;
}
