import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-profile-settings',
  standalone: false,
  template: `
    <section class="page-shell">
      <app-header eyebrow="Settings" title="Profile settings" subtitle="Update your account details through the auth service.">
        <a mat-stroked-button routerLink="/settings">Back to settings</a>
      </app-header>
      <mat-card class="panel">
        <form [formGroup]="form" (ngSubmit)="save()">
          <div class="form-grid">
            <mat-form-field appearance="outline">
              <mat-label>Full name</mat-label>
              <input matInput formControlName="fullName">
              <mat-error *ngIf="form.controls.fullName.hasError('required')">Full name is required.</mat-error>
              <mat-error *ngIf="form.controls.fullName.hasError('minlength')">Enter at least 2 characters.</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Phone</mat-label>
              <input matInput formControlName="phone">
              <mat-error *ngIf="form.controls.phone.hasError('pattern')">Use 10 to 15 digits only.</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Picture URL</mat-label>
              <input matInput formControlName="pictureUrl">
              <mat-error *ngIf="form.controls.pictureUrl.hasError('pattern')">Enter a valid image URL.</mat-error>
            </mat-form-field>
            <div class="upload-control">
              <span class="upload-label">Upload picture</span>
              <div class="upload-row">
                <button mat-stroked-button type="button" (click)="profilePictureInput.click()">
                  Choose image
                </button>
                <span class="selected-file">{{ selectedProfilePicture?.name || 'No file selected' }}</span>
              </div>
              <input
                #profilePictureInput
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                (change)="selectProfilePicture($event)">
              <p class="upload-help">JPG, PNG, WEBP, or GIF. Max 5 MB.</p>
            </div>
          </div>
          <div class="actions">
            <a mat-stroked-button routerLink="/settings">Cancel</a>
            <button mat-flat-button color="primary" type="submit" [disabled]="saving || form.invalid">
              {{ saving ? 'Saving...' : 'Save changes' }}
            </button>
          </div>
        </form>
      </mat-card>
    </section>
  `,
  styles: [`
    .actions {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
      margin-top: 1rem;
    }

    .actions a,
    .actions button {
      min-height: 48px;
      min-width: 150px;
    }

    .upload-control {
      display: grid;
      gap: 0.45rem;
      min-height: 70px;
    }

    .upload-control input[type='file'] {
      display: none;
    }

    .upload-label {
      color: var(--muted);
      font-size: 0.82rem;
      font-weight: 700;
    }

    .upload-row {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    .selected-file,
    .upload-help {
      color: var(--muted);
      font-size: 0.9rem;
    }

    .upload-help {
      margin: 0;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProfileSettingsComponent {
  saving = false;
  selectedProfilePicture?: File;

  readonly form = this.formBuilder.group({
    fullName: [this.authService.getCurrentUser()?.fullName || '', [Validators.required, Validators.minLength(2)]],
    phone: [this.authService.getCurrentUser()?.phone || '', Validators.pattern(/^[0-9]{10,15}$/)],
    pictureUrl: [this.authService.getCurrentUser()?.pictureUrl || '', Validators.pattern(/^https?:\/\/.+/)]
  });

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly authService: AuthService,
    private readonly router: Router,
    private readonly snackBar: MatSnackBar
  ) {}

  selectProfilePicture(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      this.selectedProfilePicture = undefined;
      return;
    }
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      this.snackBar.open('Choose a JPG, PNG, WEBP, or GIF image.', 'Dismiss', { duration: 3000 });
      input.value = '';
      this.selectedProfilePicture = undefined;
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.snackBar.open('Profile picture must be 5 MB or smaller.', 'Dismiss', { duration: 3000 });
      input.value = '';
      this.selectedProfilePicture = undefined;
      return;
    }
    this.selectedProfilePicture = file;
  }

  async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    try {
      await this.authService.updateProfile(this.form.getRawValue());
      if (this.selectedProfilePicture) {
        const updated = await this.authService.uploadProfilePicture(this.selectedProfilePicture);
        if (updated?.pictureUrl) {
          this.form.controls.pictureUrl.setValue(updated.pictureUrl);
        }
      }
      this.snackBar.open('Profile updated successfully.', 'Dismiss', { duration: 2500 });
      await this.router.navigate(['/settings']);
    } finally {
      this.saving = false;
    }
  }
}
