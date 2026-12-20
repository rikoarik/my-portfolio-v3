import { usePortfolio } from '../content/portfolio';
import { useLanguage } from '../content/language';
import { Fragment, useEffect, useRef, type CSSProperties } from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import { useHomeMotion } from '../components/HomeMotion';
import WorkShowcase from '../components/WorkShowcase';
import ToolboxMascot from '../components/ToolboxMascot';
import { Action, AssetImage, ProjectLink, useReducedMotion } from '../components/UI';
import { devices, projectPath } from '../content/projects';

const heroFrames = [
  { file: 'marble-and-sapling.webp', width: 720, height: 406 },
  { file: 'mountain-in-mist.webp', width: 720, height: 329 },
  { file: 'amber-knight.webp', width: 720, height: 328 },
  { file: 'glass-flame.webp', width: 576, height: 258 },
  { file: 'stone-maze.webp', width: 576, height: 259 },
  { file: 'monumental-arch.webp', width: 576, height: 258 },
  { file: 'breaking-wave.webp', width: 576, height: 258 },
  { file: 'cracked-hourglass.webp', width: 576, height: 258 },
  { file: 'rough-diamond.webp', width: 576, height: 258 },
];

const heroTransitions: Keyframe[][] = [
  [{ opacity: 1, clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, clipPath: 'inset(0)' }],
  [{ opacity: 1, clipPath: 'inset(0 0 0 100%)' }, { opacity: 1, clipPath: 'inset(0)' }],
  [{ opacity: 1, transform: 'translateY(100%)' }, { opacity: 1, transform: 'translateY(0)' }],
  [{ opacity: 1, clipPath: 'inset(49% 0)' }, { opacity: 1, clipPath: 'inset(0)' }],
  [{ opacity: 0, transform: 'scale(1.15)' }, { opacity: 1, transform: 'scale(1)' }],
];

function shuffled<T>(items: readonly T[]) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function HeroReel() {
  const { t } = useLanguage();
  const inset = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const target = inset.current;
    if (!target || reduced) return;
    const rootEl = target;

    let disposed = false;
    let visible = false;
    let images: HTMLImageElement[] = [];
    let animation: Animation | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let order: HTMLImageElement[] = [];
    let transitions = shuffled(heroTransitions);
    let current = target.querySelector('img');
    let position = 0;
    let introSynced = false;

    function advance() {
      timer = undefined;
      if (disposed || !visible || document.hidden) return;
      if (rootEl.closest('.home-content')?.hasAttribute('data-about-transition')) {
        timer = setTimeout(advance, 300);
        return;
      }
      if (!order.length) {
        order = shuffled(images.filter(image => image !== current));
        transitions = shuffled(heroTransitions);
      }
      const next = order.pop();
      if (!next) return;
      next.style.zIndex = '2';
      animation = next.animate(transitions[position++ % transitions.length], {
        duration: 340,
        easing: 'cubic-bezier(.23, 1, .32, 1)',
        fill: 'forwards',
      });
      animation.onfinish = () => {
        if (disposed) return;
        if (current) { current.style.opacity = '0'; current.style.zIndex = '0'; }
        next.style.opacity = '1';
        next.style.zIndex = '1';
        current = next;
        animation?.cancel();
        animation = undefined;
        timer = setTimeout(advance, 520);
      };
    }

    function start() {
      if (disposed || !visible || document.hidden || !images.length || animation || timer || document.getElementById('site-loader')) return;
      if (!introSynced) {
        introSynced = true;
        // The loader records the last frame it showed; continue from that exact
        // frame so the flight into the headline lands without a visible swap.
        const introFrame = document.documentElement.dataset.introFrame;
        if (introFrame) {
          delete document.documentElement.dataset.introFrame;
          const match = images.find(image => image.getAttribute('src') === introFrame);
          if (match && current !== match) {
            if (current) { current.style.opacity = '0'; current.style.zIndex = '0'; }
            match.style.opacity = '1';
            match.style.zIndex = '1';
            current = match;
          }
        }
      }
      timer = setTimeout(advance, 400);
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    observer.observe(target);
    document.addEventListener('visibilitychange', start);
    const loaderObserver = document.getElementById('site-loader') ? new MutationObserver(start) : undefined;
    loaderObserver?.observe(document.body, { childList: true });

    const candidates = Array.from(target.querySelectorAll('img'));
    void Promise.allSettled(candidates.map(image => image.decode())).then(results => {
      images = candidates.filter((_, index) => results[index].status === 'fulfilled');
      start();
    });

    return () => {
      disposed = true;
      observer.disconnect();
      loaderObserver?.disconnect();
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', start);
      animation?.cancel();
      candidates.forEach(image => { image.style.removeProperty('z-index'); image.style.removeProperty('opacity'); });
    };
  }, [reduced]);

  const frames = reduced ? heroFrames.slice(0, 1) : heroFrames;

  return <span ref={inset} className="hero-inset" title={t("Editorial illustrations")} aria-hidden="true">
    <span className="hero-inset-frame">
      {frames.map(({ file, width, height }) => {
        const base = '/images/profile/' + file.replace('.webp', '');
        return <img
          key={file}
          src={'/images/profile/' + file}
          srcSet={`${base}-180.webp 180w, ${base}-320.webp 320w, /images/profile/${file} ${width}w`}
          sizes="(max-width: 640px) 18vw, min(18vw, 280px)"
          alt=""
          width={width}
          height={height}
          fetchPriority="low"
          loading="lazy"
          decoding="async"
        />;
      })}
    </span>
  </span>;
}

