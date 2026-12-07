import projectData from '../../content/projects.json' with { type: 'json' };

export type Category = 'professional' | 'products' | 'experiments';
export type Asset = {
  src: string;
  alt: string;
  width: number;
  height: number;
  isConcept: boolean;
  provenance: string;
  small?: string;
  medium?: string;
  large?: string;
  caption?: string;
  framing?: 'contain';
};

export function assetSrcSet(asset: Asset) {
  const candidates: string[] = [];
  if (asset.small) candidates.push(asset.small + ' 480w');
  if (asset.medium) candidates.push(asset.medium + ' 720w');
  if (asset.large) candidates.push(asset.large + ' 1080w');
  if (!candidates.length) return undefined;
  candidates.push(asset.src + ' ' + asset.width + 'w');
  return candidates.join(', ');
}

export function assetCaption(asset?: Asset) {
  return asset?.caption || (asset?.isConcept ? 'Concept visualization' : undefined);
}

export function image(path: string, alt: string, width = 768, height = 480, isConcept = true): Asset {
  const src = '/images/' + path + '.webp';
  return { src, alt, width, height, isConcept, provenance: 'Generated editorial illustration', small: width > 480 ? src.replace('.webp', '-480.webp') : undefined };
}

export const workspace = image('profile/workspace', 'Illustrative workspace with a laptop and notebook in warm daylight', 400, 500);
export const devices = image('profile/devices', 'Illustrative desk with a laptop and phone in soft daylight', 768, 432);
export const dexoticWorkspace = image('dexotic/workspace', 'Illustrative software planning desk with an open laptop and notes', 768, 432);

export type Project = {
  slug: string;
  title: string;
  summary: string;
  category: Category;
  status: string;
  discipline: string;
  cover?: Asset;
  gallery: Asset[];
  context: string;
  role?: string;
  technicalApproach?: string;
  evidenceLinks: { label: string; href: string }[];
  sourceIds: string[];
  relatedSlugs: string[];
  color: string;
};

export const categoryNames: Record<Category, string> = {
  professional: 'Professional work',
  products: 'Products',
  experiments: 'Experiments',
};

export const projects = projectData.projects as Project[];

export const memberDevice = image('projects/member-app-ecosystem/device', 'Cropped detail of an illustrative member-fintech app', 240, 384);

const featuredCandidates = projects.filter(project => project.category !== 'products');
export const featured = (featuredCandidates.length >= 4 ? featuredCandidates : projects).slice(0, 4);
export const experiments = projects.filter(project => project.category === 'experiments');
export const products = projects.filter(project => project.category === 'products');
export const currentProducts = products.slice(0, 4);
export const findProject = (slug?: string) => projects.find(project => project.slug === slug);
export const projectPath = (project: Project) => '/work/' + project.slug;
