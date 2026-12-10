import type { ImageMetadata } from 'astro';
import cardImage from '../assets/images/internal-tools-card-stage.png';

// Internal Tools hub (D17). Every sentence is sourced in the private hub copy draft; do not reword
// or add facts here without the owner (D7).

export const hubHref = '/projects/internal-tools.html';

export const hub = {
  name: 'Internal Tools',
  title: 'Replacing a company\'s hard-to-maintain internal apps with connected systems that cut manual work',
  seoTitle: 'Internal Tools - E-commerce Operations',
  label: 'Internal tools · E-commerce operations',
  roles: ['Product manager', 'Product designer', 'Front end, built with AI'],
  summary:
    'As product manager and designer, I took three systems from audit to launch between September and December 2026, and built the front end of two of them myself with AI. Sales now send 10 purchase orders in one go instead of one at a time.',
  context: [
    'At a Taiwanese e-commerce operations company, internal requests ran on AppSheet apps that had become costly to maintain. I led their rebuild as separate web systems, each with its own users and launch. Purchase Approval went live on 15 September 2026 and Access Requests on 28 October 2026. Customer & Supplier Records went live on 2 December 2026, and Org Data, the layer they all draw on, is in progress.',
    'On Purchase Approval and Access Requests I was the product manager and designer and built the front end with AI, working with one back-end engineer.',
  ],
  map: {
    heading: 'From partnership to the ERP',
    intro: 'How a partner, a purchase order and an order move through the company, and where my systems sit. Highlighted systems open their case studies.',
    flowLabel: 'Flow from partnership to the ERP',
    // Main flow, left to right (top to bottom on narrow screens). `input` = an outside source feeding that step.
    flow: [
      {
        kind: 'outside',
        title: 'Customers & suppliers',
        body: 'Brands the company operates for, sales channels and suppliers. Partnership starts here.',
      },
      {
        kind: 'mine',
        n: '01',
        title: 'Customer & Supplier Records',
        body: 'Sets up customers and suppliers. Approved suppliers move on to purchasing.',
        input: { title: 'Government registry', body: 'Auto-fills company data' },
        href: '/projects/customer-supplier-records.html',
      },
      {
        kind: 'mine',
        n: '02',
        title: 'Purchase Approval',
        body: 'Sales raise a PO, managers approve, and the logistics receiving team is the final step.',
        href: '/projects/purchase-approval.html',
      },
      {
        kind: 'system',
        title: 'Warehouse',
        body: 'Receives the goods and confirms receipt.',
      },
      {
        kind: 'system',
        title: 'OMS',
        body: 'Orders, shipping and returns. Exchanges data with warehouse logistics; accounting goes back to the ERP.',
        input: { title: 'Marketplaces & channels', body: 'Send orders' },
      },
    ],
    erp: { title: 'ERP (third-party accounting)', body: 'Exchanges data with every system above.' },
    access: {
      title: 'Access Requests',
      body: 'A cross-cutting layer: decides who can use nearly 60 systems, including marketplace back-ends.',
      href: '/projects/access-requests.html',
    },
    org: {
      title: 'Org Data',
      body: 'Departments, with sales split into groups by brand. Approval chains in all three systems are computed from it.',
      status: 'In progress',
    },
    tags: { mine: 'My system', system: 'Company system', outside: 'Outside', layer: 'Layer', base: 'Base', feeds: 'Feeds' },
    legend: {
      mine: 'My systems',
      system: 'Other company systems',
      outside: 'Outside the company',
      link: 'Opens the case study',
    },
    linkLabel: 'View case study',
  },
  rules: {
    intro: 'The systems were built separately, but they follow the same rules.',
    items: [
      {
        title: 'Approvers come from org data',
        body: "Approvers aren't typed in or hard-coded. Every approval chain is computed from the org data: departments, with sales split into groups by brand.",
      },
      {
        title: 'Nobody approves their own request',
        body: "If the computed approver is the applicant, the chain moves up one level. Purchase Approval adopted this with internal audit's sign-off, and Access Requests does the same when someone supports a team they manage.",
      },
      {
        title: 'Only the person whose turn it is sees the action',
        body: 'An action button appears only when its conditions are met, so the person whose turn it is sees it and nobody else does. Customer & Supplier Records follows the same rule as the other two.',
      },
      {
        title: 'Aligned, not reinvented',
        body: "For Customer & Supplier Records I approved 13 rules that align its approval chain with Access Requests; they don't apply to purchase orders.",
      },
    ],
  },
};

// The one home-page card for the whole set (D17). Same shape as a case study's `card`.
export const hubCard: {
  order: number;
  industry: string;
  title: string;
  blurb: string;
  image: { src: ImageMetadata; alt: string };
  metrics: { value: string; label: string }[];
} = {
  order: 0,
  industry: 'Product builder · Internal tools',
  title: 'Internal Tools: three systems from spec to shipped code',
  blurb:
    'As product manager and designer, I replaced a company\'s hard-to-maintain AppSheet apps with three connected web systems, and built the front end of two of them myself with AI.',
  image: { src: cardImage, alt: 'Prototype screens from Access Requests and Purchase Approval' },
  metrics: [
    { value: '10', label: 'POs sent in one go (was 1)' },
    { value: 'Daily', label: 'Offboarding check, was a monthly list' },
  ],
};
