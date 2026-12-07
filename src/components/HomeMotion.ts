import { useEffect, type RefObject } from 'react';

export function useHomeMotion(root: RefObject<HTMLElement | null>, reduced: boolean) {
  useEffect(() => {
    const main = root.current;
    if (!main || reduced || !window.IntersectionObserver || !Element.prototype.animate) return;

    const animations = new Map<Element, Animation>();
    const observer = new IntersectionObserver(entries => {
      let order = 0;

      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (target.contains(document.activeElement)) continue;

        const delay = Math.min(order, 4) * 45;
        order += 1;
        const animation = target.animate([
          { opacity: .72, translate: '0 10px' },
          { opacity: 1, translate: 'none' },
        ], {
          duration: 380,
          delay,
          easing: 'cubic-bezier(.22, 1, .36, 1)',
          fill: 'backwards',
        });
        animations.set(target, animation);
        animation.onfinish = () => animations.delete(target);
      }
    }, { rootMargin: '0px 0px -24px', threshold: .12 });

    const reveals = main.querySelectorAll('[data-home-reveal]');
    reveals.forEach(element => observer.observe(element));

    function showFocusedContent(event: FocusEvent) {
      const reveal = (event.target as Element).closest('[data-home-reveal]');
      if (!reveal) return;
      observer.unobserve(reveal);
      animations.get(reveal)?.cancel();
      animations.delete(reveal);
    }

    main.addEventListener('focusin', showFocusedContent);
    return () => {
      observer.disconnect();
      main.removeEventListener('focusin', showFocusedContent);
      animations.forEach(animation => animation.cancel());
    };
  }, [root, reduced]);

  useEffect(() => {
    const main = root.current;
    if (!main) return;

    const desktop = window.matchMedia(
      '(min-width: 900px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
    );
    let disposed = false;
    let cleanup: (() => void) | undefined;

    async function setup() {
      cleanup?.();
      cleanup = undefined;
      if (!desktop.matches || !main) return;

      const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
        import('lenis'),
      ]);
      if (disposed || !main) return;

      gsap.registerPlugin(ScrollTrigger);

      let useLenis = true;
      try {
        useLenis = window.sessionStorage.getItem('portfolio-native-scroll') !== 'true';
      } catch {
        // Restricted browser storage still permits the default desktop scroll behavior.
      }
      const lenis = useLenis ? new Lenis({ autoRaf: false, lerp: 0.16, syncTouch: false }) : undefined;
      const tick = (seconds: number) => lenis?.raf(seconds * 1000);
      lenis?.on('scroll', ScrollTrigger.update);
      if (lenis) gsap.ticker.add(tick);
      ScrollTrigger.refresh();

      cleanup = () => {
        if (lenis) gsap.ticker.remove(tick);
        lenis?.destroy();
      };
    }

    void setup();
    const refresh = () => { void setup(); };
    desktop.addEventListener('change', refresh);

    return () => {
      disposed = true;
      desktop.removeEventListener('change', refresh);
      cleanup?.();
    };
  }, [root]);
}
