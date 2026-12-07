import { useEffect, type RefObject } from 'react';
import { useReducedMotion } from './UI';

/**
 * GSAP + ScrollTrigger motion for the My Interest page.
 *
 * - the cover plate opens like a shutter, then the paper column settles
 * - scrolling pushes the plate and the copy apart at different speeds
 * - chapter titles reveal with a clip mask
 * - chapter copy and the feature frame rise into place
 * - the archive opens frame by frame, scrubbed to the scroll
 * - ScrollTrigger also drives the chapter rail
 *
 * Loaded lazily and skipped entirely for reduced motion.
 */
export function useInterestMotion(root: RefObject<HTMLElement | null>, onChapter: (index: number) => void) {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || !root.current) return;
    let cancelled = false;
    let context: { revert: () => void } | undefined;

    void (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      if (cancelled || !root.current) return;
      gsap.registerPlugin(ScrollTrigger);

      context = gsap.context(() => {
        // Intro: the cover copy settles over the photo band.
        gsap.from('.interest-hero-top, .interest-hero-lede, .hero-scroll', {
          autoAlpha: 0,
          y: 14,
          duration: .8,
          stagger: .07,
          delay: .3,
          ease: 'power2.out',
        });

        // Chapter titles reveal through a mask.
        gsap.utils.toArray<HTMLElement>('.chapter-title').forEach(title => {
          gsap.from(title, {
            clipPath: 'inset(0 0 100% 0)',
            y: 26,
            duration: 1,
            ease: 'expo.out',
            scrollTrigger: { trigger: title, start: 'top 88%' },
          });
        });

        // Copy and feature frames.
        gsap.utils.toArray<HTMLElement>('.chapter-lead > p, .chapter-copy, .chapter-lead figure').forEach(node => {
          gsap.from(node, {
            autoAlpha: 0,
            y: 28,
            duration: .8,
            ease: 'power3.out',
            scrollTrigger: { trigger: node, start: 'top 90%' },
          });
        });
        gsap.utils.toArray<HTMLElement>('.chapter-feature img').forEach(image => {
          gsap.from(image, {
            scale: 1.12,
            clipPath: 'inset(0 0 100% 0)',
            duration: 1.2,
            ease: 'expo.out',
            scrollTrigger: { trigger: image, start: 'top 92%' },
          });
        });

        // Chapter rail follows the section in view.
        ['photography', 'journey', 'next'].forEach((id, index) => {
          const section = document.getElementById(id);
          if (!section) return;
          ScrollTrigger.create({
            trigger: section,
            start: 'top 55%',
            end: 'bottom 45%',
            onToggle: self => { if (self.isActive) onChapter(index); },
          });
        });

        // The rail belongs to the chapters, not the cover.
        const rail = root.current?.querySelector<HTMLElement>('.chapter-rail');
        const firstChapter = document.getElementById('photography');
        if (rail && firstChapter) {
          ScrollTrigger.create({
            trigger: firstChapter,
            start: 'top 70%',
            onEnter: () => rail.setAttribute('data-visible', 'true'),
            onLeaveBack: () => rail.removeAttribute('data-visible'),
          });
        }
      }, root.current);

      ScrollTrigger.refresh();
    })();

    return () => {
      cancelled = true;
      context?.revert();
    };
  }, [reduced, root, onChapter]);
}


/**
 * Archive wall motion, re-armed whenever the filter changes.
 *
 * Each print opens from its bottom edge at its own scroll speed, so the wall
 * develops with the reader instead of playing a one-shot entrance. The layout
 * itself never crops: every frame keeps its native ratio.
 */
export function useArchiveMotion(root: RefObject<HTMLElement | null>, filter: string) {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || !root.current) return;
    let cancelled = false;
    let context: { revert: () => void } | undefined;

    void (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      if (cancelled || !root.current) return;
      gsap.registerPlugin(ScrollTrigger);

      const grid = root.current.querySelector<HTMLElement>('.archive-grid');
      if (!grid) return;

      context = gsap.context(() => {
        const items = gsap.utils.toArray<HTMLElement>('.archive-grid li');
        const columns = [...new Set(items.map(item => item.offsetLeft))].sort((a, b) => a - b);

        items.forEach(item => {
          const column = Math.max(0, columns.indexOf(item.offsetLeft));
          gsap.fromTo(item,
            { clipPath: 'inset(0 0 100% 0)', y: 34 + (column % 2) * 10 },
            {
              clipPath: 'inset(0 0 0% 0)',
              y: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: item,
                start: 'top 97%',
                end: 'top 68%',
                scrub: .6,
              },
            },
          );
        });
      }, grid);

      ScrollTrigger.refresh();
    })();

    return () => {
      cancelled = true;
      context?.revert();
    };
  }, [reduced, root, filter]);
}
