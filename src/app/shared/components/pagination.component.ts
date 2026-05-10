import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-pagination',
  standalone: false,
  template: `
    <div class="pagination">
      <button mat-stroked-button type="button" (click)="previous.emit()" [disabled]="page <= 1">Previous</button>
      <span>Page {{ page }}</span>
      <button mat-stroked-button type="button" (click)="next.emit()">Next</button>
    </div>
  `,
  styles: [`
    .pagination {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      justify-content: flex-end;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PaginationComponent {
  @Input() page = 1;
  @Output() previous = new EventEmitter<void>();
  @Output() next = new EventEmitter<void>();
}
