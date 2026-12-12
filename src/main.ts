import { provideZoneChangeDetection, isDevMode } from "@angular/core";
import { inject, track } from '@vercel/analytics';
import { bootstrapApplication, provideClientHydration, withNoIncrementalHydration } from '@angular/platform-browser';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

bootstrapApplication(AppComponent, {
  providers: [
    provideZoneChangeDetection(),...appConfig.providers,
    provideAnimationsAsync(),
    provideClientHydration(withNoIncrementalHydration())
  ]
}).catch(err => console.error(err));

// main.ts is the browser entry only (the server uses main.server.ts); the guard keeps it safe if that changes.
if (typeof window !== 'undefined') {
  inject({ mode: isDevMode() ? 'development' : 'production', framework: 'angular' });
  // One delegated listener counts every mailto link: hero, about, contact page and footer.
  document.addEventListener('click', event => {
    if ((event.target as Element | null)?.closest?.('a[href^="mailto:"]')) track('mailto_click');
  });
}
