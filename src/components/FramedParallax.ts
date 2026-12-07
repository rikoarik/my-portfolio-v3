import { useEffect } from 'react';
import { useReducedMotion } from './UI';

export function useFramedParallax(pathname: string) {
  const reduced = useReducedMotion();

  useEffect(() => {
    const main = document.querySelector('main');
    if (reduced || !main || !('IntersectionObserver' in window)) return;
    const frames = new Map<HTMLElement, number>();
    const visible = new Set<HTMLElement>();
    let frameRequest = 0;

    function paint() {
      frameRequest = 0;
      const viewportHeight = window.innerHeight;
      const samples = Array.from(visible, frame => {
        const bounds = frame.getBoundingClientRect();
        const progress = Math.max(0, Math.min(1, (viewportHeight - bounds.top) / (viewportHeight + bounds.height)));
        return { frame, offset: (1 - 2 * progress) * (frames.get(frame) ?? 0) };
      });
      for (const { frame, offset } of samples) frame.style.setProperty('--frame-shift', offset.toFixed(2) + '%');
    }

    function queue() {
      if (!frameRequest) frameRequest = requestAnimationFrame(paint);
    }

    const visibility = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const frame = entry.target as HTMLElement;
        if (entry.isIntersecting && frames.has(frame)) visible.add(frame);
        else visible.delete(frame);
      }
      queue();
    });

    function register() {
      const current = new Set(main!.querySelectorAll<HTMLElement>(
        ':is(.folio-chapter--project .project-art, .work-entry-media) .image-frame:not([data-framing="contain"])',
      ));
      for (const frame of frames.keys()) {
        if (current.has(frame)) continue;
        visibility.unobserve(frame);
        visible.delete(frame);
        delete frame.dataset.framedParallax;
        frame.style.removeProperty('--frame-shift');
        frames.delete(frame);
      }
      for (const frame of current) {
        if (frames.has(frame)) continue;
        const isWork = Boolean(frame.closest('.work-entry-media'));
        const magnitude = isWork ? 2.2 : 4;
        const travel = frame.closest('.frame-detail, .folio-chapter--reverse, .work-entry[data-spread="offset"], .hero-preview-images .image-frame:last-child') ? -magnitude : magnitude;
        frames.set(frame, travel);
        frame.dataset.framedParallax = '';
        visibility.observe(frame);
      }
    }

    register();
    const content = new MutationObserver(register);
    content.observe(main, { subtree: true, childList: true });
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue, { passive: true });

    return () => {
      visibility.disconnect();
      content.disconnect();
      cancelAnimationFrame(frameRequest);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      for (const frame of frames.keys()) {
        delete frame.dataset.framedParallax;
        frame.style.removeProperty('--frame-shift');
      }
    };
  }, [pathname, reduced]);
}
