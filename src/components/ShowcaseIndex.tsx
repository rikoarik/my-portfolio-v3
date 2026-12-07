import { ArrowRight } from '@phosphor-icons/react';
import { m } from 'motion/react';
import { ProjectLink } from './UI';
import { projectPath, type Project } from '../content/projects';

/**
 * Bento showcase — an asymmetric editorial grid of project cards. Every
 * project is visible at once, so no selection state is needed. Hover/focus
 * crossfades the cover image into the project's detail image (when one
 * exists) as the product-preview interaction.
 */
export default function ShowcaseIndex({ items, variant = 'default' }: { items: Project[]; variant?: 'default' | 'archive'; initialSlug?: string }) {
  if (!items.length) return null;

  return (
    <ul className="showcase-bento" data-variant={variant}>
      {items.map((project, index) => {
        const cover = project.cover;
        const detail = project.gallery[1];
        const wide = index % 3 === 0 || index === items.length - 1;
        const ordered = detail ?? cover;
        return (
          <m.li
            key={project.slug}
            className="showcase-bento-item"
            data-span={wide ? 'wide' : 'narrow'}
            initial={{ y: 26 }}
            whileInView={{ y: 0 }}
            viewport={{ once: true, margin: '-6% 0px' }}
            transition={{ duration: .65, delay: (index % 3) * .06, ease: [.22, 1, .36, 1] }}
          >
            <ProjectLink to={projectPath(project)} className="showcase-card" aria-label={project.title + ' — ' + project.discipline}>
              <span className="showcase-card-media">
                {cover ? <img className="showcase-card-img showcase-card-img--cover" src={cover.src} srcSet={cover.small ? cover.small + ' 480w, ' + cover.src + ' ' + cover.width + 'w' : undefined} sizes="(max-width: 640px) 100vw, (max-width: 900px) 50vw, 45vw" alt="" loading="lazy" decoding="async" /> : null}
                {ordered && ordered !== cover ? <img className="showcase-card-img showcase-card-img--detail" src={ordered.src} srcSet={ordered.small ? ordered.small + ' 480w, ' + ordered.src + ' ' + ordered.width + 'w' : undefined} sizes="(max-width: 640px) 100vw, (max-width: 900px) 50vw, 45vw" alt="" loading="lazy" decoding="async" aria-hidden="true" /> : null}
                <span className="showcase-card-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              </span>
              <span className="showcase-card-body">
                <span className="showcase-card-kicker">Product — {project.discipline}</span>
                <span className="showcase-card-title">{project.title}</span>
                <span className="showcase-card-summary">{project.summary}</span>
                <span className="showcase-card-meta">{project.status}</span>
                <span className="showcase-card-cta">Open case study <ArrowRight size={18} weight="bold" aria-hidden="true" /></span>
              </span>
            </ProjectLink>
          </m.li>
        );
      })}
    </ul>
  );
}
