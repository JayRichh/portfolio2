import { execFileSync } from 'child_process';
import { existsSync, renameSync, rmSync, statSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { projectData } from '../src/app/data/projectData';
import { projectsData } from '../src/app/data/workProjects';
import { CARD_WIDTHS, toWebp, toWebpAt } from '../src/app/shared/utils/webp';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../public');
const QUALITY = '90';
const check = process.argv.includes('--check');

const outputs = new Map<string, { src: string; width: number }>();
const want = (src: string, width: number, out = toWebp(src)) => {
  if (toWebp(src) !== src) outputs.set(out, { src, width: Math.max(outputs.get(out)?.width ?? 0, width) });
};

projectsData.forEach((p) => {
  want(p.mainImage.src, 1920);
  p.subImages.forEach((s) => want(s.src, 960));
});
projectData.forEach((p) => {
  want(p.imgUrl, 1280);
  CARD_WIDTHS.forEach((w) => want(p.imgUrl, w, toWebpAt(p.imgUrl, w)));
});
want('/JRLOGO.png', 96);

const missing = [...outputs.keys()].filter((out) => !existsSync(PUBLIC + out));

if (check) {
  if (missing.length) {
    console.error(`Missing WebP for: ${missing.join(', ')}. Run: npx tsx scripts/generate-webp.ts`);
    process.exit(1);
  }
  console.log(`WebP check: ${outputs.size} images have a WebP`);
  process.exit(0);
}

for (const out of missing) {
  const { src, width } = outputs.get(out)!;
  const input = PUBLIC + src;
  const lossy = PUBLIC + out;
  const lossless = `${lossy}.lossless.webp`;
  const pixFmt = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=pix_fmt', '-of', 'csv=p=0', input]).toString().trim();
  const alpha = /rgba|bgra|argb|abgr|^ya|pal8/.test(pixFmt);
  const scale = `scale='min(${width},iw)':-1:flags=lanczos`;
  execFileSync('ffmpeg', [
    '-v', 'error', '-y', '-i', input,
    '-vf', scale,
    '-c:v', 'libwebp', '-quality', QUALITY, '-compression_level', '6',
    ...(alpha ? ['-pix_fmt', 'yuva420p'] : []),
    lossy
  ]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', input, '-vf', scale, '-c:v', 'libwebp', '-lossless', '1', '-compression_level', '6', lossless]);
  if (statSync(lossless).size < statSync(lossy).size) renameSync(lossless, lossy);
  else rmSync(lossless);
  console.log(`${src} ${statSync(input).size} -> ${out} ${statSync(lossy).size}`);
}
