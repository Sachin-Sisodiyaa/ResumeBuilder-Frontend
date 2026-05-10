import { Pipe, PipeTransform } from '@angular/core';
import { DomSanitizer, SafeHtml, SafeResourceUrl } from '@angular/platform-browser';

@Pipe({ name: 'safe', standalone: false })
export class SafePipe implements PipeTransform {
  constructor(private readonly sanitizer: DomSanitizer) {}

  transform(value: string | null | undefined, type: 'html' | 'resourceUrl' = 'html'): SafeHtml | SafeResourceUrl | null {
    if (!value) {
      return null;
    }

    return type === 'resourceUrl'
      ? this.sanitizer.bypassSecurityTrustResourceUrl(value)
      : this.sanitizer.bypassSecurityTrustHtml(value);
  }
}
