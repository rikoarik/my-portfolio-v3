import { createContext, useContext } from 'react';
import type { ContentSections } from '../cms/types';
import profileData from '../../content/profile.json' with { type: 'json' };
import serviceData from '../../content/services.json' with { type: 'json' };
import siteData from '../../content/site.json' with { type: 'json' };
import { projects as defaults, projectPath } from './projects';

export type Published = Partial<Omit<ContentSections, 'ai'>>;

export function portfolio(content: Published = {}) {
  const projects = content.projects?.projects ?? defaults;
  const products = projects.filter(item => item.category === 'products');
  const candidates = projects.filter(item => item.category !== 'products');
  const { pages } = content.site ?? siteData;
  return {
    ...(content.profile ?? profileData),
    ...(content.services ?? serviceData),
    projects, products,
    currentProducts: products.slice(0, 4),
    featured: (candidates.length >= 4 ? candidates : projects).slice(0, 4),
    experiments: projects.filter(item => item.category === 'experiments'),
    findProject: (slug?: string) => projects.find(item => item.slug === slug),
    pagesByPath: new Map(pages.map(page => [page.path, page])),
    sitePaths: [...pages.map(page => page.path), ...projects.map(projectPath)],
  };
}

export const defaultsForSite = portfolio();
export const PortfolioContext = createContext(defaultsForSite);
export const usePortfolio = () => useContext(PortfolioContext);
