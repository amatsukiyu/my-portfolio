import type { ImageMetadata } from 'astro';
import avatarSrc from '../assets/images/anting-yu.png';

// Every string below is copied verbatim from legacy index.html (LEGACY_REF). Do not reword (D7).

export interface Hero {
  avatar: { src: ImageMetadata; alt: string };
  badge: string;
  heading: string;
  subtitle: string;
}

export interface HomeSection {
  heading: string;
  label?: string; // legacy index.html has no section labels, so none is set
}

export interface Recommendation {
  quote?: string;
  name: string;
  role: string;
}

export interface Cta {
  heading: string;
  buttonLabel: string;
}

export const hero: Hero = {
  avatar: { src: avatarSrc, alt: 'Anting Yu' },
  badge: 'Open to Work',
  heading: "Hi, I'm Anting, a passionate product designer now based in Taipei",
  subtitle: 'Outcome-oriented product designer with 8+ years experience',
};

export const sections: Record<'caseStudies' | 'expertise' | 'recommendations', HomeSection> = {
  caseStudies: { heading: 'Case Studies' },
  expertise: { heading: 'Expertise' },
  recommendations: { heading: 'Recommendations' },
};

// Unique tags in legacy order (the legacy duplicated each track for the marquee loop).
export const expertise: string[] = [
  'UX Design',
  'UI Design',
  'Product Design',
  'Design Systems',
  'Information Architecture',
  'Design Sprint',
  'Interaction Design',
  'User Testing',
  'Usability Testing',
  'UX Research',
  'Web & App Design',
  'Mentoring',
];

export const recommendations: Recommendation[] = [
  {
    quote: '"An-Ting is a very hard working and thorough designer. She impressed me with her work ethic and output project after project while working really well with the rest of the design team and her stakeholders. An-Ting showed enormous growth in her time with Kingfisher and would be a strong member of any team that she finds her self in. I would recommend An-Ting to any company that is looking for a strong user centric UX designer."',
    name: "Tara O'Sullivan",
    role: 'Senior Product Designer',
  },
  { name: 'Lee Carter', role: 'UX Design Lead of Kingfisher' },
  { name: 'Janet Lee', role: 'Product Manager of BTSE' },
];

export const cta: Cta = {
  heading: "Let's Work Together!",
  buttonLabel: 'Get in Touch',
};
