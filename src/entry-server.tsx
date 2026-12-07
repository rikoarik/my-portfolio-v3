import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import App, { type AppPages } from './App';
import CaseStudy from './pages/CaseStudy';
import Home from './pages/Home';
import { About, Contact, Dexotic, NotFound, Services } from './pages/OtherPages';
import Playground from './pages/Playground';
import Work from './pages/Work';

export { sitePaths, legacyPaths } from './content/routes';
export { profile } from './content/profile';

const AdminPlaceholder = () => null;

const serverPages: AppPages = {
  Home,
  Work,
  CaseStudy,
  About,
  Services,
  Dexotic,
  Contact,
  NotFound,
  Playground,
  Admin: AdminPlaceholder,
};

export function render(url: string, origin?: string) {
  return renderToString(<StaticRouter location={url}><App origin={origin} pages={serverPages} /></StaticRouter>);
}
