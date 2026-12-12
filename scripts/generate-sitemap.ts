import { SitemapStream, streamToPromise, EnumChangefreq } from 'sitemap';
import { createWriteStream, writeFileSync } from 'fs';
import { execFileSync } from 'child_process';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { projectData } from '../src/app/data/projectData';
import { SITE_URL } from '../src/app/core/site-url';

const __dirname = dirname(fileURLToPath(import.meta.url));

interface RouteEntry {
  url: string;
  changefreq: EnumChangefreq;
  priority: number;
  lastmod?: string;
}

const HOSTNAME = SITE_URL;
const SITEMAP_PATH = resolve(__dirname, '../public/sitemap.xml');
const PRERENDER_PATH = resolve(__dirname, '../prerender-routes.txt');

const newestProject = projectData.map(p => p.updatedAt).filter(Boolean).sort().at(-1);

function gitDate(...paths: string[]): string | undefined {
  try {
    if (execFileSync('git', ['rev-parse', '--is-shallow-repository'], { encoding: 'utf8' }).trim() === 'true') return undefined;
    const out = execFileSync('git', ['log', '-1', '--format=%cI', '--', ...paths], { encoding: 'utf8' }).trim();
    return out || undefined;
  } catch {
    return undefined;
  }
}

function latest(...dates: (string | undefined)[]): string | undefined {
  return dates.filter((d): d is string => !!d).map(d => new Date(d).toISOString()).sort().at(-1);
}

const staticRoutes: RouteEntry[] = [
  { url: '/', changefreq: EnumChangefreq.WEEKLY, priority: 1.0, lastmod: latest(newestProject, gitDate('src/app/features/home')) },
  { url: '/about', changefreq: EnumChangefreq.MONTHLY, priority: 0.8, lastmod: gitDate('src/app/features/about') },
  { url: '/code', changefreq: EnumChangefreq.WEEKLY, priority: 0.9, lastmod: newestProject },
  { url: '/work', changefreq: EnumChangefreq.MONTHLY, priority: 0.7, lastmod: gitDate('src/app/features/work', 'src/app/data/workProjects.ts') },
  { url: '/contact', changefreq: EnumChangefreq.MONTHLY, priority: 0.8, lastmod: gitDate('src/app/features/contact') }
];

const projectRoutes: RouteEntry[] = projectData.map(p => ({
  url: `/code/${p.slug}`,
  changefreq: EnumChangefreq.MONTHLY,
  priority: 0.8,
  lastmod: p.updatedAt
}));

const allRoutes = [...staticRoutes, ...projectRoutes];

async function writeSitemap(): Promise<void> {
  const stream = new SitemapStream({ hostname: HOSTNAME });
  const writeStream = createWriteStream(SITEMAP_PATH);
  stream.pipe(writeStream);
  allRoutes.forEach(r => stream.write(r));
  stream.end();
  await streamToPromise(stream);
}

function writePrerenderList(): void {
  const lines = allRoutes.map(r => r.url).join('\n');
  writeFileSync(PRERENDER_PATH, `${lines}\n`);
}

async function main(): Promise<void> {
  await writeSitemap();
  writePrerenderList();
  console.log(`Sitemap: ${allRoutes.length} URLs`);
  console.log(`Prerender list: ${allRoutes.length} routes`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
