import '../styles/inner.css';
import { CaretRight as ChevronRight } from '@phosphor-icons/react';
import { Link, useParams } from 'react-router';
import Gallery, { GalleryGrid, GalleryImage } from '../components/Gallery';
import ProjectCard, { ProjectVisual } from '../components/ProjectCard';
import { Action, PageIntro, SectionHeading } from '../components/UI';
import { assetCaption, findProject, type Project } from '../content/projects';
import { NotFound } from './OtherPages';

export default function CaseStudy() {
  const { slug } = useParams();
  const project = findProject(slug);
  if (!project) return <NotFound />;
  const related = project.relatedSlugs.map(findProject).filter((item): item is Project => Boolean(item));
  const cover = project.cover;
  const caption = assetCaption(cover);
  const interactiveCover = cover?.framing === 'contain' ? cover : undefined;
  const gallery = interactiveCover ? project.gallery.filter(asset => asset.src !== interactiveCover.src) : project.gallery;
  const coverVisual = <ProjectVisual project={project} eager sizes="(max-width: 700px) 92vw, 62vw" />;

  return <Gallery key={project.slug} title={project.title} assets={interactiveCover ? [interactiveCover, ...gallery] : gallery}>
  <article className="shell inner-page case-study">
    <nav aria-label="Breadcrumb" className="breadcrumbs">
      <Link to="/work">Work</Link><ChevronRight size={14} aria-hidden="true" /><span aria-current="page">{project.title}</span>
    </nav>
    <PageIntro description={project.summary}>{project.title}</PageIntro>
    <div className="case-opening">
      <figure className="case-cover">
        {interactiveCover
          ? <GalleryImage asset={interactiveCover} label={'Enlarge cover image: ' + interactiveCover.alt}>{coverVisual}</GalleryImage>
          : coverVisual}
        {caption && <figcaption className="image-caption">{caption}</figcaption>}
      </figure>
      <aside className="case-facts" aria-label="Case study information">
        <dl>
          <div><dt>Field</dt><dd>{project.discipline}</dd></div>
          <div><dt>Status</dt><dd>{project.status}</dd></div>
        </dl>
      </aside>
    </div>
    <div className="case-narrative">
      <aside className="case-index" aria-label="Project navigation">
        <Action to="/work" direction="right">Work archive</Action>
      </aside>
      <div className="case-copy">
        <section><h2 className="display">Context</h2><p>{project.context}</p></section>
        {project.role && <section><h2 className="display">My contribution</h2><p>{project.role}</p></section>}
        {project.technicalApproach && <section><h2 className="display">Technical approach</h2><p>{project.technicalApproach}</p></section>}
        {project.evidenceLinks.length > 0 && <section>
          <h2 className="display">Project links</h2>
          <div className="evidence-links">{project.evidenceLinks.map(link => <Action key={link.href} to={link.href}>{link.label}</Action>)}</div>
        </section>}
        {project.category === 'products' && <Action to="/dexotic">Explore Dexotic Factory</Action>}
      </div>
    </div>
    {gallery.length > 0 && <GalleryGrid title={project.title} assets={gallery} />}
    <section className="case-related section-block">
      <SectionHeading aside={<Action to="/work">All work</Action>}>Related work</SectionHeading>
      <div className="feature-pair">{related.map(item => <ProjectCard key={item.slug} project={item} />)}</div>
    </section>
  </article>
  </Gallery>;
}
