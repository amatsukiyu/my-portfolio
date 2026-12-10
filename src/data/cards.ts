import { getCollection } from 'astro:content';
import { hubCard, hubHref } from './internal-tools';

// Every case-study card in card order (home grid and /projects). Grouped entries (D17) get no card of
// their own: their hub has one. Drafts get no link.
export async function getProjectCards() {
  const entries = (await getCollection('caseStudies')).filter((entry) => !entry.data.group);
  return [
    ...entries.map((entry) => ({ href: entry.data.draft ? null : `/projects/${entry.id}.html`, card: entry.data.card })),
    { href: hubHref, card: hubCard },
  ].sort((a, b) => a.card.order - b.card.order);
}
