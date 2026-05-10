import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: false,
  template: `
    <section class="page-shell auth-shell">
      <mat-card class="panel auth-card login-card">
        <div class="auth-intro">
          <div class="auth-brand">
            <span class="auth-mark">RA</span>
            <strong>ResumeAI</strong>
          </div>
          <p class="eyebrow">Welcome Back</p>
          <h1>Welcome back</h1>
          <p>Sign in to open your dashboard, builder, AI tools, job matches, and exports.</p>
          <div class="auth-highlights">
            <span>ATS-ready resumes</span>
            <span>AI writing tools</span>
            <span>Export workspace</span>
          </div>
        </div>

        <div class="auth-panel">
          <div class="form-heading">
            <h2>Login</h2>
            <p class="muted">Use your email and password to continue.</p>
          </div>
          <p class="auth-error" *ngIf="error">{{ error }}</p>
          <form class="auth-form compact" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <mat-form-field appearance="outline">
              <mat-label>Email</mat-label>
              <input matInput formControlName="email" autocomplete="email">
              <mat-error *ngIf="form.controls.email.hasError('required')">Email is required.</mat-error>
              <mat-error *ngIf="form.controls.email.hasError('email')">Enter a valid email address.</mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Password</mat-label>
              <input matInput type="password" formControlName="password" autocomplete="current-password">
              <mat-error *ngIf="form.controls.password.hasError('required')">Password is required.</mat-error>
              <mat-error *ngIf="form.controls.password.hasError('minlength')">Use at least 8 characters.</mat-error>
            </mat-form-field>

            <div class="auth-actions">
              <button class="submit-button" mat-flat-button color="primary" type="submit" [disabled]="loading">
                {{ loading ? 'Signing in...' : 'Sign in' }}
              </button>
              <a mat-button routerLink="/auth/register">Create account</a>
              <a mat-button routerLink="/auth/forgot-password">Forgot password?</a>
            </div>

            <div class="oauth-panel" *ngIf="providers.length">
              <div class="oauth-buttons">
                <button class="oauth-button" mat-stroked-button type="button" *ngFor="let provider of providers" (click)="startOAuth(provider)">
                  <span class="provider-badge">{{ provider.provider.charAt(0) | uppercase }}</span>
                  Continue with {{ provider.provider | titlecase }}
                </button>
              </div>
            </div>
          </form>
        </div>
      </mat-card>
    </section>
  `,
  styles: [`
    .oauth-panel {
      border-top: 1px solid var(--border);
      display: grid;
      gap: 0.75rem;
      padding-top: 1rem;
    }

    .oauth-panel span {
      color: var(--muted);
      font-size: 0.95rem;
    }

    .oauth-buttons {
      display: grid;
      gap: 0.75rem;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .oauth-button {
      width: 100%;
      min-height: 60px;
      justify-content: center;
      font-size: 1rem;
    }

    .provider-badge {
      display: inline-grid;
      place-items: center;
      width: 24px;
      height: 24px;
      margin-right: 0.4rem;
      border-radius: 999px;
      background: var(--accent-soft);
      color: var(--accent-strong);
      font-weight: 800;
      line-height: 1;
    }

    @media (max-width: 520px) {
      .oauth-buttons {
        grid-template-columns: 1fr;
      }
    }

    .form-heading {
      margin-bottom: 1.1rem;
    }

    .form-heading h2 {
      font-size: 1.6rem;
      margin: 0;
    }

    .form-heading p {
      margin: 0.25rem 0 0;
    }

    .auth-error {
      background: color-mix(in srgb, var(--danger) 10%, var(--panel));
      border: 1px solid color-mix(in srgb, var(--danger) 34%, var(--border));
      border-radius: 8px;
      color: var(--danger);
      font-weight: 700;
      line-height: 1.4;
      margin: 0 0 1rem;
      padding: 0.8rem 0.9rem;
    }

  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginComponent implements OnInit {
  loading = false;
  error = '';
  providers: Array<{ provider: string; loginUrl: string }> = [];

  readonly form = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]]
  });

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly authService: AuthService,
    private readonly apiService: ApiService,
    private readonly cdr: ChangeDetectorRef,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    void this._initAsync();
  }

  private async _initAsync(): Promise<void> {
    try {
      const providers = await firstValueFrom(this.apiService.getOauthProviders());
      this.providers = providers
        .filter((provider) => ['google', 'linkedin'].includes(provider.provider.toLowerCase()))
        .map((provider) => ({ ...provider, loginUrl: this.oauthUrl(provider) }));
    } catch {
      this.providers = [];
    }
    this.cdr.markForCheck();
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.error = '';
    this.cdr.markForCheck();
    try {
      await this.authService.login(this.form.getRawValue() as { email: string; password: string });
      await this.router.navigate(['/dashboard']);
    } catch (err: any) {
      this.error = err?.error?.message || err?.message || 'Login failed. Check your email and password.';
    } finally {
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  startOAuth(provider: { loginUrl: string }): void {
    window.location.href = provider.loginUrl;
  }

  private oauthUrl(provider: { provider: string; loginUrl: string }): string {
    return this.gatewayOAuthUrl(provider.loginUrl);
  }

  private gatewayOAuthUrl(loginUrl: string): string {
    try {
      const gatewayOrigin = new URL(environment.apiBaseUrl).origin;
      const oauthUrl = new URL(loginUrl, gatewayOrigin);
      return `${gatewayOrigin}${oauthUrl.pathname}${oauthUrl.search}${oauthUrl.hash}`;
    } catch {
      return loginUrl;
    }
  }
}
