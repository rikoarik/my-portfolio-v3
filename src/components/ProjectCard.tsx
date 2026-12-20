import { useLanguage } from '../content/language';
import { ArrowUpRight } from '@phosphor-icons/react';
import { useId, ViewTransition } from 'react';
import { assetCaption, projectPath, type Project } from '../content/projects';
import { AssetImage, ProjectLink } from './UI';

export function ProjectVisual({ project, eager, sizes }: { project: Project; eager?: boolean; sizes?: string }) {
  const artwork = project.cover
    ? <AssetImage asset={project.cover} eager={eager} sizes={sizes} />
    : <div className="type-cover" style={{ backgroundColor: project.color }} aria-hidden="true">
      <strong className="display">{project.title}</strong>
    </div>;
  return <ViewTransition name={'cover-' + project.slug} default="none" share={{ default: 'none', ['case-' + project.slug]: 'project-cover' }}>
    {artwork}
  </ViewTransition>;
}

export default function ProjectCard({ project, layout = 'standard', heading: Heading = 'h3', eager }: {
  project: Project; layout?: 'standard' | 'lead'; heading?: 'h2' | 'h3'; eager?: boolean;
}) {
  const { t } = useLanguage();
  const titleId = useId();
  const caption = assetCaption(project.cover);
  return <article className={'project-card project-card--' + layout}>
    <ProjectLink className="project-link" to={projectPath(project)} aria-labelledby={titleId}>
      <div className="project-art">
        <ProjectVisual project={project} eager={eager} sizes={layout === 'lead' ? '(max-width: 640px) 92vw, 60vw' : '(max-width: 640px) 92vw, 42vw'} />
        <span className="project-arrow" aria-hidden="true"><ArrowUpRight size={22} /></span>
      </div>
      <div className="project-info">
        <Heading className="display" id={titleId}>{project.title}</Heading>
        <p className="project-category">{t(project.discipline)} <span aria-hidden="true">·</span> {t(project.status)}</p>
        <p className="project-summary">{t(project.summary)}</p>
        {caption && <p className="image-caption">{t(caption)}</p>}
      </div>
    </ProjectLink>
  </article>;
}
