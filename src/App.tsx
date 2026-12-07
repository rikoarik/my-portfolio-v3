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

function Metadata() {
  const { pathname } = useLocation();
  const meta = getMetadata(pathname);
  return <>
    <title>{meta.title}</title>
    <meta name="description" content={meta.description} />
    <meta property="og:title" content={meta.title} />
    <meta property="og:description" content={meta.description} />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content={meta.siteName} />
    <meta property="og:image" content={meta.image} />
    <meta name="twitter:card" content="summary_large_image" />
    <meta property="og:image:alt" content="Arik Riko Prasetya — Software Engineer and Product Builder" />
    {meta.noIndex && <meta name="robots" content="noindex" />}
    {meta.person && <script type="application/ld+json">{JSON.stringify(meta.person)}</script>}
  </>;
}

export default function App() {
  const reduced = useReducedMotion();
  return <LazyMotion features={domMax} strict>
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>
      <Metadata />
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
