import serviceData from '../../content/services.json' with { type: 'json' };

/**
 * Services are derived from work that already exists in the portfolio:
 * mobile apps, fintech/payment flows, backend and API work, business software,
 * and web interfaces. Proof links point at the case studies, not at claims.
 */
export type Service = {
  slug: string;
  title: string;
  summary: string;
  detail: string;
  includes: string[];
  proof: { slug: string; label: string }[];
  media: { src: string; alt: string };
};

export type ProcessStep = {
  title: string;
  detail: string;
};

export const services: Service[] = serviceData.services;
export const processSteps: ProcessStep[] = serviceData.processSteps;
