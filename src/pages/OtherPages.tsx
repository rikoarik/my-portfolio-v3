import { usePortfolio } from '../content/portfolio';
import { useLanguage } from '../content/language';
import '../styles/inner.css';
import { useRef } from 'react';
import ProjectCard from '../components/ProjectCard';
import { Action, AssetImage, PageIntro, ProjectLink, SectionHeading } from '../components/UI';
import ServicesTabs, { ServicesProcess } from '../components/ServicesTabs';
import { useEditorialMotion } from '../components/EditorialMotion';
import { photos, photoSmall, photoSrc } from '../content/interest';
import { assetCaption, devices, projectPath, workspace } from '../content/projects';

const aboutPhoto = photos.find(photo => photo.name === 'ig-25');

function EditorialTitle({ first, last }: { first: string; last?: string }) {
  return <h1 className="display editorial-title" tabIndex={-1}>
    <span className="editorial-title-mask"><span data-intro-line>{first}</span></span>
    {last && <>{' '}<span className="editorial-title-mask"><em data-intro-line>{last}</em></span></>}
  </h1>;
}

function ExperienceTimeline() {
  const { experience } = usePortfolio();
  const { t } = useLanguage();
  return <div className="experience-timeline" data-editorial-rail>
    <span className="experience-timeline-rail" aria-hidden="true">
      <span data-rail-fill />
    </span>
    <ol className="about-career-list" role="list">
      {experience.map(item => <li className="experience-row experience-row--full" key={item.organization} data-rail-item data-section-copy>
        <div className="about-career-organization">
          <h3>{item.organization}</h3>
          {item.period && <p className="about-career-period">{t(item.period)}</p>}
          {item.current && <span className="experience-now">{t("Now")}</span>}
        </div>
        <div><strong>{t(item.role)}</strong><p>{t(item.description)}</p></div>
      </li>)}
    </ol>
  </div>;
}

