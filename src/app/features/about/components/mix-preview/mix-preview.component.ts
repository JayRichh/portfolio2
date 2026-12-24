import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MixStageComponent } from '@features/mixes/components/mix-stage/mix-stage.component';

@Component({
  selector: 'app-mix-preview',
  imports: [MixStageComponent, RouterLink],
  template: `
    <section aria-labelledby="mixes-title">
      <h2 id="mixes-title">DJ mixes</h2>
      <p>I also mix. Every set has its own sky, and the meadow moves with the music.</p>
      @defer (on viewport) {
        <app-mix-stage embedded />
      } @placeholder {
        <div class="holder"><a routerLink="/mixes">Listen to the mixes</a></div>
      }
    </section>
  `,
  styles: [`
    :host { display: block; }
    h2 { margin: 0; color: hsl(var(--primary-text)); font-size: clamp(2.5rem, 6vw, 3.75rem); font-weight: 800; text-align: center; }
    p { margin: 0.5rem auto 2rem; padding: 0 1rem; color: hsl(var(--muted-foreground)); font-size: 1.0625rem; text-align: center; }
    /* Same height as the scene that replaces it, so the page does not jump. */
    .holder { display: grid; min-height: 100vh; min-height: 100svh; place-items: center; background: hsl(var(--muted)); }
    .holder a { text-decoration: underline; text-underline-offset: 0.25em; }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MixPreviewComponent {}
