import { execFileSync } from 'child_process';
import { existsSync, renameSync, rmSync, statSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { projectData } from '../src/app/data/projectData';
import { projectsData } from '../src/app/data/workProjects';
import { toWebp } from '../src/app/shared/utils/webp';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../public');
const QUALITY = '90';
const check = process.argv.includes('--check');

const widths = new Map<string, number>();
const want = (src: string, width: number) => {
  if (toWebp(src) !== src) widths.set(src, Math.max(widths.get(src) ?? 0, width));
};

projectsData.forEach((p) => {
  want(p.mainImage.src, 1920);
  p.subImages.forEach((s) => want(s.src, 960));
});
projectData.forEach((p) => want(p.imgUrl, 1280));
want('/JRLOGO.png', 96);

const missing = [...widths.keys()].filter((src) => !existsSync(PUBLIC + toWebp(src)));

if (check) {
  if (missing.length) {
    console.error(`Missing WebP for: ${missing.join(', ')}. Run: npx tsx scripts/generate-webp.ts`);
    process.exit(1);
  }
  console.log(`WebP check: ${widths.size} images have a WebP`);
  process.exit(0);
}

for (const src of missing) {
  const input = PUBLIC + src;
  const lossy = PUBLIC + toWebp(src);
  const lossless = `${lossy}.lossless.webp`;
  const pixFmt = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=pix_fmt', '-of', 'csv=p=0', input]).toString().trim();
  const alpha = /rgba|bgra|argb|abgr|^ya|pal8/.test(pixFmt);
  execFileSync('ffmpeg', [
    '-v', 'error', '-y', '-i', input,
    '-vf', `scale='min(${widths.get(src)},iw)':-1:flags=lanczos`,
    '-c:v', 'libwebp', '-quality', QUALITY, '-compression_level', '6',
    ...(alpha ? ['-pix_fmt', 'yuva420p'] : []),
    lossy
  ]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', input, '-c:v', 'libwebp', '-lossless', '1', '-compression_level', '6', lossless]);
  if (statSync(lossless).size < statSync(lossy).size) renameSync(lossless, lossy);
  else rmSync(lossless);
  console.log(`${src} ${statSync(input).size} -> ${toWebp(src)} ${statSync(lossy).size}`);
}
