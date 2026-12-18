import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Non-empty and no leftover template slot.
const filled = z.string().trim().min(1).refine((s) => !s.includes('{{'), 'Unfilled template slot "{{…}}"');
const metric = z.object({ value: filled, label: filled });

const caseStudies = defineCollection({
  loader: glob({ base: './src/content/case-studies', pattern: '*.mdx' }),
  schema: ({ image }) =>
    z.object({
      draft: z.boolean().default(false),       // true = not built yet (S4 creates all five as drafts)
      // Set = part of a hub (D17): no own home card (the hub has one), and Next-case stays inside the group.
      group: z.enum(['internal-tools']).optional(),
      title: filled,                           // h1 (legacy .project-hero h1)
      seoTitle: filled,                        // <title> = `${seoTitle} | Anting Yu`
      label: filled,                           // legacy .project-hero-label
      summary: filled,                         // legacy .project-hero-desc
      // mobile = focal crop below 768px; animation = the live NextStepHero stage of an Internal Tools system
      // (src stays its still final frame: no-JS / reduced-motion fallback and the card picture)
      hero: z.object({ src: image(), alt: filled, mobile: image().optional(), animation: z.enum(['csr', 'pa', 'ar']).optional() }),
      client: z.enum(['btse']).optional(),     // real client wordmark shown above the hero label (only BTSE has one)
      meta: z.array(z.object({ label: filled, value: filled })).min(4).max(5),
      card: z.object({                         // home-page card (D6: exists by construction)
        order: z.number().int().positive(),
        industry: filled,
        title: filled,
        blurb: filled,
        role: z.string().min(1).optional(),      // her role, shown as one quiet line on the card; must match the page's Role meta row
        image: z.object({ src: image(), alt: filled }),
        metrics: z.array(metric).max(3).default([]),
      }),
    }),
});

export const collections = { caseStudies };
