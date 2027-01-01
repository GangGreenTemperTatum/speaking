# Ads Dawson - Speaking Repository

This repository contains materials from various speaking engagements, podcast appearances, publications, and television segments related to AI/ML security.

Visit the [GitHub Pages site](https://ganggreentempertatum.github.io/speaking/) to browse content in a user-friendly format.

- [Ads Dawson - Speaking Repository](#ads-dawson---speaking-repository)
  - [Contents](#contents)
  - [Adding New Content](#adding-new-content)
    - [Adding a Conference Talk](#adding-a-conference-talk)
    - [Adding a Podcast Appearance](#adding-a-podcast-appearance)
    - [Adding a Publication](#adding-a-publication)
    - [Adding a Television Appearance](#adding-a-television-appearance)
    - [Adding a CVE](#adding-a-cve)
  - [Development](#development)
    - [Local Development](#local-development)
    - [Testing Locally](#testing-locally)
  - [License](#license)

## Contents

- **Conference Talks**: Presentations, slides, and materials from conference appearances — section hub at [conferences/index.html](https://ganggreentempertatum.github.io/speaking/conferences/index.html)
- **Podcasts**: Co-host role on the [Critical Thinking - Bug Bounty Podcast](https://www.criticalthinkingpodcast.io/) (Oct 2026–Present), plus guest podcast appearances with links to episodes — hub at [podcasts/index.html](https://ganggreentempertatum.github.io/speaking/podcasts/index.html)
- **Publications**: Links to articles, papers, and other publications — hub at [publications/index.html](https://ganggreentempertatum.github.io/speaking/publications/index.html)
- **Television**: TV and video appearances related to AI/ML security — hub at [television/index.html](https://ganggreentempertatum.github.io/speaking/television/index.html)
- **Volunteering & Accolades**: Community work, recognition and boards — hubs at [volunteering/index.html](https://ganggreentempertatum.github.io/speaking/volunteering/index.html) and [accolades/index.html](https://ganggreentempertatum.github.io/speaking/accolades/index.html)
- **CVEs**: Published CVE records from coordinated vulnerability disclosures — browse the hub at [cves.html](https://ganggreentempertatum.github.io/speaking/cves.html) and open individual case files at `cves.html?id=<id>`
- **Section pages**: All non-CVE collections are data-driven hubs rendered by `js/collections.js` from `js/content-data.js`, with search/year filtering and links to the unified individual viewer (`content-viewer.html?type=…&id=…`). The homepage archive remains the cross-section search utility and links to each hub.
- **HackerOne #1**: 2026 year-end US Country Leaderboard capture and evidence at [hackerone-2026.html](https://ganggreentempertatum.github.io/speaking/hackerone-2026.html)
- **Event leaderboards**: HackerOne Live Hacking Events and Meta bug bounty boards at [leaderboards.html](https://ganggreentempertatum.github.io/speaking/leaderboards.html)
- **Arcade break**: a playable Doom shareware episode embedded in the homepage — opt-in, nothing downloads until you press Play

## Adding New Content

### Adding a Conference Talk

1. Create a new directory in the appropriate location under `/docs/conferences/{organization}/{year}/{month or event-name}/`
2. Add your presentation files (PDFs, slides, images) to this directory
3. Create a README.md file with the following information:
   ```markdown
   # {Conference Name} - {Year}

   ## {Talk Title}

   **Date**: {Date of presentation}
   **Location**: {Physical location or "Virtual"}

   ### Description

   Brief description of the talk (1-2 paragraphs)

   ### Files

   - [Presentation Slides (PDF)]({filename})
   - [Additional Resources]({filename})

   ### Abstract

   The full abstract of your talk goes here.

   ### Links

   - [Conference Website]({url})
   - [Recording (if available)]({url})
   ```
4. Update the `docs/js/content-data.js` file to include your new talk in the `conferences` array:
   ```json
   {
     "id": "org-name-year",
     "name": "Organization Name",
     "path": "org-name",
     "year": "YYYY",
     "icon": "fas fa-icon-name",
     "description": "Brief description"
   }
   ```
5. Run `npm run build` to update the site content

### Adding a Podcast Appearance

1. Create a new directory under `/docs/podcasts/{podcast-name}/`
2. Create a README.md file with the following:
   ```markdown
   # {Podcast Name}

   ## Episode: {Episode Title}

   **Date**: {Release date}
   **Host**: {Host name}

   ### Description

   Brief description of the podcast episode and what was discussed.

   ### Links

   - [Listen on {Platform}]({url})
   - [Podcast Website]({url})

   ### Show Notes

   Include any relevant show notes or timestamps here.
   ```
3. Update the `docs/js/content-data.js` file to include your new podcast in the `podcasts` array

### Adding a Publication

1. For external publications, simply update the `docs/js/content-data.js` file to include the new publication in the `publications` array
2. For published books or book chapters, create a directory under `/docs/books/{publisher}/{book-name}/` and include relevant materials

### Adding a Television Appearance

1. Create a new directory under `/docs/television/{show-name}/`
2. Create a README.md file with details about the appearance
3. Add any screenshots, promotional materials, or links to the recording
4. Update the `docs/js/content-data.js` file to include your new TV appearance

### Adding a CVE

CVE records are stored in the `cves` array in `docs/js/content-data.js` and rendered on `docs/cves.html`.

1. Fetch the authoritative CVE data from `https://cveawg.mitre.org/api/cve/CVE-XXXX-XXXXX`
2. Add an entry to the `cves` array in `docs/js/content-data.js` with all required fields:
   - `id`, `cveId`, `title`, `organization`, `product`, `description`
   - `reportContext` (researcher-provided context from the HackerOne report)
   - `reportUrl` (link to the original HackerOne report)
   - `cvss` object (score, severity, vector, individual metrics)
   - `cisaEnrichment` if available
   - `references` array with links to CVE record, MITRE JSON, vendor advisories, and original report
   - `featured: true` to show on the homepage
3. Run `npm run build` to regenerate content.json
4. Run `npm test` and update test assertions if the expected CVE count changed (see `__tests__/content-data.test.js`)

## Development

### Local Development

1. Clone this repository
2. Install dependencies: `npm install`
3. Build the content JSON: `npm run build`
4. Start the local server: `npm start`
5. Open your browser to http://localhost:8081

### Design and tests

The site uses one shared neo-brutalist design system. Tokens, components, the dark scheme and the page checklist are documented in [DESIGN.md](DESIGN.md). `npm test` runs the Jest suites, including theme integrity; `npm run test:e2e` runs Playwright across Chromium, Firefox and WebKit. [TESTING.md](TESTING.md) covers what each suite proves and how to smoke-test locally.

## License

Copyright © Ads Dawson. All rights reserved.
