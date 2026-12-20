import { usePortfolio } from '../content/portfolio';
import { useLanguage } from '../content/language';
import '../styles/inner.css';
import { useSearchParams } from 'react-router';
import MotionShell from '../components/MotionShell';
import ProjectIndex from '../components/ProjectIndex';
import { PageIntro } from '../components/UI';
import { categoryNames } from '../content/projects';

const filters = { all: 'All work', ...categoryNames };

export default function Work() {
  const { projects } = usePortfolio();
  const { t } = useLanguage();
  const [parameters, setParameters] = useSearchParams();
  const active = parameters.get('category') ?? 'all';
  const items = active === 'all' ? projects : projects.filter(project => project.category === active);

  function filter(category: string) {
    if (category === active) return;
    setParameters(previous => {
      const next = new URLSearchParams(previous);
      if (category === 'all') next.delete('category');
      else next.set('category', category);
      return next;
    });
  }

  return <div className="shell inner-page">
    <PageIntro description={t("Here’s what I worked on, from QR payments on Android to the tools shop staff use at checkout.")}>{t("Work")}</PageIntro>
    <div className="archive-toolbar">
      <div className="filter-bar" aria-label={t("Filter projects")} role="group">
        {Object.entries(filters).map(([key, label]) => <button key={key} type="button" aria-pressed={key === active} onClick={() => filter(key)}>{t(label)}</button>)}
      </div>
      <p role="status" className="sr-only">{items.length} {t(items.length === 1 ? 'project' : 'projects')}</p>
    </div>
    {items.length > 0
      ? <MotionShell><div className="archive-showcase"><ProjectIndex items={items} /></div></MotionShell>
      : <div className="empty-state">
          <h2 className="display">{t("No projects here yet.")}</h2>
          <button className="action action--outline" onClick={(event) => {
            const allButton = event.currentTarget.closest('main')?.querySelector<HTMLButtonElement>('.filter-bar button');
            allButton?.focus();
            filter('all');
          }}>{t("Clear filter")}</button>
        </div>}
  </div>;
}
