import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowUpRight, Browsers, CreditCard, Database, DeviceMobile, Storefront, type Icon } from '@phosphor-icons/react';
import { Action } from './UI';
import { findProject, projectPath } from '../content/projects';
import { processSteps, type Service } from '../content/services';

const serviceIcons: Record<string, Icon> = {
  mobile: DeviceMobile,
  fintech: CreditCard,
  backend: Database,
  'business-software': Storefront,
  interfaces: Browsers,
};

export default function ServicesTabs({ services }: { services: Service[] }) {
  const [selection, setSelection] = useState({ index: 0, changed: false });
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();
  const active = Math.min(selection.index, services.length - 1);
  const service = services[active];
  const tabId = (index: number) => baseId + '-tab-' + index;
  const panelId = baseId + '-panel';
  if (!service) return null;

  function select(index: number) {
    if (index !== active) setSelection({ index, changed: true });
  }

  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    const last = services.length - 1;
    const target = {
      ArrowDown: active === last ? 0 : active + 1,
      ArrowRight: active === last ? 0 : active + 1,
      ArrowUp: active === 0 ? last : active - 1,
      ArrowLeft: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    select(target);
    tabRefs.current[target]?.focus({ preventScroll: true });
    tabRefs.current[target]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  return <section className="services-offerings" aria-labelledby="service-offerings" data-editorial-section>
    <h2 className="display services-offerings-title" id="service-offerings" tabIndex={-1} data-section-copy>What I can build</h2>
    <div className="services-tabs">
      <div className="service-tablist" role="tablist" aria-label="Services" aria-orientation="vertical" onKeyDown={keyboard} data-section-copy>
        {services.map((item, index) => {
          const ServiceIcon = serviceIcons[item.slug] ?? Browsers;
          return <button
            key={item.slug}
            ref={node => { tabRefs.current[index] = node; }}
            type="button"
            role="tab"
            id={tabId(index)}
            aria-selected={index === active}
            aria-controls={panelId}
            tabIndex={index === active ? 0 : -1}
            className="service-tab"
            onClick={() => select(index)}
          >
            <ServiceIcon className="service-tab-icon" size={20} aria-hidden="true" />
            <span className="service-tab-title">{item.title}</span>
            <span className="service-tab-arrow" aria-hidden="true"><ArrowUpRight size={15} weight="bold" /></span>
          </button>;
        })}
      </div>

      <div className="service-panel" role="tabpanel" id={panelId} aria-labelledby={tabId(active)} data-section-copy>
        <div className="service-panel-inner">
          <div className="service-panel-copy" key={service.slug} data-service-enter={selection.changed ? '' : undefined}>
            <h3 className="display service-panel-title">{service.title}</h3>
            <p className="service-panel-summary">{service.summary}</p>
            <p className="service-panel-detail">{service.detail}</p>
            <ul className="service-includes" aria-label={service.title + ' includes'}>
              {service.includes.map(item => <li key={item}>{item}</li>)}
            </ul>
            <div className="service-proof">
              <p className="kicker">Related work</p>
              {service.proof.map(({ slug, label }) => {
                const project = findProject(slug);
                return project ? <Action key={slug} to={projectPath(project)}>{label}</Action> : null;
              })}
            </div>
          </div>
          <div className="service-panel-media" data-pointer-media hidden={!service.media.src}>
            <div className="service-panel-photo" data-pointer-layer>
              {service.media.src && <img key={service.media.src} src={service.media.src} alt={service.media.alt} loading="lazy" decoding="async" data-service-enter={selection.changed ? '' : undefined} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>;
}

export function ServicesProcess() {
  return <section className="services-process" aria-labelledby="services-process-title" data-editorial-section>
    <div className="services-process-head" data-section-copy>
      <h2 className="display" id="services-process-title">From scope<br />to <em>release.</em></h2>
    </div>
    <div className="services-process-body" data-editorial-rail>
      <span className="services-process-rail" aria-hidden="true">
        <span data-rail-fill />
      </span>
      <ol className="services-steps" role="list">
        {processSteps.map((step, index) => <li key={step.title} data-rail-item data-section-copy>
          <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <h3>{step.title}</h3>
          <p>{step.detail}</p>
        </li>)}
      </ol>
    </div>
  </section>;
}
