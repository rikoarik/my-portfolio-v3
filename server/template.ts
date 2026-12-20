import type { Published } from '../src/content/portfolio.ts';

type Manifest = Record<string, { css?: string[]; imports?: string[] }>;

function collectCss(manifest: Manifest, key?: string, seen = new Set<string>(), out = new Set<string>()) {
  if (!key || seen.has(key)) return out;
  seen.add(key);
  const entry = manifest[key];
  if (!entry) return out;
  for (const href of entry.css ?? []) out.add('/' + href.replace(/^\/+/, ''));
  for (const imp of entry.imports ?? []) collectCss(manifest, imp, seen, out);
  return out;
}

function routeEntryKey(route: string) {
  if (route === '/') return undefined;
  if (route === '/admin') return 'src/pages/Admin.tsx';
  if (route === '/work') return 'src/pages/Work.tsx';
  if (route.startsWith('/work/')) return 'src/pages/CaseStudy.tsx';
  if (route === '/interest' || route === '/playground') return 'src/pages/Playground.tsx';
  return 'src/pages/OtherPages.tsx';
}

export function htmlPage({ template, manifest }: { template: string; manifest: Manifest }, route: string, html: string, changes: Published = {}) {
  const metadata: string[] = [];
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
  if (Object.keys(changes).length) {
    const json = JSON.stringify(changes).replace(/</g, '\\u003c');
    output = output.replace('</head>', () => '<script type="application/json" id="cms-content">' + json + '</script></head>');
  }
  return output;
}

export function sitemapXml(sitePaths: string[], origin: string) {
  const sitemap = sitePaths.map(route => '<url><loc>' + new URL(route, origin).href + '</loc></url>').join('\n');
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + sitemap + '\n</urlset>\n';
}
