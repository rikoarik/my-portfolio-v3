import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { compile, build } from './vite-build.mjs';

function canonicalOrigin(portfolioUrl) {
  const configured = process.env.PORTFOLIO_ORIGIN || (process.env.VERCEL_ENV === 'production' ? portfolioUrl : undefined);
  if (!configured) return;
  const base = new URL(configured);
  if (base.protocol !== 'https:' || base.pathname !== '/' || base.search || base.hash || base.username || base.password) {
    throw new Error('PORTFOLIO_ORIGIN must be the confirmed HTTPS site origin.');
  }
  return base.origin;
}

await build();
try {
  const { render, sitePaths, legacyPaths, profile } = await compile();
  const origin = canonicalOrigin(profile.portfolio);
  let template = await readFile('dist/index.html', 'utf8');
  if (origin) template = template.replace('<div id="root">', '<div id="root" data-site-origin="' + origin + '">');

  for (const route of [...sitePaths, ...legacyPaths, '/404']) {
    const html = render(route, origin);
    const metadata = [];
    const body = html.replace(/<title\b[^>]*>[\s\S]*?<\/title>|<script type="application\/ld\+json">[\s\S]*?<\/script>|<meta\b[^>]*\/>|<link\s+rel="(?:canonical|preload)"[^>]*\/>/g, tag => {
      metadata.push(tag.replace(/^(<\w+)/, '$1 data-prerender=""'));
      return '';
    });
    const output = template
      .replace(/<!--route-metadata-->\s*<title>[\s\S]*?<\/title>/, () => metadata.join('\n    '))
      .replace('<!--app-html-->', () => body);
    const directory = 'dist' + (route === '/404' ? '' : route);
    await mkdir(directory, { recursive: true });
    await writeFile(directory + (route === '/404' ? '/404.html' : '/index.html'), output);
  }

  if (origin) {
    const sitemap = sitePaths.map(route => '<url><loc>' + new URL(route, origin).href + '</loc></url>').join('\n');
    await writeFile('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + sitemap + '\n</urlset>\n');
  }
  const robots = origin
    ? ['User-agent: *', 'Allow: /', '', 'User-agent: GPTBot', 'Disallow: /', '', 'Sitemap: ' + new URL('/sitemap.xml', origin).href, ''].join('\n')
    : 'User-agent: *\nDisallow: /\n';
  await writeFile('dist/robots.txt', robots);
  console.log('Pre-rendered ' + sitePaths.length + ' routes and a custom 404.');
} finally {
  await rm('.ssr', { recursive: true, force: true });
}
