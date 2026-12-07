import profileData from '../../content/profile.json' with { type: 'json' };

export type Profile = {
  name: string;
  role: string;
  location: string;
  email: string;
  github: string;
  linkedin: string;
  instagram: string;
  dexotic: string;
  portfolio: string;
  intro: string;
  about: string;
};

export type Education = {
  degree: string;
  school: string;
  gpa: string;
  scale: string;
  thesis?: string;
};

export type ExperienceEntry = {
  organization: string;
  role: string;
  description: string;
  sourceIds: string[];
  /** Published start–end string, e.g. '2023 — now'. Left unset until dates are confirmed. */
  period?: string;
  current?: boolean;
};

export type ExpertiseEntry = {
  name: string;
  detail: string;
};

export const profile: Profile = profileData.profile;
export const education: Education = profileData.education;
export const background: string = profileData.background;
export const experience: ExperienceEntry[] = profileData.experience;
export const expertise: ExpertiseEntry[] = profileData.expertise;
