import { ChangeDetectionStrategy, ChangeDetectorRef, Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: false,
  template: `
    <section class="page-shell auth-shell">
      <mat-card class="panel auth-card">
        <div class="auth-intro">
          <p class="eyebrow">Password Help</p>
          <h1>Reset access</h1>
          <p>Enter your account email and ResumeAI will send a 6-digit OTP.</p>
        </div>

        <div class="auth-panel">
          <form class="auth-form compact" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <mat-form-field appearance="outline">
              <mat-label>Email</mat-label>
              <input matInput formControlName="email" autocomplete="email">
              <mat-error *ngIf="form.controls.email.hasError('required')">Email is required.</mat-error>
              <mat-error *ngIf="form.controls.email.hasError('email')">Enter a valid email.</mat-error>
            </mat-form-field>
            <p class="status down reset-status" *ngIf="error">{{ error }}</p>
            <p class="status up reset-status" *ngIf="message">{{ message }}</p>
            <div class="auth-actions">
              <button class="submit-button" mat-flat-button color="primary" type="submit" [disabled]="loading">
                {{ loading ? 'Sending...' : 'Send OTP' }}
              </button>
              <button mat-stroked-button type="button" (click)="goToResetPage()" [disabled]="!sentEmail">
                Continue to reset
              </button>
              <a mat-button routerLink="/auth/login">Back to login</a>
            </div>
          </form>
        </div>
      </mat-card>
    </section>
  `,
  styles: [`
    .reset-status {
      margin: 0;
      width: fit-content;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ForgotPasswordComponent {
  loading = false;
  message = '';
  error = '';
  sentEmail = '';

  readonly form = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]]
  });

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly authService: AuthService,
    private readonly router: Router,
    private readonly cdr: ChangeDetectorRef
  ) {}

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading = true;
    this.error = '';
    this.message = '';
    this.sentEmail = '';
    try {
      const email = (this.form.controls.email.value || '').trim().toLowerCase();
      await this.authService.requestPasswordReset(email);
      this.sentEmail = email;
      this.message = `OTP sent to ${email}. Check inbox and spam, then continue to reset password.`;
    } catch (err: any) {
      this.error = err?.error?.message || err?.message || 'Could not send OTP right now. Please try again.';
    } finally {
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  async goToResetPage(): Promise<void> {
    const email = this.sentEmail || (this.form.controls.email.value || '').trim().toLowerCase();
    if (!email) {
      return;
    }
    await this.router.navigate(['/auth/reset-password'], { queryParams: { email } });
  }
}
