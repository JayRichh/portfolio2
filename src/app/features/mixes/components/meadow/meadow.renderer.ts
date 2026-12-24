import type { Mood } from '../../moods';
import {
  FLAT_FRAGMENT, GRASS_VERTEX, GROUND_FRAGMENT, GROUND_VERTEX, SKY_FRAGMENT, SKY_VERTEX,
  SPRITE_FRAGMENT, SPRITE_VERTEX, TRUNK_VERTEX, WISP_FRAGMENT, WISP_VERTEX
} from './meadow.shaders';

export interface MeadowScene {
  readonly mood: Mood;
  readonly ridge: readonly number[];
  /** 0 to 1 through the mix, or null when nothing has been played. */
  readonly progress: number | null;
  readonly playing: boolean;
}

type Rgb = [number, number, number];
type Programs = Record<'sky' | 'ground' | 'grass' | 'trunk' | 'sprite' | 'wisp', WebGLProgram>;
interface Batch { readonly vao: WebGLVertexArrayObject; readonly buffer: WebGLBuffer; count: number; }

const FOCAL = 2.14; // 50 degree vertical field of view
const FAR = 36;
const FRAME_MS = 1000 / 30; // the look is a 30 fps console, and it halves the battery cost
const LINES = 300;
const COLOURS = { uZenith: 'zenith', uHorizon: 'horizon', uSunC: 'sun', uRidge: 'ridge', uSea: 'sea', uLow: 'grassLow', uHigh: 'grassHigh' } as const;
const COLOUR_KEYS = Object.keys(COLOURS) as (keyof typeof COLOURS)[];
const SCALARS = ['sunX', 'sunY', 'night', 'fog'] as const;

const hex = (c: string): Rgb => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255) as Rgb;

// Keep in step with ground() in meadow.shaders.ts.
const groundHeight = (x: number, z: number) =>
  0.22 * Math.sin(x * 0.21 + 0.6) * Math.cos(z * 0.17) + 0.1 * Math.sin(x * 0.53 + z * 0.41) - 0.0016 * z * z;

