import type { Profile } from '../content/profile';
import { usePortfolio } from '../content/portfolio';
import { useLanguage } from '../content/language';
import PortfolioChat, { LanguageToggle } from './PortfolioChat';
import { ArrowRight, ArrowUpRight } from '@phosphor-icons/react';
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigationType } from 'react-router';
import { IrisTransitionProvider, useIrisNavigate } from './IrisTransition';
import ArikSprout from './ArikSprout';
import FooterReveal, { useFooterRevealState } from './FooterReveal';
import { useFramedParallax } from './FramedParallax';
import StaggeredMenu from './StaggeredMenu';
import { useFinePointer } from './UI';
import type { Critter } from './ui/fuzzy-critter-footer';

const FuzzyCritterFooter = lazy(() => import('./ui/fuzzy-critter-footer'));
const LazyMagneticCursor = lazy(() =>
  import('@/components/ui/magnetic-cursor').then(mod => ({ default: mod.MagneticCursor })),
);

const subscribeNoop = () => () => {};
const isNonTouch = () => !('ontouchstart' in window || navigator.maxTouchPoints > 0);
const isNonTouchServer = () => false;

function DesktopMagneticCursor({ refreshKey }: { refreshKey: string }) {
  const finePointer = useFinePointer();
  const nonTouch = useSyncExternalStore(subscribeNoop, isNonTouch, isNonTouchServer);
  if (!finePointer || !nonTouch) return null;
  return <Suspense fallback={null}>
    <LazyMagneticCursor refreshKey={refreshKey} cursorSize={24} magneticFactor={0.2} blendMode="exclusion">
      {null}
    </LazyMagneticCursor>
  </Suspense>;
}

const navLinks = [
  { to: '/work', label: 'Work' },
  { to: '/services', label: 'Services' },
  { to: '/about', label: 'About' },
  { to: '/interest', label: 'Outside work' },
];

