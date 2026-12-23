import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash } from '@phosphor-icons/react';
import type { Project } from '../content/projects';
import type { Service } from '../content/services';
import type { ExperienceEntry, ExpertiseEntry } from '../content/profile';
import type { ContentSections, PageMeta } from './types';
import { AssetField, Button, Checkbox, EmptyNote, Field, PairList, Panel, Select, StringList, TextArea, TextInput } from './fields';

type RecordToolbarProps = {
  index: number;
  count: number;
  onMove: (from: number, to: number) => void;
  onRemove: () => void;
  removeLabel: string;
};

function RecordToolbar({ index, count, onMove, onRemove, removeLabel }: RecordToolbarProps) {
  return <div className="flex items-center gap-1">
    <Button type="button" variant="quiet" disabled={index === 0} aria-label="Move up" onClick={() => onMove(index, index - 1)}><ArrowUp size={14} /></Button>
    <Button type="button" variant="quiet" disabled={index === count - 1} aria-label="Move down" onClick={() => onMove(index, index + 1)}><ArrowDown size={14} /></Button>
    <Button type="button" variant="danger" aria-label={removeLabel} onClick={onRemove}><Trash size={14} /></Button>
  </div>;
}

function moveItem<T>(items: T[], from: number, to: number) {
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function uniqueSlug(base: string, taken: string[]) {
  if (!taken.includes(base)) return base;
  let index = 2;
  while (taken.includes(base + '-' + index)) index += 1;
  return base + '-' + index;
}

function SlugField({ value, onCommit, existing }: { value: string; onCommit: (slug: string) => void; existing: string[] }) {
  const [draft, setDraft] = useState(value);
  return <TextInput
    value={draft}
    onChange={event => setDraft(event.target.value)}
    onBlur={() => {
      const next = draft.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      if (!next) { setDraft(value); return; }
      if (next !== value) {
        if (existing.includes(next)) { setDraft(value); return; }
        onCommit(next);
      }
      setDraft(next);
    }}
    spellCheck={false}
    autoComplete="off"
  />;
}

/* ---------------------------------- Projects --------------------------------- */

export function ProjectsPanel({ value, onChange, onSlugChange }: { value: ContentSections['projects']; onChange: (value: ContentSections['projects']) => void; onSlugChange: (from: string, to: string) => void }) {
  const [selected, setSelected] = useState(0);
  const projects = value.projects;
  const index = Math.min(selected, Math.max(0, projects.length - 1));
  const project = projects[index];
  const [query, setQuery] = useState('');
  const [choosing, setChoosing] = useState(false);
  const [tab, setTab] = useState('Overview');
  const matches = projects.map((item, i) => ({ item, i })).filter(({ item }) =>
    [item.title, item.slug, item.category, item.status].join(' ').toLowerCase().includes(query.trim().toLowerCase()));

  function update(patch: Partial<Project>) {
    onChange({ projects: projects.map((item, i) => i === index ? { ...item, ...patch } : item) });
  }

  function renameSlug(next: string) {
    onSlugChange(project.slug, next);
  }

  function addProject() {
    const slug = uniqueSlug('new-project', projects.map(item => item.slug));
    onChange({
      projects: [...projects, {
        slug,
        title: 'Untitled project',
        summary: '',
        category: 'professional',
        status: 'Draft',
        discipline: '',
        gallery: [],
        context: '',
        role: '',
        technicalApproach: '',
        evidenceLinks: [],
        sourceIds: [],
        relatedSlugs: [],
        color: '#3d533d',
      }],
    });
    setChoosing(false);
    setQuery('');
    setTab('Overview');
    setSelected(projects.length);
  }

  return <Panel title="Projects" description="Case studies shown under /work." action={<Button type="button" variant="primary" onClick={addProject}><Plus size={14} /> New project</Button>}>
    <div className="grid gap-4 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-2 self-start lg:sticky lg:top-24">
        {project && <button type="button" aria-expanded={choosing} className="flex w-full items-center gap-3 rounded-lg border border-[#ced0c2] bg-white p-2 text-sm lg:hidden"
          onClick={() => setChoosing(!choosing)}>
          {project.cover?.src && <img src={project.cover.small || project.cover.src} className="size-9 rounded object-cover" alt="" />}
          <strong className="truncate">{project.title}</strong>
          <span className="ml-auto text-xs underline">{choosing ? 'Close' : 'Switch'}</span>
        </button>}
        <div className={choosing || !project ? 'space-y-2' : 'hidden space-y-2 lg:block'}>
        <TextInput type="search" aria-label="Search projects" placeholder="Search projects…" value={query} onChange={e => setQuery(e.target.value)} />
        <div className="max-h-40 space-y-1 overflow-y-auto overscroll-contain lg:max-h-[calc(100dvh-11rem)]">
          {matches.map(({ item, i }) => <button key={item.slug} type="button" aria-pressed={i === index} onClick={() => {
            setSelected(i);
            setChoosing(false);
            window.scrollTo({ top: 0 });
          }} className={'flex w-full items-center gap-2.5 rounded-lg border p-2 text-left transition ' + (i === index ? 'border-[#74836c] bg-[#e8eadc]' : 'border-transparent hover:bg-[#f0f1e8]')}>
            {item.cover?.src ? <img src={item.cover.small || item.cover.src} alt="" className="size-10 shrink-0 rounded-md object-cover" />
              : <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-md bg-[#e8eadc]">{item.title[0]}</span>}
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{item.title || 'Untitled'}</span>
              <span className="block truncate text-xs text-[#555b4d]">{item.status || item.category}</span>
            </span>
          </button>)}
          {!matches.length && <EmptyNote>{query ? 'No matching projects.' : 'No projects yet.'}</EmptyNote>}
        </div>
        </div>
      </div>

      {project ? <div key={index} className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ced0c2] pb-2">
          <p className="hidden lg:block text-xs text-[#6b7063]">Editing <strong className="text-[#242920]">{project.title || 'Untitled'}</strong></p>
          <span className="text-xs text-[#555b4d] lg:hidden">Order {index + 1} / {projects.length}</span>
          <RecordToolbar index={index} count={projects.length} removeLabel="Delete project" onMove={(from, to) => { onChange({ projects: moveItem(projects, from, to) }); setSelected(to); }} onRemove={() => { if (!window.confirm('Delete “' + project.title + '”? This cannot be undone after saving.')) return; onChange({ projects: projects.filter((_, i) => i !== index) }); setSelected(Math.max(0, index - 1)); }} />
        </div>

        <div className="flex flex-wrap gap-1" role="group" aria-label="Project sections">
          {['Overview', 'Story', 'Media', 'Links'].map(name => <Button key={name} type="button" aria-pressed={tab === name}
            variant={tab === name ? 'primary' : 'quiet'} onClick={() => setTab(name)}>{name}</Button>)}
        </div>
        {tab === 'Overview' && <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Title" className="sm:col-span-2"><TextInput value={project.title} onChange={event => update({ title: event.target.value })} /></Field>
          <Field label="Slug" hint="Changing this updates related links and service proof automatically.">
            <SlugField key={project.slug} value={project.slug} existing={projects.map(item => item.slug).filter(slug => slug !== project.slug)} onCommit={renameSlug} />
          </Field>
          <Field label="Category">
            <Select value={project.category} onChange={event => update({ category: event.target.value as Project['category'] })}>
              <option value="professional">Professional work</option>
              <option value="products">Products</option>
              <option value="experiments">Experiments</option>
            </Select>
          </Field>
          <Field label="Status"><TextInput value={project.status} onChange={event => update({ status: event.target.value })} /></Field>
          <Field label="Discipline"><TextInput value={project.discipline} onChange={event => update({ discipline: event.target.value })} /></Field>
          <Field label="Summary" className="sm:col-span-2"><TextArea rows={2} value={project.summary} onChange={event => update({ summary: event.target.value })} /></Field>
          <Field label="Accent colour">
            <div className="flex gap-1.5">
              <input type="color" aria-label="Accent colour picker" value={/^#[0-9a-f]{6}$/i.test(project.color) ? project.color : '#3d533d'} onChange={event => update({ color: event.target.value })} className="h-9 w-12 shrink-0 border border-[#ced0c2] bg-white/70 p-0.5" />
              <TextInput value={project.color} onChange={event => update({ color: event.target.value })} spellCheck={false} />
            </div>
          </Field>
        </div>}

        {tab === 'Story' && <div className="grid gap-3">
          <Field label="Context"><TextArea value={project.context} onChange={event => update({ context: event.target.value })} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Role"><TextArea rows={3} value={project.role ?? ''} onChange={event => update({ role: event.target.value })} /></Field>
            <Field label="Technical approach"><TextArea rows={3} value={project.technicalApproach ?? ''} onChange={event => update({ technicalApproach: event.target.value })} /></Field>
          </div>
        </div>}

        <div hidden={tab !== 'Media'} className="space-y-4">
        <AssetField label="Cover image" value={project.cover} onChange={cover => update({ cover })} hint="Used on cards and the case study hero." presentation />

        <div>
          <div className="flex items-center justify-between">
            <span className="text-[.68rem] font-semibold uppercase tracking-[.14em] text-[#555b4d]">Gallery</span>
            <Button type="button" onClick={() => update({ gallery: [...project.gallery, { src: '', alt: '', width: 768, height: 480, isConcept: false, provenance: 'Uploaded from the CMS' }] })}><Plus size={13} /> Add image</Button>
          </div>
          <div className="mt-2 space-y-2">
            {project.gallery.map((asset, assetIndex) => <div key={assetIndex} className="flex flex-col gap-2 border-b border-[#ced0c2] pb-3">
              <div className="min-w-0"><AssetField label={'Image ' + (assetIndex + 1)} value={asset} onChange={next => update({ gallery: next ? project.gallery.map((entry, i) => i === assetIndex ? next : entry) : project.gallery.filter((_, i) => i !== assetIndex) })} presentation /></div>
              <div className="pt-2"><RecordToolbar index={assetIndex} count={project.gallery.length} removeLabel="Remove image" onMove={(from, to) => update({ gallery: moveItem(project.gallery, from, to) })} onRemove={() => update({ gallery: project.gallery.filter((_, i) => i !== assetIndex) })} /></div>
            </div>)}
            {!project.gallery.length && <EmptyNote>No gallery images. The cover is shown on its own.</EmptyNote>}
          </div>
        </div>

        </div>
        {tab === 'Links' && <div className="grid gap-4 xl:grid-cols-2">
          <PairList label="Evidence links" items={project.evidenceLinks} fields={['Label', 'https://…']} onChange={evidenceLinks => update({ evidenceLinks })} addLabel="Add link" />
          <div className="space-y-4">
            <Field label="Related projects">
              <Select value="" onChange={event => update({ relatedSlugs: [...project.relatedSlugs, event.target.value] })}>
                <option value="" disabled>Add a project…</option>
                {projects.filter(p => p !== project && !project.relatedSlugs.includes(p.slug)).map(p =>
                  <option key={p.slug} value={p.slug}>{p.title}</option>)}
              </Select>
            </Field>
            {project.relatedSlugs.map(slug => <div key={slug} className="flex items-center justify-between gap-2 text-sm">
              {projects.find(p => p.slug === slug)?.title || slug}
              <Button type="button" variant="quiet" aria-label={'Unlink ' + slug} onClick={() => update({ relatedSlugs: project.relatedSlugs.filter(s => s !== slug) })}>Remove</Button>
            </div>)}
            <StringList label="Source IDs" values={project.sourceIds} onChange={sourceIds => update({ sourceIds })} placeholder="S1" />
          </div>
        </div>}
      </div> : <EmptyNote>Create a project to start editing.</EmptyNote>}
    </div>
  </Panel>;
}

/* ---------------------------------- Services --------------------------------- */

export function ServicesPanel({ value, onChange }: { value: ContentSections['services']; onChange: (value: ContentSections['services']) => void }) {
  const [selected, setSelected] = useState(0);
  const services = value.services;
  const index = Math.min(selected, Math.max(0, services.length - 1));
  const service = services[index];

  function update(patch: Partial<Service>) {
    onChange({ ...value, services: services.map((item, i) => i === index ? { ...item, ...patch } : item) });
  }

  function addService() {
    const slug = uniqueSlug('new-service', services.map(item => item.slug));
    onChange({ ...value, services: [...services, { slug, title: 'Untitled service', summary: '', detail: '', includes: [], proof: [], media: { src: '', alt: '' } }] });
    setSelected(services.length);
  }

  return <Panel title="Services" description="What you offer and the proof behind it." action={<Button type="button" variant="primary" onClick={addService}><Plus size={14} /> New service</Button>}>
    <div className="grid gap-4 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
      <div className="max-h-44 space-y-1 self-start overflow-y-auto lg:max-h-none">
        {services.map((item, itemIndex) => <button key={item.slug + itemIndex} type="button" onClick={() => setSelected(itemIndex)} className={'block w-full border px-2.5 py-2 text-left transition ' + (itemIndex === index ? 'border-[#3d533d] bg-[#e8eadc]' : 'border-transparent hover:bg-[#f0f1e8]')}>
          <span className="block truncate text-sm font-medium">{item.title || 'Untitled'}</span>
          <span className="block truncate text-[.7rem] text-[#6b7063]">/{item.slug}</span>
        </button>)}
      </div>

      {service ? <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ced0c2] pb-2">
          <p className="text-xs text-[#6b7063]">Editing <strong className="text-[#242920]">{service.title || 'Untitled'}</strong></p>
          <RecordToolbar index={index} count={services.length} removeLabel="Delete service" onMove={(from, to) => { onChange({ ...value, services: moveItem(services, from, to) }); setSelected(to); }} onRemove={() => { if (!window.confirm('Delete “' + service.title + '”?')) return; onChange({ ...value, services: services.filter((_, i) => i !== index) }); setSelected(Math.max(0, index - 1)); }} />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Title" className="sm:col-span-2"><TextInput value={service.title} onChange={event => update({ title: event.target.value })} /></Field>
          <Field label="Slug" hint="Changing this does not rewrite other content.">
            <SlugField key={service.slug} value={service.slug} existing={services.map(item => item.slug).filter(slug => slug !== service.slug)} onCommit={slug => update({ slug })} />
          </Field>
          <Field label="Summary"><TextArea rows={2} value={service.summary} onChange={event => update({ summary: event.target.value })} /></Field>
          <Field label="Detail" className="sm:col-span-2"><TextArea value={service.detail} onChange={event => update({ detail: event.target.value })} /></Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <StringList label="Includes" values={service.includes} onChange={includes => update({ includes })} placeholder="Kotlin & Android SDK" />
          <PairList label="Proof" items={service.proof.map(item => ({ label: item.label, href: item.slug }))} fields={['Label', 'project-slug']} onChange={items => update({ proof: items.map(item => ({ slug: item.href, label: item.label })) })} addLabel="Add proof" />
        </div>

        <AssetField
          label="Media"
          value={{ src: service.media.src, alt: service.media.alt, width: 768, height: 480, isConcept: false, provenance: '' }}
          onChange={asset => update({ media: asset ? { src: asset.src, alt: asset.alt } : { src: '', alt: '' } })}
          hint="Shown alongside the service copy."
        />

        <div>
          <div className="flex items-center justify-between">
            <span className="text-[.68rem] font-semibold uppercase tracking-[.14em] text-[#555b4d]">Process steps</span>
            <Button type="button" onClick={() => onChange({ ...value, processSteps: [...value.processSteps, { title: '', detail: '' }] })}><Plus size={13} /> Add step</Button>
          </div>
          <div className="mt-2 space-y-2">
            {value.processSteps.map((step, stepIndex) => <div key={stepIndex} className="grid gap-2 border border-[#ced0c2] bg-white/50 p-2 sm:grid-cols-[10rem_minmax(0,1fr)_auto]">
              <TextInput aria-label="Step title" value={step.title} placeholder="Scope" onChange={event => onChange({ ...value, processSteps: value.processSteps.map((entry, i) => i === stepIndex ? { ...entry, title: event.target.value } : entry) })} />
              <TextInput aria-label="Step detail" value={step.detail} placeholder="What happens in this step" onChange={event => onChange({ ...value, processSteps: value.processSteps.map((entry, i) => i === stepIndex ? { ...entry, detail: event.target.value } : entry) })} />
              <RecordToolbar index={stepIndex} count={value.processSteps.length} removeLabel="Remove step" onMove={(from, to) => onChange({ ...value, processSteps: moveItem(value.processSteps, from, to) })} onRemove={() => onChange({ ...value, processSteps: value.processSteps.filter((_, i) => i !== stepIndex) })} />
            </div>)}
          </div>
        </div>
      </div> : <EmptyNote>Create a service to start editing.</EmptyNote>}
    </div>
  </Panel>;
}

/* ---------------------------------- Profile ---------------------------------- */

export function ProfilePanel({ value, onChange }: { value: ContentSections['profile']; onChange: (value: ContentSections['profile']) => void }) {
  const updateProfile = (patch: Partial<ContentSections['profile']['profile']>) => onChange({ ...value, profile: { ...value.profile, ...patch } });
  const updateEducation = (patch: Partial<ContentSections['profile']['education']>) => onChange({ ...value, education: { ...value.education, ...patch } });
  const updateExperience = (index: number, patch: Partial<ExperienceEntry>) => onChange({ ...value, experience: value.experience.map((item, i) => i === index ? { ...item, ...patch } : item) });
  const updateExpertise = (index: number, patch: Partial<ExpertiseEntry>) => onChange({ ...value, expertise: value.expertise.map((item, i) => i === index ? { ...item, ...patch } : item) });

  return <div className="space-y-4">
    <Panel title="Identity" description="Name, role, and contact links used across the site.">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name"><TextInput value={value.profile.name} onChange={event => updateProfile({ name: event.target.value })} /></Field>
        <Field label="Role"><TextInput value={value.profile.role} onChange={event => updateProfile({ role: event.target.value })} /></Field>
        <Field label="Location"><TextInput value={value.profile.location} onChange={event => updateProfile({ location: event.target.value })} /></Field>
        <Field label="Email"><TextInput type="email" value={value.profile.email} onChange={event => updateProfile({ email: event.target.value })} /></Field>
        <Field label="GitHub"><TextInput value={value.profile.github} onChange={event => updateProfile({ github: event.target.value })} /></Field>
        <Field label="LinkedIn"><TextInput value={value.profile.linkedin} onChange={event => updateProfile({ linkedin: event.target.value })} /></Field>
        <Field label="Instagram"><TextInput value={value.profile.instagram} onChange={event => updateProfile({ instagram: event.target.value })} /></Field>
        <Field label="Dexotic"><TextInput value={value.profile.dexotic} onChange={event => updateProfile({ dexotic: event.target.value })} /></Field>
        <Field label="Portfolio URL"><TextInput value={value.profile.portfolio} onChange={event => updateProfile({ portfolio: event.target.value })} /></Field>
        <Field label="Intro" className="sm:col-span-2"><TextArea rows={3} value={value.profile.intro} onChange={event => updateProfile({ intro: event.target.value })} /></Field>
        <Field label="About paragraph" className="sm:col-span-2"><TextArea value={value.profile.about} onChange={event => updateProfile({ about: event.target.value })} /></Field>
        <Field label="Background" className="sm:col-span-2" hint="Shown as the scroll-inked paragraph on the About page."><TextArea rows={3} value={value.background} onChange={event => onChange({ ...value, background: event.target.value })} /></Field>
      </div>
    </Panel>

    <Panel title="Education">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Degree" className="sm:col-span-2"><TextInput value={value.education.degree} onChange={event => updateEducation({ degree: event.target.value })} /></Field>
        <Field label="School" className="sm:col-span-2"><TextInput value={value.education.school} onChange={event => updateEducation({ school: event.target.value })} /></Field>
        <Field label="GPA"><TextInput value={value.education.gpa} onChange={event => updateEducation({ gpa: event.target.value })} /></Field>
        <Field label="Scale"><TextInput value={value.education.scale} onChange={event => updateEducation({ scale: event.target.value })} /></Field>
        <Field label="Thesis summary" className="sm:col-span-2"><TextArea rows={4} value={value.education.thesis ?? ''} onChange={event => updateEducation({ thesis: event.target.value })} /></Field>
      </div>
    </Panel>

    <Panel title="Experience" description="Work history shown on the home page and About timeline." action={<Button type="button" onClick={() => onChange({ ...value, experience: [...value.experience, { organization: '', role: '', description: '', sourceIds: [] }] })}><Plus size={13} /> Add role</Button>}>
      <div className="space-y-3">
        {value.experience.map((item, index) => <div key={index} className="border border-[#ced0c2] bg-white/50 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs text-[#6b7063]">Role {index + 1}</span>
            <RecordToolbar index={index} count={value.experience.length} removeLabel="Remove role" onMove={(from, to) => onChange({ ...value, experience: moveItem(value.experience, from, to) })} onRemove={() => onChange({ ...value, experience: value.experience.filter((_, i) => i !== index) })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Organization"><TextInput value={item.organization} onChange={event => updateExperience(index, { organization: event.target.value })} /></Field>
            <Field label="Role"><TextInput value={item.role} onChange={event => updateExperience(index, { role: event.target.value })} /></Field>
            <Field label="Description" className="sm:col-span-2"><TextArea rows={2} value={item.description} onChange={event => updateExperience(index, { description: event.target.value })} /></Field>
            <Field label="Period" hint="e.g. 2023 — now. Leave empty if unconfirmed."><TextInput value={item.period ?? ''} onChange={event => updateExperience(index, { period: event.target.value || undefined })} /></Field>
            <div className="space-y-3">
              <Field label="Source IDs"><TextInput value={item.sourceIds.join(', ')} onChange={event => updateExperience(index, { sourceIds: event.target.value.split(',').map(value => value.trim()).filter(Boolean) })} /></Field>
              <Checkbox label="Current role" checked={Boolean(item.current)} onChange={current => updateExperience(index, { current })} />
            </div>
          </div>
        </div>)}
        {!value.experience.length && <EmptyNote>No roles yet.</EmptyNote>}
      </div>
    </Panel>

    <Panel title="Expertise" action={<Button type="button" onClick={() => onChange({ ...value, expertise: [...value.expertise, { name: '', detail: '' }] })}><Plus size={13} /> Add expertise</Button>}>
      <div className="space-y-2">
        {value.expertise.map((item, index) => <div key={index} className="grid gap-2 border border-[#ced0c2] bg-white/50 p-2 sm:grid-cols-[12rem_minmax(0,1fr)_auto]">
          <TextInput aria-label="Expertise name" value={item.name} placeholder="Mobile engineering" onChange={event => updateExpertise(index, { name: event.target.value })} />
          <TextInput aria-label="Expertise detail" value={item.detail} placeholder="Tools and practices" onChange={event => updateExpertise(index, { detail: event.target.value })} />
          <RecordToolbar index={index} count={value.expertise.length} removeLabel="Remove expertise" onMove={(from, to) => onChange({ ...value, expertise: moveItem(value.expertise, from, to) })} onRemove={() => onChange({ ...value, expertise: value.expertise.filter((_, i) => i !== index) })} />
        </div>)}
      </div>
    </Panel>
  </div>;
}

/* ------------------------------------ Site ----------------------------------- */

export function SitePanel({ value, onChange }: { value: ContentSections['site']; onChange: (value: ContentSections['site']) => void }) {
  const [selected, setSelected] = useState(0);
  function updatePage(index: number, patch: Partial<PageMeta>) {
    onChange({ pages: value.pages.map((page, i) => i === index ? { ...page, ...patch } : page) });
  }

  return <Panel title="Pages & SEO" description="Browser titles and meta descriptions for the fixed pages.">
    <div className="space-y-3">
      <Field label="Page">
        <Select value={selected} onChange={e => setSelected(Number(e.target.value))}>
          {value.pages.map((page, index) => <option key={page.path} value={index}>{page.path === '/' ? 'Home' : page.path}</option>)}
        </Select>
      </Field>
      {value.pages.map((page, index) => selected === index && <div key={page.path} className="space-y-4">
        <div className="rounded-lg border border-[#ced0c2] bg-white p-4">
          <p className="mb-2 text-xs text-[#555b4d]">Search preview</p>
          <p className="text-sm">arklabs.my.id{page.path}</p>
          <p className="text-lg text-[#23458e]">{page.title}</p>
          <p className="text-sm text-[#555b4d]">{page.description}</p>
        </div>
        <div className="grid gap-2">
          <Field label="Title"><TextInput value={page.title} onChange={event => updatePage(index, { title: event.target.value })} /></Field>
          <Field label="Description"><TextArea rows={2} value={page.description} onChange={event => updatePage(index, { description: event.target.value })} /></Field>
        </div>
      </div>)}
    </div>
    <p className="text-xs text-[#6b7063]">Page routes are defined in code. Case study pages get their title and description from each project automatically, and the home page title falls back to your name and role.</p>
  </Panel>;
}
