import type { ImageMetadata } from 'astro';
import avatarSrc from '../assets/images/anting-yu.png';

// Every string below is copied verbatim from legacy index.html (LEGACY_REF) or, where marked, from the
// Framer site (D18). Do not reword (D7).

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
  quote?: string[]; // paragraphs; absent = no quote yet (name and role only)
  name: string;
  role: string;
  href?: string; // the person's profile, linked from their name
}

export interface Cta {
  heading: string;
  buttonLabel: string;
}

export const hero: Hero = {
  avatar: { src: avatarSrc, alt: 'Anting Yu' },
  badge: 'Open to Work',
  heading: "Hi, I'm Anting, a product designer who builds.",
  subtitle: 'Designing for crypto, e-commerce and insurance, and now building what I design.',
};

export const sections: Record<'caseStudies' | 'expertise' | 'tools' | 'recommendations', HomeSection> = {
  caseStudies: { heading: 'Case Studies' },
  expertise: { heading: 'Expertise' },
  tools: { heading: 'Tools' }, // Framer home section (D18)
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

// Recommendations (D18, owner 2026-12-09): quotes and attribution verbatim from the Framer site's
// recommendation slider. The legacy HTML had Lee Carter's quote under Tara O'Sullivan's name; fixed.
// Janet Lee's quote on Framer was the placeholder "TBD": name and role only until she supplies one.
export const recommendations: Recommendation[] = [
  {
    quote: [
      '“An-Ting is a user-centred design thinker. She approaches every piece of work focussing on the value to the customer and uncovering opportunities to improve user experiences.',
      'An-Ting not only proactively seeks feedback but also incorporates it in her work giving it the time & consideration needed. An-Ting would be a great addition to any design team.”',
    ],
    name: "Tara O'Sullivan",
    role: 'Senior Product Designer',
    href: 'https://www.linkedin.com/in/tara-osullivan/overlay/about-this-profile/',
  },
  {
    quote: [
      '“An-Ting is a very hard working and thorough designer. She impressed me with her work ethic and output project after project while working really well with the rest of the design team and her stakeholders.',
      'An-Ting showed enormous growth in her time with Kingfisher and would be a strong member of any team that she finds her self in. I would recommend An-Ting to any company that is looking for a strong user centric UX designer.”',
    ],
    name: 'Lee Carter',
    role: 'UX Design Lead of Kingfisher',
  },
  { name: 'Janet Lee', role: 'Product Manager of BTSE' },
];

export const cta: Cta = {
  heading: "Let's Work Together!",
  buttonLabel: 'Get in Touch',
};
