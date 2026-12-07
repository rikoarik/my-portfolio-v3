import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

const REVEAL_QUERY = '(min-width: 771px) and (prefers-reduced-motion: no-preference)';

type FooterRevealState = {
  /** The footer is pinned behind the page and must be reached before it is uncovered. */
  pinned: boolean;
  /** The reveal is within reach of the viewport, so heavy footer content can load. */
  approaching: boolean;
};

const FooterRevealContext = createContext<FooterRevealState | null>(null);

/** Lets the footer know how it is being revealed, so it only loads when it can be seen. */
export function useFooterRevealState() {
  return useContext(FooterRevealContext);
}

/**
 * Curtain footer reveal.
 *
 * The footer is pinned to the bottom of the viewport behind the page. Its height is
 * reserved in normal flow, so the last stretch of scrolling lifts the page away and
 * uncovers the footer. Narrow screens and reduced motion keep the footer in normal
 * flow, and so does any footer taller than the viewport (it could not be fully seen).
 */
export default function FooterReveal({ children }: { children: ReactNode }) {
  const slot = useRef<HTMLDivElement>(null);
  const space = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [uncovered, setUncovered] = useState(false);
  const [approaching, setApproaching] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(REVEAL_QUERY);
    const update = () => setEnabled(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const node = slot.current;
    const root = document.documentElement;
    const detach = () => {
      root.classList.remove('footer-reveal');
      root.style.removeProperty('--footer-reveal-height');
      setPinned(false);
    };
    if (!node || !enabled) {
      detach();
      return;
    }
    const sync = () => {
      const height = Math.ceil(node.getBoundingClientRect().height);
      if (height > window.innerHeight + 1) {
        detach();
        return;
      }
      // The footer is fixed, so its own height does not move the document until the
      // reserved space is resized. If the reader is already at the end when the
      // taller live footer arrives, keep them at the end instead of stranding them
      // mid-reveal.
      const atEnd = Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 2;
      root.style.setProperty('--footer-reveal-height', height + 'px');
      root.classList.add('footer-reveal');
      setPinned(true);
      if (atEnd) window.scrollTo(0, document.documentElement.scrollHeight);
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    return () => {
      observer.disconnect();
      detach();
    };
  }, [enabled]);

  useEffect(() => {
    const node = space.current;
    const root = document.documentElement;
    if (!node || !pinned) {
      setUncovered(false);
      delete root.dataset.footerReveal;
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      // Keep the footer out of the tab order until it is actually uncovered,
      // not merely while the page is still sliding over the top of it.
      setUncovered(entry.intersectionRatio > 0.99);
      if (entry.isIntersecting) root.dataset.footerReveal = 'true';
      else delete root.dataset.footerReveal;
    }, { threshold: [0, 0.99, 1] });
    observer.observe(node);
    return () => {
      observer.disconnect();
      delete root.dataset.footerReveal;
    };
  }, [pinned]);

  useEffect(() => {
    const node = space.current;
    if (!node || !pinned) {
      setApproaching(false);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setApproaching(true);
    }, { rootMargin: '900px 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, [pinned]);

  return <FooterRevealContext.Provider value={{ pinned, approaching }}>
    <div ref={space} className="footer-reveal-space" aria-hidden="true" />
    <div ref={slot} className="footer-reveal-slot" inert={pinned && !uncovered ? true : undefined}>{children}</div>
  </FooterRevealContext.Provider>;
}
