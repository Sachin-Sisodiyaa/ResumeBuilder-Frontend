import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';

@Component({
  selector: 'app-ai-dialog',
  standalone: false,
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content>
      <pre class="dialog-output">{{ data.output }}</pre>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-flat-button color="primary" mat-dialog-close>Close</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-output {
      white-space: pre-wrap;
      margin: 0;
      font-family: Consolas, "Courier New", monospace;
    }
  `]
})
export class AiDialogComponent {
  constructor(@Inject(MAT_DIALOG_DATA) readonly data: { title: string; output: string }) {}
}
