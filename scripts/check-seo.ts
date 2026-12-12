import { existsSync, readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { SITE_URL } from '../src/app/core/site-url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = resolve(ROOT, 'dist/portfolio2/browser');
const errors: string[] = [];
const fail = (route: string, msg: string) => errors.push(`${route}: ${msg}`);

const routes = readFileSync(resolve(ROOT, 'prerender-routes.txt'), 'utf8').split(/\r?\n/).filter(Boolean);

for (const route of routes) {
  const file = resolve(DIST, `.${route}`, 'index.html');
  if (!existsSync(file)) {
    fail(route, 'not prerendered');
    continue;
  }
  const html = readFileSync(file, 'utf8');
  const attr = (re: RegExp) => html.match(re)?.[1];

  if (!attr(/<title>([^<]+)<\/title>/)?.trim()) fail(route, 'empty <title>');
  const h1s = html.match(/<h1[\s>]/g)?.length ?? 0;
  if (h1s !== 1) fail(route, `${h1s} <h1> elements`);
  const canonical = attr(/<link rel="canonical" href="([^"]+)"/);
  if (canonical !== `${SITE_URL}${route}`) fail(route, `canonical is ${canonical}`);

  for (const [, json] of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      JSON.parse(json);
    } catch {
      fail(route, 'JSON-LD does not parse');
    }
  }

  for (const key of ['property="og:image"', 'name="twitter:image"']) {
    const url = attr(new RegExp(`<meta ${key} content="([^"]+)"`));
    if (!url || !/\.(png|jpe?g)$/i.test(url)) fail(route, `${key} is not PNG or JPG: ${url}`);
    else if (url.startsWith(SITE_URL) && !existsSync(DIST + url.slice(SITE_URL.length))) fail(route, `${key} file missing: ${url}`);
  }

  const images = [...html.matchAll(/(?:src|srcset)="([^"]+)"/g)].flatMap(([, v]) => v.split(',').map((s) => s.trim().split(/\s+/)[0]));
  for (const img of new Set(images.filter((s) => s.startsWith('/images/')))) {
    if (!existsSync(DIST + img)) fail(route, `missing image ${img}`);
  }
}

const sitemap = readFileSync(resolve(DIST, 'sitemap.xml'), 'utf8');
const urls = sitemap.match(/<url>[\s\S]*?<\/url>/g) ?? [];
urls.filter((u) => !u.includes('<lastmod>')).forEach((u) => fail('sitemap.xml', `no lastmod: ${u.match(/<loc>([^<]+)/)?.[1]}`));

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`SEO check: ${routes.length} routes and ${urls.length} sitemap URLs pass`);
