import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-hero-section',
  template: `
    <header>
      <h1>Work experience</h1>
      <p>Client sites, products and side projects.</p>
    </header>
  `,
  styles: [`
    header {
      max-width: 90rem;
      margin: 0 auto;
      padding: 7.5rem 1rem 1rem;
    }
    h1 {
      margin: 0;
      font-size: clamp(2.5rem, 6vw, 4rem);
      font-weight: 700;
      line-height: 1.02;
      letter-spacing: -0.03em;
      text-wrap: balance;
    }
    p { max-width: 60ch; margin: 0.75rem 0 0; color: hsl(var(--muted-foreground)); font-size: 1.0625rem; line-height: 1.55; }
    @media (min-width: 640px) { header { padding-inline: 2rem; } }
    @media (min-width: 1024px) { header { padding-inline: 4rem; } }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HeroSectionComponent {}
