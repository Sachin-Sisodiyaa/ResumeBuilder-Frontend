import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { User } from '../../../core/models';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-users',
  standalone: false,
  template: `
    <section class="page-shell">
      <app-header
        eyebrow="Admin"
        title="User management"
        subtitle="A tabular view of plans, roles, and account status from the auth service."
        [showBack]="true"
        backLabel="Admin"
        backLink="/admin">
      </app-header>
      <mat-card class="panel">
        <div class="users-summary">
          <div>
            <span class="muted">Total users</span>
            <strong>{{ users.length }}</strong>
          </div>
          <div>
            <span class="muted">Inactive</span>
            <strong>{{ inactiveCount }}</strong>
          </div>
        </div>

        <div class="table-wrap">
          <table class="app-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Plan</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let user of users" [class.inactive-row]="!user.active">
                <td>{{ user.fullName }}</td>
                <td>{{ user.email }}</td>
                <td>
                  <mat-form-field appearance="outline" class="role-select">
                    <mat-select
                      [value]="user.role"
                      [disabled]="loadingUserId === user.userId || isProtectedAdmin(user)"
                      (selectionChange)="updateRole(user, $event.value)">
                      <mat-option value="USER">User</mat-option>
                      <mat-option value="ADMIN">Admin</mat-option>
                    </mat-select>
                  </mat-form-field>
                </td>
                <td>
                  <mat-form-field appearance="outline" class="plan-select">
                    <mat-select
                      [value]="normalizePlan(user.subscriptionPlan)"
                      [disabled]="loadingUserId === user.userId || isProtectedAdmin(user)"
                      (selectionChange)="updatePlan(user, $event.value)">
                      <mat-option value="FREE">Free</mat-option>
                      <mat-option value="PREMIUM">Premium</mat-option>
                    </mat-select>
                  </mat-form-field>
                </td>
                <td>
                  <span class="status-pill" [class.status-off]="!user.active">
                    {{ user.active ? 'Active' : 'Inactive' }}
                  </span>
                </td>
                <td>
                  <div class="action-row">
                  <span *ngIf="isProtectedAdmin(user)" class="protected-pill">
                    Protected
                  </span>
                  <button
                    *ngIf="user.active && !isProtectedAdmin(user)"
                    mat-stroked-button
                    type="button"
                    (click)="deactivate(user)"
                    [disabled]="loadingUserId === user.userId">
                    Deactivate
                  </button>
                  <button
                    *ngIf="!user.active && !isProtectedAdmin(user)"
                    mat-flat-button
                    color="primary"
                    type="button"
                    (click)="reactivate(user)"
                    [disabled]="loadingUserId === user.userId">
                    Reactivate
                  </button>
                  <button
                    mat-button
                    type="button"
                    [routerLink]="['/admin/payments']"
                    [queryParams]="{ userId: user.userId }">
                    Payments
                  </button>
                  <button
                    *ngIf="!isProtectedAdmin(user)"
                    mat-button
                    color="warn"
                    type="button"
                    (click)="delete(user)"
                    [disabled]="loadingUserId === user.userId">
                    Delete
                  </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </mat-card>
    </section>
  `,
  styles: [`
    .users-summary {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;
      margin-bottom: 1rem;
    }

    .users-summary > div {
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--surface-soft);
      display: grid;
      gap: 0.25rem;
      min-width: 150px;
      padding: 0.9rem 1rem;
    }

    .users-summary strong {
      font-size: 1.5rem;
    }

    .table-wrap {
      overflow-x: auto;
    }

    .app-table th:last-child,
    .app-table td:last-child {
      min-width: 320px;
    }

    .action-row {
      align-items: center;
      display: flex;
      flex-wrap: nowrap;
      gap: 0.75rem;
      min-height: 44px;
      white-space: nowrap;
    }

    .action-row button,
    .action-row a {
      flex: 0 0 auto;
    }

    .role-select {
      width: 130px;
    }

    .plan-select {
      width: 150px;
    }

    :host ::ng-deep .role-select .mat-mdc-form-field-subscript-wrapper,
    :host ::ng-deep .plan-select .mat-mdc-form-field-subscript-wrapper {
      display: none;
    }

    .status-pill {
      background: color-mix(in srgb, var(--accent) 16%, var(--panel));
      border: 1px solid color-mix(in srgb, var(--accent) 34%, var(--border));
      border-radius: 999px;
      color: var(--accent-strong);
      display: inline-flex;
      font-size: 0.85rem;
      font-weight: 900;
      padding: 0.25rem 0.65rem;
    }

    .status-off {
      background: color-mix(in srgb, var(--danger) 14%, var(--panel));
      border-color: color-mix(in srgb, var(--danger) 34%, var(--border));
      color: var(--danger);
    }

    .protected-pill {
      align-items: center;
      background: color-mix(in srgb, #16a34a 18%, var(--panel));
      border: 1px solid color-mix(in srgb, #16a34a 42%, var(--border));
      border-radius: 8px;
      color: #0f6b3c;
      display: inline-flex;
      font-size: 0.86rem;
      font-weight: 900;
      min-height: 36px;
      padding: 0 0.8rem;
    }

    .inactive-row {
      background: color-mix(in srgb, var(--danger) 5%, var(--panel));
    }

    :host-context(.dark-theme) .status-pill {
      background: rgba(34, 197, 94, 0.18);
      border-color: rgba(34, 197, 94, 0.42);
      color: #bbf7d0;
    }

    :host-context(.dark-theme) .status-off {
      background: rgba(251, 113, 133, 0.16);
      border-color: rgba(251, 113, 133, 0.42);
      color: #fecdd3;
    }

    :host-context(.dark-theme) .protected-pill {
      background: rgba(34, 197, 94, 0.18);
      border-color: rgba(34, 197, 94, 0.42);
      color: #bbf7d0;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UsersComponent implements OnInit {
  private readonly protectedAdminEmail = 'sachinsisodiya9131185746@gmail.com';
  users: User[] = [];
  loadingUserId: number | null = null;

  constructor(
    private readonly apiService: ApiService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    void this._initAsync();
  }

  private async _initAsync(): Promise<void> {
    this.users = await firstValueFrom(this.apiService.getUsers());
    this.cdr.markForCheck();
  }

  get inactiveCount(): number {
    return this.users.filter((user) => !user.active).length;
  }

  normalizePlan(plan: string | undefined): 'FREE' | 'PREMIUM' {
    return (plan || 'FREE').toUpperCase() === 'PREMIUM' ? 'PREMIUM' : 'FREE';
  }

  isProtectedAdmin(user: User): boolean {
    return (user.email || '').toLowerCase() === this.protectedAdminEmail
      && (user.role || '').toUpperCase() === 'ADMIN';
  }

  async reactivate(user: User): Promise<void> {
    this.loadingUserId = user.userId;
    this.cdr.markForCheck();
    try {
      const updated = await firstValueFrom(this.apiService.reactivateAccount(user.userId));
      this.users = this.users.map((item) => item.userId === updated.userId ? updated : item);
    } finally {
      this.loadingUserId = null;
      this.cdr.markForCheck();
    }
  }

  async deactivate(user: User): Promise<void> {
    if (this.isProtectedAdmin(user)) {
      return;
    }
    this.loadingUserId = user.userId;
    this.cdr.markForCheck();
    try {
      const updated = await firstValueFrom(this.apiService.deactivateAccount(user.userId));
      this.users = this.users.map((item) => item.userId === updated.userId ? updated : item);
    } finally {
      this.loadingUserId = null;
      this.cdr.markForCheck();
    }
  }

  async updateRole(user: User, role: 'USER' | 'ADMIN'): Promise<void> {
    if (this.isProtectedAdmin(user)) {
      return;
    }
    if ((user.role || '').toUpperCase() === role) {
      return;
    }
    this.loadingUserId = user.userId;
    this.cdr.markForCheck();
    try {
      const updated = await firstValueFrom(this.apiService.updateUserRole(user.userId, { role }));
      this.users = this.users.map((item) => item.userId === updated.userId ? updated : item);
    } finally {
      this.loadingUserId = null;
      this.cdr.markForCheck();
    }
  }

  async updatePlan(user: User, subscriptionPlan: 'FREE' | 'PREMIUM'): Promise<void> {
    if (this.isProtectedAdmin(user)) {
      return;
    }
    if ((user.subscriptionPlan || '').toUpperCase() === subscriptionPlan) {
      return;
    }
    this.loadingUserId = user.userId;
    this.cdr.markForCheck();
    try {
      const updated = await firstValueFrom(this.apiService.updateSubscription(user.userId, { subscriptionPlan }));
      this.users = this.users.map((item) => item.userId === updated.userId ? updated : item);
    } finally {
      this.loadingUserId = null;
      this.cdr.markForCheck();
    }
  }

  async delete(user: User): Promise<void> {
    if (this.isProtectedAdmin(user)) {
      return;
    }
    if (!confirm(`Delete ${user.email}? This cannot be undone.`)) {
      return;
    }
    this.loadingUserId = user.userId;
    this.cdr.markForCheck();
    try {
      await firstValueFrom(this.apiService.deleteUser(user.userId));
      this.users = this.users.filter((item) => item.userId !== user.userId);
    } finally {
      this.loadingUserId = null;
      this.cdr.markForCheck();
    }
  }
}
