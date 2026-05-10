import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-oauth-callback',
  standalone: false,
  template: `
    <section class="page-shell auth-shell">
      <mat-card class="panel callback-card">
        <mat-progress-bar mode="indeterminate" *ngIf="!error"></mat-progress-bar>
        <h1>{{ error ? 'OAuth login failed' : 'Finishing sign in' }}</h1>
        <p class="muted">{{ error || 'Securely storing your ResumeAI session.' }}</p>
        <a mat-flat-button color="primary" routerLink="/auth/login" *ngIf="error">Back to login</a>
      </mat-card>
    </section>
  `,
  styles: [`
    .auth-shell {
      min-height: calc(100vh - 4.25rem);
      display: grid;
      place-items: center;
    }

    .callback-card {
      width: min(520px, 100%);
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OAuthCallbackComponent implements OnInit {
  error = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly authService: AuthService
  ) {}

  ngOnInit(): void {
    void this._initAsync();
  }

  private async _initAsync(): Promise<void> {
    const token = this.route.snapshot.queryParamMap.get('token');
    const refreshToken = this.route.snapshot.queryParamMap.get('refreshToken');
    const providerError = this.route.snapshot.queryParamMap.get('error');
    const providerMessage = this.route.snapshot.queryParamMap.get('message');
    if (providerError || !token || !refreshToken) {
      this.error = this.describeError(providerError, providerMessage) || 'Missing OAuth tokens from the auth service.';
      return;
    }

    await this.authService.completeOAuthLogin(token, refreshToken);
    await this.router.navigate(['/dashboard']);
  }

  private describeError(error: string | null, message: string | null): string {
    switch (error) {
      case 'account_inactive':
        return 'This account is inactive. Ask an admin to reactivate it before signing in.';
      case 'user_not_found':
        return 'Social login finished, but no local account was found.';
      case 'oauth_session_expired':
      case 'authorization_request_not_found':
        return 'OAuth session expired. Please start social login again from this browser tab.';
      case 'oauth_token_exchange_failed':
      case 'invalid_token_response':
        return 'OAuth token exchange failed. Check the provider redirect URI configured for this app.';
      case 'oauth_access_denied':
      case 'access_denied':
        return 'Social sign-in was cancelled or access was denied.';
      case 'invalid_scope_error':
      case 'invalid_scope':
        return 'LinkedIn rejected the requested permissions. Enable "Sign In with LinkedIn using OpenID Connect" for this app, then try again.';
      case 'oauth_failed':
        return message ? `OAuth login failed: ${message}` : 'OAuth login could not be completed. Please try again.';
      default:
        return message || error || '';
    }
  }
}
