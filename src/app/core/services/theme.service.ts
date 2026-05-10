import { DOCUMENT } from '@angular/common';
import { Inject, Injectable } from '@angular/core';
import { OverlayContainer } from '@angular/cdk/overlay';
import { BehaviorSubject } from 'rxjs';

type ThemeMode = 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly storageKey = 'resumeai-theme';
  private readonly darkClass = 'dark-theme';
  private readonly darkModeSubject = new BehaviorSubject(false);

  readonly darkMode$ = this.darkModeSubject.asObservable();

  constructor(
    @Inject(DOCUMENT) private readonly document: Document,
    private readonly overlayContainer: OverlayContainer
  ) {}

  init(): void {
    const storedTheme = localStorage.getItem(this.storageKey) as ThemeMode | null;
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches || false;
    this.setTheme(storedTheme || (prefersDark ? 'dark' : 'light'));
  }

  toggle(): void {
    this.setTheme(this.darkModeSubject.value ? 'light' : 'dark');
  }

  isDark(): boolean {
    return this.darkModeSubject.value;
  }

  private setTheme(mode: ThemeMode): void {
    const isDark = mode === 'dark';
    localStorage.setItem(this.storageKey, mode);
    this.document.documentElement.classList.toggle(this.darkClass, isDark);
    this.document.body.classList.toggle(this.darkClass, isDark);
    this.overlayContainer.getContainerElement().classList.toggle(this.darkClass, isDark);
    this.darkModeSubject.next(isDark);
  }
}
