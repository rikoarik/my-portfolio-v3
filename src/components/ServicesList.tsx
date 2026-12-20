import { usePortfolio } from '../content/portfolio';
import { Plus } from '@phosphor-icons/react';
import { AnimatePresence, m } from 'motion/react';
import { useState } from 'react';
import { Action, useReducedMotion } from './UI';
import { projectPath } from '../content/projects';
import type { Service } from '../content/services';

/**
 * Accordion service list. One row is open at a time by default so the page
 * stays scannable, and the panel height animates with Motion instead of
 * jumping. Reduced motion renders the panel without any animation.
 */
function ServiceRow({ service, index }: { service: Service; index: number }) {
  const { findProject } = usePortfolio();
  const [open, setOpen] = useState(index === 0);
  const reduced = useReducedMotion();
  const panelId = 'service-panel-' + service.slug;
  const titleId = 'service-title-' + service.slug;

  return <m.article
    className="service-item"
    initial={{ y: 22 }}
    whileInView={{ y: 0 }}
    viewport={{ once: true, margin: '-8% 0px' }}
    transition={{ duration: .55, delay: index * .04, ease: [.22, 1, .36, 1] }}
  >
    <h2 className="service-heading" id={titleId}>
      <button type="button" className="service-trigger" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(value => !value)}>
        <span className="service-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
        <span className="service-title">{service.title}</span>
        <span className="service-summary">{service.summary}</span>
        <span className={'service-toggle' + (open ? ' is-open' : '')} aria-hidden="true"><Plus size={18} weight="bold" /></span>
      </button>
    </h2>
    <AnimatePresence initial={false}>
      {open && <m.div
        id={panelId}
        role="region"
        aria-labelledby={titleId}
        className="service-panel"
        initial={reduced ? false : { height: 0 }}
        animate={{ height: 'auto' }}
        exit={reduced ? undefined : { height: 0 }}
        transition={{ duration: .38, ease: [.22, 1, .36, 1] }}
        style={{ overflow: 'hidden' }}
      >
        <div className="service-panel-inner">
          <p className="service-detail">{service.detail}</p>
          <div className="service-side">
            <ul className="service-includes" aria-label={service.title + ' includes'}>
              {service.includes.map(item => <li key={item}>{item}</li>)}
            </ul>
            <div className="service-proof">
              <p className="kicker">Seen in</p>
              {service.proof.map(({ slug, label }) => {
                const project = findProject(slug);
                return project ? <Action key={slug} to={projectPath(project)}>{label}</Action> : null;
              })}
            </div>
          </div>
        </div>
      </m.div>}
    </AnimatePresence>
  </m.article>;
}

export default function ServicesList({ services }: { services: Service[] }) {
  return <div className="services-list">
    {services.map((service, index) => <ServiceRow key={service.slug} service={service} index={index} />)}
  </div>;
}
