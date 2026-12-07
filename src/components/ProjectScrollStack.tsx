import type { CSSProperties } from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import { ProjectLink } from './UI';
import { projectPath, type Project } from '../content/projects';

/**
 * Scroll stack — each project panel sticks beneath the header and the next
 * panel slides up over it, leaving a thin paper edge visible. Pure CSS
 * `position: sticky` (no scroll listeners); hover/focus swaps the cover for
 * the detail image as the product preview.
 */
export default function ProjectScrollStack({ items }: { items: Project[] }) {
  if (!items.length) return null;

  return (
    <div className="project-stack">
      {items.map((project, index) => {
        const cover = project.cover;
        const detail = project.gallery[1];
        return (
          <div key={project.slug} className="project-stack-item" style={{ '--stack-index': index } as CSSProperties}>
            <ProjectLink to={projectPath(project)} className="stack-panel" aria-label={project.title + ' — ' + project.discipline}>
              <span className="stack-panel-media">
                {cover ? <img className="stack-panel-img stack-panel-img--cover" src={cover.src} srcSet={cover.small ? cover.small + ' 480w, ' + cover.src + ' ' + cover.width + 'w' : undefined} sizes="(max-width: 900px) 100vw, 55vw" alt="" loading="lazy" decoding="async" /> : null}
                {detail ? <img className="stack-panel-img stack-panel-img--detail" src={detail.src} srcSet={detail.small ? detail.small + ' 480w, ' + detail.src + ' ' + detail.width + 'w' : undefined} sizes="(max-width: 900px) 100vw, 55vw" alt="" loading="lazy" decoding="async" aria-hidden="true" /> : null}
                <span className="stack-panel-count">{String(index + 1).padStart(2, '0')}<i>/</i>{String(items.length).padStart(2, '0')}</span>
              </span>
              <span className="stack-panel-body">
                <span className="stack-panel-kicker">Product — {project.discipline}</span>
                <h3 className="stack-panel-title">{project.title}</h3>
                <p className="stack-panel-summary">{project.summary}</p>
                {project.role ? <p className="stack-panel-role">{project.role}</p> : null}
                <span className="stack-panel-meta">{project.status}</span>
                <span className="stack-panel-cta">Open case study <ArrowRight size={18} weight="bold" aria-hidden="true" /></span>
              </span>
            </ProjectLink>
          </div>
        );
      })}
    </div>
  );
}
