# Design System

The published site uses a neo-brutalist skin: warm cream paper, ink outlines, saturated sticker blocks, hard offset shadows and heavy display type. `docs/css/theme.css` owns the tokens and shared building blocks; page stylesheets only add layout.

## Direction

- Reference: retro-comic neo-brutalism — thick ink borders, rounded chunky cards, pink/orange/teal/yellow colour blocks, sticker badges, printed-paper grain.
- Every page shares one palette and one type system. No page-specific accent colours.
- Color scheme follows the operating system until the visitor uses the `.theme-toggle` sticker: the choice persists in `localStorage` (`portfolio-theme`) and applies to every page. `docs/js/theme.js` loads synchronously before `theme.css` so `data-theme` is set before first paint; with JavaScript disabled, the `prefers-color-scheme` fallback still applies.

## Tokens

All tokens live in the first `:root` block of `docs/css/theme.css`; the dark scheme overrides the semantic ones in both the `prefers-color-scheme` block (no manual choice) and the `:root[data-theme="dark"]` block (manual choice). The two dark blocks must stay in sync; `theme-integrity.test.js` compares their token sets. Page stylesheets must not introduce raw colours or font stacks; radii, border widths and shadow offsets use the shared shape tokens.

Fonts are self-hosted from `docs/fonts/` (four latin `woff2` files, loaded by `@font-face` in `theme.css`). The only cross-origin resource is the Font Awesome stylesheet, pinned with a SHA-512 `integrity` hash and `crossorigin="anonymous"` on every page.

| Group | Tokens |
| --- | --- |
| Type | `--font-display` (Archivo Black), `--font-body` (Space Grotesk), `--font-mono` (Space Mono) |
| Paper | `--paper`, `--paper-2`, `--surface`, `--surface-2`, `--field` |
| Ink | `--ink`, `--ink-2`, `--ink-3`, `--on-accent`, `--inverse`, `--on-inverse`, `--panel-ink`, `--panel-paper` |
| Stickers | `--pink`, `--orange`, `--teal`, `--blue`, `--yellow`, `--lime`, `--red` |
| Accent text | `--accent-ink`, `--focus` |
| Shape | `--bw`, `--bw-thin`, `--bw-hair`, `--bw-bold`, `--radius`, `--radius-sm`, `--radius-xs`, `--radius-lg`, `--radius-pill`, `--shadow`, `--shadow-sm`, `--shadow-lg` |
| Rhythm | `--space-1` … `--space-8`, `--measure`, `--max` |
| Motion | `--dur`, `--ease` |
| Surface | `--stage`, `--dot`, `--grain`, `--grain-opacity`, `--grain-blend` |

Rules:

- Body copy uses `--ink` or `--ink-2`; muted metadata may use `--ink-3` (4.8:1 or better on paper in both schemes).
- Coloured text on paper uses `--accent-ink`, never the raw sticker colour.
- Text inside a sticker uses `--on-accent`.
- Footers and other always-dark surfaces use `--inverse` / `--on-inverse`, so links stay readable in both schemes.
- Bright panels that stay saturated in both schemes (category heroes, the Doom poster) use the fixed `--panel-ink` / `--panel-paper` pair for their type shadow, borders and CTAs.

## Typography

- Display face: page titles, cards, panel headings. Uppercase, `line-height: 0.88–0.96`, negative tracking.
- Body: Space Grotesk, `line-height: 1.65`, `max-width: var(--measure)` for prose.
- Labels: Space Mono uppercase with `0.14em` tracking for eyebrows, dates, badges and buttons.
- Titles use `text-wrap: balance`; long identifiers set `overflow-wrap: anywhere` on the container.

## Components

