import { Injectable } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest
} from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, from, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(
    private readonly authService: AuthService,
    private readonly router: Router
  ) {}

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    if (this.isPublicAuthRequest(req)) {
      return next.handle(req);
    }

    const token = this.authService.getToken();
    if (!token) {
      return next.handle(req);
    }

    if (this.authService.isTokenExpired(token)) {
      return this.refreshAndRetry(req, next);
    }

    return next.handle(this.withAuth(req, token)).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status !== 401) {
          return throwError(() => error);
        }
        return this.refreshAndRetry(req, next);
      })
    );
  }

  private refreshAndRetry(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const refreshToken = this.authService.getRefreshToken();
    if (!refreshToken || this.authService.isTokenExpired(refreshToken)) {
      this.expireSession();
      return throwError(() => new HttpErrorResponse({
        status: 401,
        statusText: 'Unauthorized',
        url: req.url,
        error: { message: 'Your session has expired. Please login again.' }
      }));
    }

    return from(this.authService.refreshSession()).pipe(
      switchMap((session) => {
        const nextToken = session?.accessToken;
        if (!nextToken) {
          this.expireSession();
          return throwError(() => new HttpErrorResponse({
            status: 401,
            statusText: 'Unauthorized',
            url: req.url,
            error: { message: 'Your session has expired. Please login again.' }
          }));
        }
        return next.handle(this.withAuth(req, nextToken));
      }),
      catchError((error) => {
        this.expireSession();
        return throwError(() => error);
      })
    );
  }

  private withAuth(req: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
    return req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }

  private expireSession(): void {
    this.authService.clearSession();
    if (!this.router.url.startsWith('/auth')) {
      void this.router.navigate(['/auth/login']);
    }
  }

  private isPublicAuthRequest(req: HttpRequest<unknown>): boolean {
    return [
      '/api/v1/auth/register',
      '/api/v1/auth/login',
      '/api/v1/auth/refresh',
      '/api/v1/auth/forgot-password',
      '/api/v1/auth/reset-password',
      '/api/v1/auth/oauth2/providers'
    ].some((path) => req.url.includes(path));
  }
}
