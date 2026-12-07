import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { compile, build } from './vite-build.mjs';

await build();
try {
  const { render, sitePaths, legacyPaths = [] } = await compile();
  const template = await readFile('dist/index.html', 'utf8');
  for (const route of [...sitePaths, ...legacyPaths, '/404']) {
    const html = render(route);
    const metadata = [];
    const body = html.replace(/<(?:title|script)\b[^>]*>[\s\S]*?<\/(?:title|script)>|<meta\b[^>]*\/>|<link\s+rel="preload"[^>]*\/>/g, tag => {
      if (!tag.startsWith('<script')) metadata.push(tag.replace(/^(<\w+)/, '$1 data-prerender=""'));
      return tag.startsWith('<script') ? tag : '';
    });
    const output = template
      .replace(/<!--route-metadata-->\s*<title>[\s\S]*?<\/title>/, () => metadata.join('\n    '))
      .replace('<!--app-html-->', () => body);
    const directory = 'dist' + (route === '/404' ? '' : route);
    await mkdir(directory, { recursive: true });
    await writeFile(directory + (route === '/404' ? '/404.html' : '/index.html'), output);
  }

  const origin = process.env.PORTFOLIO_ORIGIN;
  if (origin) {
    const base = new URL(origin);
    if (base.protocol !== 'https:' || base.pathname !== '/' || base.search || base.hash || base.username || base.password) {
      throw new Error('PORTFOLIO_ORIGIN must be the confirmed HTTPS site origin.');
    }
    const sitemap = sitePaths.map(route => '<url><loc>' + base.origin + route + '</loc></url>').join('\n');
    await writeFile('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + sitemap + '\n</urlset>\n');
    for (const route of sitePaths) {
      const file = 'dist' + route + '/index.html';
      const html = await readFile(file, 'utf8');
      await writeFile(file, html.replace('  </head>', '    <link rel="canonical" href="' + base.origin + route + '" />\n    <meta property="og:url" content="' + base.origin + route + '" />\n  </head>')
        .replace('content="/images/meta/og-cover.webp"', 'content="' + base.origin + '/images/meta/og-cover.webp"')
        .replace(/(<meta property="og:image" content=")\/images\/meta\/og-cover.webp/g, '$1' + base.origin + '/images/meta/og-cover.webp'));
    }
  }
  await writeFile('dist/robots.txt', origin ? 'User-agent: *\nAllow: /\nSitemap: ' + new URL('/sitemap.xml', origin).href + '\n' : 'User-agent: *\nDisallow: /\n');
  console.log('Pre-rendered ' + sitePaths.length + ' routes and a custom 404.');
} finally {
  await rm('.ssr', { recursive: true, force: true });
}
