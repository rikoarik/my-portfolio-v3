import { useLanguage } from '../content/language';
import { ArrowDown, ArrowRight, ArrowUpRight } from '@phosphor-icons/react';
import { addTransitionType, startTransition, useSyncExternalStore, type ComponentProps, type CSSProperties, type FocusEvent, type KeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent, type ReactNode, type AriaAttributes } from 'react';
import { Link, useNavigate } from 'react-router';
import { assetSrcSet, type Asset } from '../content/projects';

export const ease = [0.22, 1, 0.36, 1] as const;
const motionQuery = '(prefers-reduced-motion: reduce)';
function watchMotion(callback: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener('change', callback);
  return () => query.removeEventListener('change', callback);
}

export function useReducedMotion() {
  return useSyncExternalStore(watchMotion, () => window.matchMedia(motionQuery).matches, () => false);
}

function watchFinePointer(callback: () => void) {
  const query = window.matchMedia('(hover: hover) and (pointer: fine)');
  query.addEventListener('change', callback);
  return () => query.removeEventListener('change', callback);
}

export function useFinePointer() {
  return useSyncExternalStore(watchFinePointer, () => window.matchMedia('(hover: hover) and (pointer: fine)').matches, () => false);
}

export function ProjectLink({ to, children, ...props }: Pick<ComponentProps<typeof Link>, 'className' | 'children' | 'aria-labelledby' | 'onPointerMove' | 'onPointerLeave'> & { to: string; 'data-magnetic'?: string } & AriaAttributes & { onFocus?: (event: FocusEvent<HTMLAnchorElement>) => void; onMouseEnter?: (event: ReactMouseEvent<HTMLAnchorElement>) => void; onKeyDown?: (event: KeyboardEvent<HTMLAnchorElement>) => void }) {
  const navigate = useNavigate();

  function open(event: ReactMouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!document.startViewTransition || window.matchMedia(motionQuery).matches) return;

    event.preventDefault();
    startTransition(() => {
      addTransitionType('case-' + to.slice('/work/'.length));
      void navigate(to);
    });
  }

  return <Link to={to} {...props} onClick={open}>{children}</Link>;
}

export function Action({ to, children, variant = 'plain', direction = 'diagonal', magnetic = false }: {
  to: string;
  children: ReactNode;
  variant?: 'plain' | 'solid' | 'outline';
  direction?: 'diagonal' | 'right' | 'down';
  magnetic?: boolean;
}) {
  const Icon = { diagonal: ArrowUpRight, right: ArrowRight, down: ArrowDown }[direction];
  const icon = <Icon size={18} aria-hidden="true" />;
  const content = <>{children}<span className="action-icon">{icon}</span></>;
  const className = 'action action--' + variant + ' action--' + direction;
  function pull(event: PointerEvent<HTMLAnchorElement>) {
    if (event.pointerType !== 'mouse' || window.matchMedia(motionQuery).matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    event.currentTarget.style.setProperty('--pull-x', `${x * 12}px`);
    event.currentTarget.style.setProperty('--pull-y', `${y * 8}px`);
  }
  const pointer = magnetic ? {
    onPointerMove: pull,
    onPointerLeave: (event: PointerEvent<HTMLAnchorElement>) => {
      event.currentTarget.style.removeProperty('--pull-x');
      event.currentTarget.style.removeProperty('--pull-y');
    },
  } : {};
  if (to.startsWith('/work/')) return <ProjectLink className={className} to={to} data-magnetic="" {...pointer}>{content}</ProjectLink>;
  return to.startsWith('/')
    ? <Link className={className} to={to} data-magnetic="" {...pointer}>{content}</Link>
    : <a className={className} href={to} data-magnetic="" {...pointer}>{content}</a>;
}

export function PageIntro({ label, children, description }: { label?: string; children: ReactNode; description: string }) {
  return <div className="page-intro">
    {label && <p className="kicker">{label}</p>}
    <h1 className="display" tabIndex={-1}>{children}</h1>
    <p className="intro-text">{description}</p>
  </div>;
}

export function SectionHeading({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return <div className="section-heading">
    <h2 className="display">{children}</h2>
    {aside}
  </div>;
}

export function AssetImage({ asset, eager = false, sizes = '(max-width: 700px) 92vw, 720px' }: {
  asset: Asset; eager?: boolean; sizes?: string;
}) {
  const { t } = useLanguage();
  const srcSet = assetSrcSet(asset);
  return <div className="image-frame" data-framing={asset.framing} data-orientation={asset.height > asset.width ? 'portrait' : undefined} style={{ '--asset-ratio': asset.width + '/' + asset.height } as CSSProperties}>
    <span className="image-fallback" aria-hidden="true">{t("Image unavailable")}</span>
    <img
      src={asset.src}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={t(asset.alt)}
      width={asset.width}
      height={asset.height}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      decoding={eager ? 'sync' : 'async'}
      onError={(event) => { event.currentTarget.dataset.failed = 'true'; }}
      className="asset-image"
    />
  </div>;
}

