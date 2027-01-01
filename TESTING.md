# Testing Guide

## Commands

```bash
npm test            # jest: data, markdown, viewer and theme integrity
npm run test:e2e    # playwright: behaviour and theme, all three browsers
npm run build       # regenerate docs/data/content.json after data edits
```

Playwright starts `npx http-server docs -p 8081` itself. A browser suite covers Chromium, Firefox and WebKit; the Doom panel boots the shareware runtime, so the suite is serialized and takes a few minutes.

## What the suites cover

| Suite | Covers |
| --- | --- |
| `__tests__/content-data.test.js` | Content collections stay populated and valid |
| `__tests__/markdown-rendering-node.test.js`, `title-rendering.test.js`, `content-viewer.test.js` | Markdown, links, images and title handling |
| `__tests__/theme-integrity.test.js` | Theme boot before styles, one toggle per page, stylesheet order, self-hosted fonts, SRI on third-party stylesheets, internal link resolution, published-site size and URL-safe names, skeleton/dino/moose asset/use integrity, raw-colour drift, token declarations, retired skin, dark-scheme parity/coverage, contrast, heading order, landmarks, homepage editorial layout, skip targets, safe external links |
| `__tests__/e2e.spec.js` | Search and filters, tab switching, case-file routes, narrow viewports, Doom panel lifecycle |
| `__tests__/theme.spec.js` | Every page at 320/375/768/1024/1440px in light and dark: overflow, palette, real font loading, text/icon/focus contrast, icon touch targets, accessible names, skip focus, tab and live-status state, archive lead selection, DOM references, skeleton/dino/moose/space motif rendering, 200% text reflow (including the Doom poster), theme toggle keyboard/persistence/system precedence, forced colors, reduced motion, console errors |

The design contract lives in [DESIGN.md](DESIGN.md).

## Manual smoke check

```bash
npm start           # http://127.0.0.1:8081
```

Check the mast, honors strip, focus band, podcast platform boxes, section kickers, contact band and colophon on the homepage. Then check `cves.html` (grid + `?id=` case file), a `content-viewer.html` record, `404.html`, and the `conferences/`, `podcasts/`, `publications/`, `television/`, `volunteering/`, `accolades/` section hubs. Use the Light/Dark sticker on each page and reload to confirm the choice persists. Then clear `portfolio-theme` and switch the operating system scheme to confirm the automatic fallback. Verify no horizontal scrolling at phone width and that keyboard focus is visible.

## Troubleshooting

- Port already in use: stop the other server. Playwright only reuses a server when `CI` is unset.
- Stale CSS: hard-reload (`Cmd+Shift+R` / `Ctrl+Shift+R`) or use a private window; `http-server` caches for an hour.
- Doom fails to boot offline: the runtime is only fetched after Play; a failed load shows a retry message and is covered by `e2e.spec.js`.
