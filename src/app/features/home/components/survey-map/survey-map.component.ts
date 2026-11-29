import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, NgZone, OnDestroy, ViewChild, inject, signal } from '@angular/core';
import { prefersReducedMotion } from '@shared/utils/prefers-reduced-motion';

/**
 * The survey map: a coast drawn tile by tile by four agents, one per quarter.
 * It is a sketch of how WHEKO gets built (areas, one owner each, a board of who is done),
 * generated from a seed in the browser. Canvas 2D, no dependencies.
 *
 * - Lazy: rendered inside an @defer block, so it ships as its own chunk.
 * - No layout shift: the canvas fills a box whose size comes from CSS.
 * - Reduced motion: the finished map is drawn in one frame.
 */

interface AgentRow {
  readonly id: number;
  readonly area: string;
  readonly name: string;
  readonly done: boolean;
}

interface Agent {
  readonly path: Int32Array;
  readonly speed: number;
  progress: number;
  cursor: number;
}

type Band = 0 | 1 | 2 | 3 | 4 | 5;

const AREAS = ['NW', 'NE', 'SW', 'SE'] as const;
const AREA_NAMES = ['North-west', 'North-east', 'South-west', 'South-east'] as const;
const TOKENS = ['--sea', '--shallows', '--sun', '--bush', '--ridge', '--on-sea'] as const;
const FALLBACK = ['#1e5bb8', '#6fb1d6', '#f0cf3a', '#2f5a45', '#1d3d2f', '#f8fafc'];
const FLAME_FALLBACK = '#f0703a';
const THRESHOLDS = [0.4, 0.47, 0.53, 0.72, 0.86];
const SWEEP_MS = 6500;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

