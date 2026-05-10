import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AbstractControl, FormBuilder, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-reset-password',
  standalone: false,
  template: `
    <section class="page-shell auth-shell">
      <mat-card class="panel auth-card reset-card">
        <div class="auth-intro">
          <p class="eyebrow">Security</p>
          <h1>Choose a new password</h1>
          <p>Enter the OTP sent to your registered email. The code expires automatically.</p>
          <div class="reset-guidance">
            <span>Use the latest OTP from your inbox</span>
            <span>OTP expires in 10 minutes</span>
            <span>Password must be at least 8 characters</span>
          </div>
        </div>

        <div class="auth-panel reset-panel">
          <div class="form-heading">
            <h2>Reset password</h2>
            <p class="muted">Verify OTP and set a secure new password.</p>
          </div>

          <form class="auth-form compact" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <mat-form-field appearance="outline">
              <mat-label>Email</mat-label>
              <input matInput formControlName="email" autocomplete="email">
              <mat-error *ngIf="form.controls.email.hasError('required')">Email is required.</mat-error>
              <mat-error *ngIf="form.controls.email.hasError('email')">Enter a valid email.</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>OTP</mat-label>
              <input matInput formControlName="otp" inputmode="numeric" maxlength="6" autocomplete="one-time-code">
              <mat-error *ngIf="form.controls.otp.hasError('required')">OTP is required.</mat-error>
              <mat-error *ngIf="form.controls.otp.hasError('pattern')">Enter the 6-digit OTP.</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>New password</mat-label>
              <input matInput type="password" formControlName="newPassword" autocomplete="new-password">
              <mat-error *ngIf="form.controls.newPassword.hasError('required')">Password is required.</mat-error>
              <mat-error *ngIf="form.controls.newPassword.hasError('minlength')">Use at least 8 characters.</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Confirm new password</mat-label>
              <input matInput type="password" formControlName="confirmPassword" autocomplete="new-password">
              <mat-error *ngIf="form.controls.confirmPassword.hasError('required')">Please confirm your password.</mat-error>
              <mat-error *ngIf="form.hasError('passwordMismatch')">Passwords do not match.</mat-error>
            </mat-form-field>
            <p class="status down" *ngIf="error">{{ error }}</p>
            <p class="status up" *ngIf="message">{{ message }}</p>
            <div class="actions auth-actions">
              <button class="submit-button" mat-flat-button color="primary" type="submit" [disabled]="loading">
                {{ loading ? 'Updating...' : 'Reset password' }}
              </button>
              <a mat-button routerLink="/auth/forgot-password">Send OTP again</a>
            </div>
          </form>
          <div class="sub-actions">
            <a mat-button routerLink="/auth/login">Back to login</a>
          </div>
        </div>
      </mat-card>
    </section>
  `,
  styles: [`
    .auth-shell {
      min-height: calc(100vh - 4.25rem);
      display: grid;
      place-items: center;
    }

    .form-heading {
      margin-bottom: 1.1rem;
    }

    .form-heading h2 {
      margin: 0;
      font-size: 1.6rem;
    }

    .form-heading p {
      margin: 0.25rem 0 0;
    }

    .reset-panel {
      display: grid;
      gap: 0.4rem;
    }

    .reset-guidance {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-top: 1.3rem;
    }

    .reset-guidance span {
      background: color-mix(in srgb, var(--panel) 76%, transparent);
      border: 1px solid color-mix(in srgb, var(--accent) 16%, var(--border));
      border-radius: 999px;
      color: var(--accent-strong);
      font-size: 0.8rem;
      font-weight: 700;
      padding: 0.34rem 0.66rem;
    }

    .sub-actions {
      align-items: center;
      display: flex;
      margin-top: 0.2rem;
    }

    @media (max-width: 560px) {
      .sub-actions a {
        width: 100%;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ResetPasswordComponent implements OnInit {
  loading = false;
  message = '';
  error = '';

  readonly form = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]],
    otp: ['', [Validators.required, Validators.pattern(/^[0-9]{6}$/)]],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]]
  }, { validators: this.passwordMatchValidator() });

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly formBuilder: FormBuilder,
    private readonly authService: AuthService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const email = this.route.snapshot.queryParamMap.get('email');
    if (email) {
      this.form.patchValue({ email });
    }
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading = true;
    this.error = '';
    this.message = '';
    try {
      this.message = await this.authService.resetPassword(
        (this.form.controls.email.value || '').trim().toLowerCase(),
        this.form.controls.otp.value || '',
        this.form.controls.newPassword.value || ''
      );
      setTimeout(() => void this.router.navigate(['/auth/login']), 900);
    } catch (err: any) {
      this.error = err?.error?.message || err?.message || 'Password reset failed. Please verify your OTP and try again.';
    } finally {
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  private passwordMatchValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const password = control.get('newPassword')?.value;
      const confirm = control.get('confirmPassword')?.value;
      if (!password || !confirm) {
        return null;
      }
      return password === confirm ? null : { passwordMismatch: true };
    };
  }
}
