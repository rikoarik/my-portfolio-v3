import '../styles/inner.css';
import { useRef } from 'react';
import ProjectCard from '../components/ProjectCard';
import { Action, AssetImage, PageIntro, ProjectLink, SectionHeading } from '../components/UI';
import ServicesTabs, { ServicesProcess } from '../components/ServicesTabs';
import { useEditorialMotion } from '../components/EditorialMotion';
import { photos, photoSmall, photoSrc } from '../content/interest';
import { background, education, experience, expertise, profile } from '../content/profile';
import { assetCaption, currentProducts, devices, findProject, products, projectPath, workspace } from '../content/projects';
import { services } from '../content/services';

const aboutCases = ['member-app-ecosystem', 'merchant-solusinegeri', 'puas-hub']
  .map(findProject)
  .filter(project => project !== undefined);
const thesisProject = findProject('explore-bojonegoro');
const financeExperiment = findProject('finance-management-ai');
const aboutPhoto = photos.find(photo => photo.name === 'ig-25');

function EditorialTitle({ first, last }: { first: string; last?: string }) {
  return <h1 className="display editorial-title" tabIndex={-1}>
    <span className="editorial-title-mask"><span data-intro-line>{first}</span></span>
    {last && <>{' '}<span className="editorial-title-mask"><em data-intro-line>{last}</em></span></>}
  </h1>;
}

function ExperienceTimeline() {
  return <div className="experience-timeline" data-editorial-rail>
    <span className="experience-timeline-rail" aria-hidden="true">
      <span data-rail-fill />
    </span>
    <ol className="about-career-list" role="list">
      {experience.map(item => <li className="experience-row experience-row--full" key={item.organization} data-rail-item data-section-copy>
        <div className="about-career-organization">
          <h3>{item.organization}</h3>
          {item.period && <p className="about-career-period">{item.period}</p>}
          {item.current && <span className="experience-now">Now</span>}
        </div>
        <div><strong>{item.role}</strong><p>{item.description}</p></div>
      </li>)}
    </ol>
  </div>;
}

export function About() {
  const root = useRef<HTMLDivElement>(null);
  useEditorialMotion(root);
  const words = profile.name.trim().split(/\s+/);
  const lastName = words.length > 1 ? words.pop() : undefined;
  const caseCover = aboutCases[0]?.cover;
  const caseCaption = assetCaption(caseCover);

  return <div ref={root} className="shell inner-page about-page">
    <div className="editorial-hero about-layout" data-editorial-hero>
      <div className="editorial-hero-copy">
        <p className="editorial-label" data-intro-copy>{profile.role}</p>
        <EditorialTitle first={words.join(' ')} last={lastName} />
        <p className="intro-text" data-intro-copy>{profile.about}</p>
        <div className="editorial-hero-links" data-intro-copy>
          <Action to="#about-experience" direction="down">See my experience</Action>
          <p className="about-location">{profile.location}</p>
        </div>
      </div>
      <figure className="editorial-hero-art about-hero-art" data-intro-media>
        <div className="editorial-art-window" data-scroll-media data-pointer-media>
          <div className="editorial-art-overscan" data-scroll-layer>
            <div className="editorial-art-inner" data-pointer-layer><AssetImage asset={workspace} eager sizes="(max-width: 760px) 90vw, 40vw" /></div>
          </div>
        </div>
        <figcaption className="image-caption">Workspace illustration</figcaption>
      </figure>
    </div>
    <section className="section-block about-background" data-editorial-section>
      <div className="about-background-rail" data-section-copy>
        <SectionHeading>Background</SectionHeading>
        <p className="about-background-story">{background}</p>
        <div className="background-panel">
          <div>
            <h3 className="background-degree">{education.degree}</h3>
            <p className="background-school">{education.school}</p>
          </div>
          <p className="background-gpa">
            <span className="background-gpa-label">GPA</span>
            <strong>{education.gpa}</strong>
            <span className="background-scale">/ {education.scale}</span>
          </p>
        </div>
        {education.thesis && <div className="about-thesis">
          <h3>Undergraduate research</h3>
          <p>{education.thesis}</p>
          <div className="about-links">
            <Action to="https://repository.trunojoyo.ac.id/id/eprint/8135/">University thesis record</Action>
            {thesisProject && <Action to={projectPath(thesisProject)}>Explore Bojonegoro case study</Action>}
          </div>
        </div>}
      </div>
      <div className="about-background-main">
        <h2 className="display about-experience-title" id="about-experience" tabIndex={-1}>Experience</h2>
        <ExperienceTimeline />
      </div>
    </section>

    {aboutCases.length > 0 && <section className="section-block information-grid about-work" aria-labelledby="about-mobile-work" data-editorial-section>
      <div data-section-copy>
        <h2 className="display" id="about-mobile-work">Mobile work</h2>
        <Action to="/work" direction="right">Browse the work archive</Action>
        {caseCover && <figure className="about-work-art">
          <AssetImage asset={caseCover} sizes="(max-width: 760px) 90vw, 38vw" />
          <figcaption className="image-caption">{aboutCases[0].title}{caseCaption && ` · ${caseCaption}`}</figcaption>
        </figure>}
      </div>
      <ul className="about-case-list" role="list">
        {aboutCases.map(project => <li key={project.slug} data-section-copy>
          <h3><Action to={projectPath(project)}>{project.title}</Action></h3>
          <p>{project.slug === 'merchant-solusinegeri' ? project.technicalApproach || project.context : project.context}</p>
        </li>)}
      </ul>
    </section>}

    <section className="section-block about-now" aria-labelledby="about-dexotic" data-editorial-section>
      <div className="about-now-head" data-section-copy>
        <h2 className="display" id="about-dexotic">Building at <em>Dexotic.</em></h2>
        <div>
          <p>I build software for the day-to-day work of running shops, tracking attendance, delivering courses, and preparing Android apps for release.</p>
          <Action to="/dexotic" direction="right">About Dexotic Factory</Action>
        </div>
      </div>
      <ul className="about-product-grid" role="list">
        {currentProducts.map(project => <li key={project.slug} data-section-copy>
          <ProjectLink to={projectPath(project)} className="about-product-link">
            {project.cover && <div className="about-product-art" aria-hidden="true"><AssetImage asset={project.cover} sizes="(max-width: 640px) 80px, 124px" /></div>}
            <div className="about-product-info">
              <h3>{project.title}<span aria-hidden="true">↗</span></h3>
              <p>{project.summary}</p>
              <p className="about-case-status">{project.status}</p>
            </div>
          </ProjectLink>
        </li>)}
      </ul>
    </section>

    <section className="section-block information-grid" aria-labelledby="about-practice" data-editorial-section>
      <div data-section-copy>
        <h2 className="display" id="about-practice">How I work</h2>
        {financeExperiment && <Action to={projectPath(financeExperiment)}>Finance Management AI experiment</Action>}
      </div>
      <div>
        {expertise.map(item => <div className="skill-entry" key={item.name} data-section-copy><h3>{item.name}</h3><p>{item.detail}</p></div>)}
      </div>
    </section>

    <section className="section-block information-grid about-off-clock" aria-labelledby="about-photography" data-editorial-section>
      <div data-section-copy>
        <h2 className="display" id="about-photography">Away from <em>the screen.</em></h2>
        <p>I photograph changing skies, quiet streets, and the places I pass often enough to see in different light. The archive has dusk skies, field paths, and the occasional streetlight coming on.</p>
        <Action to="/interest" direction="right">See my photography</Action>
      </div>
      {aboutPhoto && <figure data-section-copy>
        <div className="editorial-art-window" data-scroll-media>
          <div className="editorial-art-overscan" data-scroll-layer>
            <img src={photoSrc(aboutPhoto)} srcSet={`${photoSmall(aboutPhoto)} 480w, ${photoSrc(aboutPhoto)} ${aboutPhoto.width}w`} sizes="(max-width: 640px) 90vw, 45vw" alt={aboutPhoto.alt} width={aboutPhoto.width} height={aboutPhoto.height} loading="lazy" />
          </div>
        </div>
        <figcaption className="image-caption">{aboutPhoto.caption}</figcaption>
      </figure>}
    </section>
  </div>;
}