@Component({
  selector: 'app-survey-map',
  imports: [],
  template: `
    <figure class="survey">
      <div class="survey-stage" #stage>
        <canvas #canvas class="survey-canvas" aria-hidden="true"></canvas>
      </div>
      <figcaption class="survey-panel">
        <ul class="board">
          @for (agent of agents(); track agent.id) {
            <li class="board-row" [attr.aria-label]="agent.name + ': ' + (agent.done ? 'done' : 'surveying')">
              <span class="board-dot" [class.done]="agent.done" aria-hidden="true"></span>
              <span class="board-area" aria-hidden="true">{{ agent.area }}</span>
              <span class="board-state" aria-hidden="true">{{ agent.done ? 'done' : 'surveying' }}</span>
            </li>
          }
        </ul>
        <p class="survey-note">
          A sketch of how the WHEKO map gets built: split into areas, one agent per area, and a board that shows who is done. Drawn in your browser, not game data.
        </p>
        <button type="button" class="survey-again" (click)="restart()">Draw another</button>
      </figcaption>
    </figure>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      min-height: 0;
    }
    .survey {
      display: flex;
      flex: 1 1 auto;
      flex-direction: column;
      min-height: 0;
      margin: 0;
    }
    .survey-stage {
      position: relative;
      flex: 1 1 auto;
      min-height: 0;
      overflow: hidden;
      background: oklch(var(--sea));
    }
    .survey-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
    }
    .survey-panel {
      flex: none;
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 0.75rem 1.5rem;
      align-items: end;
      padding: 1rem clamp(1rem, 2vw, 1.5rem) 1.1rem;
      background: oklch(var(--on-sun));
      color: oklch(var(--on-sea));
    }
    .board {
      grid-column: 1 / -1;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.3rem 1.5rem;
      margin: 0;
      padding: 0;
      list-style: none;
      font-family: var(--font-mono);
      font-size: var(--step--1);
      line-height: 1.4;
    }
    .board-row {
      display: grid;
      grid-template-columns: auto auto 1fr;
      align-items: center;
      gap: 0.55rem;
    }
    .board-dot {
      width: 0.6rem;
      height: 0.6rem;
      background: oklch(var(--flame));
    }
    .board-dot.done { background: oklch(var(--sun)); }
    .board-state { color: oklch(var(--on-sea) / 0.72); }
    .survey-note {
      margin: 0;
      max-width: 46ch;
      font-size: var(--step--1);
      line-height: 1.45;
      color: oklch(var(--on-sea) / 0.8);
    }
    .survey-again {
      padding: 0.45rem 0.8rem;
      font: inherit;
      font-size: var(--step--1);
      font-weight: 600;
      color: oklch(var(--on-sun));
      background: oklch(var(--sun));
      border: 0;
      cursor: pointer;
      white-space: nowrap;
      transition: background var(--t-fast) var(--ease-out);
    }
    .survey-again:hover { background: oklch(var(--on-sea)); }
    .survey-again:focus-visible {
      outline-color: oklch(var(--on-sea));
      box-shadow: 0 0 0 3px oklch(var(--on-sun));
    }
    @media (min-width: 1440px) {
      .board { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    }
  `]
})
export class SurveyMapComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas') private canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('stage') private stageRef!: ElementRef<HTMLElement>;

  private readonly zone = inject(NgZone);

  readonly agents = signal<AgentRow[]>(AREAS.map((area, id) => ({ id, area, name: AREA_NAMES[id], done: false })));

  private ctx: CanvasRenderingContext2D | null = null;
  private colours: string[] = FALLBACK;
  private flame = FLAME_FALLBACK;
  private seed = 20261129;
  private cols = 0;
  private rows = 0;
  private tile = 0;
  private bands: Uint8Array = new Uint8Array(0);
  private fleet: Agent[] = [];
  private raf = 0;
  private last = 0;
  private running = false;
  private built = false;
  private visible = false;
  private resizeObserver?: ResizeObserver;
  private viewObserver?: IntersectionObserver;

  ngAfterViewInit(): void {
    if (typeof window === 'undefined') return;
    const canvas = this.canvasRef.nativeElement;
    this.ctx = canvas.getContext('2d', { alpha: false });
    if (!this.ctx) return;

    this.zone.runOutsideAngular(() => {
      this.resizeObserver = new ResizeObserver(() => this.build(false));
      this.resizeObserver.observe(this.stageRef.nativeElement);

      this.viewObserver = new IntersectionObserver(entries => {
        this.visible = entries.some(e => e.isIntersecting);
        if (this.visible && this.running) this.schedule();
      });
      this.viewObserver.observe(this.stageRef.nativeElement);
    });
  }

  ngOnDestroy(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.resizeObserver?.disconnect();
    this.viewObserver?.disconnect();
  }

  restart(): void {
    this.seed = (Math.random() * 0xffffffff) >>> 0;
    this.zone.runOutsideAngular(() => this.build(true));
  }

  /**
   * Size the canvas, generate the height field and start the sweep.
   * A resize never replays a finished map, and a resize that keeps the same tile grid keeps its progress.
   */
  private build(restart: boolean): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const stage = this.stageRef.nativeElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(stage.clientWidth * dpr));
    const height = Math.max(1, Math.round(stage.clientHeight * dpr));
    const canvas = ctx.canvas;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;

    this.readColours();

    const cols = Math.min(30, Math.max(10, Math.round(stage.clientWidth / 34)));
    const tile = Math.ceil(width / cols);
    const rows = Math.max(4, Math.ceil(height / tile));
    const sameGrid = !restart && this.built && cols === this.cols && rows === this.rows;
    const finished = !restart && this.built && !this.running;
    this.cols = cols;
    this.rows = rows;
    this.tile = tile;

    if (sameGrid) {
      // Same tiles at a new pixel size: repaint what has been surveyed and carry on.
      this.drawGround();
      this.fleet.forEach(agent => {
        for (let i = 0; i <= agent.cursor; i++) this.drawTile(agent.path[i]);
      });
      return;
    }

    this.bands = this.heightField();
    this.fleet = this.makeFleet();
    this.built = true;

    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.drawGround();

    if (finished || prefersReducedMotion()) {
      for (let i = 0; i < this.cols * this.rows; i++) this.drawTile(i);
      this.fleet.forEach(agent => (agent.cursor = agent.path.length - 1));
      this.running = false;
      this.setRows(true);
      return;
    }

    this.setRows(false);
    this.running = true;
    this.last = 0;
    if (this.visible) this.schedule();
  }

  private readColours(): void {
    const ctx = this.ctx!;
    ctx.fillStyle = '#010203';
    ctx.fillStyle = 'oklch(0.5 0.1 200)';
    if (ctx.fillStyle === '#010203') {
      this.colours = FALLBACK;
      this.flame = FLAME_FALLBACK;
      return;
    }
    const style = getComputedStyle(this.stageRef.nativeElement);
    this.colours = TOKENS.map((token, i) => {
      const value = style.getPropertyValue(token).trim();
      return value ? `oklch(${value})` : FALLBACK[i];
    });
    const flame = style.getPropertyValue('--flame').trim();
    this.flame = flame ? `oklch(${flame})` : FLAME_FALLBACK;
  }

  /** Value noise shaped so the sea sits bottom-left and the land rises to the top-right. */
  private heightField(): Uint8Array {
    const rand = mulberry32(this.seed);
    const size = 64;
    const lattice = new Float32Array(size * size);
    for (let i = 0; i < lattice.length; i++) lattice[i] = rand();
    const at = (x: number, y: number) => lattice[(y & (size - 1)) * size + (x & (size - 1))];
    const noise = (x: number, y: number) => {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const fx = x - xi;
      const fy = y - yi;
      const sx = fx * fx * (3 - 2 * fx);
      const sy = fy * fy * (3 - 2 * fy);
      const top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * sx;
      const bottom = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * sx;
      return top + (bottom - top) * sy;
    };

    const w = this.cols + 1;
    const h = this.rows + 1;
    const out = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const n = noise(x * 0.17, y * 0.17) * 0.62 + noise(x * 0.41, y * 0.41) * 0.38;
        const lean = (x / this.cols) * 0.46 + (1 - y / this.rows) * 0.24;
        const value = n * 0.78 + lean * 0.5 - 0.04;
        let band = 0;
        while (band < THRESHOLDS.length && value >= THRESHOLDS[band]) band++;
        out[y * w + x] = band;
      }
    }
    return out;
  }

  /** Four agents, one per quarter. Each sweeps its own area in a serpentine and never enters another. */
  private makeFleet(): Agent[] {
    const rand = mulberry32(this.seed ^ 0x9e3779b9);
    const midX = Math.ceil(this.cols / 2);
    const midY = Math.ceil(this.rows / 2);
    const areas: [number, number, number, number][] = [
      [0, 0, midX, midY],
      [midX, 0, this.cols, midY],
      [0, midY, midX, this.rows],
      [midX, midY, this.cols, this.rows]
    ];
    return areas.map(([x0, y0, x1, y1]) => {
      const path = new Int32Array((x1 - x0) * (y1 - y0));
      let n = 0;
      for (let y = y0; y < y1; y++) {
        const leftToRight = (y - y0) % 2 === 0;
        for (let i = 0; i < x1 - x0; i++) {
          const x = leftToRight ? x0 + i : x1 - 1 - i;
          path[n++] = y * this.cols + x;
        }
      }
      return { path, speed: 0.75 + rand() * 0.6, progress: 0, cursor: -1 };
    });
  }

  private schedule(): void {
    if (this.raf) return;
    this.raf = requestAnimationFrame(now => this.frame(now));
  }

  private frame(now: number): void {
    this.raf = 0;
    if (!this.running) return;
    const dt = this.last ? Math.min(now - this.last, 64) : 16;
    this.last = now;

    let active = 0;
    this.fleet.forEach((agent, id) => {
      const total = agent.path.length;
      if (agent.cursor >= total - 1) return;
      agent.progress += (dt / SWEEP_MS) * total * agent.speed;
      const target = Math.min(total - 1, Math.floor(agent.progress));
      if (target > agent.cursor) {
        for (let i = Math.max(0, agent.cursor); i <= target; i++) {
          const index = agent.path[i];
          this.drawTile(index);
        }
        agent.cursor = target;
      }
      if (agent.cursor >= total - 1) {
        this.markDone(id);
      } else {
        this.drawMarker(agent.path[agent.cursor]);
        active++;
      }
    });

    if (active === 0) {
      this.running = false;
      return;
    }
    if (this.visible) this.schedule();
  }

  private setRows(done: boolean): void {
    this.zone.run(() => this.agents.set(AREAS.map((area, id) => ({ id, area, name: AREA_NAMES[id], done }))));
  }

  private markDone(id: number): void {
    this.zone.run(() => this.agents.update(rows => rows.map(row => (row.id === id ? { ...row, done: true } : row))));
  }

  /** Unsurveyed ground: flat sea with one dot per tile. */
  private drawGround(): void {
    const ctx = this.ctx!;
    const t = this.tile;
    ctx.fillStyle = this.colours[0];
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.fillStyle = this.colours[1];
    const dot = Math.max(2, Math.round(t * 0.08));
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        ctx.fillRect(x * t + (t - dot) / 2, y * t + (t - dot) / 2, dot, dot);
      }
    }
  }

  /** Marching squares with quarter-circle corners, one flat colour per band. */
  private drawTile(index: number): void {
    const ctx = this.ctx!;
    const t = this.tile;
    const col = index % this.cols;
    const row = (index - col) / this.cols;
    const x = col * t;
    const y = row * t;
    const w = this.cols + 1;
    const tl = this.bands[row * w + col] as Band;
    const tr = this.bands[row * w + col + 1] as Band;
    const bl = this.bands[(row + 1) * w + col] as Band;
    const br = this.bands[(row + 1) * w + col + 1] as Band;
    const low = Math.min(tl, tr, bl, br);
    const high = Math.max(tl, tr, bl, br);
    const r = t / 2;

    ctx.fillStyle = this.colours[low];
    ctx.fillRect(x, y, t, t);

    for (let band = low + 1; band <= high; band++) {
      const a = tl >= band;
      const b = tr >= band;
      const c = br >= band;
      const d = bl >= band;
      const count = +a + +b + +c + +d;
      ctx.fillStyle = this.colours[band];
      ctx.beginPath();
      if (count === 4) {
        ctx.rect(x, y, t, t);
      } else if (count === 3) {
        ctx.rect(x, y, t, t);
        if (!a) this.quarter(x, y, r, 0);
        else if (!b) this.quarter(x + t, y, r, 1);
        else if (!c) this.quarter(x + t, y + t, r, 2);
        else this.quarter(x, y + t, r, 3);
        ctx.fill('evenodd');
        continue;
      } else if (count === 2 && a && b) {
        ctx.rect(x, y, t, r);
      } else if (count === 2 && b && c) {
        ctx.rect(x + r, y, t - r, t);
      } else if (count === 2 && c && d) {
        ctx.rect(x, y + r, t, t - r);
      } else if (count === 2 && d && a) {
        ctx.rect(x, y, r, t);
      } else {
        if (a) this.quarter(x, y, r, 0);
        if (b) this.quarter(x + t, y, r, 1);
        if (c) this.quarter(x + t, y + t, r, 2);
        if (d) this.quarter(x, y + t, r, 3);
      }
      ctx.fill();
    }
  }

  /** Quarter disc inside the tile, centred on corner `q` (0 top-left, clockwise). */
  private quarter(cx: number, cy: number, r: number, q: number): void {
    const ctx = this.ctx!;
    const start = (q * Math.PI) / 2;
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, start, start + Math.PI / 2);
    ctx.closePath();
  }

  private drawMarker(index: number): void {
    const ctx = this.ctx!;
    const t = this.tile;
    const col = index % this.cols;
    const row = (index - col) / this.cols;
    const inset = Math.round(t * 0.14);
    ctx.fillStyle = this.flame;
    ctx.fillRect(col * t + inset, row * t + inset, t - inset * 2, t - inset * 2);
  }
}