export function About() {
  const { findProject, profile, education, expertise, currentProducts, background } = usePortfolio();
  const aboutCases = ['member-app-ecosystem', 'merchant-solusinegeri', 'puas-hub']
    .map(findProject)
    .filter(project => project !== undefined);
  const thesisProject = findProject('explore-bojonegoro');
  const financeExperiment = findProject('finance-management-ai');
  const { t } = useLanguage();
  const root = useRef<HTMLDivElement>(null);
  useEditorialMotion(root);
  const words = profile.name.trim().split(/\s+/);
  const lastName = words.length > 1 ? words.pop() : undefined;
  const caseCover = aboutCases[0]?.cover;
  const caseCaption = assetCaption(caseCover);

  return <div ref={root} className="shell inner-page about-page">
    <div className="editorial-hero about-layout" data-editorial-hero>
      <div className="editorial-hero-copy">
        <p className="editorial-label" data-intro-copy>{t(profile.role)}</p>
        <EditorialTitle first={words.join(' ')} last={lastName} />
        <p className="intro-text" data-intro-copy>{t(profile.about)}</p>
        <div className="editorial-hero-links" data-intro-copy>
          <Action to="#about-experience" direction="down">{t("See my experience")}</Action>
          <p className="about-location">{t(profile.location)}</p>
        </div>
      </div>
      <figure className="editorial-hero-art about-hero-art" data-intro-media>
        <div className="editorial-art-window" data-scroll-media data-pointer-media>
          <div className="editorial-art-overscan" data-scroll-layer>
            <div className="editorial-art-inner" data-pointer-layer><AssetImage asset={workspace} eager sizes="(max-width: 760px) 90vw, 40vw" /></div>
          </div>
        </div>
        <figcaption className="image-caption">{t("Workspace illustration")}</figcaption>
      </figure>
    </div>
    <section className="section-block about-background" data-editorial-section>
      <div className="about-background-rail" data-section-copy>
        <SectionHeading>{t("How I got started")}</SectionHeading>
        <p className="about-background-story">{t(background)}</p>
        <div className="background-panel">
          <div>
            <h3 className="background-degree">{t(education.degree)}</h3>
            <p className="background-school">{education.school}</p>
          </div>
          <p className="background-gpa">
            <span className="background-gpa-label">{t("GPA")}</span>
            <strong>{education.gpa}</strong>
            <span className="background-scale">/ {education.scale}</span>
          </p>
        </div>
        {education.thesis && <div className="about-thesis">
          <h3>{t("My thesis")}</h3>
          <p>{t(education.thesis)}</p>
          <div className="about-links">
            <Action to="https://repository.trunojoyo.ac.id/id/eprint/8135/">{t("Read my thesis")}</Action>
            {thesisProject && <Action to={projectPath(thesisProject)}>{t("See Explore Bojonegoro")}</Action>}
          </div>
        </div>}
      </div>
      <div className="about-background-main">
        <h2 className="display about-experience-title" id="about-experience" tabIndex={-1}>{t("Experience")}</h2>
        <ExperienceTimeline />
      </div>
    </section>

    {aboutCases.length > 0 && <section className="section-block information-grid about-work" aria-labelledby="about-mobile-work" data-editorial-section>
      <div data-section-copy>
        <h2 className="display" id="about-mobile-work">{t("Mobile projects")}</h2>
        <Action to="/work" direction="right">{t("Browse all projects")}</Action>
        {caseCover && <figure className="about-work-art">
          <AssetImage asset={caseCover} sizes="(max-width: 760px) 90vw, 38vw" />
          <figcaption className="image-caption">{aboutCases[0].title}{caseCaption && ` · ${t(caseCaption)}`}</figcaption>
        </figure>}
      </div>
      <ul className="about-case-list" role="list">
        {aboutCases.map(project => <li key={project.slug} data-section-copy>
          <h3><Action to={projectPath(project)}>{project.title}</Action></h3>
          <p>{t(project.slug === 'merchant-solusinegeri' ? project.technicalApproach || project.context : project.context)}</p>
        </li>)}
      </ul>
    </section>}

    <section className="section-block about-now" aria-labelledby="about-dexotic" data-editorial-section>
      <div className="about-now-head" data-section-copy>
        <h2 className="display" id="about-dexotic">{t("My work at")} <em>Dexotic.</em></h2>
        <div>
          <p>{t("At Dexotic Factory, I work on tools for shop staff, HR teams, and people running online classes. I also help build the site developers use to get their apps into the stores.")}</p>
          <Action to="/dexotic" direction="right">{t("About Dexotic Factory")}</Action>
        </div>
      </div>
      <ul className="about-product-grid" role="list">
        {currentProducts.map(project => <li key={project.slug} data-section-copy>
          <ProjectLink to={projectPath(project)} className="about-product-link">
            {project.cover && <div className="about-product-art" aria-hidden="true"><AssetImage asset={project.cover} sizes="(max-width: 640px) 80px, 124px" /></div>}
            <div className="about-product-info">
              <h3>{project.title}<span aria-hidden="true">↗</span></h3>
              <p>{t(project.summary)}</p>
              <p className="about-case-status">{t(project.status)}</p>
            </div>
          </ProjectLink>
        </li>)}
      </ul>
    </section>

    <section className="section-block information-grid" aria-labelledby="about-practice" data-editorial-section>
      <div data-section-copy>
        <h2 className="display" id="about-practice">{t("How I work")}</h2>
        {financeExperiment && <Action to={projectPath(financeExperiment)}>{t("See my expense tracker")}</Action>}
      </div>
      <div>
        {expertise.map(item => <div className="skill-entry" key={item.name} data-section-copy><h3>{t(item.name)}</h3><p>{t(item.detail)}</p></div>)}
      </div>
    </section>

    <section className="section-block information-grid about-off-clock" aria-labelledby="about-photography" data-editorial-section>
      <div data-section-copy>
        <h2 className="display" id="about-photography">{t("Away from")} <em>{t("the screen.")}</em></h2>
        <p>{t("I like photographing the same streets at different times of day. Sometimes all that’s changed is the color of the sky or a streetlight coming on.")}</p>
        <Action to="/interest" direction="right">{t("See my photos")}</Action>
      </div>
      {aboutPhoto && <figure data-section-copy>
        <div className="editorial-art-window" data-scroll-media>
          <div className="editorial-art-overscan" data-scroll-layer>
            <img src={photoSrc(aboutPhoto)} srcSet={`${photoSmall(aboutPhoto)} 480w, ${photoSrc(aboutPhoto)} ${aboutPhoto.width}w`} sizes="(max-width: 640px) 90vw, 45vw" alt={t(aboutPhoto.alt)} width={aboutPhoto.width} height={aboutPhoto.height} loading="lazy" />
          </div>
        </div>
        <figcaption className="image-caption">{t(aboutPhoto.caption)}</figcaption>
      </figure>}
    </section>
  </div>;
}

