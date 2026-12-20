import { useLanguage } from '../content/language';
import '../styles/interest.css';
import { ArrowDown, ArrowLeft, ArrowRight, X } from '@phosphor-icons/react';
import { m } from 'motion/react';
import { useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import { flushSync } from 'react-dom';
import { Action, useReducedMotion } from '../components/UI';
import MotionShell from '../components/MotionShell';
import { useArchiveMotion, useInterestMotion } from '../components/InterestMotion';
import { TiltedGridHero } from '../components/ui/tilted-grid-hero';
import { bandOrder, chapters, journey, photos, photoSmall, photoSrc, type Photo } from '../content/interest';

// The band preloads its own set; the rest of the archive stays lazy.
const bandImages = bandOrder.flatMap(name => {
  const photo = photos.find(item => item.name === name);
  return photo ? [{ src: photoSmall(photo), alt: '' }] : [];
});

type BandPreset = 'narrow' | 'short' | 'mid' | 'wide';

const subscribeBand = (notify: () => void) => {
  const queries = ['(max-width: 640px)', '(max-height: 700px)', '(max-width: 1100px)'].map(query => window.matchMedia(query));
  queries.forEach(query => query.addEventListener('change', notify));
  return () => queries.forEach(query => query.removeEventListener('change', notify));
};
const bandSnapshot = (): BandPreset => {
  if (window.matchMedia('(max-width: 640px)').matches) {
    return window.matchMedia('(max-height: 700px)').matches ? 'short' : 'narrow';
  }
  return window.matchMedia('(max-width: 1100px)').matches ? 'mid' : 'wide';
};

function photoIndex(name: string) {
  return Math.max(0, photos.findIndex(photo => photo.name === name));
}

function Hero() {
  const { t } = useLanguage();
  const reduced = useReducedMotion();
  const preset = useSyncExternalStore(subscribeBand, bandSnapshot, (): BandPreset => 'wide');

  return <section className="interest-hero" aria-labelledby="interest-title">
    <div className="interest-hero-pin">
      <div className="interest-hero-backdrop" aria-hidden="true">
        <div className="interest-hero-band">
          <TiltedGridHero
            images={bandImages}
            speed={preset === 'short' ? 3.4 : preset === 'narrow' ? 3.6 : preset === 'mid' ? 4.1 : 4.4}
            tileHeight={preset === 'short' ? 18 : preset === 'narrow' ? 21 : preset === 'mid' ? 23 : 25}
            aspectRatio={1}
            gap={6}
            axis={preset === 'short' ? 27 : preset === 'narrow' ? 31 : preset === 'mid' ? 40 : 39}
            curve={preset === 'short' ? 62 : preset === 'narrow' ? 66 : preset === 'mid' ? 70 : 74}
            fade={preset === 'short' ? 20 : 16}
          />
        </div>
      </div>
      <div className="interest-hero-shade" aria-hidden="true" />
      <div className="interest-hero-copy">
        <div className="interest-hero-top">
          <p className="kicker">{t("Away from work")}</p>
          <span>{photos.length} {t("photos")}</span>
        </div>
        <div className="interest-hero-bottom">
          <h1 className="display" id="interest-title" tabIndex={-1}>
            <span className="mask-line">
              <m.span className="mask-line-inner" initial={reduced ? false : { y: '112%' }} animate={{ y: '0%' }} transition={{ duration: 1, ease: [.22, 1, .36, 1] }}>{t("Photos I take")}</m.span>
            </span>
            <span className="mask-line">
              <m.span className="mask-line-inner" initial={reduced ? false : { y: '112%' }} animate={{ y: '0%' }} transition={{ duration: 1, delay: .09, ease: [.22, 1, .36, 1] }}>{t("on my")} <em>{t("walks.")}</em></m.span>
            </span>
          </h1>
          <div className="interest-hero-row">
            <p className="interest-hero-lede">{t("The photos I keep coming back to are often of places I pass every day. A familiar road looks different just before it rains.")}</p>
            <a className="hero-scroll" href="#photography">{t("See the photos")} <ArrowDown size={15} weight="bold" aria-hidden="true" /></a>
          </div>
        </div>
      </div>
    </div>
  </section>;
}

function ChapterRail({ active }: { active: number }) {
  const { t } = useLanguage();
  const items = [
    { id: 'photography', label: 'Photography' },
    { id: 'journey', label: 'Journey' },
    { id: 'next', label: 'Next chapter' },
  ];
  return <aside className="chapter-rail" aria-label={t("Chapters")}>
    {items.map((item, index) => <button
      key={item.id}
      type="button"
      className="chapter-rail-dot"
      data-active={index === active}
      aria-current={index === active ? 'true' : undefined}
      onClick={() => document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
    >
      <span className="chapter-rail-label">{t(item.label)}</span>
      <span className="chapter-rail-dot-mark" aria-hidden="true" />
    </button>)}
  </aside>;
}

function ChapterStrip({ id, onOpen }: { id: Photo['chapter']; onOpen: (index: number, trigger: HTMLButtonElement) => void }) {
  const { t } = useLanguage();
  const all = photos.filter(photo => photo.chapter === id);
  const picks = all.slice(0, 5);
  return <div className="chapter-strip">
    <ul role="list">
      {picks.map(photo => <li key={photo.name}>
        <button
          type="button"
          className="chapter-strip-card"
          onClick={event => onOpen(photos.indexOf(photo), event.currentTarget)}
          aria-label={t('View photo: ') + t(photo.caption)}
        >
          <img src={photoSmall(photo)} alt="" loading="lazy" decoding="async" />
        </button>
      </li>)}
      <li>
        <button
          type="button"
          className="chapter-strip-more"
          onClick={() => document.getElementById('archive')?.scrollIntoView({ block: 'start' })}
        >
          <strong>+{all.length - picks.length}</strong>
          <span>{t("in this collection")}</span>
        </button>
      </li>
    </ul>
  </div>;
}

function Archive({ onOpen }: { onOpen: (index: number, trigger: HTMLButtonElement) => void }) {
  const { t } = useLanguage();
  const [filter, setFilter] = useState<'all' | Photo['chapter']>('all');
  const section = useRef<HTMLElement>(null);
  const counts = chapters.map(chapter => ({ ...chapter, count: photos.filter(photo => photo.chapter === chapter.id).length }));
  const shown = filter === 'all' ? photos : photos.filter(photo => photo.chapter === filter);
  useArchiveMotion(section, filter);

  return <section ref={section} className="archive" id="archive" aria-labelledby="archive-title">
    <div className="shell">
      <div className="archive-head">
        <div>
          <p className="chapter-kicker">{t("My photo collection")}</p>
          <h2 className="display" id="archive-title">{photos.length} {t("photos.")}</h2>
        </div>
        <div className="archive-tools">
          <div className="filter-bar" role="group" aria-label={t("Filter photographs")}>
            <button type="button" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>{t("All")} <span>{photos.length}</span></button>
            {counts.map(chapter => <button key={chapter.id} type="button" aria-pressed={filter === chapter.id} onClick={() => setFilter(chapter.id)}>
              {t(chapter.label)} <span>{chapter.count}</span>
            </button>)}
          </div>
          <p className="archive-hint">{t("Select a photo to see it up close.")}</p>
        </div>
      </div>

      <ul className="archive-grid" key={filter}>
        {shown.map(photo => <li key={photo.name}>
          <button
            type="button"
            className="archive-card"
            onClick={event => onOpen(photos.indexOf(photo), event.currentTarget)}
            aria-label={t('View photo: ') + t(photo.caption)}
          >
            <img
              src={photoSmall(photo)}
              srcSet={photoSmall(photo) + ' 480w, ' + photoSrc(photo) + ' ' + photo.width + 'w'}
              sizes="(max-width: 640px) 48vw, (max-width: 1180px) 31vw, 24vw"
              alt={t(photo.alt)}
              width={photo.width}
              height={photo.height}
              loading="lazy"
              decoding="async"
            />
            <span className="archive-card-label">{t(photo.caption)}</span>
          </button>
        </li>)}
      </ul>
    </div>
  </section>;
}

export default function Playground() {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const lightboxImage = useRef<HTMLImageElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const [chapter, setChapter] = useState(0);
  const reduced = useReducedMotion();
  useInterestMotion(root, setChapter);
  const selected: Photo | undefined = active === null ? undefined : photos[active];
  const count = photos.length;

  function open(index: number, trigger: HTMLButtonElement) {
    const panel = dialog.current;
    if (!panel) return;
    const source = trigger.getBoundingClientRect();
    flushSync(() => setActive(index));
    panel.showModal();
    if (reduced) return;
    requestAnimationFrame(() => {
      const image = lightboxImage.current;
      if (!image) return;
      const target = image.getBoundingClientRect();
      image.animate([
        { transform: `translate(${source.left - target.left}px, ${source.top - target.top}px) scale(${source.width / target.width}, ${source.height / target.height})` },
        { transform: 'none' },
      ], { duration: 420, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    });
  }

  function move(delta: number) {
    setActive(index => index === null ? 0 : (index + delta + count) % count);
  }

  function keys(event: KeyboardEvent<HTMLDialogElement>) {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  }

  return <MotionShell><div ref={root} className="interest-page">
    <Hero />
    <ChapterRail active={chapter} />

    <section className="interest-chapter" id="photography" data-chapter="0" aria-labelledby="photography-title">
      <div className="shell">
        <p className="chapter-kicker">{t("01 · Photos")}</p>
        <h2 className="display chapter-title" id="photography-title">{t("Out for")}<br /><em>{t("a walk.")}</em></h2>
        <div className="chapter-lead">
          <div className="chapter-lead-copy">
            <p>{t("I often take my camera along without a plan. I’ll stop by a field after the rain and wait a bit to see where the light falls.")}</p>
            <ChapterStrip id="sky" onOpen={open} />
          </div>
          <figure>
            <button type="button" className="chapter-feature" onClick={event => open(photoIndex('ig-25'), event.currentTarget)} aria-label={t("View photo: Painted dusk")}>
              <img src={photoSrc(photos[photoIndex('ig-25')])} alt={t(photos[photoIndex('ig-25')].alt)} width={1200} height={901} loading="eager" decoding="async" />
            </button>
            <figcaption>{t("Painted dusk · photography")}</figcaption>
          </figure>
        </div>
        <div className="chapter-end" aria-hidden="true">
          <span className="chapter-end-line" />
          <span>{t("01 · Photography")}</span>
          <span className="chapter-end-line" />
          <span>01 / 03</span>
        </div>
      </div>
    </section>

    <Archive onOpen={open} />

    <section className="interest-chapter" id="journey" data-chapter="1" aria-labelledby="journey-title">
      <div className="shell">
        <p className="chapter-kicker">{t("02 · Work")}</p>
        <h2 className="display chapter-title" id="journey-title">{t("When I put")}<br />{t("the camera down.")}</h2>
        <p className="chapter-copy">{t("My first Android work involved checking in for a shift. Later I worked on payments and the software people use to run a shop.")}</p>
        <ol className="journey-track" role="list">
          {journey.map(item => <li key={item.year}>
            <span className="journey-year">{t(item.year)}</span>
            <h3>{t(item.title)}</h3>
            <p>{t(item.note)}</p>
          </li>)}
        </ol>
        <div className="chapter-end" aria-hidden="true">
          <span className="chapter-end-line" />
          <span>{t("02 · Journey")}</span>
          <span className="chapter-end-line" />
          <span>02 / 03</span>
        </div>
      </div>
    </section>

    <section className="interest-chapter interest-next" id="next" data-chapter="2" aria-labelledby="next-title">
      <div className="shell">
        <p className="chapter-kicker">{t("03 · Up next")}</p>
        <h2 className="display chapter-title" id="next-title">{t("Where")}<br /><em>{t("to next?")}</em></h2>
        <p className="chapter-copy">{t("I haven’t picked the next spot yet. I’ll keep taking my camera on walks and add my favorite shots here.")}</p>
        <div className="interest-close">
          <Action to="/work" direction="right">{t("See my projects")}</Action>
          <Action to="mailto:rikoarik04@gmail.com" variant="outline">{t("Say hello")}</Action>
        </div>
        <div className="chapter-end" aria-hidden="true">
          <span className="chapter-end-line" />
          <span>{t("03 · Next chapter")}</span>
          <span className="chapter-end-line" />
          <span>03 / 03</span>
        </div>
      </div>
    </section>

    <dialog ref={dialog} className="lightbox interest-lightbox" aria-label={t("Photography viewer")} onKeyDown={keys}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="lightbox-panel">
        <div className="lightbox-top">
          <p className="kicker">{selected ? t(selected.chapter.charAt(0).toUpperCase() + selected.chapter.slice(1)) : t('Photography')}</p>
          <button className="icon-button" onClick={() => dialog.current?.close()} aria-label={t("Close photo")} autoFocus><X size={25} /></button>
        </div>
        {selected && <figure className="interest-lightbox-figure">
          <img ref={lightboxImage} src={photoSrc(selected)} alt={t(selected.alt)} />
          <figcaption>
            <span>{t(selected.caption)}</span>
            <span>{t(selected.chapter)}</span>
          </figcaption>
        </figure>}
        <div className="lightbox-controls">
          <button className="icon-button" onClick={() => move(-1)} aria-label={t("Previous photo")}><ArrowLeft size={22} /></button>
          <p aria-live="polite">{active === null ? 1 : active + 1} {t("of")} {count}</p>
          <button className="icon-button" onClick={() => move(1)} aria-label={t("Next photo")}><ArrowRight size={22} /></button>
        </div>
      </div>
    </dialog>
  </div></MotionShell>;
}