- `.sticker`: pill badge with ink outline, hard shadow and `.sticker--pink` / `--orange` / `--lime` modifiers.
- `.theme-toggle`: interactive sticker that flips light/dark. One per page, 44px minimum target, `aria-pressed` reflects dark mode, and its visible label and icon show the current scheme.
- `.label`, `.meta-label`, `.eyebrow`: monospaced uppercase metadata.
- `.skip-link` / `.visually-hidden`: keyboard bypass and screen-reader-only text.
- Buttons: 44px minimum target, ink outline, hard shadow, translate on hover, visible `:focus-visible` ring. Focus colour flips to `--on-inverse` on footers and `--panel-ink` on saturated panels.
- Pages own their component class names (`tab-btn`, `content-card`, `collection-card`, `cve-entry`, `cve-card`, `col-emblem`); `theme.css` supplies the shared look.
- **Collection hubs** (`conferences/`, `podcasts/`, `publications/`, `television/`, `volunteering/`, `accolades/`) share `css/collections.css` and `js/collections.js`. Each page sets `data-collection` / `data-accent` / `data-root` on `<body>`, has its own display headline, sticker emblem and copy, and renders its cards, search and year filter from `window.ContentData`. A first un-filtered record is promoted to a full-width featured card. Cards open the unified viewer (`content-viewer.html?type=…&id=…`) except the HackerOne #1 accolade, which opens `hackerone-2026.html`.
- **CVE hub + case files**: `cves.html` renders a severity-accented searchable/filterable card grid; `cves.html?id=<id>` switches the same page into an individual case file with CVSS score panel, facts rail, timeline, CISA enrichment and references. Both live in `css/cves.css` and `js/cves.js`.
- **Individual viewer**: `content-viewer.html` keeps its query-based route and markdown archive reader, but sets `data-content-type` on the body for per-type accent colours, an animated type emblem and accent rails/summary border.

## Homepage layout

The homepage uses an editorial rhythm borrowed structurally, not visually, from long-form personal sites:

- A slim, non-sticky `.site-mast`: wordmark/handle left, mono nav, outlined Connect CTA. Below 721px the nav becomes a compact second row; every link keeps a 44px target.
- A compact `.hero-proof` box under the podcast line surfaces the #1 HackerOne BBP result above the fold and links to the full strip. Below the hero, a full-width `.story-callout` banner links to `hackerone-2026.html`; it is followed by a full-bleed hairline `Honors & affiliations` strip: eight linked tiles, 8-up at wide screens, 4-up on tablets and 2-up on phones, plus a `.strip-more` bar linking to `leaderboards.html`.
- A `Focus` band on the surface token then frames three practice areas (AI red teaming, security research, talks & media) under a display “What I do” heading, with hairline dividers and direct archive links. A compact podcast band follows with three outlined platform boxes (Website, Apple Podcasts, Spotify).
- `01 / Archive` and `02 / Contact` kickers sit above the main archive and closing band. The Play section is labelled without a number because it is a secondary break, not the primary archive.
- The archive keeps thick sticker cards but gets a 320px minimum track and a wider 1400px page at ≥1201px, so cards stay readable rather than collapsing into a tight three-up wall. A `.section-links` row above the tabs links to each collection hub. The game/archive split stacks below 1200px. The newest archive item spans the full grid as an editorial lead with a Latest tag; the visible result count sits beside the Published work heading.
- A `.contact-band` closes the page with a display heading and outlined link buttons; the dark `.footer-inner` is a three-column colophon.
- Hairline = structure (mast, section boundaries, strip grid, closing band, colophon). Thick borders, radii and hard shadows = sticker objects (cards, tabs, buttons, Doom). Tokens: `--rule`, `--page-gutter`, `--bw-hair`, `--shadow-sm`, `--radius-xs`.

## Skeleton motifs

Original line art ships in `docs/img/skeletons.svg` (`skull-sticker`, `skull-line`, `bones-line`, `skeleton-line`, `dino-rex-line`, `dino-longneck-line`) and `docs/img/skeleton-pattern.svg` (a mask tile that mixes skulls, bones and the two dinosaur outlines).

