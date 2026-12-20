import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { compile, build } from './vite-build.mjs';

function canonicalOrigin(portfolioUrl) {
  const isPreview = process.env.VERCEL_ENV === 'preview' || process.env.VERCEL_ENV === 'development';
  const configured = process.env.PORTFOLIO_ORIGIN || (!isPreview ? portfolioUrl : undefined);
  if (!configured) return;
  const base = new URL(configured);
  if (base.protocol !== 'https:' || base.pathname !== '/' || base.search || base.hash || base.username || base.password) {
    throw new Error('PORTFOLIO_ORIGIN must be the confirmed HTTPS site origin.');
  }
  return base.origin;
}

function collectCss(manifest, key, seen = new Set(), out = new Set()) {
  if (!key || seen.has(key)) return out;
  seen.add(key);
  const entry = manifest[key];
  if (!entry) return out;
  for (const href of entry.css ?? []) out.add('/' + href.replace(/^\/+/, ''));
  for (const imp of entry.imports ?? []) collectCss(manifest, imp, seen, out);
  return out;
}

function routeEntryKey(route) {
  if (route === '/') return undefined;
  if (route === '/admin') return 'src/pages/Admin.tsx';
  if (route === '/work') return 'src/pages/Work.tsx';
  if (route.startsWith('/work/')) return 'src/pages/CaseStudy.tsx';
  if (route === '/interest' || route === '/playground') return 'src/pages/Playground.tsx';
  return 'src/pages/OtherPages.tsx';
}

await build();
try {
  const { render, sitePaths, legacyPaths, profile } = await compile();
  const origin = canonicalOrigin(profile.portfolio);
  let template = await readFile('dist/index.html', 'utf8');
  if (origin) template = template.replace('<div id="root">', '<div id="root" data-site-origin="' + origin + '">');
  const manifest = JSON.parse(await readFile('dist/.vite/manifest.json', 'utf8').catch(() => '{}'));

  for (const route of [...sitePaths, ...legacyPaths, '/admin', '/404']) {
    const html = render(route, origin);
    const metadata = [];
    const body = html.replace(/<title\b[^>]*>[\s\S]*?<\/title>|<script type="application\/ld\+json">[\s\S]*?<\/script>|<meta\b[^>]*\/>|<link\s+rel="(?:canonical|preload)"[^>]*\/>/g, tag => {
      metadata.push(tag.replace(/^(<\w+)/, '$1 data-prerender=""'));
      return '';
    });
    const routeCss = [...collectCss(manifest, routeEntryKey(route))]
      .filter(href => !template.includes('href="' + href + '"'))
      .map(href => `<link rel="stylesheet" crossorigin href="${href}" />`);
    let output = template
      .replace(/<!--route-metadata-->\s*<title>[\s\S]*?<\/title>/, () => metadata.join('\n    '))
      .replace('<!--app-html-->', () => body);
    if (routeCss.length) {
      output = output.replace('</head>', '    ' + routeCss.join('\n    ') + '\n  </head>');
    }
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
  await rm('dist/.vite', { recursive: true, force: true });
}
