import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import App from './App';

export { sitePaths, legacyPaths } from './content/routes';
export { profile } from './content/profile';

export function render(url: string, origin?: string) {
  return renderToString(<StaticRouter location={url}><App origin={origin} /></StaticRouter>);
}
