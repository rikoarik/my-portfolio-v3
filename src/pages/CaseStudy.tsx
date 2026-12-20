import { usePortfolio } from '../content/portfolio';
import { useLanguage } from '../content/language';
import '../styles/inner.css';
import { CaretRight as ChevronRight } from '@phosphor-icons/react';
import { Link, useParams } from 'react-router';
import Gallery, { GalleryGrid, GalleryImage } from '../components/Gallery';
import ProjectCard, { ProjectVisual } from '../components/ProjectCard';
import { Action, AssetImage, PageIntro, SectionHeading } from '../components/UI';
import { assetCaption, type Project } from '../content/projects';
import { NotFound } from './OtherPages';

export default function CaseStudy() {
  const { findProject } = usePortfolio();
  const { t } = useLanguage();
  const { slug } = useParams();
  const project = findProject(slug);
  if (!project) return <NotFound />;
  const related = project.relatedSlugs.map(findProject).filter((item): item is Project => Boolean(item));
  const cover = project.cover;
  const caption = assetCaption(cover);
  const interactiveCover = cover?.framing === 'contain' ? cover : undefined;
  const gallery = interactiveCover ? project.gallery.filter(asset => asset.src !== interactiveCover.src) : project.gallery;
  const [firstImage] = gallery;
  const secondScreen = gallery.length === 1 &&
    interactiveCover && interactiveCover.height > interactiveCover.width &&
    firstImage.framing === 'contain' && firstImage.height > firstImage.width
    ? firstImage : undefined;
  const secondCaption = assetCaption(secondScreen);
  const wideCover = interactiveCover && interactiveCover.width / interactiveCover.height > 0.7;
  const screenSizes = '(max-width: 640px) 44vw, 320px';
  const coverVisual = <ProjectVisual project={project} eager
    sizes={secondScreen && !wideCover ? screenSizes : '(max-width: 700px) 92vw, 62vw'} />;

  return <Gallery key={project.slug} title={project.title} assets={interactiveCover ? [interactiveCover, ...gallery] : gallery}>
  <article className="shell inner-page case-study">
    <nav aria-label={t("Breadcrumb")} className="breadcrumbs">
      <Link to="/work">{t("Work")}</Link><ChevronRight size={14} aria-hidden="true" /><span aria-current="page">{project.title}</span>
    </nav>
    <PageIntro description={t(project.summary)}>{project.title}</PageIntro>
    <div className="case-opening" data-pair={secondScreen ? (wideCover ? 'wide' : 'equal') : undefined}>
      <figure className="case-cover">
        {interactiveCover
          ? <GalleryImage asset={interactiveCover} label={t('Enlarge cover image: ') + t(interactiveCover.alt)}>{coverVisual}</GalleryImage>
          : coverVisual}
        {caption && <figcaption className="image-caption">{t(caption)}</figcaption>}
      </figure>
      {secondScreen && <figure className="case-cover">
        <GalleryImage asset={secondScreen} label={t('Enlarge image 1: ') + t(secondScreen.alt)}>
          <AssetImage asset={secondScreen} eager sizes={screenSizes} />
        </GalleryImage>
        {secondCaption && <figcaption className="image-caption">{t(secondCaption)}</figcaption>}
      </figure>}
      <aside className="case-facts" aria-label={t("Project details")}>
        <dl>
          <div><dt>{t("Field")}</dt><dd>{t(project.discipline)}</dd></div>
          <div><dt>{t("Status")}</dt><dd>{t(project.status)}</dd></div>
        </dl>
      </aside>
    </div>
    <div className="case-narrative">
      <aside className="case-index" aria-label={t("Project navigation")}>
        <Action to="/work" direction="right">{t("All projects")}</Action>
      </aside>
      <div className="case-copy">
        <section><h2 className="display">{t("About the project")}</h2><p>{t(project.context)}</p></section>
        {project.role && <section><h2 className="display">{t("What I worked on")}</h2><p>{t(project.role)}</p></section>}
        {project.technicalApproach && <section><h2 className="display">{t("How it works")}</h2><p>{t(project.technicalApproach)}</p></section>}
        {project.evidenceLinks.length > 0 && <section>
          <h2 className="display">{t("Project links")}</h2>
          <div className="evidence-links">{project.evidenceLinks.map(link => <Action key={link.href} to={link.href}>{t(link.label)}</Action>)}</div>
        </section>}
        {project.category === 'products' && <Action to="/dexotic">{t("Visit Dexotic Factory")}</Action>}
      </div>
    </div>
    {!secondScreen && gallery.length > 0 && <GalleryGrid title={project.title} assets={gallery} />}
    <section className="case-related section-block">
      <SectionHeading aside={<Action to="/work">{t("All work")}</Action>}>{t("More projects")}</SectionHeading>
      <div className="feature-pair">{related.map(item => <ProjectCard key={item.slug} project={item} />)}</div>
    </section>
  </article>
  </Gallery>;
}
