import type { MixTrack } from './mix.model';

export const RIDGE_POINTS = 128;

/** SoundCloud titles use backslashes between genres; show them as slashes. */
export function cleanTitle(title: string): string {
  return title.replace(/\s*\\\s*/g, ' / ').trim();
}

/** Splits "Vol.2: Meditations (House / Dub)" or "haus - deep house" into a name and a style. */
export function splitTitle(title: string, genre: string): { name: string; style: string } {
  const m = title.match(/^(.+?)(?:\s+\((.+)\)|\s+-\s+(.+))$/);
  return m ? { name: m[1], style: m[2] ?? m[3] } : { name: title, style: genre };
}

export function parseTracklist(description: string): MixTrack[] {
  const seen = new Set<string>();
  const tracks: MixTrack[] = [];
  for (const raw of description.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || /^track\s*list:?$/i.test(line) || seen.has(line)) continue;
    seen.add(line);
    const m = line.match(/^(?:(\d+):)?(\d{1,2}):(\d{2})\s*[-–]?\s*(.+)$/);
    tracks.push(m
      ? { at: Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]), name: m[4] }
      : { at: null, name: line });
  }
  return tracks;
}

/** Averages a waveform into RIDGE_POINTS values stretched to 0..1, so quiet passages read as valleys. */
export function ridge(samples: readonly number[], height: number): number[] {
  const step = samples.length / RIDGE_POINTS;
  const means = Array.from({ length: RIDGE_POINTS }, (_, i) => {
    const part = samples.slice(Math.floor(i * step), Math.max(Math.floor(i * step) + 1, Math.floor((i + 1) * step)));
    return part.reduce((a, b) => a + b, 0) / part.length / height;
  });
  const sorted = [...means].sort((a, b) => a - b);
  const low = sorted[Math.floor(RIDGE_POINTS * 0.04)];
  const span = Math.max(0.05, sorted[RIDGE_POINTS - 1] - low);
  return means.map(v => Math.round(Math.min(1, Math.max(0, (v - low) / span)) * 100) / 100);
}

export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor(seconds / 60) % 60;
  const s = String(Math.floor(seconds % 60)).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}