- Stickers use `.skull-sticker`: fixed cream/ink artwork, `pointer-events: none`, positioned per page.
- The masthead logo is an inline `.moose-mark`: a custom sticker badge with plush brown fur, an oversized tan muzzle, broad two-lobed brown antlers, dark ear insets, and a hard ink shadow. It replaces the system emoji, uses fixed mascot tokens plus the light/dark ink outline, is `aria-hidden` and pointer-transparent, and scales from 56px to 126px.
- The paper field below the podcast band carries four faint space sketches (a robot on a ringed planet and an orbiting probe in the archive rail, plus podcast and contact probes), all decorative and pointer-transparent, hidden below 1200px. The homepage also adds two large line-art dinosaurs, `.hero-dino--rex` (orange) and `.hero-dino--longneck` (teal), above the skeleton at 16% opacity. They are decorative, pointer-transparent and hidden below 1240px where the hero copy needs the width.
- Background texture uses `.skeleton-band` (bottom strip), `.skeleton-band--top` (footer strip) or `.skeleton-patterned` (full overlay). The pattern is a CSS mask coloured by `--pattern-ink`, so the skulls, bones and dinos follow the light/dark tokens.
- Every decorative SVG is `aria-hidden="true"` and carries no meaning. Assets are local; `<use>` references must resolve to a symbol in the sprite.

## Grain

`body::after` paints a fixed, non-interactive SVG turbulence tile at 7% (light) or 9% (dark). It must stay `pointer-events: none` and must not be given a background colour.

## Dark scheme

The dark blocks in `theme.css` override `--paper`, surfaces, ink, accent text, focus and grain. Saturated stickers, `--inverse`/`--on-inverse` and `--panel-ink`/`--panel-paper` intentionally stay fixed: a black footer and a black outline on a pink poster read correctly in both schemes. The automated contrast test asserts every semantic pair at 4.5:1 or better in both schemes.

The visitor's toggle sets `data-theme="light"` or `data-theme="dark"` on `<html>` and wins over the operating system on reload. Clearing `portfolio-theme` returns control to `prefers-color-scheme`. The label names the current scheme and the icon matches it (sun for light, moon for dark).

## Adding a page

1. Load `js/theme.js` before `theme.css` (with `../` on nested pages), then link `theme.css` before the page stylesheet; the fonts ship inside it.
2. Load Font Awesome only if icons are used.
3. Add `<html lang>`, the viewport meta, one `<h1>`, a skip link and a `main` landmark whose id the skip link targets. Give the target `tabindex="-1"` so focus lands there.
4. Add one `[data-theme-toggle]` button in the page chrome; the shared controller wires it.
5. Add the page to `SITE_PAGES` in `__tests__/theme-integrity.test.js` and `PAGES` in `__tests__/theme.spec.js`.
6. Keep raw colours out of the page stylesheet; extend tokens in `theme.css` if a new semantic colour is genuinely needed.

## Guardrails

```bash
npm test              # jest, including theme-integrity.test.js
npm run test:e2e      # playwright: behaviour + theme.spec.js
```

`theme-integrity.test.js` checks theme boot before styles, one toggle per page, stylesheet order, retired skin removal, self-hosted font files, third-party stylesheet SRI, internal link resolution, asset existence, raw-colour drift, token declarations, dark-scheme parity/coverage, contrast ratios, heading order, landmarks, skip targets, target-blank isolation and unsafe schemes. `theme.spec.js` exercises every page at 320/375/768/1024/1440px in light and dark: overflow, applied palette, real font loading, text, icon and focus-ring contrast, icon-only 44px targets, accessible names, skip-link focus, tab state and live status, DOM reference integrity, 200% text reflow including the Doom poster, theme toggle persistence/system precedence/no-JS fallback, forced colors, reduced motion and console errors. The existing `e2e.spec.js` remains the behaviour guard for search, filters, case files and the Doom panel.
