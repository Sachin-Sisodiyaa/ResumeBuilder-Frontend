import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-sidebar',
  standalone: false,
  template: `
    <section class="sidebar-card panel" [class.collapsed]="collapsed">
      <button
        *ngIf="collapsible"
        type="button"
        class="collapse-trigger"
        [attr.aria-label]="collapsed ? 'Expand navigation' : 'Collapse navigation'"
        [title]="collapsed ? 'Expand navigation' : 'Collapse navigation'"
        (click)="toggleCollapsed.emit()">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path [attr.d]="collapsed ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'"></path>
        </svg>
      </button>

      <nav class="sidebar-links">
        <a routerLink="/admin" routerLinkActive="active" *ngIf="isAdmin" data-label="Admin" matTooltip="Admin" matTooltipPosition="right" [matTooltipDisabled]="!collapsed" (click)="navigate.emit()">
          <span class="nav-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z"></path><path d="M9 12l2 2 4-4"></path></svg>
          </span>
          <span class="nav-label">Admin</span>
        </a>
        <a routerLink="/templates" routerLinkActive="active" data-label="Templates" matTooltip="Templates" matTooltipPosition="right" [matTooltipDisabled]="!collapsed" (click)="navigate.emit()">
          <span class="nav-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M4 5h16"></path><path d="M4 12h16"></path><path d="M4 19h10"></path></svg>
          </span>
          <span class="nav-label">Templates</span>
        </a>
        <a routerLink="/dashboard" routerLinkActive="active" *ngIf="isAuthenticated" data-label="Dashboard" matTooltip="Dashboard" matTooltipPosition="right" [matTooltipDisabled]="!collapsed" (click)="navigate.emit()">
          <span class="nav-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M4 13h7V4H4v9Z"></path><path d="M13 20h7V4h-7v16Z"></path><path d="M4 20h7v-5H4v5Z"></path></svg>
          </span>
          <span class="nav-label">Dashboard</span>
        </a>
        <a routerLink="/resumes" routerLinkActive="active" *ngIf="isAuthenticated" data-label="My resumes" matTooltip="My resumes" matTooltipPosition="right" [matTooltipDisabled]="!collapsed" (click)="navigate.emit()">
          <span class="nav-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M7 3h7l4 4v14H7V3Z"></path><path d="M14 3v5h4"></path><path d="M9 13h6"></path><path d="M9 17h6"></path></svg>
          </span>
          <span class="nav-label">My resumes</span>
        </a>
        <a routerLink="/builder" routerLinkActive="active" *ngIf="isAuthenticated" data-label="Builder" matTooltip="Builder" matTooltipPosition="right" [matTooltipDisabled]="!collapsed" (click)="navigate.emit()">
          <span class="nav-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M4 20h16"></path><path d="M6 16 16.5 5.5l2 2L8 18H6v-2Z"></path></svg>
          </span>
          <span class="nav-label">Builder</span>
        </a>
        <a routerLink="/jobs" routerLinkActive="active" *ngIf="isAuthenticated" data-label="Job matches" matTooltip="Job matches" matTooltipPosition="right" [matTooltipDisabled]="!collapsed" (click)="navigate.emit()">
          <span class="nav-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"></path><path d="M4 7h16v12H4V7Z"></path><path d="M9 13h6"></path></svg>
          </span>
          <span class="nav-label">Job matches</span>
        </a>
        <a routerLink="/ai" routerLinkActive="active" *ngIf="isAuthenticated" data-label="AI assistant" matTooltip="AI assistant" matTooltipPosition="right" [matTooltipDisabled]="!collapsed" (click)="navigate.emit()">
          <span class="nav-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z"></path><path d="M19 14l.8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14Z"></path></svg>
          </span>
          <span class="nav-label">AI assistant</span>
        </a>
        <a routerLink="/settings" routerLinkActive="active" *ngIf="isAuthenticated" data-label="Settings" matTooltip="Settings" matTooltipPosition="right" [matTooltipDisabled]="!collapsed" (click)="navigate.emit()">
          <span class="nav-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"></path><path d="M4 12h2"></path><path d="M18 12h2"></path><path d="M12 4v2"></path><path d="M12 18v2"></path></svg>
          </span>
          <span class="nav-label">Settings</span>
        </a>
        <button type="button" class="sidebar-link" *ngIf="isAuthenticated" [attr.data-label]="themeLabel" [matTooltip]="themeLabel" matTooltipPosition="right" [matTooltipDisabled]="!collapsed" (click)="toggleTheme.emit()">
          <span class="nav-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M12 3v2"></path><path d="M12 19v2"></path><path d="M4.22 4.22 5.64 5.64"></path><path d="M18.36 18.36 19.78 19.78"></path><path d="M1 12h2"></path><path d="M21 12h2"></path><path d="M4.22 19.78 5.64 18.36"></path><path d="M18.36 5.64 19.78 4.22"></path></svg>
          </span>
          <span class="nav-label">{{ themeLabel }}</span>
        </button>
        <button type="button" class="sidebar-link danger" *ngIf="isAuthenticated" data-label="Logout" matTooltip="Logout" matTooltipPosition="right" [matTooltipDisabled]="!collapsed" (click)="logout.emit()">
          <span class="nav-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M10 17l5-5-5-5"></path><path d="M15 12H3"></path><path d="M21 5v14"></path></svg>
          </span>
          <span class="nav-label">Logout</span>
        </button>
      </nav>

      <div class="sidebar-status" *ngIf="isAuthenticated">
        <span class="status-dot" aria-hidden="true"></span>
        <span class="status-label">Workspace ready</span>
      </div>
    </section>
  `,
  styles: [`
    :host {
      display: block;
      height: 100%;
      min-height: 0;
    }

    .sidebar-card {
      display: flex;
      flex-direction: column;
      height: 100%;
      min-height: 100%;
      padding: 1rem 0.85rem;
      box-shadow: 0 18px 44px rgba(23, 37, 56, 0.07);
      background: color-mix(in srgb, var(--panel) 94%, transparent);
      border-color: var(--border);
      overflow: hidden;
    }

    .collapse-trigger {
      align-items: center;
      align-self: flex-end;
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 8px;
      color: var(--accent-strong);
      display: inline-flex;
      height: 34px;
      justify-content: center;
      margin-bottom: 0.65rem;
      padding: 0;
      transition: border-color 160ms ease, background 160ms ease, color 160ms ease, transform 160ms ease;
      width: 34px;
    }

    .collapse-trigger:hover {
      background: var(--surface-soft);
      border-color: color-mix(in srgb, var(--accent) 38%, var(--border));
      transform: translateX(-1px);
    }

    .collapse-trigger svg {
      fill: none;
      height: 18px;
      stroke: currentColor;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-width: 2.2;
      width: 18px;
    }

    .sidebar-links {
      display: grid;
      gap: 0.45rem;
      margin-top: 1rem;
    }

    .sidebar-links a,
    .sidebar-links button.sidebar-link {
      position: relative;
      display: grid;
      grid-template-columns: 34px minmax(0, 1fr);
      align-items: center;
      column-gap: 0.75rem;
      min-height: 48px;
      padding: 0.55rem 0.9rem 0.55rem 0.4rem;
      border-radius: 14px;
      background: transparent;
      border: 1px solid transparent;
      color: var(--text);
      font-size: 0.95rem;
      font-weight: 700;
      transition: border-color 160ms ease, background 160ms ease, color 160ms ease, transform 160ms ease;
      text-align: left;
    }

    .sidebar-links button.sidebar-link.danger {
      color: var(--danger);
    }

    .sidebar-links a::before,
    .sidebar-links button.sidebar-link::before {
      content: '';
      position: absolute;
      left: -0.85rem;
      width: 3px;
      height: 24px;
      border-radius: 0 999px 999px 0;
      background: transparent;
    }

    .nav-icon {
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      border-radius: 12px;
      color: var(--muted);
      background: var(--surface-soft);
      border: 1px solid var(--border);
      transition: border-color 160ms ease, background 160ms ease, color 160ms ease;
    }

    .nav-icon svg {
      width: 17px;
      height: 17px;
      fill: none;
      stroke: currentColor;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-width: 1.9;
    }

    .sidebar-links a:hover,
    .sidebar-links button.sidebar-link:hover {
      border-color: rgba(15, 118, 110, 0.2);
      background: var(--surface-soft);
      color: var(--accent-strong);
      transform: translateX(1px);
    }

    .sidebar-links .nav-icon {
      width: 30px;
      height: 30px;
    }

    .sidebar-links a:hover .nav-icon,
    .sidebar-links button.sidebar-link:hover .nav-icon,
    .sidebar-links a.active .nav-icon {
      border-color: rgba(15, 118, 110, 0.22);
      background: var(--accent-soft);
      color: var(--accent-strong);
    }

    .sidebar-links a.active {
      border-color: rgba(15, 118, 110, 0.28);
      background: linear-gradient(90deg, var(--accent-soft), color-mix(in srgb, var(--panel) 80%, transparent));
      color: var(--accent-strong);
    }

    .sidebar-links a.active::before {
      background: var(--accent);
    }

    .sidebar-status {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-top: auto;
      padding: 0.85rem 0.35rem 0.1rem;
      color: var(--muted);
      font-size: 0.82rem;
      font-weight: 700;
    }

    .status-dot {
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: #24a66a;
      box-shadow: 0 0 0 4px rgba(36, 166, 106, 0.12);
    }

    .sidebar-card.collapsed {
      align-items: center;
      background: transparent;
      border-color: transparent;
      box-shadow: none;
      height: 100%;
      min-height: 100%;
      padding: 0;
      justify-content: flex-start;
    }

    .sidebar-card.collapsed .collapse-trigger {
      align-self: center;
      background: var(--panel);
      box-shadow: 0 8px 18px rgba(23, 37, 56, 0.06);
      margin-bottom: 0.65rem;
      transform: none;
    }

    .sidebar-card.collapsed .sidebar-links {
      gap: 0.35rem;
      margin-top: 0.35rem;
      width: 100%;
      flex: 1 1 auto;
    }

    .sidebar-card.collapsed .sidebar-links a,
    .sidebar-card.collapsed .sidebar-links button.sidebar-link {
      column-gap: 0;
      grid-template-columns: 1fr;
      justify-items: center;
      min-height: 40px;
      padding: 0;
      border-radius: 999px;
      overflow: visible;
    }

    .sidebar-card.collapsed .nav-label,
    .sidebar-card.collapsed .status-label {
      display: none;
    }

    .sidebar-card.collapsed .sidebar-links a::before,
    .sidebar-card.collapsed .sidebar-links button.sidebar-link::before {
      left: -0.5rem;
      height: 22px;
    }

    .sidebar-card.collapsed .nav-icon {
      background: var(--panel);
      border-radius: 13px;
      height: 38px;
      width: 38px;
    }

    .sidebar-card.collapsed .sidebar-links a:hover,
    .sidebar-card.collapsed .sidebar-links button.sidebar-link:hover {
      background: transparent;
      border-color: transparent;
      color: var(--accent-strong);
      transform: none;
    }

    .sidebar-card.collapsed .sidebar-links a:hover .nav-icon,
    .sidebar-card.collapsed .sidebar-links button.sidebar-link:hover .nav-icon {
      background: color-mix(in srgb, var(--accent) 12%, var(--panel));
      border-color: color-mix(in srgb, var(--accent) 44%, var(--border));
      color: var(--accent-strong);
    }

    .sidebar-card.collapsed .sidebar-links a.active {
      background: transparent;
      border-color: transparent;
    }

    .sidebar-card.collapsed .sidebar-links a.active .nav-icon {
      background: color-mix(in srgb, var(--accent) 14%, var(--panel));
      border-color: color-mix(in srgb, var(--accent) 48%, var(--border));
      box-shadow: inset 0 0 0 1px rgba(15, 118, 110, 0.05);
    }

    .sidebar-card.collapsed .sidebar-status {
      justify-content: center;
      padding-inline: 0;
      padding-top: 0.35rem;
      padding-bottom: 0;
      margin-top: auto;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SidebarComponent {
  @Input() isAuthenticated = false;
  @Input() isAdmin = false;
  @Input() themeLabel = 'Dark mode';
  @Input() collapsible = false;
  @Input() collapsed = false;
  @Output() navigate = new EventEmitter<void>();
  @Output() toggleTheme = new EventEmitter<void>();
  @Output() logout = new EventEmitter<void>();
  @Output() toggleCollapsed = new EventEmitter<void>();
}
