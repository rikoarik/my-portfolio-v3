import siteData from '../../content/site.json' with { type: 'json' };
import { profile } from './profile';
import { findProject, projects, projectPath, type Project } from './projects';

type PageMeta = {
  path: string;
  title: string;
  description: string;
};

const pages: PageMeta[] = siteData.pages;
const pagesByPath = new Map(pages.map(page => [page.path, page]));
const shareImage = {
  src: '/images/meta/og-cover.webp',
  alt: profile.name + ' — ' + profile.role,
  width: 1200,
  height: 630,
};

export const sitePaths = [...new Set([...pages.map(page => page.path), ...projects.map(projectPath)])];

/** Old URLs kept reachable; they redirect client-side and stay out of the sitemap. */
export const legacyPaths = ['/playground'];

function getStructuredData(path: string, url: string, project: Project | undefined, image: string) {
  const context = 'https://schema.org';
  const aboutUrl = new URL('/about', url).href;
  const person = {
    '@type': 'Person',
    '@id': aboutUrl + '#arik',
    name: profile.name,
    url: aboutUrl,
    jobTitle: profile.role,
    description: profile.about,
    sameAs: [profile.github, profile.linkedin, profile.instagram],
  };

  if (path === '/') {
    return { '@context': context, '@type': 'WebSite', url, name: profile.name, publisher: person };
  }
  if (path === '/about') {
    return { '@context': context, '@type': 'ProfilePage', url, mainEntity: person };
  }
  if (project) {
    return {
      '@context': context,
      '@graph': [
        {
          '@type': 'Article',
          headline: project.title,
          description: project.summary,
          mainEntityOfPage: url,
          ...(project.cover && { image }),
          author: person,
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Work', item: new URL('/work', url).href },
            { '@type': 'ListItem', position: 2, name: project.title, item: url },
          ],
        },
      ],
    };
  }
}

export function getMetadata(pathname: string, origin?: string) {
  const path = pathname.replace(/\/+$/, '') || '/';
  const item = findProject(path.match(/^\/work\/([^/]+)$/)?.[1]);
  const page = pagesByPath.get(path);
  const fallback = path === '/admin'
    ? { title: 'Content manager', description: 'Local content manager for the portfolio.' }
    : { title: 'Page not found', description: 'This portfolio page is unavailable. Browse the work archive.' };
  const title = item?.title ?? page?.title ?? fallback.title;
  const description = item?.summary ?? page?.description ?? fallback.description;
  const indexable = Boolean(page || item);
  const canonical = indexable && origin ? new URL(path, origin).href : undefined;
  const cover = item?.cover ?? shareImage;
  const image = origin ? new URL(cover.src, origin).href : cover.src;
  return {
    title: path === '/' ? title : title + ' — ' + profile.name,
    description,
    image,
    imageAlt: cover.alt,
    imageWidth: cover.width,
    imageHeight: cover.height,
    type: item ? 'article' : 'website',
    siteName: profile.name,
    noIndex: !indexable,
    canonical,
    structuredData: canonical ? getStructuredData(path, canonical, item, image) : undefined,
  };
}
