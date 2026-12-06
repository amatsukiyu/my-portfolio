# Anting Yu - Product Designer

Source for the *Anting Yu - Product Designer* portfolio site: a static Astro site with case studies, a contact page and a design-system page (`/system.html`).

## Stack

| Package | Version |
|---|---|
| Node | 26.x (`.nvmrc`, `engines.node`) |
| Astro (static output) | 7.4.14 |
| `@astrojs/mdx` | 8.1.6 |
| `@astrojs/react` | 7.1.9 |
| React / React DOM | 19.3.1 |
| Tailwind CSS (via `@tailwindcss/vite`) | 4.3.5 |
| shadcn/ui (CLI 4.24.1, style `radix-nova`, on `radix-ui` 1.8.2) | — |
| Geist Sans / Geist Mono (`@fontsource-variable`, self-hosted) | 5.3.1 |

All dependencies are pinned to exact versions; install with `npm ci`.

## Architecture

Styling flows in one direction:

```
tokens tier 1  →  tokens tier 2  →  components/ui  →  components/portfolio  →  pages
(primitives)      (semantic)        (generic)          (domain)                 (routes + content)
```

- **Tier 1 tokens** (`src/styles/tokens.css`): raw primitives — a neutral scale, the lime brand colour and status hues. Nothing outside the tokens file references them.
- **Tier 2 tokens** (same file): shadcn-compatible semantic variables (`--background`, `--foreground`, `--muted-foreground`, `--primary`, `--border`, `--ring`, …) defined for light (`:root`) and dark (`.dark`), plus `--brand` / `--brand-text` and status tokens (`--success`, `--warning`, `--info`, `--danger`, each with `-foreground` and `-subtle`). Every text/background pair meets WCAG AA.
  - `--brand` (lime `#C8FF00`) is decorative only: fills, dots, underlines. Green text uses `--brand-text`. The brand colour is never shadcn's `--accent`, which stays the neutral hover surface.
- **Theme mapping** (`src/styles/global.css`): `@theme inline` maps the tier-2 variables to Tailwind colours (`bg-background`, `text-muted-foreground`, `bg-brand`, …). `@theme` replaces Tailwind's default text sizes with a nine-step scale (12/13/14/16/18/24/32/48/64 px) and defines `max-w-page` and the `label-mono` utility. Components use tier-2 utilities only.
- **`src/components/ui`**: shadcn/ui primitives (Badge, Button, Card, Separator, Tooltip, Tabs, NavigationMenu, Sheet), adjusted to the type scale and to 44 px touch targets. They render as static HTML unless a `client:*` directive hydrates them.
- **`src/components/portfolio`**: the portfolio domain — Navbar, Footer, case-study sections, cards, image blocks — composed from `ui` primitives and tier-2 utilities.
- **Pages** (`src/pages`): the home, contact and design-system pages, and `projects/[slug].astro`, which renders every case study through `CaseStudyLayout`.

### Folder rule

- `components/ui` holds generic primitives with no domain meaning; it is one shared layer.
- Each domain gets its own folder (`portfolio/` now, others later), and domains never import each other.
- Anything two domains need is generalised into `ui`, and each domain composes on top of it.
- `components/demos` is for standalone interactive works.

### Content

- Case studies are MDX files in `src/content/case-studies/`, validated by the Zod schema in `src/content.config.ts` (title, summary, hero image, four meta pairs, and the home-page card). A schema violation fails the build.
- New case studies start from `src/templates/case-study.mdx`. Every field is a `{{SLOT}}`: a slot left in the frontmatter or in body text fails the build. Slots inside component attributes are not caught by the build, so search the file for `{{` before publishing.
- Images live in `src/assets/images/` and are rendered with `astro:assets` as responsive WebP `srcset`s.

### Colour mode

Light and dark follow the system setting. A blocking inline script at the top of `<head>` sets the `.dark` class on `<html>` before first paint (no flash); the navbar toggle overrides the system and remembers the choice in `localStorage` (`theme`).

## Commands

| Command | What it does |
|---|---|
| `npm ci` | Install the exact pinned dependencies |
| `npm run dev` | Start the Astro dev server |
| `npm run build` | Build the static site into `dist/` |
| `npm run serve` | Build, then serve `dist/` at `http://127.0.0.1:8002` |

## URL scheme

`build.format: 'file'` and `trailingSlash: 'never'`, with no redirects:

| Page | URL |
|---|---|
| Home | `/` and `/index.html` |
| Contact | `/contact.html` |
| Case study | `/projects/<slug>.html` (the MDX file name) |
| Design system | `/system.html` |
| Standalone demos | `/projects/hud-demo.html`, `/projects/zmo-home.html` (served unchanged from `public/`) |

Built assets (images, CSS, fonts) are emitted under `/_astro/` with hashed file names.

## Repository notes

The root-level `index.html`, `contact.html`, `projects/*.html`, `partials/`, `css/style.css`, `js/main.js`, `build.py` and `serve.py` are the previous hand-written version of the site. They are outside `src/` and `public/`, so Astro does not build them.
