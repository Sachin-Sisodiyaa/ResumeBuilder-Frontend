import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, firstValueFrom, map } from 'rxjs';
import { AuthResponse, User } from '../models';
import { ApiService } from './api.service';

interface SessionState {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
}

const SESSION_KEY = 'resumeai-session-v2';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly sessionSubject = new BehaviorSubject<SessionState>(this.restoreSession());
  readonly session$ = this.sessionSubject.asObservable();
  readonly currentUser$ = this.session$.pipe(map((session) => session.user));
  readonly isAuthenticated$ = this.session$.pipe(map((session) => this.isSessionAuthenticated(session)));

  constructor(private readonly apiService: ApiService) {
    if (this.sessionSubject.value.accessToken && this.sessionSubject.value.user) {
      queueMicrotask(() => {
        const task = this.isTokenExpired(this.sessionSubject.value.accessToken)
          ? this.refreshSession().then(() => this.loadProfile())
          : this.loadProfile();
        void task.catch(() => this.clearSession());
      });
    }
  }

  async login(credentials: { email: string; password: string }): Promise<AuthResponse> {
    const response = await firstValueFrom(this.apiService.login(credentials));
    this.persistSession(response);
    return response;
  }

  async register(payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    role?: string;
    provider?: string;
    subscriptionPlan?: string;
  }): Promise<AuthResponse> {
    const response = await firstValueFrom(this.apiService.register(payload));
    this.persistSession(response);
    return response;
  }

  async updateProfile(data: Record<string, unknown>): Promise<User | null> {
    const user = this.getCurrentUser();
    if (!user) {
      return null;
    }

    const updated = await firstValueFrom(this.apiService.updateOwnProfile(data));
    this.setSession({ ...this.sessionSubject.value, user: updated });
    return updated;
  }

  async uploadProfilePicture(file: File): Promise<User | null> {
    const user = this.getCurrentUser();
    if (!user) {
      return null;
    }

    const updated = await firstValueFrom(this.apiService.uploadOwnProfilePicture(file));
    this.setSession({ ...this.sessionSubject.value, user: updated });
    return updated;
  }

  async changePassword(data: { currentPassword: string; newPassword: string }): Promise<User | null> {
    const user = this.getCurrentUser();
    if (!user) {
      return null;
    }
    const updated = await firstValueFrom(this.apiService.changeOwnPassword(data));
    this.setSession({ ...this.sessionSubject.value, user: updated });
    return updated;
  }

  async updateSubscription(subscriptionPlan: string): Promise<User | null> {
    const user = this.getCurrentUser();
    if (!user) {
      return null;
    }
    const updated = await firstValueFrom(this.apiService.updateOwnSubscription({ subscriptionPlan }));
    this.setSession({ ...this.sessionSubject.value, user: updated });
    return updated;
  }

  applySubscriptionPlan(subscriptionPlan: string): User | null {
    const user = this.getCurrentUser();
    if (!user) {
      return null;
    }
    const updated = { ...user, subscriptionPlan: subscriptionPlan.toUpperCase() };
    this.setSession({ ...this.sessionSubject.value, user: updated });
    return updated;
  }

  async deactivateAccount(): Promise<void> {
    const user = this.getCurrentUser();
    if (user) {
      await firstValueFrom(this.apiService.deactivateOwnAccount());
    }
    this.clearSession();
  }

  async requestPasswordReset(email: string): Promise<string> {
    try {
      const response = await firstValueFrom(this.apiService.forgotPassword({ email }));
      return response.message;
    } catch (error: any) {
      if (!this.shouldFallbackToDirectAuth(error)) {
        throw this.toPasswordResetError(error, 'send');
      }
      try {
        const response = await firstValueFrom(this.apiService.forgotPasswordDirect({ email }));
        return response.message;
      } catch (directError: any) {
        throw this.toPasswordResetError(directError, 'send');
      }
    }
  }

  async resetPassword(email: string, otp: string, newPassword: string): Promise<string> {
    try {
      const response = await firstValueFrom(this.apiService.resetPassword({ email, otp, newPassword }));
      return response.message;
    } catch (error: any) {
      if (!this.shouldFallbackToDirectAuth(error)) {
        throw this.toPasswordResetError(error, 'reset');
      }
      try {
        const response = await firstValueFrom(this.apiService.resetPasswordDirect({ email, otp, newPassword }));
        return response.message;
      } catch (directError: any) {
        throw this.toPasswordResetError(directError, 'reset');
      }
    }
  }

  async completeOAuthLogin(accessToken: string, refreshToken: string): Promise<User | null> {
    const claims = this.decodeJwt(accessToken);
    const user: User = {
      userId: Number(claims.sub),
      fullName: String(claims.email || 'OAuth User'),
      email: String(claims.email || ''),
      role: String(claims.role || 'USER'),
      provider: 'OAUTH2',
      active: true,
      subscriptionPlan: String(claims.plan || 'FREE')
    };
    this.setSession({ accessToken, refreshToken, user });
    return this.loadProfile();
  }

  logout(): void {
    const refreshToken = this.sessionSubject.value.refreshToken;
    if (refreshToken) {
      void firstValueFrom(this.apiService.logout({ refreshToken })).catch(() => undefined);
    }
    this.clearSession();
  }

  async refreshSession(): Promise<AuthResponse | null> {
    const refreshToken = this.sessionSubject.value.refreshToken;
    if (!refreshToken) {
      return null;
    }
    const response = await firstValueFrom(this.apiService.refresh({ refreshToken }));
    this.persistSession(response);
    return response;
  }

  clearSession(): void {
    this.setSession({ accessToken: null, refreshToken: null, user: null });
  }

  getToken(): string | null {
    return this.sessionSubject.value.accessToken;
  }

  getRefreshToken(): string | null {
    return this.sessionSubject.value.refreshToken;
  }

  getCurrentUser(): User | null {
    return this.sessionSubject.value.user;
  }

  checkAuth(): boolean {
    return this.isSessionAuthenticated(this.sessionSubject.value);
  }

  isPremium(): boolean {
    return (this.getCurrentUser()?.subscriptionPlan || '').toUpperCase() === 'PREMIUM';
  }

  isAdmin(): boolean {
    return (this.getCurrentUser()?.role || '').toUpperCase() === 'ADMIN';
  }

  async loadProfile(): Promise<User | null> {
    const user = this.getCurrentUser();
    if (!user) {
      return null;
    }

    const profile = await firstValueFrom(this.apiService.getOwnProfile());
    const roleChanged = (user.role || '').toUpperCase() !== (profile.role || '').toUpperCase();
    const planChanged = (user.subscriptionPlan || '').toUpperCase() !== (profile.subscriptionPlan || '').toUpperCase();
    this.setSession({ ...this.sessionSubject.value, user: profile });
    if ((roleChanged || planChanged) && this.sessionSubject.value.refreshToken) {
      await this.refreshSession().catch(() => null);
    }
    return profile;
  }

  private persistSession(response: AuthResponse): void {
    this.setSession({
      accessToken: response.accessToken,
      refreshToken: response.refreshToken,
      user: response.user
    });
  }

  private setSession(session: SessionState): void {
    this.sessionSubject.next(session);
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }

  private restoreSession(): SessionState {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) {
        return { accessToken: null, refreshToken: null, user: null };
      }
      const session = JSON.parse(raw) as SessionState;
      return this.isSessionAuthenticated(session) ? session : { accessToken: null, refreshToken: null, user: null };
    } catch {
      return { accessToken: null, refreshToken: null, user: null };
    }
  }

  isTokenExpired(token: string | null): boolean {
    if (!token) {
      return true;
    }
    const exp = Number(this.decodeJwt(token)['exp']);
    if (!exp) {
      return false;
    }
    return Date.now() >= exp * 1000;
  }

  private isSessionAuthenticated(session: SessionState): boolean {
    return Boolean(
      session.user &&
      (!this.isTokenExpired(session.accessToken) || !this.isTokenExpired(session.refreshToken))
    );
  }

  private decodeJwt(token: string): Record<string, unknown> {
    try {
      const payload = token.split('.')[1]?.replace(/-/g, '+').replace(/_/g, '/');
      if (!payload) {
        return {};
      }
      return JSON.parse(atob(payload));
    } catch {
      return {};
    }
  }

  private shouldFallbackToDirectAuth(error: any): boolean {
    const status = error?.status;
    return status === 0 || status === 502 || status === 503 || status === 504;
  }

  private toPasswordResetError(error: any, operation: 'send' | 'reset'): Error {
    const status = Number(error?.status || 0);
    const backendMessage = error?.error?.message;
    if (backendMessage) {
      return new Error(backendMessage);
    }

    if (status === 0 || status === 502 || status === 503 || status === 504) {
      return new Error('Password service is temporarily unavailable. Please try again in a few moments.');
    }
    if (status === 400 && operation === 'reset') {
      return new Error('OTP is invalid or expired. Request a new OTP and try again.');
    }
    if (status === 400 && operation === 'send') {
      return new Error('Please enter a valid registered email address.');
    }
    return new Error(operation === 'send'
      ? 'Could not send OTP right now. Please try again.'
      : 'Could not reset password right now. Please try again.');
  }
}
