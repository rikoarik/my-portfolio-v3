import { usePortfolio } from './content/portfolio';
import { LanguageProvider, useLanguage } from './content/language';
import { Suspense, type ComponentType } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import Layout from './components/Layout';
import { getMetadata } from './content/routes';

export type AppPages = {
  Home: ComponentType;
  Work: ComponentType;
  CaseStudy: ComponentType;
  About: ComponentType;
  Services: ComponentType;
  Dexotic: ComponentType;
  Contact: ComponentType;
  NotFound: ComponentType;
  Playground: ComponentType;
  Admin: ComponentType;
};

function AdminLoading() {
  return <div className="admin-loading">Loading the content manager…</div>;
}

/** Keeps the old /playground URL working without tripping StaticRouter during prerender. */
function LegacyInterest() {
  return typeof window === 'undefined' ? null : <Navigate to="/interest" replace />;
}

function Metadata({ origin }: { origin?: string }) {
  const { pathname } = useLocation();
  const { t } = useLanguage();
  const meta = getMetadata(usePortfolio(), pathname, origin);
  const title = meta.title.split(' — ').map(t).join(' — ');
  return <>
    <title>{title}</title>
    <meta name="description" content={t(meta.description)} />
    {meta.canonical && <link rel="canonical" href={meta.canonical} />}
    <meta property="og:title" content={title} />
    <meta property="og:description" content={t(meta.description)} />
    <meta property="og:type" content={meta.type} />
    <meta property="og:site_name" content={meta.siteName} />
    {meta.canonical && <meta property="og:url" content={meta.canonical} />}
    <meta property="og:image" content={meta.image} />
    <meta property="og:image:alt" content={t(meta.imageAlt)} />
    <meta property="og:image:width" content={String(meta.imageWidth)} />
    <meta property="og:image:height" content={String(meta.imageHeight)} />
    <meta name="twitter:card" content={meta.imageHeight > meta.imageWidth ? 'summary' : 'summary_large_image'} />
    <meta name="robots" content={!origin || meta.noIndex ? 'noindex' : 'max-image-preview:large'} />
    {meta.structuredData && <script type="application/ld+json">{JSON.stringify(meta.structuredData).replace(/</g, '\\u003c')}</script>}
  </>;
}

export default function App({ origin, pages }: { origin?: string; pages: AppPages }) {
  const { Home, Work, CaseStudy, About, Services, Dexotic, Contact, NotFound, Playground, Admin } = pages;
  return <LanguageProvider>
    <Metadata origin={origin} />
    <Routes>
      <Route path="admin" element={<Suspense fallback={<AdminLoading />}><Admin /></Suspense>} />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="work" element={<Work />} />
        <Route path="work/:slug" element={<CaseStudy />} />
        <Route path="services" element={<Services />} />
        <Route path="about" element={<About />} />
        <Route path="interest" element={<Playground />} />
        <Route path="playground" element={<LegacyInterest />} />
        <Route path="dexotic" element={<Dexotic />} />
        <Route path="contact" element={<Contact />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  </LanguageProvider>;
}
