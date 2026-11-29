import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

import { slugify } from '@shared/utils/slugify';

/** Work page opener: the title on a full-viewport field, with every project on the page as a jump link. */
@Component({
    selector: 'app-hero-section',
    imports: [],
    template: `
    <section class="work-hero field" data-field="bush">
      <div class="wrap work-hero-grid">
        <div class="work-hero-copy">
          <h1 class="work-hero-title">Work</h1>
          <p class="work-hero-lede">
            Client work and side projects, with screenshots and links.
          </p>
        </div>

        <nav class="work-hero-index" aria-label="Projects on this page">
          <ol>
            @for (title of titles; track title) {
              <li>
                <a [href]="'/work#' + anchor(title)" (click)="jump($event, title)">
                  <span>{{ title }}</span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M12 4v16M5 13l7 7 7-7"/></svg>
                </a>
              </li>
            }
          </ol>
        </nav>
      </div>
    </section>
  `,
    styles: [`
    :host {
      display: block;
    }
    .work-hero {
      display: grid;
      align-items: end;
      min-height: 100vh;
      min-height: 100svh;
      padding-top: var(--header-h);
    }
    .work-hero-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 2.5rem var(--gap);
      padding-block: clamp(2.5rem, 7vw, 6rem);
    }
    .work-hero-title {
      margin: 0;
      font-size: clamp(5rem, 1rem + 21vw, 21rem);
      font-weight: 800;
      font-stretch: 82%;
      line-height: 0.82;
      letter-spacing: -0.03em;
    }
    .work-hero-lede {
      margin: clamp(1.5rem, 3vw, 2.5rem) 0 0;
      max-width: 30ch;
      font-family: var(--font-prose);
      font-size: var(--step-2);
      line-height: 1.4;
    }
    .work-hero-index ol {
      margin: 0;
      padding: 0;
      list-style: none;
      border-top: 2px solid oklch(var(--on-block));
    }
    .work-hero-index a {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding: 0.6rem 0;
      font-family: var(--font-display);
      font-size: var(--step-2);
      font-weight: 700;
      letter-spacing: -0.02em;
      line-height: 1.15;
      color: inherit;
      text-decoration: none;
      border-bottom: 1px solid oklch(var(--on-block) / 0.4);
      transition: background var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out), box-shadow var(--t-fast) var(--ease-out);
    }
    .work-hero-index svg {
      width: 1.1rem;
      height: 1.1rem;
      flex: none;
    }
    .work-hero-index a:hover {
      background: oklch(var(--sun));
      box-shadow: -0.75rem 0 0 oklch(var(--sun)), 0.75rem 0 0 oklch(var(--sun));
      color: oklch(var(--on-sun));
    }
    @media (min-width: 1024px) {
      .work-hero-grid {
        grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
        align-items: end;
      }
    }
  `],
    changeDetection: ChangeDetectionStrategy.Eager
})
export class HeroSectionComponent {
  @Input() titles: readonly string[] = [];

  anchor(title: string): string {
    return slugify(title);
  }

  jump(event: Event, title: string): void {
    if (typeof document === 'undefined') return;
    const target = document.getElementById(this.anchor(title));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ block: 'start' });
  }
}
