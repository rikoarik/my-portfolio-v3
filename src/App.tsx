import { Suspense, lazy } from 'react';
import { LazyMotion, domMax, MotionConfig } from 'motion/react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import Layout from './components/Layout';
import { useReducedMotion } from './components/UI';
import { getMetadata } from './content/routes';
import CaseStudy from './pages/CaseStudy';
import Home from './pages/Home';
import { About, Contact, Dexotic, NotFound, Services } from './pages/OtherPages';
import Playground from './pages/Playground';
import Work from './pages/Work';

const Admin = lazy(() => import('./pages/Admin'));

function AdminLoading() {
  return <div className="grid min-h-dvh place-items-center bg-[#f4f3eb] text-sm text-[#555b4d]">Loading the content manager…</div>;
}

/** Keeps the old /playground URL working without tripping StaticRouter during prerender. */
function LegacyInterest() {
  return typeof window === 'undefined' ? null : <Navigate to="/interest" replace />;
}

function Metadata({ origin }: { origin?: string }) {
  const { pathname } = useLocation();
  const meta = getMetadata(pathname, origin);
  return <>
    <title>{meta.title}</title>
    <meta name="description" content={meta.description} />
    {meta.canonical && <link rel="canonical" href={meta.canonical} />}
    <meta property="og:title" content={meta.title} />
    <meta property="og:description" content={meta.description} />
    <meta property="og:type" content={meta.type} />
    <meta property="og:site_name" content={meta.siteName} />
    {meta.canonical && <meta property="og:url" content={meta.canonical} />}
    <meta property="og:image" content={meta.image} />
    <meta property="og:image:alt" content={meta.imageAlt} />
    <meta property="og:image:width" content={String(meta.imageWidth)} />
    <meta property="og:image:height" content={String(meta.imageHeight)} />
    <meta name="twitter:card" content={meta.imageHeight > meta.imageWidth ? 'summary' : 'summary_large_image'} />
    <meta name="robots" content={!origin || meta.noIndex ? 'noindex' : 'max-image-preview:large'} />
    {meta.structuredData && <script type="application/ld+json">{JSON.stringify(meta.structuredData).replace(/</g, '\\u003c')}</script>}
  </>;
}

export default function App({ origin }: { origin?: string }) {
  const reduced = useReducedMotion();
  return <LazyMotion features={domMax} strict>
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>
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
    </MotionConfig>
  </LazyMotion>;
}
