import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: false,
  template: `
    <div class="page-header">
      <div class="header-copy">
        <button
          type="button"
          class="back-button"
          *ngIf="showBack"
          (click)="goBack()">
          Back
        </button>
        <div>
          <h1>{{ title }}</h1>
          <p class="subtitle" *ngIf="subtitle">{{ subtitle }}</p>
        </div>
      </div>
      <ng-content></ng-content>
    </div>
  `,
  styles: [`
    .header-copy {
      align-items: flex-start;
      display: grid;
      gap: 0.65rem;
      min-width: 0;
    }

    .back-button {
      align-items: center;
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 8px;
      color: var(--accent-strong);
      cursor: pointer;
      display: inline-flex;
      font: inherit;
      font-size: 0.88rem;
      font-weight: 800;
      justify-self: start;
      line-height: 1.2;
      min-height: 34px;
      padding: 0.45rem 0.85rem;
      transition: background 160ms ease, border-color 160ms ease, color 160ms ease, transform 160ms ease, box-shadow 160ms ease;
    }

    .back-button:hover {
      background: var(--accent-soft);
      border-color: color-mix(in srgb, var(--accent) 36%, var(--border));
      box-shadow: 0 8px 18px rgba(15, 23, 42, 0.08);
      color: var(--accent-strong);
      transform: translateY(-1px);
    }

    .back-button:focus-visible {
      outline: 2px solid color-mix(in srgb, var(--accent) 52%, transparent);
      outline-offset: 3px;
    }

    .back-button:active {
      box-shadow: none;
      transform: translateY(0);
    }

  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HeaderComponent {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() eyebrow = '';
  @Input() showBack = false;
  @Input() backLabel = 'Back';
  @Input() backLink: string | unknown[] | null = null;

  constructor(
    private readonly location: Location,
    private readonly router: Router
  ) {}

  goBack(): void {
    if (this.backLink) {
      void this.router.navigate(Array.isArray(this.backLink) ? this.backLink : [this.backLink]);
      return;
    }
    this.location.back();
  }
}
