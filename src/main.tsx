import { useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import './styles/global.css';
import App from './App';

const root = document.getElementById('root');
if (!root) throw new Error('Missing application root');

// Pre-rendered pages provide correct content and metadata on direct entry.
document.head.querySelectorAll('[data-prerender], title').forEach(node => node.remove());

function ClientApp({ origin }: { origin?: string }) {
  useLayoutEffect(() => {
    document.getElementById('site-loader')?.dispatchEvent(new Event('portfolio:ready'));
  }, []);

  return <BrowserRouter useTransitions><App origin={origin} /></BrowserRouter>;
}

createRoot(root).render(<ClientApp origin={root.dataset.siteOrigin} />);
