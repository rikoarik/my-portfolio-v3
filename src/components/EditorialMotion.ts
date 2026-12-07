import { useEffect, type RefObject } from 'react';

const motionQuery = '(prefers-reduced-motion: no-preference)';
const pointerQuery = `${motionQuery} and (min-width: 901px) and (hover: hover) and (pointer: fine)`;

export function useEditorialMotion(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    let disposed = false;
    let cleanup: (() => void) | undefined;

    async function setup() {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      if (disposed || !root) return;

      gsap.registerPlugin(ScrollTrigger);
      const media = gsap.matchMedia();
      cleanup = () => media.revert();

      media.add(motionQuery, () => {
        const hero = root.querySelector('[data-editorial-hero]');
        if (hero && hero.getBoundingClientRect().bottom > window.innerHeight * .4) {
          const intro = gsap.timeline({ defaults: { ease: 'power3.out' } });
          intro.from(hero.querySelectorAll('[data-intro-line]'), {
            yPercent: 105, duration: .72, stagger: .1,
          });
          intro.from(hero.querySelectorAll('[data-intro-copy]'), {
            y: 16, opacity: .5, duration: .45, stagger: .08,
          }, .22);
          intro.from(hero.querySelectorAll('[data-intro-media]'), {
            clipPath: 'inset(0 11% 0 0)', opacity: .58, duration: .78,
          }, .1);
        }

        for (const group of root.querySelectorAll('[data-editorial-section]')) {
          const items = Array.from(group.querySelectorAll('[data-section-copy]'));
          if (!items.length) continue;
          gsap.from(items, {
            y: 22, opacity: .65, duration: .56, stagger: .075, ease: 'power3.out',
            immediateRender: false,
            scrollTrigger: { trigger: group, start: 'top 88%', once: true },
          });
        }

        const resetRails: Array<() => void> = [];
        for (const rail of root.querySelectorAll<HTMLElement>('[data-editorial-rail]')) {
          const fill = rail.querySelector('[data-rail-fill]');
          const rows = Array.from(rail.querySelectorAll<HTMLElement>('[data-rail-item]'));
          if (!fill || !rows.length) continue;
          let active: HTMLElement | undefined;
          let starts: number[] = [];

          const mark = (progress: number) => {
            if (!starts.length) return;
            const next = starts.findIndex(start => start > progress);
            const index = next < 0 ? rows.length - 1 : Math.max(0, next - 1);
            const row = rows[index];
            if (row === active) return;
            active?.removeAttribute('data-current');
            row.setAttribute('data-current', '');
            active = row;
          };

          gsap.fromTo(fill, { scaleY: 0 }, {
            scaleY: 1, ease: 'none',
            scrollTrigger: {
              trigger: rail, start: 'top 78%', end: 'bottom 47%', scrub: .25,
              onRefresh: trigger => {
                const height = Math.max(1, rail.offsetHeight);
                starts = rows.map(row => row.offsetTop / height);
                mark(trigger.progress);
              },
              onUpdate: trigger => mark(trigger.progress),
            },
          });
          resetRails.push(() => active?.removeAttribute('data-current'));
        }

        for (const frame of root.querySelectorAll('[data-scroll-media]')) {
          const layer = frame.querySelector('[data-scroll-layer]');
          if (!layer) continue;
          gsap.fromTo(layer, { yPercent: -3 }, {
            yPercent: 3, ease: 'none',
            scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: .35 },
          });
        }

        const observer = new ResizeObserver(() => ScrollTrigger.refresh(true));
        observer.observe(root);
        return () => {
          observer.disconnect();
          resetRails.forEach(reset => reset());
        };
      }, root);

      media.add(pointerQuery, () => {
        const removeListeners: Array<() => void> = [];
        for (const frame of root.querySelectorAll<HTMLElement>('[data-pointer-media]')) {
          const artwork = frame.querySelector('[data-pointer-layer]');
          if (!artwork) continue;
          const x = gsap.quickTo(artwork, 'x', { duration: .42, ease: 'power3.out' });
          const y = gsap.quickTo(artwork, 'y', { duration: .42, ease: 'power3.out' });
          const move = (event: PointerEvent) => {
            if (event.pointerType !== 'mouse') return;
            const bounds = frame.getBoundingClientRect();
            x((event.clientX - bounds.left) / bounds.width * 24 - 12);
            y((event.clientY - bounds.top) / bounds.height * 16 - 8);
          };
          const reset = () => { x(0); y(0); };
          frame.addEventListener('pointermove', move);
          frame.addEventListener('pointerleave', reset);
          removeListeners.push(() => {
            frame.removeEventListener('pointermove', move);
            frame.removeEventListener('pointerleave', reset);
          });
        }
        return () => removeListeners.forEach(remove => remove());
      }, root);
    }

    void setup().catch(() => cleanup?.());
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [ref]);
}
