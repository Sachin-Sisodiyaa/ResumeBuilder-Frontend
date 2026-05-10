import { ChangeDetectionStrategy, ChangeDetectorRef, Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../core/models';

@Component({
  selector: 'app-settings',
  standalone: false,
  template: `
    <section class="page-shell">
      <app-header
        eyebrow="Settings"
        title="Account and security"
        subtitle="Manage your profile, plan, password, and account access.">
      </app-header>

      <div class="settings-grid" *ngIf="authService.currentUser$ | async as user">
        <mat-card class="panel account-panel">
          <div class="account-head">
            <img
              *ngIf="shouldShowProfileImage(user); else settingsInitials"
              class="avatar avatar-image"
              [src]="user.pictureUrl"
              alt=""
              (error)="markProfileImageFailed(user.pictureUrl)">
            <ng-template #settingsInitials>
              <div class="avatar">{{ initials(user) }}</div>
            </ng-template>
            <div>
              <span class="section-kicker">Profile</span>
              <h3>{{ user.fullName || 'ResumeAI user' }}</h3>
              <p class="muted">{{ user.email }}</p>
            </div>
          </div>
          <div class="account-meta">
            <span class="status-pill">Active</span>
            <span>{{ user.role || 'USER' }}</span>
            <span>{{ user.subscriptionPlan || 'FREE' }}</span>
          </div>
          <div class="actions">
            <a mat-stroked-button routerLink="/settings/profile">Edit profile</a>
          </div>
        </mat-card>

        <mat-card class="panel settings-panel">
          <span class="section-kicker">Billing</span>
          <h3>Subscription</h3>
          <div class="billing-copy">
            <strong>{{ isPremiumUser(user) ? 'Premium active' : 'Free plan' }}</strong>
            <span>{{ isPremiumUser(user) ? 'Premium exports and AI tools are unlocked.' : 'Upgrade securely with Razorpay Checkout.' }}</span>
          </div>
          <button
            mat-flat-button
            color="primary"
            type="button"
            [disabled]="loading || isPremiumUser(user)"
            routerLink="/pricing">
            {{ isPremiumUser(user) ? 'Premium enabled' : 'Upgrade to Premium' }}
          </button>
        </mat-card>

        <mat-card class="panel settings-panel">
          <span class="section-kicker">Security</span>
          <h3>Password</h3>
          <form [formGroup]="passwordForm" (ngSubmit)="changePassword()" novalidate>
            <mat-form-field appearance="outline">
              <mat-label>Current password</mat-label>
              <input matInput type="password" formControlName="currentPassword" autocomplete="current-password">
              <mat-error *ngIf="passwordForm.controls.currentPassword.hasError('required')">Current password is required.</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>New password</mat-label>
              <input matInput type="password" formControlName="newPassword" autocomplete="new-password">
              <mat-error *ngIf="passwordForm.controls.newPassword.hasError('required')">New password is required.</mat-error>
              <mat-error *ngIf="passwordForm.controls.newPassword.hasError('minlength')">Use at least 8 characters.</mat-error>
            </mat-form-field>
            <button mat-flat-button color="primary" type="submit" [disabled]="loading">Change password</button>
          </form>
        </mat-card>

        <mat-card class="panel danger-panel">
          <div class="danger-heading">
            <div>
              <span class="danger-kicker">Danger zone</span>
              <h3>Deactivate account</h3>
            </div>
          </div>
          <p class="muted">
            This immediately signs you out and blocks future login until an admin reactivates your account.
          </p>
          <form [formGroup]="deactivateForm" (ngSubmit)="deactivate()" novalidate>
            <label class="confirm-check">
              <input type="checkbox" formControlName="understood">
              <span>I understand that only an admin can reactivate this account.</span>
            </label>
            <mat-form-field appearance="outline">
              <mat-label>Type DEACTIVATE to confirm</mat-label>
              <input matInput formControlName="confirmation" autocomplete="off">
            </mat-form-field>
            <button mat-stroked-button color="warn" type="submit" [disabled]="loading || !canDeactivate()">
              Deactivate account
            </button>
          </form>
        </mat-card>
      </div>
    </section>
  `,
  styles: [`
    form {
      display: grid;
      gap: 1rem;
    }

    .settings-grid {
      display: grid;
      gap: 1rem;
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .settings-panel,
    .account-panel {
      min-height: 260px;
    }

    .account-panel {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .account-head {
      align-items: center;
      display: flex;
      gap: 1rem;
    }

    .avatar {
      align-items: center;
      background: linear-gradient(135deg, #0f766e, #0b5fc0);
      border-radius: 14px;
      color: #fff;
      display: inline-flex;
      flex: 0 0 auto;
      font-size: 1.15rem;
      font-weight: 800;
      height: 58px;
      justify-content: center;
      width: 58px;
    }

    .avatar-image {
      object-fit: cover;
      padding: 0;
    }

    .section-kicker {
      color: #006c67;
      display: block;
      font-size: 0.75rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      margin-bottom: 0.35rem;
      text-transform: uppercase;
    }

    .account-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .account-meta span {
      border: 1px solid var(--border);
      border-radius: 999px;
      color: var(--muted);
      font-size: 0.85rem;
      font-weight: 700;
      padding: 0.3rem 0.7rem;
    }

    .account-meta .status-pill {
      background: var(--accent-soft);
      border-color: color-mix(in srgb, var(--accent) 28%, var(--border));
      color: var(--accent-strong);
    }

    .actions {
      margin-top: auto;
    }

    .actions a,
    button {
      min-height: 48px;
      width: 100%;
    }

    .billing-copy {
      display: grid;
      gap: 0.35rem;
      margin: 0.75rem 0 1.25rem;
    }

    .billing-copy strong {
      color: var(--text);
      font-size: 1rem;
    }

    .billing-copy span,
    .feedback {
      color: var(--muted);
      line-height: 1.45;
      margin: 0;
    }

    .feedback {
      font-size: 0.9rem;
      margin-top: 0.9rem;
    }

    .danger-panel {
      border-color: color-mix(in srgb, var(--danger) 42%, var(--border));
      background: color-mix(in srgb, var(--danger) 8%, var(--panel));
      grid-column: span 3;
    }

    .danger-heading {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 1rem;
    }

    .danger-kicker {
      color: var(--danger);
      display: block;
      font-size: 0.75rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      margin-bottom: 0.25rem;
      text-transform: uppercase;
    }

    .confirm-check {
      align-items: flex-start;
      color: var(--muted);
      display: flex;
      gap: 0.65rem;
      line-height: 1.45;
    }

    .confirm-check input {
      height: 1rem;
      margin-top: 0.2rem;
      width: 1rem;
    }

    @media (max-width: 1100px) {
      .settings-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .danger-panel {
        grid-column: span 2;
      }
    }

    @media (max-width: 720px) {
      .settings-grid {
        grid-template-columns: 1fr;
      }

      .danger-panel {
        grid-column: auto;
      }

      .account-head {
        align-items: flex-start;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SettingsComponent {
  loading = false;
  private readonly failedProfileImages = new Set<string>();

  readonly passwordForm = this.formBuilder.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8)]]
  });

  readonly deactivateForm = this.formBuilder.group({
    understood: [false, Validators.requiredTrue],
    confirmation: ['', Validators.required]
  });

  constructor(
    readonly authService: AuthService,
    private readonly formBuilder: FormBuilder,
    private readonly cdr: ChangeDetectorRef,
    private readonly router: Router
  ) {}

  isPremiumUser(user: { subscriptionPlan?: string; role?: string } | null): boolean {
    return (user?.subscriptionPlan || '').toUpperCase() === 'PREMIUM'
      || (user?.role || '').toUpperCase() === 'ADMIN';
  }

  async changePassword(): Promise<void> {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    await this.run(() => this.authService.changePassword(this.passwordForm.getRawValue() as { currentPassword: string; newPassword: string }));
    this.passwordForm.reset();
  }

  async deactivate(): Promise<void> {
    if (!this.canDeactivate()) {
      this.deactivateForm.markAllAsTouched();
      return;
    }
    await this.run(async () => {
      await this.authService.deactivateAccount();
      await this.router.navigate(['/']);
      return null;
    });
  }

  canDeactivate(): boolean {
    return this.deactivateForm.controls.understood.value === true
      && (this.deactivateForm.controls.confirmation.value || '').trim().toUpperCase() === 'DEACTIVATE';
  }

  initials(user?: User | null): string {
    const currentUser = user || this.authService.getCurrentUser();
    const name = currentUser?.fullName || currentUser?.email || 'RA';
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'RA';
  }

  shouldShowProfileImage(user: User | null): boolean {
    const pictureUrl = user?.pictureUrl?.trim();
    return !!pictureUrl && !this.failedProfileImages.has(pictureUrl);
  }

  markProfileImageFailed(pictureUrl?: string): void {
    if (pictureUrl) {
      this.failedProfileImages.add(pictureUrl);
      this.cdr.markForCheck();
    }
  }

  private async run(task: () => Promise<unknown>): Promise<void> {
    this.loading = true;
    this.cdr.markForCheck();
    try {
      await task();
    } finally {
      this.loading = false;
      this.cdr.markForCheck();
    }
  }
}
