import { Component, signal } from '@angular/core';

const KEY = 'theme';
export function initTheme() {
  const s = localStorage.getItem(KEY);
  const dark = s ? s === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset['theme'] = dark ? 'dark' : 'light';
}

@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  template: `
    <button type="button" class="theme-toggle" (click)="toggle()" [attr.aria-label]="dark() ? 'Switch to light mode' : 'Switch to night mode'" [title]="dark() ? 'Light mode' : 'Night mode'">
      @if (dark()) {
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
      } @else {
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
      }
    </button>`
})
export class ThemeToggle {
  dark = signal(false);
  constructor() {
    initTheme();
    this.dark.set(document.documentElement.dataset['theme'] === 'dark');
    const mq = matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', () => {
      if (!localStorage.getItem(KEY)) { document.documentElement.dataset['theme'] = mq.matches ? 'dark' : 'light'; this.dark.set(mq.matches); }
    });
  }
  toggle() {
    const n = !this.dark(); this.dark.set(n);
    localStorage.setItem(KEY, n ? 'dark' : 'light');
    document.documentElement.dataset['theme'] = n ? 'dark' : 'light';
  }
}
