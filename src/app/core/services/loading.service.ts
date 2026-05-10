import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class LoadingService {
  private activeRequests = 0;
  private showTimer?: ReturnType<typeof setTimeout>;
  private readonly loadingSubject = new BehaviorSubject(false);

  readonly loading$: Observable<boolean> = this.loadingSubject.asObservable();

  show(): void {
    this.activeRequests += 1;
    if (this.activeRequests === 1) {
      this.showTimer = setTimeout(() => this.loadingSubject.next(true), 180);
    }
  }

  hide(): void {
    this.activeRequests = Math.max(0, this.activeRequests - 1);
    if (this.activeRequests > 0) {
      return;
    }

    if (this.showTimer) {
      clearTimeout(this.showTimer);
      this.showTimer = undefined;
    }
    this.loadingSubject.next(false);
  }

  reset(): void {
    this.activeRequests = 0;
    if (this.showTimer) {
      clearTimeout(this.showTimer);
      this.showTimer = undefined;
    }
    this.loadingSubject.next(false);
  }
}