export function Dexotic() {
  return <div className="shell inner-page product-intro">
    <PageIntro description="I’m building business software through Dexotic Factory, starting with the routines people repeat every day.">Dexotic <em>Factory</em></PageIntro>
    <section className="section-block">
      <SectionHeading aside={<Action to={profile.dexotic}>Visit Dexotic</Action>}>Products</SectionHeading>
      <div className="feature-pair product-pair">{products.map(project => <ProjectCard key={project.slug} project={project} />)}</div>
    </section>
  </div>;
}

export function Services() {
  const root = useRef<HTMLDivElement>(null);
  useEditorialMotion(root);

  return <div ref={root} className="shell inner-page services-page">
    <div className="editorial-hero services-hero" data-editorial-hero>
      <div className="editorial-hero-copy">
        <p className="editorial-label" data-intro-copy>Services</p>
        <EditorialTitle first="How I can" last="help." />
        <p className="intro-text" data-intro-copy>I build mobile products, payment flows, and the software that runs behind them. I usually work with the same team from scoping to release.</p>
        <div className="editorial-hero-links" data-intro-copy>
          <Action to="#service-offerings" direction="down">Explore services</Action>
        </div>
      </div>
      <figure className="editorial-hero-art services-hero-art" data-intro-media>
        <div className="editorial-art-window" data-scroll-media data-pointer-media>
          <div className="editorial-art-overscan" data-scroll-layer>
            <div className="editorial-art-inner" data-pointer-layer><AssetImage asset={devices} eager sizes="(max-width: 760px) 90vw, 42vw" /></div>
          </div>
        </div>
        <figcaption className="image-caption">Product workspace illustration</figcaption>
      </figure>
    </div>

    <ServicesTabs services={services} />

    <ServicesProcess />

    <div className="services-cta" data-editorial-section>
      <p className="display" data-section-copy>Have something<br />in mind?</p>
      <div data-section-copy>
        <p>Tell me what you are building, who it is for, and what has to be true when it ships. I reply by email.</p>
        <Action to={'mailto:' + profile.email} variant="solid" direction="right">Start a brief</Action>
      </div>
    </div>
  </div>;
}

export function Contact() {
  return <div className="shell inner-page contact-page">
    <PageIntro description="If you’re working on a mobile product, a fintech workflow, or software for everyday operations, I’d like to hear what you’re building.">Let’s get <em>in touch</em></PageIntro>
    <div className="contact-methods">
      <div className="contact-email"><h2>Email</h2><Action to={'mailto:' + profile.email} magnetic>{profile.email}</Action></div>
      <div><h2>Code & experiments</h2><Action to={profile.github}>GitHub / rikoarik</Action></div>
      <div><h2>Business software</h2><Action to={profile.dexotic}>Dexotic Factory</Action></div>
    </div>
  </div>;
}

export function NotFound() {
  return <div className="shell inner-page not-found">
    <PageIntro label="404" description="This page may have moved or the address may be incomplete.">Page not found</PageIntro>
    <Action to="/work" variant="solid" direction="right">Back to work</Action>
  </div>;
}
