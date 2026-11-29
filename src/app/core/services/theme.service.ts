import { Injectable, signal, effect, inject } from '@angular/core';
import { BrowserPlatformService } from './browser-platform.service';

export type Mode = 'light' | 'dark';

const MODE_KEY = 'portfolio-mode';

/** One palette, two modes. The class on <html> is set before first paint by the inline script in index.html. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly platform = inject(BrowserPlatformService);

  readonly mode = signal<Mode>(this.getInitialMode());

  constructor() {
    effect(() => {
      this.applyMode(this.mode());
    });
  }

  setMode(mode: Mode): void {
    this.mode.set(mode);
    this.platform.storage.set(MODE_KEY, mode);
  }

  toggleMode(): void {
    this.setMode(this.mode() === 'light' ? 'dark' : 'light');
  }

  private getInitialMode(): Mode {
    const stored = this.platform.storage.get(MODE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
    return this.platform.viewport.matchMedia('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light';
  }

  private applyMode(mode: Mode): void {
    if (!this.platform.isBrowser) return;
    const html = this.platform.document.documentElement;
    html.classList.remove('theme-classic', 'theme-desert', 'light', 'dark');
    html.classList.add(mode);
  }
}
