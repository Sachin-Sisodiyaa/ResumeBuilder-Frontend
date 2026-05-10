import { Injectable } from '@angular/core';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { AiQuota, AiRequest, AtsResponse } from '../models';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class AiService {
  private readonly quotaSubject = new BehaviorSubject<AiQuota | null>(null);
  private readonly generatingStateSubject = new BehaviorSubject<boolean>(false);
  private readonly historySubject = new BehaviorSubject<AiRequest[]>([]);

  readonly quota$ = this.quotaSubject.asObservable();
  readonly generatingState$ = this.generatingStateSubject.asObservable();
  readonly history$ = this.historySubject.asObservable();

  constructor(
    private readonly apiService: ApiService,
    private readonly authService: AuthService
  ) {}

  async generateSummary(payload: Record<string, unknown>): Promise<string> {
    return this.runWithLoading(() => firstValueFrom(this.apiService.generateSummary(this.enrich(payload))));
  }

  async generateBullets(payload: Record<string, unknown>): Promise<string[]> {
    return this.runWithLoading(() => firstValueFrom(this.apiService.generateBullets(this.enrich(payload))));
  }

  async improveSection(payload: Record<string, unknown>): Promise<string> {
    return this.runWithLoading(() => firstValueFrom(this.apiService.improveSection(this.enrich(payload))));
  }

  async generateCoverLetter(payload: Record<string, unknown>): Promise<string> {
    return this.runWithLoading(() => firstValueFrom(this.apiService.generateCoverLetter(this.enrich(payload))));
  }

  async tailorResumeForJob(payload: Record<string, unknown>): Promise<string> {
    return this.runWithLoading(() => firstValueFrom(this.apiService.tailorResume(this.enrich(payload))));
  }

  async checkAts(payload: Record<string, unknown>): Promise<AtsResponse> {
    return this.runWithLoading(() => firstValueFrom(this.apiService.checkAts(this.enrich(payload))));
  }

  async suggestSkills(payload: Record<string, unknown>): Promise<string[]> {
    const response = await this.runWithLoading(() => firstValueFrom(this.apiService.suggestSkills(this.enrich(payload))));
    return response.skills || [];
  }

  async translateResume(payload: Record<string, unknown>): Promise<string> {
    return this.runWithLoading(() => firstValueFrom(this.apiService.translate(this.enrich(payload))));
  }

  friendlyErrorMessage(err: unknown): string {
    const error = err as {
      status?: number;
      message?: string;
      error?: { message?: string; error?: string } | string;
    };
    const message = this.extractErrorMessage(error).toLowerCase();
    if (error?.status === 429 || message.includes('quota') || message.includes('too many requests')) {
      return 'You have used all free AI calls for this month. Upgrade to Premium to continue using AI tools.';
    }
    if (error?.status === 402 || error?.status === 403 || message.includes('premium')) {
      return 'This AI tool is available on Premium. Upgrade your plan to unlock it.';
    }
    if (error?.status === 0) {
      return 'AI service is not reachable. Please make sure ai-service and the gateway are running.';
    }
    return this.extractErrorMessage(error) || 'AI request failed. Please try again in a moment.';
  }

  async getQuota(): Promise<AiQuota | null> {
    const user = this.authService.getCurrentUser();
    if (!user) {
      this.quotaSubject.next(null);
      return null;
    }

    const quota = await firstValueFrom(this.apiService.getQuota(user.userId, user.subscriptionPlan));
    this.quotaSubject.next(quota);
    return quota;
  }

  async getHistory(): Promise<AiRequest[]> {
    const user = this.authService.getCurrentUser();
    if (!user) {
      this.historySubject.next([]);
      return [];
    }

    const history = await firstValueFrom(this.apiService.getAiHistory(user.userId));
    this.historySubject.next(history);
    return history;
  }

  private enrich(payload: Record<string, unknown>): Record<string, unknown> {
    const user = this.authService.getCurrentUser();
    return {
      userId: user?.userId,
      subscriptionPlan: user?.subscriptionPlan || 'FREE',
      ...payload
    };
  }

  private async runWithLoading<T>(task: () => Promise<T>): Promise<T> {
    this.generatingStateSubject.next(true);
    try {
      const result = await task();
      void this.getQuota();
      void this.getHistory();
      return result;
    } finally {
      this.generatingStateSubject.next(false);
    }
  }

  private extractErrorMessage(error: {
    message?: string;
    error?: { message?: string; error?: string } | string;
  } | null | undefined): string {
    if (!error) {
      return '';
    }
    if (typeof error.error === 'string') {
      try {
        const parsed = JSON.parse(error.error);
        return parsed?.message || parsed?.error || error.error;
      } catch {
        return error.error;
      }
    }
    return error.error?.message || error.error?.error || error.message || '';
  }
}
