import { useLanguage } from '../content/language';
import { ArrowUpRight } from '@phosphor-icons/react';
import { useEffect, useId, useRef, ViewTransition, type CSSProperties } from 'react';
import { assetCaption, assetSrcSet, projectPath, type Asset, type Project } from '../content/projects';
import { ProjectLink, useReducedMotion } from './UI';

const spreads = ['lead', 'wide', 'offset', 'split'] as const;
type Spread = (typeof spreads)[number];

const mediaSizes: Record<Spread, string> = {
  lead: '(max-width: 900px) 92vw, 62vw',
  wide: '(max-width: 900px) 92vw, 54vw',
  offset: '(max-width: 900px) 92vw, 38vw',
  split: '(max-width: 900px) 92vw, 54vw',
};

function WorkVisual({ project, detail, spread }: { project: Project; detail?: Asset; spread: Spread }) {
  const { t } = useLanguage();
  const cover = project.cover;
  const sizes = mediaSizes[spread];
  const coverSrcSet = cover ? assetSrcSet(cover) : undefined;
  const detailSrcSet = detail ? assetSrcSet(detail) : undefined;

  const artwork = cover
    ? (
      <div className="image-frame" data-framing={cover.framing} data-orientation={cover.height > cover.width ? 'portrait' : undefined} style={{ '--asset-ratio': cover.width + '/' + cover.height } as CSSProperties}>
        <span className="image-fallback" aria-hidden="true">{t("Image unavailable")}</span>
        <img
          src={cover.src}
          srcSet={coverSrcSet}
          sizes={coverSrcSet ? sizes : undefined}
          alt=""
          width={cover.width}
          height={cover.height}
          loading="lazy"
          decoding="async"
          onError={(event) => { event.currentTarget.dataset.failed = 'true'; }}
          className="asset-image work-entry-img work-entry-img--cover"
        />
        {detail ? (
          <img
            src={detail.src}
            srcSet={detailSrcSet}
            sizes={detailSrcSet ? sizes : undefined}
            alt=""
            width={detail.width}
            height={detail.height}
            loading="lazy"
            decoding="async"
            aria-hidden="true"
            onError={(event) => { event.currentTarget.dataset.failed = 'true'; }}
            className="asset-image work-entry-img work-entry-img--detail"
          />
        ) : null}
      </div>
    )
    : (
      <div className="type-cover" style={{ backgroundColor: project.color }} aria-hidden="true">
        <strong className="display">{project.title}</strong>
      </div>
    );

  return (
    <ViewTransition name={'cover-' + project.slug} default="none" share={{ default: 'none', ['case-' + project.slug]: 'project-cover' }}>
      {artwork}
    </ViewTransition>
  );
}

function WorkEntry({ project, index, total }: { project: Project; index: number; total: number }) {
  const { t } = useLanguage();
  const titleId = useId();
  const spread = spreads[index % spreads.length];
  const number = String(index + 1).padStart(2, '0');
  const count = String(total).padStart(2, '0');
  const detail = project.gallery[1];
  const cover = project.cover;
  const caption = cover?.framing === 'contain' ? assetCaption(cover) : undefined;
  const hoverDetail = cover?.framing === 'contain' ? undefined : detail;

  return (
    <li
      className="work-entry"
      data-spread={spread}
      data-has-detail={hoverDetail ? 'true' : undefined}
      data-work-reveal=""
    >
      <article className="work-entry-article">
        <ProjectLink to={projectPath(project)} className="work-entry-link" aria-labelledby={titleId}>
          <div className="work-entry-media">
            <WorkVisual project={project} detail={hoverDetail} spread={spread} />
          </div>

          <div className="work-entry-caption">
            <div className="work-entry-rule" aria-hidden="true" />
            <div className="work-entry-meta">
              {spread === 'lead' ? (
                <span className="work-entry-folio" aria-hidden="true">
                  <span>{number}</span>
                  <i>/</i>
                  <span>{count}</span>
                </span>
              ) : (
                <span className="work-entry-index" aria-hidden="true">{number}</span>
              )}
              <span className="work-entry-discipline">{t(project.discipline)}</span>
              <span className="work-entry-arrow" aria-hidden="true">
                <ArrowUpRight size={19} weight="bold" />
              </span>
            </div>
            <div className="work-entry-content">
              <h3 className="display work-entry-title" id={titleId}>{project.title}</h3>
              <p className="work-entry-summary">{t(project.summary)}</p>
              {caption && <p className="image-caption work-entry-asset-caption">{t(caption)}</p>}
              {(spread === 'lead' || spread === 'split') && (
                <span className="work-entry-cue" aria-hidden="true">
                  <span>{t("Open case study")}</span>
                  <ArrowUpRight size={16} weight="bold" />
                </span>
              )}
            </div>
          </div>
        </ProjectLink>
      </article>
    </li>
  );
}

export default function WorkShowcase({ items }: { items: Project[] }) {
  const listRef = useRef<HTMLOListElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const list = listRef.current;
    if (!list || reduced || !window.IntersectionObserver || !Element.prototype.animate) return;

    const animations = new Set<Animation>();
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        const spread = (target as HTMLElement).dataset.spread;
        const animation = target.animate(
          [{ transform: 'translateY(26px)' }, { transform: 'none' }],
          {
            duration: 720,
            delay: spread === 'offset' ? 80 : 0,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'backwards',
          },
        );
        animations.add(animation);
        animation.onfinish = () => animations.delete(animation);
      }
    }, { threshold: 0.12 });

    list.querySelectorAll('[data-work-reveal]').forEach(el => observer.observe(el));
    return () => {
      observer.disconnect();
      animations.forEach(animation => animation.cancel());
    };
  }, [reduced, items]);

  if (!items.length) return null;

  return (
    <ol ref={listRef} className="work-showcase" role="list">
      {items.map((project, index) => (
        <WorkEntry key={project.slug} project={project} index={index} total={items.length} />
      ))}
    </ol>
  );
}