const stack = [
  { name: 'Kotlin', icon: 'kotlin' },
  { name: 'Flutter', icon: 'flutter' },
  { name: 'Dart', icon: 'dart' },
  { name: 'React Native', icon: 'react' },
  { name: 'Expo', icon: 'expo' },
  { name: 'TypeScript', icon: 'typescript' },
  { name: 'Laravel', icon: 'laravel' },
  { name: 'MySQL', icon: 'mysql' },
  { name: 'Go', icon: 'go' },
];

function StackMarquee() {
  const { t } = useLanguage();
  const track = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const node = track.current;
    if (!node || reduced) return;
    let request = 0;
    let lastTime = 0;
    let previousScroll = window.scrollY;
    let direction = -1;
    let velocity = 0;
    let offset = 0;
    let width = 0;
    const firstGroup = node.firstElementChild as HTMLElement | null;
    const measure = () => {
      if (firstGroup) width = firstGroup.getBoundingClientRect().width;
    };
    const resizeObserver = firstGroup && 'ResizeObserver' in window
      ? new ResizeObserver(entries => {
          const entry = entries[0];
          width = entry?.borderBoxSize?.[0]?.inlineSize ?? entry?.contentRect.width ?? 0;
        })
      : undefined;
    if (firstGroup && resizeObserver) resizeObserver.observe(firstGroup);
    else measure();

    const scroll = () => {
      const delta = window.scrollY - previousScroll;
      previousScroll = window.scrollY;
      if (Math.abs(delta) > .5) { direction = delta > 0 ? 1 : -1; velocity = Math.min(Math.abs(delta) * 7, 350); }
    };
    const paint = (time: number) => {
      const elapsed = Math.min((time - (lastTime || time)) / 1000, .05);
      lastTime = time;
      velocity *= Math.exp(-elapsed * 4);
      if (width) {
        offset = ((offset + direction * (44 + velocity) * elapsed) % width + width) % width;
        node.style.transform = 'translate3d(' + (-width + offset) + 'px,0,0)';
      }
      request = requestAnimationFrame(paint);
    };
    window.addEventListener('scroll', scroll, { passive: true });
    request = requestAnimationFrame(paint);
    return () => {
      cancelAnimationFrame(request);
      resizeObserver?.disconnect();
      window.removeEventListener('scroll', scroll);
      node.style.removeProperty('transform');
    };
  }, [reduced]);
  return <div className="stack-strip" aria-label={t("Languages and frameworks")}>
    <div className="stack-strip-label">
      <ToolboxMascot />
      <p>{t("Tools")}<br />{t("I use")}</p>
    </div>
    <div className="stack-marquee">
    <div ref={track} className="stack-marquee-track">
      {[0, 1, 2].map(copy => <div className="stack-marquee-group" key={copy} aria-hidden={copy !== 0}>
        {stack.map(({ name, icon }) => <span className="stack-brand" key={name}>
          <img src={'/images/stack/' + icon + '.svg'} alt="" width={40} height={40} loading="lazy" decoding="async" />
          {name}
        </span>)}
      </div>)}
    </div>
    </div>
  </div>;
}

/**
 * Splits a headline line into individually masked words. Each word keeps its
 * own transform so the intro can stagger them, while the parent `.hero-line`
 * supplies the clipping mask. Spaces stay real text nodes so the accessible
 * name, copy/paste and text selection match the unsplit sentence.
 */