function useSiteLinkHandoff() {
  const iris = useIrisNavigate();
  const { pathname } = useLocation();

  return function handoff(event: MouseEvent<HTMLElement>) {
    if (!iris || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!(anchor instanceof HTMLAnchorElement) || anchor.target || anchor.hasAttribute('download')) return;
    const href = anchor.getAttribute('href');
    if (!href?.startsWith('/') || href.split(/[?#]/)[0] === pathname) return;
    event.preventDefault();
    const bounds = anchor.getBoundingClientRect();
    const point = event.detail === 0
      ? { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 }
      : { x: event.clientX, y: event.clientY };
    void iris(href, point);
  };
}

const mobileMenuItems = [
  ...navLinks.map(link => ({ label: link.label, ariaLabel: link.label, link: link.to })),
  { label: 'Get in touch', ariaLabel: 'Get in touch', link: '/contact' },
];

const mobileSocialItems = (profile: Profile) => [
  { label: 'GitHub', link: profile.github },
  { label: 'LinkedIn', link: profile.linkedin },
  { label: 'Instagram', link: profile.instagram },
];

function Header() {
  const { profile } = usePortfolio();
  const { t } = useLanguage();
  const contactLabel = t('Get in touch');
  const handoff = useSiteLinkHandoff();

  return <header className="site-header" onClickCapture={handoff}>
    <div className="shell header-inner">
      <Link to="/" className="wordmark" aria-label={t("Arik Riko Prasetya, home")} data-magnetic="">
        <ArikSprout />arik<span>.</span>
      </Link>
      <nav className="header-nav header-nav--desktop" aria-label={t("Primary")}>
        {navLinks.map(link => <NavLink key={link.to} to={link.to} data-magnetic="">
          <span className="header-nav-label"><span>{t(link.label)}</span></span>
        </NavLink>)}
        <LanguageToggle />
        <NavLink className="header-contact" to="/contact" data-magnetic="">
          <span className="header-contact-dot" aria-hidden="true" />
          <span className="header-contact-label">{contactLabel}</span>
          <span className="header-contact-reveal" aria-hidden="true" data-label={contactLabel}><ArrowRight size={16} weight="bold" /></span>
        </NavLink>
      </nav>
      <div className="header-mobile-menu">
        <StaggeredMenu
          position="right"
          isFixed
          className="site-mobile-menu"
          items={mobileMenuItems.map(item => ({ ...item, label: t(item.label), ariaLabel: t(item.ariaLabel) }))}
          socialItems={mobileSocialItems(profile)}
          displaySocials
          displayItemNumbering
          colors={['#dce9a3', '#ced0c2', '#3d533d']}
          menuButtonColor="#242920"
          openMenuButtonColor="#242920"
          accentColor="#3d533d"
          changeMenuColorOnOpen={false}
          headerLeft={<><Link to="/" className="wordmark mobile-wordmark" aria-label={t("Arik Riko Prasetya, home")}>
            <ArikSprout />arik<span>.</span>
          </Link><LanguageToggle /></>}
        />
      </div>
    </div>
  </header>;
}

const footerColumns = (profile: Profile) => [
  {
    title: 'Explore',
    links: [
      { label: 'Work', href: '/work' },
      { label: 'About', href: '/about' },
      { label: 'Outside work', href: '/interest' },
    ],
  },
  {
    title: 'Elsewhere',
    links: [
      { label: 'GitHub', href: profile.github },
      { label: 'LinkedIn', href: profile.linkedin },
      { label: 'Instagram', href: profile.instagram },
    ],
  },
  {
    title: 'Contact',
    links: [
      { label: 'Contact', href: '/contact' },
      { label: 'Email', href: 'mailto:' + profile.email },
      { label: 'Discuss a project', href: 'mailto:' + profile.email + '?subject=Project%20enquiry' },
    ],
  },
];

const footerCritters: Critter[] = [
  { shape: 'cloud', colors: ['#b9cf6a', '#f2f6d3'], eyes: 'dashes', size: 1.08 },
  { shape: 'flower', colors: ['#d6c49a', '#f6efdd'], eyes: 'short', size: 0.86 },
  { shape: 'cube', colors: ['#6f8d6a', '#d3ded0'], eyes: 'pills', size: 1.22 },
  { shape: 'triangle', colors: ['#b37c45', '#ecd4b1'], eyes: 'short', size: 1.05 },
  { shape: 'bean', colors: ['#5e7d54', '#dce9a3'], eyes: 'big', size: 0.96 },
  { shape: 'puff', colors: ['#a3a28c', '#e8eadc'], eyes: 'pills', size: 0.95 },
];

function StaticFooter() {
  const { profile } = usePortfolio();
  const { t } = useLanguage();
  return <footer className="site-footer portfolio-footer" aria-label={t("Footer")}>
    <div className="shell footer-inner">
      <div className="footer-static-copy">
        <a className="footer-static-contact" href={'mailto:' + profile.email}>{t("Let’s talk")} <ArrowUpRight size={24} aria-hidden="true" /></a>
        <p>{t(profile.role)}</p>
      </div>
      {footerColumns(profile).map(column => <nav key={column.title} aria-label={t(column.title)} className="footer-links">
        <p>{t(column.title)}</p>
        {column.links.map(({ label, href }) => href.startsWith('/') ? <Link key={href} to={href}>{t(label)}</Link> : <a key={href} href={href}>{t(label)}</a>)}
      </nav>)}
      <Link to="/" className="footer-signature" aria-label={profile.name + ', home'}>{profile.name}</Link>
    </div>
  </footer>;
}

function Footer() {
  const { profile } = usePortfolio();
  const { t } = useLanguage();
  const handoff = useSiteLinkHandoff();
  const reveal = useFooterRevealState();
  const pinned = reveal?.pinned ?? false;
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const revealed = near || Boolean(reveal?.approaching);

  useEffect(() => {
    const node = ref.current;
    if (!node || revealed || pinned) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setNear(true);
      observer.disconnect();
    }, { rootMargin: '600px 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, [revealed, pinned]);

  return <div ref={ref} className="portfolio-footer-slot">
    {revealed
      ? <Suspense fallback={<StaticFooter />}>
          <div onClickCapture={handoff}>
            <FuzzyCritterFooter
              className="portfolio-footer"
              wordmark="arik."
              name={profile.name}
              tagline={t(profile.role)}
              columns={footerColumns(profile).map(column => ({ title: t(column.title), links: column.links.map(link => ({ ...link, label: t(link.label) })) }))}
              legal={[]}
              copyright={'© ' + new Date().getFullYear() + ' ' + profile.name}
              critters={footerCritters}
              sound={false}
              dropLabel={t("Drop them again")}
            />
          </div>
        </Suspense>
      : <StaticFooter />}
  </div>;
}

function RouteFocus() {
  const location = useLocation();
  const navigation = useNavigationType();
  const positions = useRef(new Map<string, number>());
  const previous = useRef<typeof location>(null);

  useLayoutEffect(() => {
    window.history.scrollRestoration = 'manual';
    return () => { window.history.scrollRestoration = 'auto'; };
  }, []);

  useLayoutEffect(() => {
    const last = previous.current;
    previous.current = location;
    let observer: MutationObserver | undefined;
    if (last?.key !== location.key && last) {
      if (last.pathname !== location.pathname) {
        const focusHeading = () => {
          const heading = document.querySelector<HTMLElement>('main h1');
          if (!heading) return false;
          heading.focus({ preventScroll: true });
          return true;
        };
        if (!focusHeading()) {
          const main = document.getElementById('main');
          if (main) {
            observer = new MutationObserver(() => {
              if (focusHeading()) observer?.disconnect();
            });
            observer.observe(main, { childList: true, subtree: true });
          }
        }
      }
      if (!location.hash && (navigation === 'POP' || last.pathname !== location.pathname)) {
        window.scrollTo(0, navigation === 'POP' ? (positions.current.get(location.key) ?? 0) : 0);
      }
    }
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      target?.focus({ preventScroll: true });
      target?.scrollIntoView();
    }
    return () => observer?.disconnect();
  }, [location, navigation]);

  useEffect(() => {
    const save = () => { positions.current.set(location.key, window.scrollY); };
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, [location.key]);
  return null;
}

export default function Layout() {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  useFramedParallax(pathname);
  return <IrisTransitionProvider>
    <DesktopMagneticCursor refreshKey={pathname} />
    <a className="skip-link" href="#main">{t("Skip to content")}</a>
    <Header />
    <main id="main" tabIndex={-1} key={pathname}>
      <Suspense fallback={null}>
        <Outlet />
      </Suspense>
    </main>
    <FooterReveal><Footer /></FooterReveal>
    <PortfolioChat />
    <RouteFocus />
  </IrisTransitionProvider>;
}
