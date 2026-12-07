import type { Project } from '../content/projects';
import type { Service, ProcessStep } from '../content/services';
import type { ExperienceEntry, ExpertiseEntry, Profile, Education } from '../content/profile';

export type PageMeta = {
  path: string;
  title: string;
  description: string;
};

export type ContentSections = {
  projects: { projects: Project[] };
  profile: {
    profile: Profile;
    education: Education;
    background: string;
    experience: ExperienceEntry[];
    expertise: ExpertiseEntry[];
  };
  services: { services: Service[]; processSteps: ProcessStep[] };
  site: { pages: PageMeta[] };
};

export type SectionKey = keyof ContentSections;

export const SECTION_LABELS: Record<SectionKey, string> = {
  projects: 'Projects',
  profile: 'Profile',
  services: 'Services',
  site: 'Pages & SEO',
};
