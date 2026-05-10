import { ChangeDetectionStrategy, ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router } from '@angular/router';
import { Subscription, firstValueFrom, interval } from 'rxjs';
import { Notification, User, normalizeNotification } from './core/models';
import { ApiService } from './core/services/api.service';
import { AuthService } from './core/services/auth.service';
import { LoadingService } from './core/services/loading.service';
import { ThemeService } from './core/services/theme.service';

@Component({
  selector: 'app-root',
  standalone: false,
  template: `
    <mat-sidenav-container class="app-shell">
      <mat-sidenav #drawer mode="over" class="app-drawer">
        <app-sidebar
          [isAuthenticated]="(authService.isAuthenticated$ | async) ?? false"
          [isAdmin]="isAdminUser(authService.currentUser$ | async)"
          [themeLabel]="themeService.isDark() ? 'Light mode' : 'Dark mode'"
          (navigate)="drawer.close()"
          (toggleTheme)="toggleTheme()"
          (logout)="logout()">
        </app-sidebar>
      </mat-sidenav>

      <mat-sidenav-content class="app-content">
        <mat-toolbar class="app-toolbar">
          <button mat-icon-button type="button" class="mobile-trigger" (click)="drawer.toggle()">
            <span class="hamburger" aria-hidden="true"></span>
          </button>

          <a class="brand-lockup" routerLink="/">
            <span class="brand-mark">RA</span>
            <span>
              <strong>ResumeAI</strong>
              <small>Resume workspace</small>
            </span>
          </a>

          <span class="toolbar-spacer"></span>

          <ng-container *ngIf="authService.currentUser$ | async as user; else guestMenu">
            <button
              type="button"
              class="theme-toggle"
              [attr.aria-label]="themeService.isDark() ? 'Switch to light mode' : 'Switch to dark mode'"
              [title]="themeService.isDark() ? 'Light mode' : 'Dark mode'"
              (click)="toggleTheme()">
              <svg class="theme-icon" viewBox="0 0 24 24" aria-hidden="true">
                <ng-container *ngIf="themeService.isDark(); else moonIconLoggedIn">
                  <circle cx="12" cy="12" r="4"></circle>
                  <path d="M12 2v2"></path>
                  <path d="M12 20v2"></path>
                  <path d="m4.93 4.93 1.41 1.41"></path>
                  <path d="m17.66 17.66 1.41 1.41"></path>
                  <path d="M2 12h2"></path>
                  <path d="M20 12h2"></path>
                  <path d="m6.34 17.66-1.41 1.41"></path>
                  <path d="m19.07 4.93-1.41 1.41"></path>
                </ng-container>
                <ng-template #moonIconLoggedIn>
                  <path d="M20 14.6A7.6 7.6 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6Z"></path>
                </ng-template>
              </svg>
            </button>
            <button
              type="button"
              class="notification-trigger"
              data-notification-trigger="true"
              [class.has-unread]="unreadCount > 0"
              aria-label="Notifications"
              title="Notifications"
              (click)="toggleNotifications(user.userId, $event)">
              <svg class="notification-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M18 16v-5a6 6 0 0 0-12 0v5l-2 2h16l-2-2Z"></path>
                <path d="M10 20a2 2 0 0 0 4 0"></path>
              </svg>
              <span class="notification-count" *ngIf="unreadCount > 0">{{ unreadCount > 9 ? '9+' : unreadCount }}</span>
            </button>

            <div class="notification-backdrop" *ngIf="notificationsOpen" (click)="closeNotifications()" (touchstart)="closeNotifications()"></div>
            <section
              class="notification-panel"
              data-notification-panel="true"
              *ngIf="notificationsOpen"
              (click)="$event.stopPropagation()"
              (touchstart)="$event.stopPropagation()">
                <div class="notification-header">
                  <div>
                    <strong>Notifications</strong>
                    <span>You have {{ unreadCount }} unread notification{{ unreadCount === 1 ? '' : 's' }}.</span>
                  </div>
                  <svg class="notification-header-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 8h12l-1 12H7L6 8Z"></path>
                    <path d="M9 8V6a3 3 0 0 1 6 0v2"></path>
                    <path d="M9 13h6"></path>
                  </svg>
                  <button class="notification-clear" type="button" (click)="markAllNotificationsRead(user.userId, $event)" [disabled]="unreadCount === 0">
                    Mark all read
                  </button>
                </div>
                <div class="notification-list" *ngIf="notifications.length; else emptyNotifications">
                  <article class="notification-item" [class.unread]="!notification.read" *ngFor="let notification of notifications">
                    <div class="notification-icon-wrap" [class.done]="notification.read">
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path *ngIf="notification.type !== 'EXPORT_READY' && notification.type !== 'JOB_MATCH_FOUND'" d="M18 16v-5a6 6 0 0 0-12 0v5l-2 2h16l-2-2Z"></path>
                        <path *ngIf="notification.type !== 'EXPORT_READY' && notification.type !== 'JOB_MATCH_FOUND'" d="M10 20a2 2 0 0 0 4 0"></path>
                        <path *ngIf="notification.type === 'EXPORT_READY'" d="M12 3v12"></path>
                        <path *ngIf="notification.type === 'EXPORT_READY'" d="m7 10 5 5 5-5"></path>
                        <path *ngIf="notification.type === 'EXPORT_READY'" d="M5 20h14"></path>
                        <path *ngIf="notification.type === 'JOB_MATCH_FOUND'" d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"></path>
                        <path *ngIf="notification.type === 'JOB_MATCH_FOUND'" d="M4 7h16v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Z"></path>
                        <path *ngIf="notification.type === 'JOB_MATCH_FOUND'" d="M9 13h6"></path>
                      </svg>
                    </div>

                    <div class="notification-copy">
                      <p class="notification-title">{{ notification.title }}</p>
                      <p class="notification-message" *ngIf="notification.message">{{ notification.message }}</p>
                      <small>{{ notification.type }}</small>
                    </div>

                    <time class="notification-time">{{ notification.sentAt | date:'short' }}</time>

                    <div class="notification-actions">
                      <button
                        type="button"
                        class="notification-open"
                        [disabled]="!notification.actionUrl"
                        (click)="openNotification(notification)"
                        aria-label="Open notification">
                        Open
                      </button>
                      <button
                        class="notification-secondary"
                        type="button"
                        title="Mark as read"
                        aria-label="Mark notification read"
                        [disabled]="notification.read"
                        (click)="markNotificationRead(notification)">
                        Read
                      </button>
                      <button
                        class="notification-secondary danger"
                        type="button"
                        title="Delete"
                        aria-label="Delete notification"
                        (click)="deleteNotification(notification)">
                        Delete
                      </button>
                    </div>
                  </article>
                </div>
                <ng-template #emptyNotifications>
                  <p class="empty notification-empty">No notifications yet.</p>
                </ng-template>
            </section>

            <a mat-stroked-button class="user-trigger" routerLink="/settings">
              <img
                *ngIf="shouldShowProfileImage(user); else navInitials"
                class="user-avatar user-avatar-image"
                [src]="user.pictureUrl"
                alt=""
                (error)="markProfileImageFailed(user.pictureUrl)">
              <ng-template #navInitials>
                <span class="user-avatar">{{ initials(user.fullName || user.email) }}</span>
              </ng-template>
              {{ displayName(user.fullName || user.email) }}
            </a>

            <button
              mat-flat-button
              color="primary"
              type="button"
              class="upgrade-button"
              *ngIf="!isPremiumUser(user); else premiumBadge"
              (click)="upgradePlan()">
              Upgrade
            </button>
            <ng-template #premiumBadge>
              <button mat-stroked-button color="primary" type="button" class="upgrade-button premium-badge" disabled>
                Premium
              </button>
            </ng-template>
          </ng-container>

          <ng-template #guestMenu>
            <div class="guest-actions">
              <button
                type="button"
                class="theme-toggle"
                [attr.aria-label]="themeService.isDark() ? 'Switch to light mode' : 'Switch to dark mode'"
                [title]="themeService.isDark() ? 'Light mode' : 'Dark mode'"
                (click)="toggleTheme()">
                <svg class="theme-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <ng-container *ngIf="themeService.isDark(); else moonIcon">
                    <circle cx="12" cy="12" r="4"></circle>
                    <path d="M12 2v2"></path>
                    <path d="M12 20v2"></path>
                    <path d="m4.93 4.93 1.41 1.41"></path>
                    <path d="m17.66 17.66 1.41 1.41"></path>
                    <path d="M2 12h2"></path>
                    <path d="M20 12h2"></path>
                    <path d="m6.34 17.66-1.41 1.41"></path>
                    <path d="m19.07 4.93-1.41 1.41"></path>
                  </ng-container>
                  <ng-template #moonIcon>
                    <path d="M20 14.6A7.6 7.6 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6Z"></path>
                  </ng-template>
                </svg>
              </button>
              <a mat-stroked-button routerLink="/auth/register">Register</a>
              <a mat-flat-button color="primary" routerLink="/auth/login">Login</a>
            </div>
          </ng-template>
        </mat-toolbar>

        <div class="layout-grid" [class.no-rail]="!showSidebarRail" [class.sidebar-collapsed]="sidebarCollapsed">
          <aside class="sidebar-rail" [class.collapsed]="sidebarCollapsed" *ngIf="showSidebarRail">
            <app-sidebar
              [isAuthenticated]="(authService.isAuthenticated$ | async) ?? false"
              [isAdmin]="isAdminUser(authService.currentUser$ | async)"
              [themeLabel]="themeService.isDark() ? 'Light mode' : 'Dark mode'"
              [collapsible]="true"
              [collapsed]="sidebarCollapsed"
              (toggleCollapsed)="toggleSidebarCollapsed()"
              (toggleTheme)="toggleTheme()"
              (logout)="logout()">
            </app-sidebar>
          </aside>

          <main class="content-surface">
            <router-outlet></router-outlet>
          </main>
        </div>

        <div class="global-loading" *ngIf="loadingService.loading$ | async" role="status" aria-live="polite">
          <mat-progress-bar mode="indeterminate"></mat-progress-bar>
          <div class="global-loading-card">
            <span class="loading-ring" aria-hidden="true"></span>
            <span>Loading workspace...</span>
          </div>
        </div>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: [`
    .app-shell {
      height: 100vh;
      background: transparent;
      overflow: hidden;
    }

    .app-content {
      height: 100vh;
      overflow: hidden;
    }

    .app-toolbar {
      position: relative;
      z-index: 5;
      display: flex;
      align-items: center;
      gap: 0.55rem;
      backdrop-filter: blur(10px);
      background: color-mix(in srgb, var(--panel) 92%, transparent);
      border-bottom: 1px solid var(--border);
      min-height: 68px;
      padding-inline: 1rem;
    }

    .brand-lockup {
      display: inline-flex;
      align-items: center;
      gap: 0.85rem;
      flex: 0 1 auto;
      min-width: 0;
      color: var(--text);
    }

    .brand-lockup strong,
    .brand-lockup small {
      display: block;
      line-height: 1.15;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .brand-lockup small {
      color: var(--muted);
    }

    .brand-mark {
      display: grid;
      place-items: center;
      width: 2.9rem;
      height: 2.9rem;
      border-radius: 8px;
      color: #fff;
      font-weight: 800;
      background: linear-gradient(135deg, #0f766e, #2563eb);
      box-shadow: 0 12px 24px rgba(37, 99, 235, 0.18);
    }

    .user-trigger {
      padding-inline: 0.75rem 1rem;
      min-width: 0;
      max-width: 220px;
    }

    .upgrade-button {
      margin-left: 0.75rem;
      min-width: 96px;
      box-shadow: none;
      color: #78350f;
      background: linear-gradient(135deg, #fef3c7 0%, #f5d06d 100%);
      border: 1px solid #f59e0b;
    }

    .upgrade-button:hover:not(.premium-badge) {
      background: linear-gradient(135deg, #fde68a 0%, #fbbf24 100%);
    }

    .upgrade-button.premium-badge {
      color: #004d40 !important;
      background: #cfeff1;
      border: 1px solid #8bb9bd;
      opacity: 1;
    }

    :host-context(.dark-theme) .upgrade-button {
      color: #241a05 !important;
      background: linear-gradient(135deg, #facc15 0%, #d97706 100%);
      border-color: #f59e0b;
    }

    :host-context(.dark-theme) .upgrade-button.premium-badge {
      color: #d9fffb !important;
      background: linear-gradient(135deg, #0c5452 0%, #083437 100%);
      border-color: #34a5a0;
    }

    :host-context(.dark-theme) .upgrade-button .mdc-button__label {
      color: inherit !important;
    }

    :host ::ng-deep .upgrade-button.premium-badge.mat-mdc-button-disabled,
    :host ::ng-deep .upgrade-button.premium-badge[disabled] {
      opacity: 1;
      pointer-events: auto;
    }

    :host ::ng-deep .upgrade-button.premium-badge .mdc-button__label {
      color: inherit !important;
    }

    .upgrade-button.premium-badge:hover {
      color: #00695c !important;
      background: #c9ece9;
      border-color: #7ab4ae;
      box-shadow: 0 8px 18px rgba(15, 118, 110, 0.14);
      transform: translateY(-1px);
    }

    :host-context(.dark-theme) .upgrade-button.premium-badge:hover {
      color: #ccfbf1 !important;
      background: linear-gradient(135deg, #116b68 0%, #0b474a 100%);
      border-color: #5bc7c1;
      box-shadow: 0 8px 18px rgba(56, 189, 248, 0.16);
    }

    .notification-trigger {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: 0 0 auto;
      width: 48px;
      height: 48px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--panel);
      color: var(--text);
      padding: 0;
      margin-left: 0.55rem;
      margin-right: 0.55rem;
      box-shadow: none;
      transition: border-color 160ms ease, background 160ms ease, color 160ms ease;
    }

    .notification-trigger.has-unread {
      border-color: rgba(15, 118, 110, 0.45);
      background: var(--surface-soft);
      color: var(--accent-strong);
    }

    .notification-trigger:hover {
      border-color: var(--accent);
      background: var(--surface-soft);
      color: var(--accent-strong);
    }

    .notification-icon {
      width: 21px;
      height: 21px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .notification-count {
      display: inline-grid;
      place-items: center;
      position: absolute;
      top: 5px;
      right: 5px;
      min-width: 17px;
      height: 17px;
      border: 2px solid #fff;
      border-radius: 999px;
      background: var(--danger);
      color: #fff;
      font-size: 0.65rem;
      font-weight: 900;
      line-height: 1;
      padding-inline: 0.18rem;
    }

    .notification-backdrop {
      position: fixed;
      inset: 0;
      z-index: 20;
      background: transparent;
    }

    .notification-panel {
      position: fixed;
      top: 76px;
      right: 16px;
      z-index: 21;
      width: min(520px, calc(100vw - 24px));
      max-height: min(480px, calc(100vh - 92px));
      display: grid;
      grid-template-rows: auto minmax(0, 1fr);
      overflow: hidden;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--panel);
      box-shadow: 0 22px 60px rgba(23, 37, 56, 0.16);
    }

    .notification-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.8rem;
      padding: 0.9rem 1rem;
      border-bottom: 1px solid var(--border);
      background: var(--panel);
    }

    .notification-header strong,
    .notification-header span {
      display: block;
      line-height: 1.25;
    }

    .notification-header span {
      margin-top: 0.2rem;
      color: var(--muted);
      font-size: 0.86rem;
    }

    .notification-header-icon {
      width: 22px;
      height: 22px;
      margin-left: auto;
      color: var(--muted);
      fill: none;
      stroke: currentColor;
      stroke-width: 1.8;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .notification-clear {
      flex: 0 0 auto;
      border: 0;
      border-radius: 8px;
      background: var(--accent-soft);
      color: var(--accent-strong);
      min-height: 34px;
      padding: 0 0.55rem;
      font-size: 0.8rem;
      font-weight: 700;
    }

    .notification-clear:disabled {
      opacity: 0.45;
      cursor: default;
    }

    .notification-list {
      display: grid;
      gap: 0;
      min-height: 0;
      overflow-y: auto;
      overflow-x: hidden;
      padding: 0.25rem 0.75rem 0.75rem;
      background: var(--panel);
    }

    .notification-item {
      display: grid;
      grid-template-columns: 38px minmax(0, 1fr) auto;
      grid-template-areas:
        "icon copy time"
        "icon copy actions";
      column-gap: 0.75rem;
      row-gap: 0.45rem;
      padding: 0.85rem 0.15rem;
      border: 0;
      border-bottom: 1px solid var(--border);
      border-radius: 0;
      background: var(--panel);
      min-width: 0;
      overflow: visible;
    }

    .notification-copy {
      grid-area: copy;
      min-width: 0;
    }

    .notification-item.unread {
      background: linear-gradient(90deg, rgba(15, 118, 110, 0.045), transparent 70%);
    }

    .notification-icon-wrap {
      grid-area: icon;
      position: relative;
      display: grid;
      place-items: center;
      width: 32px;
      height: 32px;
      margin-top: 0.1rem;
      border-radius: 999px;
      background: var(--accent-soft);
      color: var(--accent);
      border: 1px solid #cdece2;
    }

    .notification-icon-wrap::after {
      content: '';
      position: absolute;
      top: 36px;
      bottom: -20px;
      width: 1px;
      background: var(--border);
    }

    .notification-item:last-child .notification-icon-wrap::after {
      display: none;
    }

    .notification-icon-wrap.done {
      background: var(--surface-soft);
      border-color: var(--border);
      color: #647184;
    }

    .notification-icon-wrap svg {
      width: 17px;
      height: 17px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .notification-title {
      margin: 0;
      font-weight: 800;
      line-height: 1.35;
      color: var(--text);
      font-size: 0.95rem;
    }

    .notification-message {
      margin: 0.3rem 0;
      color: var(--muted);
      line-height: 1.4;
      font-size: 0.9rem;
    }

    .notification-title,
    .notification-message,
    .notification-item small {
      overflow-wrap: anywhere;
    }

    .notification-actions {
      grid-area: actions;
      position: relative;
      z-index: 1;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 0.4rem;
      min-width: 0;
      padding: 0;
      border: 0;
      background: transparent;
    }

    .notification-open {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 30px;
      border: 1px solid #30b27c;
      border-radius: 8px;
      background: #2ec27e;
      color: #fff;
      padding: 0 0.8rem;
      font-size: 0.78rem;
      font-weight: 800;
      line-height: 1;
      white-space: nowrap;
      cursor: pointer;
    }

    .notification-open:disabled {
      border-color: #d8e0e8;
      background: #e9eef4;
      color: #7a8797;
      cursor: default;
    }

    .notification-open:hover {
      border-color: #149461;
      background: #149461;
    }

    .notification-secondary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 30px;
      border: 1px solid #dbe5ee;
      border-radius: 8px;
      background: var(--panel);
      color: var(--text);
      padding: 0 0.7rem;
      font-size: 0.78rem;
      font-weight: 800;
      line-height: 1;
      white-space: nowrap;
      cursor: pointer;
      transition: border-color 160ms ease, background 160ms ease, color 160ms ease;
    }

    .notification-secondary:disabled {
      background: var(--surface-soft);
      color: #7a8797;
      cursor: default;
    }

    .notification-secondary:hover {
      border-color: rgba(15, 118, 110, 0.28);
      background: var(--surface-soft);
      color: var(--accent-strong);
    }

    .notification-secondary.danger {
      border-color: #ffd4d1;
      background: #fff1f0;
      color: var(--danger);
    }

    .notification-secondary.danger:hover {
      border-color: rgba(180, 35, 24, 0.24);
      background: #fff5f4;
      color: var(--danger);
    }

    .notification-empty {
      margin: 0;
      padding: 1rem;
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 8px;
    }

    .notification-time {
      grid-area: time;
      align-self: start;
      color: var(--muted);
      font-size: 0.8rem;
      white-space: nowrap;
      padding-top: 0.12rem;
    }

    .user-avatar {
      display: inline-grid;
      place-items: center;
      width: 28px;
      height: 28px;
      margin-right: 0.45rem;
      border-radius: 999px;
      background: color-mix(in srgb, var(--accent) 12%, var(--panel));
      color: #1556a8;
      font-size: 0.78rem;
      font-weight: 800;
      line-height: 1;
    }

    .user-avatar-image {
      display: inline-block;
      object-fit: cover;
      padding: 0;
    }

    :host ::ng-deep .user-trigger .mdc-button__label {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .hamburger,
    .hamburger::before,
    .hamburger::after {
      display: block;
      width: 20px;
      height: 2px;
      border-radius: 999px;
      background: var(--text);
      content: '';
    }

    .hamburger::before {
      transform: translateY(-6px);
    }

    .hamburger::after {
      transform: translateY(4px);
    }

    .toolbar-spacer {
      flex: 1 1 1rem;
      min-width: 0.25rem;
    }

    .desktop-nav {
      display: inline-flex;
      align-items: center;
      color: var(--text);
    }

    .layout-grid {
      display: grid;
      grid-template-columns: 280px minmax(0, 1fr);
      width: 100%;
      height: calc(100vh - 68px);
      margin: 0;
      gap: 0;
      align-items: stretch;
      overflow: hidden;
      transition: grid-template-columns 180ms ease;
    }

    .layout-grid.sidebar-collapsed {
      grid-template-columns: 72px minmax(0, 1fr);
    }

    .layout-grid.no-rail {
      grid-template-columns: 1fr;
      width: 100%;
      margin-top: 0;
    }

    .sidebar-rail {
      position: sticky;
      top: 68px;
      height: 100%;
      padding: 1.25rem 1rem;
      overflow-y: auto;
      overflow-x: hidden;
      border-right: 1px solid rgba(28, 36, 48, 0.08);
      background: color-mix(in srgb, var(--surface-soft) 86%, transparent);
      transition: padding 180ms ease;
      scrollbar-width: none;
    }

    .sidebar-rail::-webkit-scrollbar {
      width: 0;
      height: 0;
    }

    .sidebar-rail.collapsed {
      padding: 0.75rem 0.35rem;
    }

    .content-surface {
      min-width: 0;
      height: 100%;
      overflow-y: auto;
      overflow-x: hidden;
      padding-bottom: 2rem;
    }

    .app-drawer {
      width: min(280px, calc(100vw - 32px));
      padding: 1rem;
      background: var(--panel);
    }

    .mobile-trigger {
      display: none;
    }

    @media (max-width: 1080px) {
      .layout-grid {
        grid-template-columns: 1fr;
      }

      .sidebar-rail,
      .desktop-nav {
        display: none;
      }

      .mobile-trigger {
        display: inline-flex;
      }
    }

    @media (max-width: 1240px) {
      .desktop-nav {
        display: none;
      }

      .mobile-trigger {
        display: inline-flex;
      }
    }

    @media (max-width: 560px) {
      .app-toolbar {
        min-height: 64px;
        padding-inline: 0.55rem;
        gap: 0.35rem;
      }

      .brand-lockup small {
        display: none;
      }

      .brand-lockup strong {
        max-width: 92px;
      }

      .brand-lockup {
        gap: 0.55rem;
      }

      .brand-mark {
        height: 2.45rem;
        width: 2.45rem;
      }

      .user-trigger {
        max-width: 92px;
        padding-inline: 0.5rem;
      }

      .upgrade-button {
        display: none;
      }

      .notification-trigger {
        width: 44px;
        height: 44px;
        margin-left: 0.35rem;
        margin-right: 0.35rem;
      }

      .notification-panel {
        top: 68px;
        right: 8px;
        width: calc(100vw - 16px);
        max-height: calc(100dvh - 84px);
      }

      .notification-item {
        grid-template-columns: 34px minmax(0, 1fr);
        grid-template-areas:
          "icon copy"
          "icon time"
          "icon actions";
      }

      .notification-time {
        justify-self: start;
      }

      .notification-actions {
        justify-content: stretch;
        flex-wrap: wrap;
      }

      .notification-actions button {
        flex: 1 1 auto;
      }
    }

    @media (max-width: 380px) {
      .brand-lockup strong {
        display: none;
      }

      .brand-mark {
        height: 2.25rem;
        width: 2.25rem;
      }

      .notification-trigger,
      .theme-toggle {
        width: 40px;
        height: 40px;
      }

      .user-trigger {
        max-width: 64px;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent implements OnInit, OnDestroy {
  notifications: Notification[] = [];
  unreadCount = 0;
  notificationsOpen = false;
  sidebarCollapsed = false;
  private sessionSubscription?: Subscription;
  private notificationPollingSubscription?: Subscription;
  private notificationPollingUserId?: number;
  private notificationStream?: EventSource;
  private readonly failedProfileImages = new Set<string>();

  constructor(
    private readonly apiService: ApiService,
    private readonly changeDetectorRef: ChangeDetectorRef,
    readonly authService: AuthService,
    readonly loadingService: LoadingService,
    readonly themeService: ThemeService,
    readonly router: Router
  ) {}

  ngOnInit(): void {
    this.themeService.init();
    this.sessionSubscription = new Subscription();
    this.sessionSubscription.add(
      this.router.events.subscribe((event) => {
        if (event instanceof NavigationStart) {
          this.loadingService.show();
        }
        if (event instanceof NavigationEnd || event instanceof NavigationCancel || event instanceof NavigationError) {
          this.loadingService.hide();
        }
      })
    );

    this.sessionSubscription.add(
      this.authService.currentUser$.subscribe((user) => {
        if (user) {
          this.startNotificationPolling(user.userId);
        } else {
          this.stopNotificationPolling();
          this.notifications = [];
          this.unreadCount = 0;
          this.changeDetectorRef.markForCheck();
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.sessionSubscription?.unsubscribe();
    this.stopNotificationPolling();
    this.stopNotificationStream();
  }

  @HostListener('document:keydown.escape')
  closeNotifications(): void {
    this.notificationsOpen = false;
    this.changeDetectorRef.markForCheck();
  }

  @HostListener('document:click', ['$event'])
  closeNotificationsOnOutsideClick(event: MouseEvent): void {
    if (!this.notificationsOpen) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target?.closest('[data-notification-panel="true"], [data-notification-trigger="true"]')) {
      return;
    }
    this.closeNotifications();
  }

  get showSidebarRail(): boolean {
    return this.authService.checkAuth() && !this.router.url.startsWith('/auth');
  }

  initials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) {
      return 'U';
    }
    return parts.slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join('');
  }

  displayName(name: string): string {
    return name.trim().split(/\s+/)[0] || name;
  }

  shouldShowProfileImage(user: User | null): boolean {
    const pictureUrl = user?.pictureUrl?.trim();
    return !!pictureUrl && !this.failedProfileImages.has(pictureUrl);
  }

  markProfileImageFailed(pictureUrl?: string): void {
    if (pictureUrl) {
      this.failedProfileImages.add(pictureUrl);
      this.changeDetectorRef.markForCheck();
    }
  }

  isPremiumUser(user: { subscriptionPlan?: string; role?: string } | null): boolean {
    return (user?.subscriptionPlan || '').toUpperCase() === 'PREMIUM'
      || (user?.role || '').toUpperCase() === 'ADMIN';
  }

  isAdminUser(user: { role?: string } | null): boolean {
    return (user?.role || '').toUpperCase() === 'ADMIN';
  }

  upgradePlan(): void {
    void this.router.navigate(['/pricing']);
  }

  logout(): void {
    this.authService.logout();
    this.stopNotificationPolling();
    this.stopNotificationStream();
    this.notifications = [];
    this.unreadCount = 0;
    this.notificationsOpen = false;
    void this.router.navigate(['/']);
  }

  toggleTheme(): void {
    this.themeService.toggle();
    this.changeDetectorRef.markForCheck();
  }

  toggleSidebarCollapsed(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
    this.changeDetectorRef.markForCheck();
  }

  async toggleNotifications(userId: number, event: MouseEvent): Promise<void> {
    event.stopPropagation();
    this.notificationsOpen = !this.notificationsOpen;
    if (this.notificationsOpen) {
      await this.loadNotifications(userId);
    } else {
      this.changeDetectorRef.markForCheck();
    }
  }

  async loadNotifications(userId: number): Promise<void> {
    try {
      const [notifications, count] = await Promise.all([
        firstValueFrom(this.apiService.listNotifications({ recipientId: userId })),
        firstValueFrom(this.apiService.getUnreadCount(userId))
      ]);
      this.notifications = notifications;
      this.unreadCount = count.unreadCount;
    } catch {
      this.notifications = [];
      this.unreadCount = 0;
    } finally {
      this.changeDetectorRef.markForCheck();
    }
  }

  async refreshUnreadCount(userId: number): Promise<void> {
    try {
      const count = await firstValueFrom(this.apiService.getUnreadCount(userId));
      this.unreadCount = count.unreadCount;
    } catch {
      return;
    } finally {
      this.changeDetectorRef.markForCheck();
    }
  }

  private startNotificationPolling(userId: number): void {
    if (this.notificationPollingUserId === userId && this.notificationPollingSubscription) {
      return;
    }

    this.stopNotificationPolling();
    this.stopNotificationStream();
    this.notificationPollingUserId = userId;
    void this.refreshNotificationsForUser(userId);
    if (!this.startNotificationStream(userId)) {
      this.startNotificationFallbackPolling(userId);
    }
  }

  private stopNotificationPolling(): void {
    this.notificationPollingSubscription?.unsubscribe();
    this.notificationPollingSubscription = undefined;
    this.notificationPollingUserId = undefined;
  }

  private startNotificationFallbackPolling(userId: number): void {
    if (this.notificationPollingSubscription) {
      return;
    }
    this.notificationPollingSubscription = interval(15000).subscribe(() => {
      void this.refreshNotificationsForUser(userId);
    });
  }

  private startNotificationStream(userId: number): boolean {
    this.stopNotificationStream();
    const token = this.authService.getToken();
    if (!token || typeof EventSource === 'undefined') {
      return false;
    }

    const streamUrl = `${this.apiService.apiBaseUrlForEvents()}/api/v1/notifications/stream/${userId}?access_token=${encodeURIComponent(token)}`;
    this.notificationStream = new EventSource(streamUrl);
    this.notificationStream.addEventListener('notification', (event) => this.handleNotificationEvent(event as MessageEvent));
    this.notificationStream.addEventListener('unread-count', (event) => this.handleUnreadCountEvent(event as MessageEvent));
    this.notificationStream.onerror = () => {
      this.stopNotificationStream();
      if (this.notificationPollingUserId === userId) {
        this.startNotificationFallbackPolling(userId);
      }
    };
    return true;
  }

  private stopNotificationStream(): void {
    this.notificationStream?.close();
    this.notificationStream = undefined;
  }

  private handleNotificationEvent(event: MessageEvent): void {
    try {
      const payload = JSON.parse(event.data) as { notification?: Notification; unreadCount?: number };
      if (payload.notification) {
        const notification = normalizeNotification(payload.notification);
        this.notifications = [
          notification,
          ...this.notifications.filter((item) => item.notificationId !== notification.notificationId)
        ].slice(0, 25);
      }
      if (typeof payload.unreadCount === 'number') {
        this.unreadCount = payload.unreadCount;
      }
      this.changeDetectorRef.markForCheck();
    } catch {
      return;
    }
  }

  private handleUnreadCountEvent(event: MessageEvent): void {
    try {
      const payload = JSON.parse(event.data) as { unreadCount?: number };
      if (typeof payload.unreadCount === 'number') {
        this.unreadCount = payload.unreadCount;
        this.changeDetectorRef.markForCheck();
      }
    } catch {
      return;
    }
  }

  private async refreshNotificationsForUser(userId: number): Promise<void> {
    if (this.notificationsOpen) {
      await this.loadNotifications(userId);
      return;
    }
    await this.refreshUnreadCount(userId);
  }

  async markNotificationRead(notification: Notification): Promise<void> {
    if (notification.read) {
      return;
    }
    const updated = await firstValueFrom(this.apiService.markNotificationRead(notification.notificationId));
    this.notifications = this.notifications.map((item) =>
      item.notificationId === updated.notificationId ? updated : item
    );
    this.unreadCount = Math.max(0, this.unreadCount - 1);
    this.changeDetectorRef.markForCheck();
  }

  openNotification(notification: Notification): void {
    if (!notification.actionUrl) {
      return;
    }
    this.closeNotifications();
    const targetUrl = this.toFrontendNotificationUrl(notification.actionUrl);
    if (targetUrl.startsWith('http://') || targetUrl.startsWith('https://')) {
      window.location.href = targetUrl;
      return;
    }
    void this.router.navigateByUrl(targetUrl);
  }

  private toFrontendNotificationUrl(actionUrl: string): string {
    const rawUrl = actionUrl.trim();
    if (!rawUrl) {
      return '/dashboard';
    }

    let path = rawUrl;
    if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
      try {
        const url = new URL(rawUrl);
        if (url.origin !== window.location.origin) {
          return rawUrl;
        }
        path = `${url.pathname}${url.search}${url.hash}`;
      } catch {
        return '/dashboard';
      }
    }

    const builderOpenMatch = path.match(/^\/api\/v1\/web\/builder\/(?:open|preview)\/([^/?#]+)/);
    if (builderOpenMatch?.[1]) {
      return `/builder/${encodeURIComponent(builderOpenMatch[1])}`;
    }

    const exportMatch = path.match(/^\/api\/v1\/exports\/([^/?#]+)\/download/);
    if (exportMatch?.[1]) {
      return '/resumes';
    }

    if (path === '/billing') {
      return '/pricing';
    }

    if (path.startsWith('/api/')) {
      return '/dashboard';
    }

    return path.startsWith('/') ? path : `/${path}`;
  }

  async markAllNotificationsRead(userId: number, event?: MouseEvent): Promise<void> {
    event?.stopPropagation();
    const previousNotifications = this.notifications;
    const previousUnreadCount = this.unreadCount;

    this.notifications = this.notifications.map((notification) => ({ ...notification, read: true }));
    this.unreadCount = 0;
    this.changeDetectorRef.markForCheck();

    try {
      await firstValueFrom(this.apiService.markAllNotificationsRead(userId));
      await this.loadNotifications(userId);
    } catch {
      this.notifications = previousNotifications;
      this.unreadCount = previousUnreadCount;
      this.changeDetectorRef.markForCheck();
    }
  }

  async deleteNotification(notification: Notification): Promise<void> {
    await firstValueFrom(this.apiService.deleteNotification(notification.notificationId));
    this.notifications = this.notifications.filter((item) => item.notificationId !== notification.notificationId);
    if (!notification.read) {
      this.unreadCount = Math.max(0, this.unreadCount - 1);
    }
    this.changeDetectorRef.markForCheck();
  }

}
