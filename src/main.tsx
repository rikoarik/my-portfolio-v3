import { defaultsForSite, portfolio, PortfolioContext } from './content/portfolio';
import { lazy, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import './styles/global.css';
import App, { type AppPages } from './App';
import Home from './pages/Home';

const loadWork = () => import('./pages/Work');
const loadCaseStudy = () => import('./pages/CaseStudy');
const loadOtherPages = () => import('./pages/OtherPages');
const loadPlayground = () => import('./pages/Playground');
const loadAdmin = () => import('./pages/Admin');

const clientPages: AppPages = {
  Home,
  Work: lazy(loadWork),
  CaseStudy: lazy(loadCaseStudy),
  About: lazy(() => loadOtherPages().then(mod => ({ default: mod.About }))),
  Services: lazy(() => loadOtherPages().then(mod => ({ default: mod.Services }))),
  Dexotic: lazy(() => loadOtherPages().then(mod => ({ default: mod.Dexotic }))),
  Contact: lazy(() => loadOtherPages().then(mod => ({ default: mod.Contact }))),
  NotFound: lazy(() => loadOtherPages().then(mod => ({ default: mod.NotFound }))),
  Playground: lazy(loadPlayground),
  Admin: lazy(loadAdmin),
};

function preloadInitialRoute(pathname: string): Promise<unknown> | undefined {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/') return undefined;
  if (path === '/work') return loadWork();
  if (path.startsWith('/work/')) return loadCaseStudy();
  if (path === '/interest' || path === '/playground') return loadPlayground();
  if (path === '/admin') return loadAdmin();
  return loadOtherPages();
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing application root');

declare const __DEPLOYMENT_HOSTS__: string[];

function ClientApp({ origin, content }: { origin?: string; content: ReturnType<typeof portfolio> }) {
  useLayoutEffect(() => {
    document.getElementById('site-loader')?.dispatchEvent(new Event('portfolio:ready'));
  }, []);

  return <PortfolioContext.Provider value={content}><BrowserRouter useTransitions><App origin={origin} pages={clientPages} /></BrowserRouter></PortfolioContext.Provider>;
}

function mount() {
  const content = portfolio(JSON.parse(document.getElementById('cms-content')?.textContent || '{}'));
  // Pre-rendered pages provide correct content and metadata on direct entry.
  document.head.querySelectorAll('[data-prerender], title').forEach(node => node.remove());
  createRoot(root!).render(<ClientApp origin={root!.dataset.siteOrigin} content={content} />);
}

// Deter unmodified mirrors before loading interactive pages, especially the CMS.
// Authentication and authorization remain server-side.
const official = new URL(defaultsForSite.profile.portfolio);
const allowedHosts = [official.hostname, 'www.' + official.hostname, ...__DEPLOYMENT_HOSTS__,
  'localhost', '127.0.0.1', '[::1]'];
if (import.meta.env.PROD && !allowedHosts.includes(location.hostname)) {
  const link = document.createElement('a');
  link.href = official.href;
  link.textContent = defaultsForSite.profile.name + ' — ' + official.hostname;
  document.body.replaceChildren(link);
} else {
  const preload = preloadInitialRoute(window.location.pathname);
  if (preload) void preload.then(mount, mount);
  else mount();
}
