# Media archive

Large audio recordings and oversized captures live here instead of `docs/`.

GitHub Pages publishes only `docs/` and has a 1 GB site limit; keeping these
assets outside that tree keeps the published site deployable. Files remain in
the repository for provenance and are linked from the relevant records with
absolute GitHub raw URLs.

- `bbc-outside-source-ethical-hacking-and-ai-2026.mp3` — referenced from `docs/television/bbc/README.md`
- `in-the-wild-ep2-ads-dawson.mp3` — referenced from `docs/podcasts/in_the_wild/README.md`
- `nahamsec-ai-hacker-exfil-zero-clicks-2026.m4a` — archive only
- `cybernews-dangerous-evolution-ai-hacking-2026.m4a` — archive only
- `bbc-outside-source-what-is-ethical-hacking-2026-12-11.mp3` — referenced from `docs/television/bbc/ethical-hacking-2026/README.md`

Do not move these back into `docs/`; `__tests__/theme-integrity.test.js` fails if
the published tree exceeds 950 MB or contains URL-hostile filenames.
