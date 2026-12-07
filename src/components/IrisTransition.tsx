import { createContext, useCallback, useContext, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useReducedMotion } from './UI';

export type IrisPoint = { x: number; y: number };
type IrisNavigate = (to: string, point?: IrisPoint) => void;

const IrisContext = createContext<IrisNavigate | null>(null);

const COVER = { duration: 460, easing: 'cubic-bezier(0.76, 0, 0.24, 1)' };
const REVEAL = { duration: 560, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };

const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
const nextPaint = () => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
const pathOf = (to: string) => to.split(/[?#]/)[0] || '/';

async function play(node: HTMLElement, from: string, to: string, timing: { duration: number; easing: string }) {
  if (!node.animate) { node.style.clipPath = to; return; }
  try {
    const animation = node.animate([{ clipPath: from }, { clipPath: to }], { ...timing, fill: 'forwards' });
    await animation.finished;
    node.style.clipPath = to;
    animation.cancel();
  } catch {
    // An interrupted animation should never trap the page behind the curtain.
  }
}

export function useIrisNavigate() {
  return useContext(IrisContext);
}

export function IrisTransitionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const reduced = useReducedMotion();
  const layer = useRef<HTMLDivElement>(null);
  const running = useRef(false);
  const pathRef = useRef(pathname);

  useLayoutEffect(() => { pathRef.current = pathname; }, [pathname]);

  const open = useCallback(async (to: string, point?: IrisPoint) => {
    if (pathOf(to) === pathRef.current) return;
    const node = layer.current;
    if (!node || reduced) { navigate(to); return; }
    if (running.current) return;
    running.current = true;

    // Cover the viewport from the click, swap the route while hidden, then reveal it.
    const width = window.innerWidth;
    const height = window.innerHeight;
    const x = Math.round(Math.min(Math.max(point?.x ?? width / 2, 0), width));
    const y = Math.round(Math.min(Math.max(point?.y ?? height / 2, 0), height));
    const radius = Math.ceil(Math.hypot(Math.max(x, width - x), Math.max(y, height - y))) + 2;
    const closed = `circle(0px at ${x}px ${y}px)`;
    const covered = `circle(${radius}px at ${x}px ${y}px)`;

    node.style.setProperty('--iris-x', `${x}px`);
    node.style.setProperty('--iris-y', `${y}px`);
    node.style.clipPath = closed;
    node.dataset.active = 'true';
    node.dataset.phase = 'cover';

    try {
      await play(node, closed, covered, COVER);
      navigate(to);

      const deadline = performance.now() + 1600;
      while ((pathRef.current !== pathOf(to) || !document.querySelector('main h1')) && performance.now() < deadline) await frame();
      await nextPaint();

      node.dataset.phase = 'reveal';
      await play(node, covered, closed, REVEAL);
    } finally {
      node.style.clipPath = 'circle(0px at 50% 50%)';
      node.dataset.phase = 'idle';
      node.dataset.active = 'false';
      running.current = false;
    }
  }, [navigate, reduced]);

  return <IrisContext.Provider value={open}>
    {children}
    <div ref={layer} className="iris-curtain" data-active="false" data-phase="idle" aria-hidden="true" />
  </IrisContext.Provider>;
}
