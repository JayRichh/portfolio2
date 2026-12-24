import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, input, NgZone, signal, viewChild } from '@angular/core';
import { prefersReducedMotion } from '@shared/utils/prefers-reduced-motion';
import { MeadowRenderer, MeadowScene } from './meadow.renderer';

/** Fills its container with the meadow. Without WebGL2 the mix's sky stays as a plain gradient. */
@Component({
  selector: 'app-meadow',
  template: `@if (!failed()) { <canvas #canvas aria-hidden="true" [class.ready]="ready()"></canvas> }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.background]': 'gradient()' },
  styles: [`
    :host { display: block; overflow: hidden; }
    canvas { display: block; width: 100%; height: 100%; image-rendering: pixelated; opacity: 0; transition: opacity 0.4s ease-out; }
    .ready { opacity: 1; }
    @media (prefers-reduced-motion: reduce) { canvas { transition: none; } }
  `]
})
export class MeadowComponent {
  readonly scene = input.required<MeadowScene>();
  readonly failed = signal(false);
  readonly ready = signal(false);
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly destroyRef = inject(DestroyRef);
  private renderer: MeadowRenderer | null = null;

  constructor() {
    const zone = inject(NgZone);
    effect(() => {
      const scene = this.scene();
      this.renderer?.update(scene);
    });
    // Outside the zone, so 30 frames a second never run change detection.
    afterNextRender(() => zone.runOutsideAngular(() => this.setUp()));
  }

  gradient(): string {
    const { zenith, horizon, grassHigh, grassLow } = this.scene().mood;
    return `linear-gradient(${zenith}, ${horizon} 50%, ${grassHigh} 58%, ${grassLow})`;
  }

  private async setUp(): Promise<void> {
    const canvas = this.canvas()?.nativeElement;
    if (!canvas) return;
    let left = false;
    this.destroyRef.onDestroy(() => left = true);
    let renderer: MeadowRenderer;
    try {
      renderer = await MeadowRenderer.create(canvas, this.scene(), prefersReducedMotion());
    } catch (err) {
      if (left) return;
      console.warn(err);
      this.failed.set(true);
      return;
    }
    if (left) {
      renderer.destroy();
      return;
    }
    this.renderer = renderer;
    renderer.update(this.scene()); // the mix may have changed while the shaders compiled
    this.ready.set(true);

    let onScreen = true;
    let alive = true;
    const sync = () => alive && onScreen && !document.hidden ? renderer.start() : renderer.stop();
    const seen = new IntersectionObserver(entries => {
      onScreen = entries[entries.length - 1].isIntersecting;
      sync();
    });
    const sized = new ResizeObserver(() => { if (alive) renderer.resize(); });
    const look = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') renderer.look((e.clientX / window.innerWidth) * 2 - 1);
    };
    const lost = () => {
      alive = false;
      sync();
      this.renderer = null;
      this.failed.set(true);
    };
    seen.observe(canvas);
    sized.observe(canvas);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('pointermove', look, { passive: true });
    canvas.addEventListener('webglcontextlost', lost);

    this.destroyRef.onDestroy(() => {
      alive = false;
      canvas.removeEventListener('webglcontextlost', lost);
      seen.disconnect();
      sized.disconnect();
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('pointermove', look);
      renderer.destroy();
    });
  }
}