/** Seeded, so the same meadow grows on every visit. */
function random(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function growTree(): { trunk: number[]; sprites: number[] } {
  const rnd = random(1207);
  const trunk: number[] = [];
  const tips: Rgb[] = [];
  const SIDES = 5;

  const limb = (from: Rgb, dir: Rgb, length: number, radius: number, depth: number): void => {
    const to = from.map((v, i) => v + dir[i] * length) as Rgb;
    const end = radius * 0.66;
    const corner = (at: Rgb, r: number, k: number): number[] => {
      const a = (k / SIDES) * Math.PI * 2;
      const n: Rgb = [Math.cos(a), -dir[0] * Math.cos(a) * 0.6, Math.sin(a)];
      return [at[0] + n[0] * r, at[1] + n[1] * r, at[2] + n[2] * r, ...n];
    };
    for (let k = 0; k < SIDES; k++) {
      const a = corner(from, radius, k), b = corner(from, radius, k + 1);
      const c = corner(to, end, k), d = corner(to, end, k + 1);
      trunk.push(...a, ...b, ...c, ...b, ...d, ...c);
    }
    if (depth === 0) { tips.push(to); return; }
    const forks = depth > 2 ? 2 : 3;
    const turn = rnd() * Math.PI * 2;
    for (let i = 0; i < forks; i++) {
      const a = turn + (i / forks) * Math.PI * 2 + rnd() * 0.7;
      const spread = 0.62 + rnd() * 0.35;
      const next: Rgb = [dir[0] + Math.cos(a) * spread, Math.max(0.12, dir[1] * 0.8 + rnd() * 0.18), dir[2] + Math.sin(a) * spread * 0.8];
      const l = Math.hypot(...next);
      limb(to, next.map(v => v / l) as Rgb, length * (0.68 + rnd() * 0.14), end, depth - 1);
    }
  };
  // Several leaning trunks from one base, the way coastal pohutukawa grow.
  for (const [x, z, r] of [[-0.62, 0.1, 0.3], [0.55, -0.15, 0.27], [0.05, 0.35, 0.2]]) {
    limb([x * 0.3, -0.3, z * 0.3], [x, 0.78, z], 1.35, r, 3);
  }

  const sprites: number[] = [];
  const mid = [0, 1, 2].map(i => tips.reduce((s, t) => s + t[i], 0) / tips.length) as Rgb;
  const put = (p: Rgb, size: number, kind: number) => {
    const nx = p[0] - mid[0], ny = p[1] - mid[1] + 0.6, l = Math.hypot(nx, ny) || 1;
    sprites.push(...p, size, rnd(), kind, nx / l, ny / l);
  };
  const near = (t: Rgb, r: number): Rgb => [t[0] + (rnd() - 0.5) * r, t[1] + (rnd() - 0.32) * r * 0.62, t[2] + (rnd() - 0.5) * r];
  for (const t of tips) {
    for (let i = 0; i < 15; i++) put(near(t, 1.5), 0.24 + rnd() * 0.16, 4);
    for (let i = 0; i < 15; i++) {
      const p = near(t, 1.65);
      if (p[1] < mid[1] - 0.75 + rnd() * 0.7) continue;
      const head: Rgb = [p[0], Math.min(p[1] + 0.12, t[1] + 0.52), p[2] + 0.4];
      for (let j = 0; j < 5; j++) put(near(head, 0.42), 0.085 + rnd() * 0.05, 5);
    }
    if (rnd() < 0.7) put(near(t, 1.2), 0.03, 6);
  }
  return { trunk, sprites };
}

/** Starts compiling without waiting for the result. */
function link(gl: WebGL2RenderingContext, vertex: string, fragment: string): WebGLProgram {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  return program;
}

export class MeadowRenderer {
  private readonly uniforms = new Map<WebGLProgram, Map<string, WebGLUniformLocation>>();
  private readonly empty: WebGLVertexArrayObject;
  private readonly ground: Batch;
  private readonly grass: Batch;
  private readonly trunk: Batch;
  private readonly sprites: Batch;
  private readonly wisps: Batch;
  private readonly treeSprites: number[];
  private readonly waveTexture: WebGLTexture;

  private readonly colours: Partial<Record<keyof typeof COLOURS, Rgb>> = {};
  private readonly scalars: Partial<Record<(typeof SCALARS)[number], number>> = {};
  private wave: number[] = [];
  private wind: number | undefined;
  private phase = 40;
  private time = 0;
  private progress = 0;
  private sway = 0;
  private swayTarget = 0;
  private aspect = 0;
  private horizon = 0;
  /** Share of the width that is open water, left of the tree. The mix is drawn across it. */
  private open = 1;
  private smoothing = 1;
  private tree: [number, number, number, number] = [0, 0, 0, 1];
  private raf = 0;
  private last = 0;

  /** With `still` set, the meadow is one frame that redraws only when the mix or the size changes. */
  static async create(canvas: HTMLCanvasElement, scene: MeadowScene, still: boolean): Promise<MeadowRenderer> {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) throw new Error('WebGL2 is not available');
    // Browsers only track completion for programs linked after this is switched on.
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    const programs: Programs = {
      sky: link(gl, SKY_VERTEX, SKY_FRAGMENT),
      ground: link(gl, GROUND_VERTEX, GROUND_FRAGMENT),
      grass: link(gl, GRASS_VERTEX, FLAT_FRAGMENT),
      trunk: link(gl, TRUNK_VERTEX, FLAT_FRAGMENT),
      sprite: link(gl, SPRITE_VERTEX, SPRITE_FRAGMENT),
      wisp: link(gl, WISP_VERTEX, WISP_FRAGMENT)
    };
    // Asking for a result early makes the page wait for the compiler, so ask only once all are done.
    while (parallel && !gl.isContextLost() && !Object.values(programs).every(p => gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR))) {
      await new Promise(resolve => setTimeout(resolve, 16));
    }
    return new MeadowRenderer(canvas, gl, programs, scene, still);
  }

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly gl: WebGL2RenderingContext,
    private readonly programs: Programs,
    private scene: MeadowScene,
    private readonly still: boolean
  ) {
    for (const program of Object.values(programs)) this.inspect(program);
    this.empty = gl.createVertexArray();

    const { trunk, sprites } = growTree();
    this.treeSprites = sprites;
    this.ground = this.batch(this.programs.ground, [['aPos', 2]], false);
    this.grass = this.batch(this.programs.grass, [['aBlade', 4]], true);
    this.trunk = this.batch(this.programs.trunk, [['aPos', 3], ['aNormal', 3]], false);
    this.sprites = this.batch(this.programs.sprite, [['aSprite', 4], ['aMeta', 4]], true);
    this.wisps = this.batch(this.programs.wisp, [['aWisp', 4]], true);

    this.fill(this.ground, this.groundMesh(), 2);
    this.fill(this.trunk, trunk, 6);
    const rnd = random(9);
    this.fill(this.wisps, Array.from({ length: 12 * 4 }, rnd), 4);

    this.waveTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.waveTexture);
    for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, gl.LINEAR);
    for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    this.ease(1);
    this.resize();
  }

  update(scene: MeadowScene): void {
    this.scene = scene;
    if (this.still) {
      this.ease(1);
      this.draw();
    }
  }

  /** Pointer position across the viewport, -1 to 1. */
  look(x: number): void {
    this.swayTarget = x * 0.35;
  }

  start(): void {
    if (this.raf || this.still) return;
    this.last = performance.now();
    const tick = (now: number) => {
      this.raf = requestAnimationFrame(tick);
      const elapsed = now - this.last;
      if (elapsed < FRAME_MS - 2) return;
      this.last = now;
      const dt = Math.min(elapsed / 1000, 0.1);
      this.time += dt;
      this.phase += dt * (0.35 + (this.wind ?? 0));
      this.ease(1 - Math.exp(-dt * 1.9));
      this.draw();
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  destroy(): void {
    this.stop();
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  resize(): void {
    const width = this.canvas.clientWidth, height = this.canvas.clientHeight;
    if (!width || !height) return;
    const dpr = window.devicePixelRatio || 1;
    const scale = Math.max(2, Math.round((height * dpr) / LINES));
    this.canvas.width = Math.ceil((width * dpr) / scale);
    this.canvas.height = Math.ceil((height * dpr) / scale);
    const aspect = width / height;
    if (Math.abs(aspect - this.aspect) > 0.02) {
      this.aspect = aspect;
      this.plant();
      this.ease(1);
    }
    this.draw();
  }

  /** Moves every shown value towards the current mix. 1 jumps straight there. */
  private ease(k: number): void {
    const { mood, ridge, progress, playing } = this.scene;
    const to = (from: number | undefined, target: number) => from === undefined ? target : from + (target - from) * k;
    for (const key of COLOUR_KEYS) {
      this.colours[key] = hex(mood[COLOURS[key]]).map((v, i) => to(this.colours[key]?.[i], v)) as Rgb;
    }
    // Once a mix is playing the sun is its playhead, so it stays clear of the hills.
    const sunX = progress === null ? Math.min(mood.sunX, this.open - 0.06) : progress * this.open;
    const sunY = progress === null ? mood.sunY : Math.max(mood.sunY, 0.27);
    const target = { ...mood, sunX, sunY };
    for (const key of SCALARS) this.scalars[key] = to(this.scalars[key], target[key]);
    this.progress = to(this.progress, progress ?? 0);
    this.sway = to(this.sway, this.swayTarget);

    // Loudness at the playhead drives the wind.
    const at = (i: number) => ridge[Math.min(ridge.length - 1, Math.max(0, i))] ?? 0;
    const loud = playing && progress !== null ? 0.45 + 1.1 * at(Math.floor(progress * ridge.length)) : 1;
    this.wind = to(this.wind, mood.wind * loud);

    const reach = this.smoothing;
    const hill = (i: number) => {
      let sum = 0, weight = 0;
      for (let j = -reach; j <= reach; j++) { const w = reach + 1 - Math.abs(j); sum += w * at(i + j); weight += w; }
      return Math.min(1, Math.max(0, (sum / weight - 0.3) * 1.9)); // averaging flattens the hills, so stretch them back
    };
    this.wave = Array.from(ridge, (_, i) => to(this.wave[i], hill(i)));
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, this.waveTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, this.wave.length, 1, 0, gl.RED, gl.UNSIGNED_BYTE, Uint8Array.from(this.wave, v => v * 255));
  }

  private draw(): void {
    const { gl, programs } = this;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    this.use(programs.sky);
    gl.uniform1f(this.uniform(programs.sky, 'uProgress'), this.progress);
    gl.uniform1f(this.uniform(programs.sky, 'uOpen'), this.open);
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST);
    this.use(programs.ground);
    gl.bindVertexArray(this.ground.vao);
    gl.drawArrays(gl.TRIANGLES, 0, this.ground.count);
    this.use(programs.trunk);
    gl.bindVertexArray(this.trunk.vao);
    gl.drawArrays(gl.TRIANGLES, 0, this.trunk.count);
    this.instances(programs.grass, this.grass, 5);
    this.instances(programs.sprite, this.sprites, 4);
    if (this.still) return;
    gl.enable(gl.BLEND);
    this.instances(programs.wisp, this.wisps, 96);
    gl.disable(gl.BLEND);
  }

  private instances(program: WebGLProgram, batch: Batch, vertices: number): void {
    this.use(program);
    this.gl.bindVertexArray(batch.vao);
    this.gl.drawArraysInstanced(this.gl.TRIANGLE_STRIP, 0, vertices, batch.count);
  }

  private use(program: WebGLProgram): void {
    const { gl } = this;
    gl.useProgram(program);
    const { sunX = 0.5, sunY = 0, night = 0, fog = 0 } = this.scalars;
    const f = (name: string, v: number) => gl.uniform1f(this.uniform(program, name), v);
    gl.uniform2f(this.uniform(program, 'uRes'), this.canvas.width, this.canvas.height);
    gl.uniform2f(this.uniform(program, 'uSun'), sunX * 2 - 1, sunY);
    gl.uniform4f(this.uniform(program, 'uTree'), ...this.tree);
    f('uF', FOCAL);
    f('uHor', this.horizon);
    f('uSway', this.sway);
    f('uPhase', this.phase);
    f('uTime', this.time);
    f('uWind', this.wind ?? 0);
    f('uFog', fog);
    f('uNight', night);
    for (const key of COLOUR_KEYS) gl.uniform3f(this.uniform(program, key), ...(this.colours[key] ?? [0, 0, 0] as Rgb));
  }

  /** Scatters plants inside the visible wedge, evenly per screen row, so near and far read equally dense. */
  private plant(): void {
    const { aspect } = this;
    const wide = aspect > 1;
    this.horizon = wide ? 0.02 : -0.3;
    this.open = wide ? 0.53 : 0.5;
    this.smoothing = wide ? 3 : 7;
    const half = (z: number) => (z * aspect) / FOCAL;
    const treeZ = wide ? 10.5 : 13;
    const treeX = half(treeZ) * (wide ? 0.56 : 0.78);
    this.tree = [treeX, groundHeight(treeX, -treeZ), -treeZ, wide ? 1 : 0.64];

    const rnd = random(77);
    const spot = (near: number, far: number): [number, number] => {
      const z = near * Math.pow(far / near, rnd());
      return [(rnd() * 2 - 1) * (half(z) * 1.08 + 0.6), -z];
    };
    const blades: number[] = [];
    const count = Math.round(Math.min(48000, Math.max(16000, 24000 * aspect)));
    for (let i = 0; i < count; i++) blades.push(...spot(1.5, FAR), rnd(), 0);
    const sprites: number[] = [];
    // Toetoe stands between the text and the tree, never behind the text.
    for (const [across, z] of wide ? [[0.02, -9], [0.14, -14], [0.9, -7], [-0.1, -18]] : [[-0.05, -15]]) {
      for (let i = 0; i < 13; i++) {
        const x = across * half(-z) + (rnd() - 0.5) * 1.1, pz = z + (rnd() - 0.5) * 0.7, seed = rnd();
        blades.push(x, pz, seed, 1);
        sprites.push(x, 0, pz, 0.2 + rnd() * 0.08, seed, 8, 0, 1);
      }
    }
    this.fill(this.grass, blades, 4);

    // Flowers grow in drifts, each with one main kind.
    for (let drift = 0; drift < Math.round(46 + 40 * aspect); drift++) {
      const [x, z] = spot(1.9, 26);
      const kind = [0, 0, 0, 1, 1, 2][Math.floor(rnd() * 6)];
      const reach = 0.5 - z * 0.09;
      for (let i = 0; i < 13; i++) {
        const mixed = rnd() < 0.15 ? 0 : kind;
        const fx = x + (rnd() - 0.5) * 2 * reach, fz = Math.min(-1.7, z + (rnd() - 0.5) * 1.6 * reach);
        sprites.push(fx, 0.3 + rnd() * 0.24, fz, mixed === 2 ? 0.045 : 0.03 + rnd() * 0.02, rnd(), mixed, 0, 1);
      }
    }
    // The red carpet under the tree.
    for (let i = 0; i < 260; i++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 3.1 * this.tree[3];
      sprites.push(treeX + Math.cos(a) * r, 0.16 + rnd() * 0.16, -treeZ + Math.sin(a) * r * 0.8 + 0.6, 0.022, rnd(), 3, 0, 1);
    }
    for (let i = 0; i < 70; i++) sprites.push((rnd() - 0.5) * 22, 0.4 + rnd() * 1.9, -3 - rnd() * 13, 0.01, rnd(), 7, 0, 1);
    this.fill(this.sprites, [...this.treeSprites, ...sprites], 8);
  }

  private groundMesh(): number[] {
    const out: number[] = [];
    const nx = 36, nz = 40;
    const x = (i: number) => -48 + (i / nx) * 96;
    const z = (j: number) => -1.02 * Math.pow(FAR / 1.02, j / nz);
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        out.push(x(i), z(j), x(i + 1), z(j), x(i), z(j + 1), x(i + 1), z(j), x(i + 1), z(j + 1), x(i), z(j + 1));
      }
    }
    return out;
  }

  private inspect(program: WebGLProgram): void {
    const { gl } = this;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const logs = gl.getAttachedShaders(program)?.map(s => gl.getShaderInfoLog(s)).join('\n');
      throw new Error(`Meadow shader failed: ${gl.getProgramInfoLog(program)}\n${logs}`);
    }
    const locations = new Map<string, WebGLUniformLocation>();
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(program, i)!;
      locations.set(name, gl.getUniformLocation(program, name)!);
    }
    this.uniforms.set(program, locations);
  }

  private uniform(program: WebGLProgram, name: string): WebGLUniformLocation | null {
    return this.uniforms.get(program)?.get(name) ?? null;
  }

  private batch(program: WebGLProgram, attributes: [string, number][], instanced: boolean): Batch {
    const { gl } = this;
    const vao = gl.createVertexArray(), buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const stride = attributes.reduce((s, [, n]) => s + n, 0) * 4;
    let offset = 0;
    for (const [name, size] of attributes) {
      const location = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset);
      if (instanced) gl.vertexAttribDivisor(location, 1);
      offset += size * 4;
    }
    gl.bindVertexArray(null);
    return { vao, buffer, count: 0 };
  }

  private fill(batch: Batch, data: readonly number[], stride: number): void {
    const { gl } = this;
    gl.bindBuffer(gl.ARRAY_BUFFER, batch.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    batch.count = data.length / stride;
  }
}
