import {
  AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, NgZone, OnDestroy, inject, signal, viewChild,
} from '@angular/core';
import { RouterModule } from '@angular/router';
import { BrowserPlatformService } from '@core/services/browser-platform.service';

// A small height field with water on it, the same idea WHEKO uses for its ground: the ground is a grid of
// heights, digging lowers cells, and water moves to whichever neighbour is lower. Nothing here is scripted.
const W = 128;
const H = 72;
const N = W * H;
const CELL_M = 0.5;      // one cell is 50 cm across, as in the game
const HEIGHT_M = 24;     // a height of 1.0 is 24 m
const CONTOUR = 1 / 14;  // contour interval in height units
const BRUSH = 5;         // brush radius in cells
const SEA = 0.13;        // land below this height is under the sea
const NEAR = [-1, 1, -W, W, -W - 1, -W + 1, W - 1, W + 1];
const share = new Float32Array(8);

type Tool = 'dig' | 'raise';

@Component({
  selector: 'app-ground-sim',
  imports: [RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="ground" aria-labelledby="ground-title">
      <div class="ground-text">
        <h2 id="ground-title" class="ground-title">Dig a hole. See where the water goes.</h2>
        <p class="ground-lead">
          This is a small version of the ground in <a routerLink="/code/wheko">WHEKO</a>, the game I am building.
          The land is a grid of heights. A spring runs from the high ground and water moves to whichever
          neighbouring cell is lower. Drag on the map to change the land and the water follows.
        </p>

        <div class="ground-tools" role="group" aria-label="Tool">
          <button type="button" class="tool" [class.on]="tool() === 'dig'" [attr.aria-pressed]="tool() === 'dig'" (click)="tool.set('dig')">Dig</button>
          <button type="button" class="tool" [class.on]="tool() === 'raise'" [attr.aria-pressed]="tool() === 'raise'" (click)="tool.set('raise')">Raise</button>
          <button type="button" class="tool" [class.on]="rain()" [attr.aria-pressed]="rain()" (click)="toggleRain()">Rain</button>
          <button type="button" class="tool plain" (click)="reset()">New land</button>
        </div>

        <dl class="ground-facts" aria-live="off">
          <div><dt>Water on the map</dt><dd>{{ volume() }} m³</dd></div>
          <div><dt>Deepest pool</dt><dd>{{ deepest() }} m</dd></div>
          <div><dt>Ground moved</dt><dd>{{ moved() }} m³</dd></div>
        </dl>
      </div>

      <div class="ground-map">
        <canvas
          #canvas
          class="ground-canvas"
          tabindex="0"
          role="application"
          aria-describedby="ground-said"
          aria-label="Contour map of a small island with water running downhill. Drag to dig or raise the land. With the keyboard, move with the arrow keys and press Space to use the tool."
          (pointerdown)="down($event)"
          (pointermove)="move($event)"
          (pointerup)="up($event)"
          (pointercancel)="up($event)"
          (lostpointercapture)="up($event)"
          (pointerleave)="leave()"
          (keydown)="key($event)"
        ></canvas>
        <p id="ground-said" class="said" aria-live="polite">{{ said() }}</p>
      </div>
    </section>
  `,
  styles: [`
    .ground {
      max-width: 1400px;
      margin: 0 auto;
      padding: 1rem 2rem 6rem;
      display: grid;
      grid-template-columns: minmax(0, 5fr) minmax(0, 8fr);
      gap: clamp(1.5rem, 4vw, 4rem);
      align-items: center;
    }
    .ground-title {
      font-size: clamp(1.75rem, 3.2vw, 2.75rem);
      font-weight: 700;
      line-height: 1.08;
      letter-spacing: -0.02em;
      margin: 0 0 1rem;
      color: hsl(var(--foreground));
      text-wrap: balance;
    }
    .ground-lead {
      max-width: 46ch;
      margin: 0 0 1.75rem;
      font-size: 1.0625rem;
      line-height: 1.65;
      color: hsl(var(--muted-foreground));
    }
    .ground-lead a {
      color: hsl(var(--foreground));
      text-decoration: underline;
      text-decoration-thickness: 1px;
      text-underline-offset: 0.2em;
    }
    .ground-lead a:hover { color: hsl(var(--primary)); }
    .ground-tools { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 2rem; }
    .tool {
      font: inherit;
      font-size: 0.9375rem;
      font-weight: 600;
      padding: 0.55rem 1.1rem;
      border-radius: 999px;
      border: 1px solid hsl(var(--border));
      background: transparent;
      color: hsl(var(--foreground));
      cursor: pointer;
      transition: background-color 160ms ease-out, color 160ms ease-out, border-color 160ms ease-out;
    }
    .tool:hover { border-color: hsl(var(--foreground)); }
    .tool.on { background: hsl(var(--foreground)); color: hsl(var(--background)); border-color: hsl(var(--foreground)); }
    .tool.plain { border-color: transparent; color: hsl(var(--muted-foreground)); text-decoration: underline; text-underline-offset: 0.2em; }
    .tool.plain:hover { color: hsl(var(--foreground)); border-color: transparent; }
    .tool:focus-visible, .ground-canvas:focus-visible { outline: 2px solid hsl(var(--ring)); outline-offset: 3px; }
    .ground-facts { display: flex; flex-wrap: wrap; gap: 0.75rem 2.5rem; margin: 0; }
    .ground-facts dt { font-size: 0.8125rem; color: hsl(var(--muted-foreground)); }
    .ground-facts dd { margin: 0.15rem 0 0; font-size: 1.25rem; font-weight: 600; font-variant-numeric: tabular-nums; color: hsl(var(--foreground)); }
    .ground-map { min-width: 0; position: relative; }
    .said { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    .ground-canvas {
      display: block;
      width: 100%;
      aspect-ratio: 16 / 9;
      border-radius: var(--radius);
      background: hsl(var(--card));
      border: 1px solid hsl(var(--border));
      cursor: crosshair;
      touch-action: none;
    }
    @media (max-width: 900px) {
      .ground { grid-template-columns: minmax(0, 1fr); padding: 0 1.25rem 4rem; }
      .ground-map { order: -1; }
    }
  `],
})
export class GroundSimComponent implements AfterViewInit, OnDestroy {
  private readonly platform = inject(BrowserPlatformService);
  private readonly zone = inject(NgZone);
  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  readonly tool = signal<Tool>('dig');
  readonly rain = signal(false);
  readonly volume = signal('0');
  readonly deepest = signal('0.0');
  readonly moved = signal('0');
  readonly said = signal('');

  hover = -1;
  private h = new Float32Array(N);
  private w = new Float32Array(N);
  private d = new Float32Array(N);
  private spring = 0;
  private seed = 7;
  private movedM3 = 0;
  private pressed = false;
  private pointer = -1;
  private warm = 900;        // steps still owed before the water has settled
  private raf = 0;
  private visible = false;
  private frame = 0;
  private wake = 0;          // frames left to run when the visitor asked for reduced motion
  private reduced = false;
  private ctx: CanvasRenderingContext2D | null = null;
  private water: HTMLCanvasElement | null = null;
  private waterCtx: CanvasRenderingContext2D | null = null;
  private waterPx: ImageData | null = null;
  private io: IntersectionObserver | null = null;
  private ink = '#222';
  private faint = '#999';

  ngAfterViewInit(): void {
    if (!this.platform.isBrowser) return;
    const canvas = this.canvasRef().nativeElement;
    this.ctx = canvas.getContext('2d');
    this.water = document.createElement('canvas');
    this.water.width = W;
    this.water.height = H;
    this.waterCtx = this.water.getContext('2d');
    this.waterPx = this.waterCtx?.createImageData(W, H) ?? null;
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.build();
    this.draw();
    this.io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) this.run();
    }, { rootMargin: '100px' });
    this.io.observe(canvas);
  }

  ngOnDestroy(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.io?.disconnect();
  }

  reset(): void {
    this.seed = (this.seed * 31 + 11) % 9973;
    this.movedM3 = 0;
    this.build();
    this.warm = 900;
    this.run();
  }

  toggleRain(): void {
    this.rain.set(!this.rain());
    this.run();
  }

  leave(): void {
    if (!this.pressed) this.hover = -1;
    this.run();
  }

  down(e: PointerEvent): void {
    if (this.pressed) return;          // a second finger does not take over the brush
    this.pressed = true;
    this.pointer = e.pointerId;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    this.move(e);
  }

  move(e: PointerEvent): void {
    if (this.pressed && e.pointerId !== this.pointer) return;
    const r = (e.target as HTMLElement).getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * W);
    const y = Math.floor(((e.clientY - r.top) / r.height) * H);
    this.hover = x >= 0 && x < W && y >= 0 && y < H ? y * W + x : -1;
    this.run();
  }

  up(e: PointerEvent): void {
    if (e.pointerId !== this.pointer) return;
    this.pressed = false;
    this.pointer = -1;
    const el = e.target as HTMLElement;
    if (el.hasPointerCapture?.(e.pointerId)) el.releasePointerCapture(e.pointerId);
  }

  key(e: KeyboardEvent): void {
    const step: Record<string, number> = { ArrowLeft: -3, ArrowRight: 3, ArrowUp: -3 * W, ArrowDown: 3 * W };
    if (this.hover < 0) this.hover = (H >> 1) * W + (W >> 1);
    if (e.key in step) {
      const next = this.hover + step[e.key];
      const sameRow = Math.abs(step[e.key]) >= W || Math.floor(next / W) === Math.floor(this.hover / W);
      if (next >= 0 && next < N && sameRow) this.hover = next;
    } else if (e.key === ' ' || e.key === 'Enter') {
      for (let i = 0; i < 12; i++) this.brush(this.hover);
      this.said.set(`${this.tool() === 'dig' ? 'Dug' : 'Raised'} the land ${Math.round((this.hover % W) * CELL_M)} m across, ${Math.round(((this.hover / W) | 0) * CELL_M)} m down. Deepest pool ${this.deepest()} m.`);
    } else {
      return;
    }
    e.preventDefault();
    this.wake = 240;
    this.run();
  }

  // Frames are only scheduled while there is something to show: the water settling, a drag, rain, or
  // (without reduced motion) the spring running. Otherwise the loop stops until the visitor acts.
  private run(): void {
    if (this.raf || !this.visible) return;
    this.zone.runOutsideAngular(() => { this.raf = requestAnimationFrame(this.tick); });
  }

  private readonly tick = (): void => {
    this.raf = 0;
    if (!this.visible) return;
    if (this.warm > 0) {
      for (let i = 0; i < 45; i++) this.step();   // spread over frames so page load is never blocked
      this.warm -= 45;
    }
    if (this.pressed && this.hover >= 0) { this.brush(this.hover); this.wake = 240; }
    const moving = !this.reduced || this.pressed || this.rain() || this.wake > 0;
    if (moving) {
      this.step();
      this.step();
      if (this.wake > 0) this.wake--;
    }
    this.draw();
    if (++this.frame % 12 === 0 || !moving) this.measure();
    if (moving || this.warm > 0) this.run();
  };

  // Value noise, four octaves, pulled down toward the edges so the land reads as an island.
  private build(): void {
    const s = this.seed;
    const rnd = (x: number, y: number): number => {
      const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
      return n - Math.floor(n);
    };
    const noise = (x: number, y: number): number => {
      const xi = Math.floor(x), yi = Math.floor(y);
      const xf = x - xi, yf = y - yi;
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const a = rnd(xi, yi), b = rnd(xi + 1, yi), c = rnd(xi, yi + 1), dd = rnd(xi + 1, yi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + dd) * u * v;
    };
    let top = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let v = 0, amp = 0.5, f = 1 / 26;
        for (let o = 0; o < 4; o++) { v += noise(x * f, y * f) * amp; amp *= 0.5; f *= 2; }
        const dx = (x / W - 0.5) * 2, dy = (y / H - 0.5) * 2;
        const edge = Math.max(0, 1 - Math.pow(dx * dx + dy * dy, 1.2));
        const i = y * W + x;
        this.h[i] = v * (0.08 + 1.12 * edge);
        if (this.h[i] > this.h[top]) top = i;
      }
    }
    this.spring = top;
    this.w.fill(0);
  }

  // One water step: each wet cell shares water with lower neighbours in proportion to the drop,
  // never more than it holds and never more than would level the two cells.
  private step(): void {
    const { h, w, d } = this;
    d.fill(0);
    w[this.spring] += 0.012;
    if (this.rain()) for (let k = 0; k < 40; k++) w[(Math.random() * N) | 0] += 0.004;
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        const wi = w[i];
        if (wi < 1e-5) continue;
        const t = h[i] + wi;
        let sum = 0, steepest = 0;
        for (let n = 0; n < 8; n++) {
          const j = i + NEAR[n];
          const drop = (t - h[j] - w[j]) * (n < 4 ? 1 : 0.7);   // diagonals are further away
          const p = drop > 0 ? drop : 0;
          share[n] = p;
          sum += p;
          if (p > steepest) steepest = p;
        }
        if (sum <= 0) continue;
        const out = Math.min(wi, steepest * 0.5);
        const k = out / sum;
        d[i] -= out;
        for (let n = 0; n < 8; n++) d[i + NEAR[n]] += share[n] * k;
      }
    }
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        let v = w[i] + d[i] - 0.000012;          // a little evaporates
        if (x < 2 || y < 2 || x > W - 3 || y > H - 3) v *= 0.6;   // the map edge is the sea
        w[i] = v > 0 ? v : 0;
      }
    }
  }

  private brush(at: number): void {
    const cx = at % W, cy = (at / W) | 0;
    const sign = this.tool() === 'dig' ? -1 : 1;
    for (let y = Math.max(1, cy - BRUSH); y <= Math.min(H - 2, cy + BRUSH); y++) {
      for (let x = Math.max(1, cx - BRUSH); x <= Math.min(W - 2, cx + BRUSH); x++) {
        const r2 = ((x - cx) ** 2 + (y - cy) ** 2) / (BRUSH * BRUSH);
        if (r2 > 1) continue;
        const i = y * W + x;
        const amount = 0.006 * (1 - r2) * (1 - r2);
        const next = Math.max(-0.2, Math.min(1.2, this.h[i] + sign * amount));
        this.movedM3 += Math.abs(next - this.h[i]) * HEIGHT_M * CELL_M * CELL_M;
        this.h[i] = next;
      }
    }
  }

  private measure(): void {
    let sum = 0, max = 0;
    for (let i = 0; i < N; i++) { sum += this.w[i]; if (this.w[i] > max) max = this.w[i]; }
    this.volume.set(Math.round(sum * HEIGHT_M * CELL_M * CELL_M).toLocaleString('en-NZ'));
    this.deepest.set((max * HEIGHT_M).toFixed(1));
    this.moved.set(Math.round(this.movedM3).toLocaleString('en-NZ'));
    const css = getComputedStyle(this.canvasRef().nativeElement);
    this.ink = `hsl(${css.getPropertyValue('--foreground').trim()})`;
    this.faint = `hsl(${css.getPropertyValue('--muted-foreground').trim()})`;
  }

  private draw(): void {
    const ctx = this.ctx, canvas = this.canvasRef().nativeElement;
    if (!ctx || !this.waterCtx || !this.waterPx || !this.water) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.round(canvas.clientWidth * dpr), ch = Math.round(canvas.clientHeight * dpr);
    if (!cw || !ch) return;
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    if (this.frame === 0) this.measure();
    ctx.clearRect(0, 0, cw, ch);

    // Water, drawn at grid size and scaled up smooth.
    const px = this.waterPx.data;
    for (let i = 0; i < N; i++) {
      const depth = this.w[i];
      const a = depth > 0.0006 ? Math.min(1, 0.6 + depth * 14) : this.h[i] < SEA ? 0.16 : 0;
      px[i * 4] = 46; px[i * 4 + 1] = 118; px[i * 4 + 2] = 150; px[i * 4 + 3] = a * 255;
    }
    this.waterCtx.putImageData(this.waterPx, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.filter = `blur(${(cw / W) * 0.55}px)`;   // softens the grid; browsers without canvas filters draw it plain
    ctx.drawImage(this.water, 0, 0, cw, ch);
    ctx.filter = 'none';

    // Contour lines by marching squares. Every fifth line is drawn heavier, as on a printed map.
    const sx = cw / (W - 1), sy = ch / (H - 1);
    const h = this.h;
    for (const heavy of [false, true]) {
      ctx.beginPath();
      for (let y = 0; y < H - 1; y++) {
        for (let x = 0; x < W - 1; x++) {
          const i = y * W + x;
          const a = h[i], b = h[i + 1], c = h[i + W + 1], e = h[i + W];
          const lo = Math.min(a, b, c, e), hi = Math.max(a, b, c, e);
          for (let n = Math.ceil(lo / CONTOUR); n * CONTOUR < hi; n++) {
            if ((n % 5 === 0) !== heavy) continue;
            const L = n * CONTOUR;
            const pts: number[] = [];
            if ((a < L) !== (b < L)) pts.push(x + (L - a) / (b - a), y);
            if ((b < L) !== (c < L)) pts.push(x + 1, y + (L - b) / (c - b));
            if ((e < L) !== (c < L)) pts.push(x + (L - e) / (c - e), y + 1);
            if ((a < L) !== (e < L)) pts.push(x, y + (L - a) / (e - a));
            for (let p = 0; p + 3 < pts.length; p += 4) {
              ctx.moveTo(pts[p] * sx, pts[p + 1] * sy);
              ctx.lineTo(pts[p + 2] * sx, pts[p + 3] * sy);
            }
          }
        }
      }
      ctx.strokeStyle = heavy ? this.ink : this.faint;
      ctx.globalAlpha = heavy ? 0.75 : 0.45;
      ctx.lineWidth = (heavy ? 1.2 : 0.8) * dpr;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // The spring, and the brush where the pointer is.
    ctx.fillStyle = this.ink;
    ctx.beginPath();
    ctx.arc((this.spring % W) * sx, ((this.spring / W) | 0) * sy, 3 * dpr, 0, Math.PI * 2);
    ctx.fill();
    if (this.hover >= 0) {
      ctx.strokeStyle = this.ink;
      ctx.lineWidth = 1 * dpr;
      ctx.beginPath();
      ctx.arc((this.hover % W) * sx, ((this.hover / W) | 0) * sy, BRUSH * sx, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}
