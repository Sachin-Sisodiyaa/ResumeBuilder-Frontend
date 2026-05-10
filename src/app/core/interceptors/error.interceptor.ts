import { Injectable } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest
} from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable, catchError, retry, throwError, timer } from 'rxjs';

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  private lastMessage = '';
  private lastShownAt = 0;

  constructor(private readonly snackBar: MatSnackBar) {}

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    return next.handle(req).pipe(
      retry({
        count: 1,
        delay: (error: HttpErrorResponse) => this.retryDelay(error, req)
      }),
      catchError((error: HttpErrorResponse) => {
        if (!this.isExpectedAiAccessError(error)) {
          this.showMessage(this.getMessage(error));
        }
        return throwError(() => error);
      })
    );
  }

  private getMessage(error: HttpErrorResponse): string {
    if (error.status === 0) {
      return 'Backend is not reachable yet. Make sure the gateway and services are running, then try again.';
    }
    if (error.status === 401) {
      return 'Your session expired. Please login again.';
    }
    if (this.isGatewayServiceFallback(error) || [502, 503, 504].includes(error.status)) {
      return 'A backend service is still starting or temporarily unavailable. Please try again in a moment.';
    }
    if (error.status === 429 && this.hasMessage(error, 'quota')) {
      return 'Your free AI limit is used up. Upgrade to Premium to continue.';
    }
    if ((error.status === 402 || error.status === 403) && this.hasMessage(error, 'premium')) {
      return 'This feature requires Premium.';
    }
    return typeof error.error === 'string'
      ? this.parseErrorString(error.error) || `Request failed with status ${error.status}`
      : error.error?.message || `Request failed with status ${error.status}`;
  }

  private showMessage(message: string): void {
    const now = Date.now();
    if (message === this.lastMessage && now - this.lastShownAt < 5000) {
      return;
    }
    this.lastMessage = message;
    this.lastShownAt = now;
    this.snackBar.open(message, 'Dismiss', { duration: 4500 });
  }

  private isGatewayServiceFallback(error: HttpErrorResponse): boolean {
    return error.status === 503 && error.error?.error === 'Service Unavailable' && Boolean(error.error?.service);
  }

  private retryDelay(error: HttpErrorResponse, req: HttpRequest<unknown>): Observable<number> {
    if (!this.shouldRetry(error, req)) {
      return throwError(() => error);
    }
    return timer(this.retryDelayMs(req));
  }

  private shouldRetry(error: HttpErrorResponse, req: HttpRequest<unknown>): boolean {
    if (this.isAuthRequest(req) || error.status === 401 || error.status === 403) {
      return false;
    }
    if (this.isGatewayServiceFallback(error) || error.status === 502 || error.status === 503 || error.status === 504) {
      return true;
    }
    return error.status === 0 && req.method === 'GET';
  }

  private retryDelayMs(req: HttpRequest<unknown>): number {
    return req.method === 'GET' ? 450 : 700;
  }

  private isAuthRequest(req: HttpRequest<unknown>): boolean {
    return req.url.includes('/api/v1/auth/');
  }

  private isExpectedAiAccessError(error: HttpErrorResponse): boolean {
    const url = error.url || '';
    if (!url.includes('/api/v1/ai/')) {
      return false;
    }
    return error.status === 429 || error.status === 402 || error.status === 403;
  }

  private hasMessage(error: HttpErrorResponse, text: string): boolean {
    return this.extractErrorMessage(error).toLowerCase().includes(text.toLowerCase());
  }

  private extractErrorMessage(error: HttpErrorResponse): string {
    if (typeof error.error === 'string') {
      return this.parseErrorString(error.error) || error.error;
    }
    return error.error?.message || error.message || '';
  }

  private parseErrorString(value: string): string {
    try {
      const parsed = JSON.parse(value);
      return parsed?.message || parsed?.error || '';
    } catch {
      return value;
    }
  }
}
