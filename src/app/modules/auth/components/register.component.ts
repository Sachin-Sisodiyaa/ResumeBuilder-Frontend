import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: false,
  template: `
    <section class="page-shell auth-shell">
      <mat-card class="panel auth-card register-card">
        <div class="auth-intro">
          <div class="auth-brand">
            <span class="auth-mark">RA</span>
            <strong>ResumeAI</strong>
          </div>
          <p class="eyebrow">Get Started</p>
          <h1>Create your account</h1>
          <p>Build resumes, run ATS checks, generate AI content, and export application-ready files from one workspace.</p>
          <div class="auth-highlights">
            <span>Free account</span>
            <span>Premium upgrade inside</span>
            <span>User access by default</span>
          </div>
        </div>

        <div class="auth-panel">
          <div class="form-heading">
            <h2>Register</h2>
            <p class="muted">New accounts start as normal users. Premium is available after signup.</p>
          </div>
          <p class="auth-error" *ngIf="error">{{ error }}</p>
          <form class="auth-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="auth-grid">
              <mat-form-field appearance="outline">
                <mat-label>Full name</mat-label>
                <input matInput formControlName="fullName" autocomplete="name">
                <mat-error *ngIf="form.controls.fullName.hasError('required')">Full name is required.</mat-error>
                <mat-error *ngIf="form.controls.fullName.hasError('minlength')">Enter at least 2 characters.</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Email</mat-label>
                <input matInput formControlName="email" autocomplete="email">
                <mat-error *ngIf="form.controls.email.hasError('required')">Email is required.</mat-error>
                <mat-error *ngIf="form.controls.email.hasError('email')">Enter a valid email address.</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Phone</mat-label>
                <input matInput formControlName="phone" autocomplete="tel">
                <mat-error *ngIf="form.controls.phone.hasError('pattern')">Use 10 to 15 digits only.</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Password</mat-label>
                <input matInput type="password" formControlName="password" autocomplete="new-password">
                <mat-error *ngIf="form.controls.password.hasError('required')">Password is required.</mat-error>
                <mat-error *ngIf="form.controls.password.hasError('minlength')">Use at least 8 characters.</mat-error>
              </mat-form-field>
            </div>
            <div class="account-defaults" aria-label="Account defaults">
              <span>Role: User</span>
              <span>Plan: Free</span>
            </div>
            <div class="auth-actions">
              <button class="submit-button" mat-flat-button color="primary" type="submit" [disabled]="loading">
                {{ loading ? 'Creating account...' : 'Create account' }}
              </button>
              <a mat-button routerLink="/auth/login">Back to login</a>
            </div>
          </form>

          <div class="oauth-panel" *ngIf="providers.length">
            <span>or sign up with</span>
            <div class="oauth-buttons">
              <button class="oauth-register" mat-stroked-button type="button" *ngFor="let provider of providers" (click)="startOAuth(provider)">
                <span class="provider-badge">{{ provider.provider.charAt(0) | uppercase }}</span>
                {{ provider.provider | titlecase }}
              </button>
            </div>
          </div>
        </div>
      </mat-card>
    </section>
  `,
  styles: [`
    .auth-card {
      width: min(1040px, 100%);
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

    .account-defaults {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-top: -0.2rem;
    }

    .account-defaults span {
      border: 1px solid color-mix(in srgb, var(--accent) 24%, var(--border));
      border-radius: 999px;
      background: var(--accent-soft);
      color: var(--accent-strong);
      font-size: 0.86rem;
      font-weight: 800;
      padding: 0.35rem 0.72rem;
    }

    .oauth-panel {
      display: grid;
      gap: 0.75rem;
      margin-top: 1.1rem;
      padding-top: 1.1rem;
      border-top: 1px solid var(--border);
    }

    .oauth-panel span {
      color: var(--muted);
      font-size: 0.95rem;
      text-align: center;
    }

    .oauth-buttons {
      display: grid;
      gap: 0.75rem;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .oauth-register {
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
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RegisterComponent implements OnInit {
  loading = false;
  error = '';
  providers: Array<{ provider: string; loginUrl: string }> = [];

  readonly form = this.formBuilder.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', Validators.pattern(/^[0-9]{10,15}$/)],
    password: ['', [Validators.required, Validators.minLength(8)]],
    provider: ['LOCAL', Validators.required]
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
      const formValue = this.form.getRawValue();
      await this.authService.register({
        ...formValue,
        fullName: (formValue.fullName || '').trim(),
        email: (formValue.email || '').trim().toLowerCase(),
        phone: (formValue.phone || '').trim(),
        role: 'USER',
        subscriptionPlan: 'FREE'
      });
      await this.router.navigate(['/dashboard']);
    } catch (err: any) {
      this.error = this.registerErrorMessage(err);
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

  private registerErrorMessage(err: any): string {
    const message = err?.error?.message || err?.message || '';
    if (err?.status === 409 || message.toLowerCase().includes('already registered')) {
      return 'This email is already registered. Please login, or continue with a social provider using the same email.';
    }
    // 503 from the gateway circuit-breaker: the auth-service was slow but the
    // account may have been created. Direct the user to login first.
    if (err?.status === 503 || message.toLowerCase().includes('temporarily unavailable')) {
      return 'Your account may have been created. Please try logging in — if that fails, try registering again.';
    }
    return message || 'Account could not be created. Please try again.';
  }
}
