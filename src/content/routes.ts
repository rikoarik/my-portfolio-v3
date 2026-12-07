import siteData from '../../content/site.json' with { type: 'json' };
import { profile } from './profile';
import { findProject, projects, projectPath } from './projects';

type PageMeta = {
  path: string;
  title: string;
  description: string;
};

const pages: PageMeta[] = siteData.pages;
const pagesByPath = new Map(pages.map(page => [page.path, page]));

export const sitePaths = [...new Set([...pages.map(page => page.path), ...projects.map(projectPath)])];

/** Old URLs kept reachable; they redirect client-side and stay out of the sitemap. */
export const legacyPaths = ['/playground'];

export function getMetadata(pathname: string) {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/admin') {
    return {
      title: 'Content manager — ' + profile.name,
      description: 'Local content manager for the portfolio.',
      image: '/images/meta/og-cover.webp',
      siteName: profile.name,
      noIndex: true,
      person: undefined,
    };
  }

  const project = path.match(/^\/work\/([^/]+)$/)?.[1];
  const item = project && findProject(project);
  const page = pagesByPath.get(path);
  const [title, description] = item
    ? [item.title, item.summary]
    : page
      ? [page.title, page.description]
      : ['Page not found', 'This portfolio page is unavailable. Browse the work archive.'];
  return {
    title: path === '/' ? title : title + ' — ' + profile.name,
    description,
    image: '/images/meta/og-cover.webp',
    siteName: profile.name,
    noIndex: !page && !item,
    person: path === '/' ? { '@context': 'https://schema.org', '@type': 'Person', name: profile.name, sameAs: [profile.github, profile.portfolio] } : undefined,
  };
}
