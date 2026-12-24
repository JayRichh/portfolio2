import { readFileSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { mixes as committed } from '../src/app/data/mixes.generated';
import { cleanTitle, parseTracklist, ridge } from '../src/app/features/mixes/mix-parse';
import type { Mix } from '../src/app/features/mixes/mix.model';

// SoundCloud closed public API sign-ups, so this reads the data embedded in the public profile and track pages.
const PROFILE = 'https://soundcloud.com/distortie';
const OUTPUT_PATH = resolve(dirname(fileURLToPath(import.meta.url)), '../src/app/data/mixes.generated.ts');
const PAGE_SIZE = 10; // the public page lists only the newest ten uploads
const MIN_MIX_MS = 20 * 60 * 1000;

interface Sound {
  id: number;
  title: string;
  permalink_url: string;
  created_at: string;
  full_duration: number;
  genre: string | null;
  description: string | null;
  waveform_url: string;
  publisher_metadata?: { artist?: string } | null;
}

async function get(url: string): Promise<Response> {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`${url} returned ${res.status}`);
  return res;
}

async function readMix(path: string): Promise<Mix | null> {
  const html = await (await get(`https://soundcloud.com${path}`)).text();
  const json = html.match(/window\.__sc_hydration\s*=\s*(\[.*?\]);<\/script>/s)?.[1];
  const sound = json && (JSON.parse(json) as { hydratable: string; data: Sound }[]).find(h => h.hydratable === 'sound')?.data;
  if (!sound) throw new Error(`${path} has no track data`);
  if (!sound.id || !sound.title || !sound.permalink_url || !sound.created_at || !(sound.full_duration > 0)) throw new Error(`${path} has incomplete track data`);
  if (sound.full_duration < MIN_MIX_MS) return null;

  const wave = await (await get(sound.waveform_url)).json() as { samples: number[]; height: number };
  if (!wave.samples?.length || !(wave.height > 0)) throw new Error(`${path} has no waveform`);
  return {
    id: sound.id,
    slug: path.split('/').pop()!,
    title: cleanTitle(sound.title),
    url: sound.permalink_url,
    publishedAt: sound.created_at.slice(0, 10),
    durationMs: sound.full_duration,
    genre: sound.genre ?? 'Electronic',
    artists: sound.publisher_metadata?.artist?.replace(/[\s+]+$/, '') ?? '',
    ridge: ridge(wave.samples, wave.height),
    tracks: parseTracklist(sound.description ?? '')
  };
}

async function main(): Promise<void> {
  const html = await (await get(`${PROFILE}/tracks`)).text();
  const paths = [...html.matchAll(/itemprop="url" href="(\/distortie\/[^"/]+)"/g)].map(m => m[1]);
  if (!paths.length) throw new Error('no tracks found on the profile page');

  const mixes = (await Promise.all([...new Set(paths)].map(readMix))).filter((m): m is Mix => m !== null);
  if (!mixes.length) throw new Error('no mixes found');
  // Older mixes that have dropped off a full page stay in the list.
  if (paths.length >= PAGE_SIZE) {
    const oldest = mixes.map(m => m.publishedAt).sort()[0];
    mixes.push(...committed.filter(c => c.publishedAt < oldest && !mixes.some(m => m.id === c.id)));
  }
  mixes.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  const body = mixes.map(m => `  ${JSON.stringify(m)}`).join(',\n');
  const source = `// Written by scripts/generate-mixes.ts. Do not edit by hand.\nimport type { Mix } from '../features/mixes/mix.model';\n\nexport const mixes: readonly Mix[] = [\n${body}\n];\n`;
  let previous = '';
  try { previous = readFileSync(OUTPUT_PATH, 'utf8'); } catch { /* first run */ }
  if (source !== previous) writeFileSync(OUTPUT_PATH, source);
  console.log(`Mixes: ${mixes.length} in the list`);
}

// A failed fetch keeps the committed file, so SoundCloud being down never blocks a deploy.
main().catch(err => console.warn(`Mixes not refreshed, keeping the committed list: ${err.message}`));
