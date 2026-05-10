import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-loading-spinner',
  standalone: false,
  template: `
    <section class="panel spinner-shell" *ngIf="visible">
      <mat-progress-bar mode="indeterminate"></mat-progress-bar>
      <p>{{ label }}</p>
    </section>
  `,
  styles: [`
    .spinner-shell {
      display: grid;
      gap: 0.85rem;
      align-items: center;
    }

    p {
      margin: 0;
      color: var(--muted);
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoadingSpinnerComponent {
  @Input() visible = false;
  @Input() label = 'Loading...';
}
