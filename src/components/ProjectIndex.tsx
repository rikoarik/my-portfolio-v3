import { useLanguage } from '../content/language';
import { ArrowUpRight } from '@phosphor-icons/react';
import { AnimatePresence, m, useMotionValue, useSpring } from 'motion/react';
import { useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ProjectLink, useFinePointer, useReducedMotion } from './UI';
import { projectPath, type Project } from '../content/projects';

/**
 * Project index with a cursor-follow preview (the Framer "Image Project Index"
 * pattern). The list carries the reading order; the preview floats on a spring
 * and cross-wipes between covers. Touch and reduced-motion get inline covers
 * instead, so nothing depends on hover.
 */
export default function ProjectIndex({ items }: { items: Project[] }) {
  const { t } = useLanguage();
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  const [active, setActive] = useState<number | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 320, damping: 34, mass: .5 });
  const springY = useSpring(y, { stiffness: 320, damping: 34, mass: .5 });

  const follow = fine && !reduced;
  const hovered = active === null ? undefined : items[active];

  function track(event: ReactPointerEvent<HTMLUListElement>) {
    if (!follow) return;
    const width = Math.min(320, Math.max(220, window.innerWidth * .21));
    const maxX = window.innerWidth - width - 16;
    const maxY = Math.max(16, window.innerHeight - 326);
    x.set(Math.min(event.clientX + 30, maxX));
    y.set(Math.max(16, Math.min(event.clientY - 150, maxY)));
  }

  return <div className="project-index-wrap">
    <ul className="project-index" onPointerMove={track} onPointerLeave={() => setActive(null)}>
      {items.map((project, index) => <li key={project.slug} onPointerEnter={() => { if (follow) setActive(index); }}>
        <ProjectLink to={projectPath(project)} className="project-index-row" aria-label={project.title + ' — ' + t(project.discipline)}>
          <span className="project-index-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <span className="project-index-thumb" data-framing={project.cover?.framing} aria-hidden="true">
            {project.cover ? <img src={project.cover.small ?? project.cover.src} alt="" width={project.cover.width} height={project.cover.height} loading="lazy" decoding="async" /> : null}
          </span>
          <span className="project-index-title">{project.title}</span>
          <span className="project-index-discipline">{t(project.discipline)}</span>
          <span className="project-index-status">{t(project.status)}</span>
          <span className="project-index-arrow" aria-hidden="true"><ArrowUpRight size={18} weight="bold" /></span>
        </ProjectLink>
      </li>)}
    </ul>

    {follow && <AnimatePresence>
      {hovered?.cover && <m.div
        className="project-index-preview"
        data-framing={hovered.cover.framing}
        data-orientation={hovered.cover.height > hovered.cover.width ? 'portrait' : undefined}
        style={{ x: springX, y: springY }}
        initial={{ opacity: 0, scale: .95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: .97 }}
        transition={{ duration: .2, ease: [.22, 1, .36, 1] }}
      >
        <AnimatePresence initial={false}>
          <m.img
            key={hovered.slug}
            className="project-index-preview-img"
            src={hovered.cover.src}
            alt=""
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0)' }}
            exit={{ opacity: 0 }}
            transition={{ duration: .4, ease: [.22, 1, .36, 1] }}
          />
        </AnimatePresence>
        <span className="project-index-preview-label">{t(hovered.discipline)}</span>
      </m.div>}
    </AnimatePresence>}
  </div>;
}