function HeroWords({ words, offset = 0 }: { words: string[]; offset?: number }) {
  return <>{words.map((word, index) => <Fragment key={word + index}>
    {index > 0 && ' '}
    <span className="hero-word">
      <span className="hero-word-inner" style={{ '--word': offset + index } as CSSProperties}>{word}</span>
    </span>
  </Fragment>)}</>;
}

export default function Home() {
  const { profile, experience, featured, currentProducts } = usePortfolio();
  const { t } = useLanguage();
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useHomeMotion(root, reduced);

  useEffect(() => {
    const content = root.current;
    if (!content || reduced) return;
    const desktopQuery = window.matchMedia('(min-width: 641px)');
    const section = content.querySelector<HTMLElement>('.home-about');
    const visual = content.querySelector<HTMLImageElement>('.about-transition-image');
    const inset = content.querySelector<HTMLElement>('.hero-inset');
    if (!section || !visual || !inset) return;
    let frame = 0;
    let active = false;
    let source: { top: number; left: number; width: number; height: number } | undefined;

    function paint() {
      frame = 0;
      const bounds = section!.getBoundingClientRect();
      const nav = document.querySelector('header')?.getBoundingClientRect().height ?? 72;
      const progress = Math.max(0, Math.min(1, (innerHeight * .85 - bounds.top) / (innerHeight * .85 - nav)));
      if (progress === 0) {
        source = undefined;
        delete content!.dataset.aboutTransition;
        visual!.style.opacity = '0';
        return;
      }
      content!.dataset.aboutTransition = '';
      if (!source) {
        const box = inset!.getBoundingClientRect();
        source = { top: box.top + scrollY, left: box.left, width: box.width, height: box.height };
        const images = [...inset!.querySelectorAll('img')];
        const last = images.find(image => image.style.zIndex === '1') ?? images[0];
        visual!.src = last.currentSrc || last.src;
      }
      const blend = progress * progress * (3 - 2 * progress);
      const mix = (from: number, to: number) => from + (to - from) * blend;
      // Bleed past the section edges so the blur never fades into the page background,
      // then clip back to the section so nothing spills onto the neighboring content.
      const bleed = blend * 48;
      Object.assign(visual!.style, {
        left: mix(source.left, -48) + 'px',
        top: mix(source.top - scrollY, bounds.top - 48) + 'px',
        width: mix(source.width, innerWidth + 96) + 'px',
        height: mix(source.height, bounds.height + 96) + 'px',
        opacity: bounds.bottom > 0 ? '1' : '0',
        clipPath: 'inset(' + bleed + 'px round ' + (1 - blend) * 7 + 'px)',
        filter: 'blur(' + blend * 12 + 'px) brightness(' + (1 - blend * .70) + ')',
      });
    }
    const queue = () => { if (!frame) frame = requestAnimationFrame(paint); };

    function attach() {
      if (active) return;
      active = true;
      window.addEventListener('scroll', queue, { passive: true });
      window.addEventListener('resize', queue);
      queue();
    }
    function detach() {
      if (!active) return;
      active = false;
      cancelAnimationFrame(frame);
      frame = 0;
      source = undefined;
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      delete content!.dataset.aboutTransition;
      visual!.removeAttribute('style');
    }
    const syncMode = () => { if (desktopQuery.matches) attach(); else detach(); };
    syncMode();
    desktopQuery.addEventListener('change', syncMode);
    return () => {
      desktopQuery.removeEventListener('change', syncMode);
      detach();
    };
  }, [reduced]);

  return <div ref={root} className="home-content">
    <img className="about-transition-image" src="/images/profile/marble-and-sapling.webp" alt="" aria-hidden="true" loading="lazy" decoding="async" />
    <div className="hero-stage">
      <section className="hero shell folio-chapter" aria-labelledby="home-title">
        <h1 className="display hero-title" id="home-title" tabIndex={-1}>
          <span className="hero-line"><HeroWords words={t('I build mobile').split(' ')} /></span>{' '}
          <span className="hero-line hero-line--media">
            <HeroWords words={[t('apps')]} offset={3} />{' '}
            <HeroReel />{' '}
            <HeroWords words={[t('for')]} offset={4} />
          </span>{' '}
          <span className="hero-line"><HeroWords words={t('everyday payments.').split(' ')} offset={5} /></span>
        </h1>
        <div className="hero-top">
          <p className="hero-byline">{profile.name}</p>
          <p>{t(profile.role)}</p>
          <p>{t(profile.location)}</p>
        </div>
        <p className="hero-lede">{t("I work mostly with Kotlin and Flutter. At Dexotic, I also build apps people use to clock in and run their shops.")}</p>
      </section>
      <StackMarquee />
    </div>

    <section className="home-about folio-chapter" aria-labelledby="home-about-title">
      <div className="shell home-about-inner">
      <div className="home-about-heading">
        <h2 className="display" id="home-about-title">{t("A bit")}<br />{' '}{t("about")} <em>{t("me.")}</em></h2>
        <figure className="home-about-figure">
          <AssetImage asset={devices} eager sizes="(max-width: 640px) 92vw, 34vw" />
        </figure>
        <Action to="/about">{t("Get to know me")}</Action>
      </div>
      <div className="home-about-copy">
        <p className="home-about-intro">{t("I started out building Android apps. Before long, I was just as curious about what happened on the server.")}</p>
        <p>{t("Take a QR payment. If your connection drops right after you tap Pay, how do you know whether the money went through?")}</p>
        <dl className="home-about-facts">
          <div>
            <dt>{t("Now")}</dt>
            <dd>{t("I work on fintech apps at PT Teknologi Kartu Indonesia and on attendance and retail software at Dexotic Factory.")}</dd>
          </div>
          <div>
            <dt>{t("Focus")}</dt>
            <dd>{t("Android and Flutter, plus the APIs and databases behind the apps.")}</dd>
          </div>
          <div>
            <dt>{t("Learning")}</dt>
            <dd>{t("Go, TypeScript, and ways to use AI in my day-to-day work.")}</dd>
          </div>
        </dl>
      </div>
      </div>
    </section>

    <section className="shell home-work folio-chapter" aria-labelledby="selected-work">
      <div className="section-heading">
        <h2 className="display" id="selected-work" tabIndex={-1}>{t("Selected")} <em>{t("work")}</em></h2>
        <Action to="/work">{t("See all projects")}</Action>
      </div>
      <WorkShowcase items={featured} />
    </section>

    <section className="shell home-experience home-ledger-section folio-chapter" id="experience" aria-labelledby="experience-title" tabIndex={-1}>
      <div className="home-ledger-heading" data-home-reveal>
        <h2 className="display" id="experience-title">{t("Experience")}</h2>
        <p className="experience-rail-copy">{t("Some of these projects were team efforts. Others I took on as a freelancer.")}</p>
        <Action to="/about" direction="diagonal">{t("More about my work")}</Action>
      </div>
      <ol className="experience-ledger" role="list">
        {experience.map(item => <li className="experience-row" key={item.organization} data-home-reveal>
          <div className="experience-org">
            <div className="experience-org-heading">
              <h3>{item.organization}</h3>
              {item.current ? <span className="experience-now">{t("Now")}</span> : null}
            </div>
            <p className="experience-detail">{t(item.description)}</p>
          </div>
          <div className="experience-meta">
            <p className="experience-role">{t(item.role)}</p>
            {item.period ? <p className="experience-period">{t(item.period)}</p> : null}
          </div>
        </li>)}
      </ol>
    </section>

    <section className="shell home-current home-ledger-section folio-chapter" id="dexotic-factory" aria-labelledby="home-current-title" tabIndex={-1}>
      <div className="home-ledger-heading" data-home-reveal>
        <p className="kicker">{t("At Dexotic Factory")}</p>
        <h2 className="display" id="home-current-title">{t("What I’m")}<br />{' '}{t("working on")} <em>{t("now.")}</em></h2>
        <Action to="/dexotic" direction="right">{t("More about Dexotic")}</Action>
      </div>
      <ol className="home-current-list" role="list">
        {currentProducts.map(product => <li key={product.slug} data-home-reveal>
          <ProjectLink to={projectPath(product)} className="home-current-item">
            {product.cover && <div className="home-current-visual" aria-hidden="true">
              <AssetImage asset={product.cover} sizes="(max-width: 640px) 80px, 132px" />
            </div>}
            <div className="home-current-copy">
              <h3 className="home-current-item-title">{product.title}</h3>
              <p className="home-current-item-summary">{t(product.summary)}</p>
              <p className="home-current-item-meta">{t(product.status)}</p>
            </div>
            <span className="home-current-arrow" aria-hidden="true"><ArrowRight size={19} weight="bold" /></span>
          </ProjectLink>
        </li>)}
      </ol>
    </section>

  </div>;
}
