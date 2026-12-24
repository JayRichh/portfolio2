import type { Mix } from './mix.model';

/** One time of day over the meadow. Colours are sRGB hex. */
export interface Mood {
  readonly zenith: string;
  readonly horizon: string;
  readonly sun: string;
  readonly ridge: string;
  readonly sea: string;
  readonly grassLow: string;
  readonly grassHigh: string;
  /** Sun position when nothing is playing, 0 left to 1 right. */
  readonly sunX: number;
  /** Sun height above the horizon, in half viewport heights. */
  readonly sunY: number;
  /** 0 clear day, 1 full stars and fireflies. */
  readonly night: number;
  /** Fog per metre. */
  readonly fog: number;
  readonly wind: number;
  /** Text colour that reads against this sky. */
  readonly ink: 'light' | 'dark';
}

const dusk: Mood = { zenith: '#3b3566', horizon: '#f0a07a', sun: '#ffd9a0', ridge: '#5b3f66', sea: '#6d5a86', grassLow: '#1f3322', grassHigh: '#a8a24e', sunX: 0.44, sunY: 0.16, night: 0.15, fog: 0.012, wind: 0.5, ink: 'light' };
const dawn: Mood = { zenith: '#12304a', horizon: '#e88f72', sun: '#ffe2b8', ridge: '#1f3b4c', sea: '#2f6673', grassLow: '#12302c', grassHigh: '#7f9a56', sunX: 0.38, sunY: 0.06, night: 0.3, fog: 0.014, wind: 0.7, ink: 'light' };
const goldenHour: Mood = { zenith: '#6fa3b5', horizon: '#ffe0a0', sun: '#fff4cf', ridge: '#6d8478', sea: '#5f9a9c', grassLow: '#2f4a1f', grassHigh: '#b8a54a', sunX: 0.5, sunY: 0.3, night: 0, fog: 0.01, wind: 0.45, ink: 'dark' };
const overcast: Mood = { zenith: '#3d4a4c', horizon: '#93a39a', sun: '#d9e2d2', ridge: '#37484a', sea: '#566d6d', grassLow: '#1a2a22', grassHigh: '#7d9466', sunX: 0.56, sunY: 0.34, night: 0, fog: 0.022, wind: 0.65, ink: 'light' };
const wetGreen: Mood = { zenith: '#1d4a45', horizon: '#a9cf94', sun: '#efffc9', ridge: '#235246', sea: '#3c7f74', grassLow: '#0f3a22', grassHigh: '#6fae4c', sunX: 0.52, sunY: 0.24, night: 0, fog: 0.02, wind: 0.9, ink: 'light' };
const shortDrawDistance: Mood = { zenith: '#4a5563', horizon: '#aab2b8', sun: '#e8ecee', ridge: '#8a949c', sea: '#98a2a8', grassLow: '#26342f', grassHigh: '#8b9c74', sunX: 0.5, sunY: 0.2, night: 0, fog: 0.075, wind: 0.8, ink: 'light' };
const night: Mood = { zenith: '#070b1f', horizon: '#2c4668', sun: '#e6eeff', ridge: '#0d1730', sea: '#1d3454', grassLow: '#081a1c', grassHigh: '#4a7a68', sunX: 0.46, sunY: 0.42, night: 1, fog: 0.014, wind: 0.3, ink: 'light' };
const storm: Mood = { zenith: '#231a3d', horizon: '#9a6aa8', sun: '#ffd0f0', ridge: '#2b1f47', sea: '#54407a', grassLow: '#14281f', grassHigh: '#7fa05c', sunX: 0.54, sunY: 0.1, night: 0.35, fog: 0.016, wind: 1.15, ink: 'light' };
const morning: Mood = { zenith: '#78b4d8', horizon: '#eaf3e6', sun: '#ffffff', ridge: '#6f9bb0', sea: '#4f9db5', grassLow: '#23502a', grassHigh: '#8ab552', sunX: 0.42, sunY: 0.4, night: 0, fog: 0.009, wind: 0.55, ink: 'dark' };
const highSummer: Mood = { zenith: '#5fb0c9', horizon: '#ffeec2', sun: '#ffffff', ridge: '#5d9a93', sea: '#38a3a8', grassLow: '#2c5a22', grassHigh: '#a3b046', sunX: 0.5, sunY: 0.5, night: 0, fog: 0.008, wind: 0.4, ink: 'dark' };

const bySlug: Readonly<Record<string, Mood>> = {
  'meditations': dusk,
  'vol-1-dub-to-dawn-2hr-techno': dawn,
  'deephousemix': goldenHour,
  'hypnotic-tech-mix': overcast,
  'junglin-mix': wetGreen,
  'hard-techno-trance-mix': shortDrawDistance,
  'after-hours': night,
  'boppin-11-jungle-breakcore-mix': storm,
  'boppin-5-tech-deep-house-mix': morning,
  'haus': highSummer
};

/** A new upload has no hand-picked sky yet, so it takes one from its genre. */
export function moodFor(mix: Pick<Mix, 'slug' | 'genre'>): Mood {
  const picked = bySlug[mix.slug];
  if (picked) return picked;
  if (/house/i.test(mix.genre)) return goldenHour;
  if (/drum|jungle|bass/i.test(mix.genre)) return storm;
  if (/techno|trance/i.test(mix.genre)) return night;
  return dusk;
}
