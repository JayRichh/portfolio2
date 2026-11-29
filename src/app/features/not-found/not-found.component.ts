import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { RouterModule } from '@angular/router';
import { RESPONSE_INIT } from '../../core/tokens/response.token';

@Component({
    selector: 'app-not-found',
    imports: [RouterModule],
    template: `
    <div class="missing field" data-field="flame">
      <div class="wrap missing-inner">
        <p class="missing-code" aria-hidden="true">404</p>
        <h1 class="missing-title">Page not found</h1>
        <p class="missing-text">
          The page you're looking for doesn't exist or may have been moved.
        </p>
        <a routerLink="/" class="btn">Back to home</a>
      </div>
    </div>
  `,
    changeDetection: ChangeDetectionStrategy.Eager,
    styles: [`
    :host { display: block; }
    .missing {
      display: grid;
      align-items: end;
      min-height: 100vh;
      min-height: 100svh;
      padding-top: var(--header-h);
    }
    .missing-inner {
      display: grid;
      justify-items: start;
      padding-block: clamp(2.5rem, 7vw, 6rem);
    }
    .missing-code {
      margin: 0;
      font-family: var(--font-display);
      font-size: clamp(7rem, 2rem + 26vw, 26rem);
      font-weight: 800;
      font-stretch: 82%;
      line-height: 0.8;
      letter-spacing: -0.03em;
    }
    .missing-title {
      margin: clamp(1rem, 3vw, 2rem) 0 0;
      font-size: var(--step-4);
      font-weight: 800;
      font-stretch: 85%;
      letter-spacing: -0.03em;
    }
    .missing-text {
      margin: 1rem 0 2rem;
      max-width: 34ch;
      font-family: var(--font-prose);
      font-size: var(--step-1);
      line-height: 1.5;
    }
  `]
})
export class NotFoundComponent {
  private readonly responseState = inject(RESPONSE_INIT, { optional: true });

  constructor() {
    if (this.responseState) {
      this.responseState.status = 404;
    }
  }
}