export function Dexotic() {
  const { profile, products } = usePortfolio();
  const { t } = useLanguage();
  return <div className="shell inner-page product-intro">
    <PageIntro description={t("A cashier needs to check stock during a sale. Someone in HR needs to review a leave request. At Dexotic Factory, I build tools for both.")}>Dexotic <em>Factory</em></PageIntro>
    <section className="section-block">
      <SectionHeading aside={<Action to={profile.dexotic}>{t("Visit Dexotic")}</Action>}>{t("Products")}</SectionHeading>
      <div className="feature-pair product-pair">{products.map(project => <ProjectCard key={project.slug} project={project} />)}</div>
    </section>
  </div>;
}

export function Services() {
  const { services, profile } = usePortfolio();
  const { t } = useLanguage();
  const root = useRef<HTMLDivElement>(null);
  useEditorialMotion(root);

  return <div ref={root} className="shell inner-page services-page">
    <div className="editorial-hero services-hero" data-editorial-hero>
      <div className="editorial-hero-copy">
        <p className="editorial-label" data-intro-copy>{t("Services")}</p>
        <EditorialTitle first={t("How I can")} last={t("help.")} />
        <p className="intro-text" data-intro-copy>{t("I can work with your team on a new app, from the first screens to the store release. If you already have an app, I can help with payments, the backend, or a bug that’s holding up a release.")}</p>
        <div className="editorial-hero-links" data-intro-copy>
          <Action to="#service-offerings" direction="down">{t("Explore services")}</Action>
        </div>
      </div>
      <figure className="editorial-hero-art services-hero-art" data-intro-media>
        <div className="editorial-art-window" data-scroll-media data-pointer-media>
          <div className="editorial-art-overscan" data-scroll-layer>
            <div className="editorial-art-inner" data-pointer-layer><AssetImage asset={devices} eager sizes="(max-width: 760px) 90vw, 42vw" /></div>
          </div>
        </div>
        <figcaption className="image-caption">{t("Product workspace illustration")}</figcaption>
      </figure>
    </div>

    <ServicesTabs services={services} />

    <ServicesProcess />

    <div className="services-cta" data-editorial-section>
      <p className="display" data-section-copy>{t("What are you")}<br />{t("working on?")}</p>
      <div data-section-copy>
        <p>{t("Tell me who’ll use it and what you’d like them to be able to do in the first version. I’ll get back to you by email.")}</p>
        <Action to={'mailto:' + profile.email} variant="solid" direction="right">{t("Discuss a project")}</Action>
      </div>
    </div>
  </div>;
}

export function Contact() {
  const { profile } = usePortfolio();
  const { t } = useLanguage();
  return <div className="shell inner-page contact-page">
    <PageIntro description={t("If you’re building an app or need a hand with payments, send me a note. A few lines about what you’re working on are plenty.")}>{t("Let’s get")} <em>{t("in touch")}</em></PageIntro>
    <div className="contact-methods">
      <div className="contact-email"><h2>Email</h2><Action to={'mailto:' + profile.email} magnetic>{profile.email}</Action></div>
      <div><h2>{t("Code & experiments")}</h2><Action to={profile.github}>GitHub / rikoarik</Action></div>
      <div><h2>{t("Business software")}</h2><Action to={profile.dexotic}>Dexotic Factory</Action></div>
    </div>
  </div>;
}

export function NotFound() {
  const { t } = useLanguage();
  return <div className="shell inner-page not-found">
    <PageIntro label="404" description={t("The link may be out of date. You can find my projects on the Work page.")}>{t("Page not found")}</PageIntro>
    <Action to="/work" variant="solid" direction="right">{t("Back to work")}</Action>
  </div>;
}
