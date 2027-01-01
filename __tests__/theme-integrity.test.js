const fs = require('fs');
const path = require('path');

const DOCS = path.join(__dirname, '..', 'docs');

const SITE_PAGES = [
    'index.html',
    'hackerone-2026.html',
    'leaderboards.html',
    'cves.html',
    'content-viewer.html',
    '404.html',
    'conferences/index.html',
    'podcasts/index.html',
    'publications/index.html',
    'television/index.html',
    'volunteering/index.html',
    'accolades/index.html'
];

const LIVE_CSS = ['theme.css', 'style.css', 'homepage.css', 'cves.css', 'content-viewer.css', 'achievement.css', 'leaderboards.css', 'collections.css'];

const LEGACY_FONT_PATTERNS = [
    /Bangers/i,
    /Comic\+Neue|Comic Neue/i,
    /Press\+Start\+2P|Press Start 2P/i,
    /Audiowide/i,
    /Barlow\+Condensed|Barlow Condensed/i,
    /Source\+Sans\+3|Source Sans 3/i,
    /Roboto\+Mono|Roboto Mono/i
];

function read(relativePath) {
    return fs.readFileSync(path.join(DOCS, relativePath), 'utf8');
}

function cssSource(name) {
    return read(path.join('css', name));
}

function localStylesheetHrefs(html) {
    const hrefs = [];
    for (const match of html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/gi)) {
        hrefs.push(match[1]);
    }
    return hrefs;
}

function localScriptSrcs(html) {
    return [...html.matchAll(/<script\b[^>]*src="([^"]+)"/gi)].map(match => match[1]);
}

function hexToRgb(hex) {
    const value = hex.replace('#', '');
    const expanded = value.length === 3 ? value.split('').map(part => part + part).join('') : value;
    return [0, 2, 4].map(offset => parseInt(expanded.slice(offset, offset + 2), 16));
}

function luminance(hex) {
    const channels = hexToRgb(hex).map(channel => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(foreground, background) {
    const lighter = Math.max(luminance(foreground), luminance(background));
    const darker = Math.min(luminance(foreground), luminance(background));
    return (lighter + 0.05) / (darker + 0.05);
}

function declaredTokens(source) {
    return new Set([...source.matchAll(/(--[a-z0-9-]+)\s*:/gi)].map(match => match[1]));
}

function usedTokens(source) {
    return new Set([...source.matchAll(/var\(\s*(--[a-z0-9-]+)/gi)].map(match => match[1]));
}

function tokenValue(block, token) {
    const match = block.match(new RegExp(`${token}\\s*:\\s*(#[0-9a-f]{3,8})`, 'i'));
    return match ? match[1] : null;
}

describe('Theme integrity', () => {
    test('every site page loads the shared design system before its page stylesheet', () => {
        for (const page of SITE_PAGES) {
            const html = read(page);
            const hrefs = localStylesheetHrefs(html);
            const themeIndex = hrefs.findIndex(href => /(^|\/)theme\.css$/.test(href));

            expect({ page, themeIndex }).toEqual({ page, themeIndex: expect.any(Number) });
            expect(themeIndex).toBeGreaterThanOrEqual(0);
            expect(hrefs.filter(href => /(^|\/)theme\.css$/.test(href))).toHaveLength(1);

            const pageSheets = hrefs.filter(href => /(^|\/)(style|homepage|cves|content-viewer|achievement|leaderboards|collections)\.css$/.test(href));
            expect(pageSheets.length).toBeGreaterThan(0);
            for (const sheet of pageSheets) {
                expect(hrefs.indexOf(sheet)).toBeGreaterThan(themeIndex);
            }
        }
    });

    test('no page still references the retired Y2K skin', () => {
        for (const page of SITE_PAGES) {
            const html = read(page);
            expect(html).not.toMatch(/y2k/i);
        }
        expect(fs.existsSync(path.join(DOCS, 'css', 'y2k.css'))).toBe(false);
        expect(fs.existsSync(path.join(DOCS, 'js', 'y2k.js'))).toBe(false);
    });

    test('every local stylesheet and script referenced by a site page exists', () => {
        for (const page of SITE_PAGES) {
            const html = read(page);
            const base = path.dirname(path.join(DOCS, page));
            const assets = [...localStylesheetHrefs(html), ...localScriptSrcs(html)];

            for (const asset of assets) {
                if (/^(https?:)?\/\//.test(asset) || asset.startsWith('data:')) continue;
                expect({ page, asset, exists: fs.existsSync(path.resolve(base, asset)) }).toEqual({
                    page,
                    asset,
                    exists: true
                });
            }
        }
    });

    test('skeleton motifs are local, resolvable and decorative', () => {
        const sprite = read('img/skeletons.svg');
        const pattern = read('img/skeleton-pattern.svg');
        const bugSprite = read('img/bugs.svg');
        const bugPattern = read('img/bug-pattern.svg');
        for (const [name, source] of [['skeletons.svg', sprite], ['skeleton-pattern.svg', pattern], ['bugs.svg', bugSprite], ['bug-pattern.svg', bugPattern]]) {
            expect({ name, inline: /<script|(?:href|src)=["']https?:|url\(["']?https?:/i.test(source) }).toEqual({ name, inline: false });
        }

        const symbolIds = new Set([...sprite.matchAll(/<symbol[^>]*id="([^"]+)"/g)].map(match => match[1]));
        expect(symbolIds.size).toBeGreaterThan(0);
        for (const id of ['dino-rex-line', 'dino-longneck-line', 'space-robot-planet', 'space-robot-orbit']) {
            expect({ id, present: symbolIds.has(id) }).toEqual({ id, present: true });
        }
        const bugSymbolIds = new Set([...bugSprite.matchAll(/<symbol[^>]*id="([^"]+)"/g)].map(match => match[1]));
        for (const id of ['bug-sticker', 'bug-line']) {
            expect({ id, present: bugSymbolIds.has(id) }).toEqual({ id, present: true });
        }
        expect({ rex: /data-motif="dino-rex"/.test(pattern) }).toEqual({ rex: true });
        expect({ longneck: /data-motif="dino-longneck"/.test(pattern) }).toEqual({ longneck: true });
        expect(cssSource('theme.css')).toMatch(/skeleton-pattern\.svg/);
        expect(cssSource('achievement.css')).toMatch(/bug-pattern\.svg/);

        const symbolSets = new Map();
        for (const page of SITE_PAGES) {
            const html = read(page);
            const base = path.dirname(path.join(DOCS, page));
            for (const match of html.matchAll(/<use\s+href="([^"]+)"/g)) {
                const [asset, fragment] = match[1].split('#');
                const resolved = path.resolve(base, asset);
                expect({ page, asset, exists: fs.existsSync(resolved) }).toEqual({
                    page,
                    asset,
                    exists: true
                });
                const assetKey = path.relative(DOCS, resolved);
                if (!symbolSets.has(assetKey)) {
                    const source = read(assetKey);
                    symbolSets.set(assetKey, new Set([...source.matchAll(/<symbol[^>]*id="([^"]+)"/g)].map(m => m[1])));
                }
                expect({ page, fragment, symbol: symbolSets.get(assetKey).has(fragment) }).toEqual({
                    page,
                    fragment,
                    symbol: true
                });
            }
            for (const match of html.matchAll(/<svg[^>]*class="[^"]*(?:skull|skeleton|doom|dino|moose|space-doodle|bug)[^"]*"[^>]*>/g)) {
                expect({ page, svg: match[0], decorative: /aria-hidden="true"/.test(match[0]) }).toEqual({
                    page,
                    svg: match[0],
                    decorative: true
                });
            }
        }
    });

    test('the published tree stays inside the Pages size limit with URL-safe names', () => {
        const limit = 950_000_000;
        let bytes = 0;
        const hostile = [];

        const walk = directory => {
            for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
                const full = path.join(directory, entry.name);
                if (entry.isDirectory()) {
                    walk(full);
                    continue;
                }
                bytes += fs.statSync(full).size;
                if (/[#?]/.test(entry.name)) hostile.push(path.relative(DOCS, full));
            }
        };
        walk(DOCS);

        expect({ underLimit: bytes < limit, megabytes: Math.round(bytes / 1e6) }).toEqual({
            underLimit: true,
            megabytes: expect.any(Number)
        });
        expect(hostile).toEqual([]);
    });

    test('every third-party stylesheet is pinned with subresource integrity', () => {
        for (const page of SITE_PAGES) {
            const html = read(page);
            const external = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="(https?:[^"]+)"[^>]*>/gi)];
            expect({ page, hasExternal: external.length > 0 }).toEqual({ page, hasExternal: true });

            for (const [tag, url] of external) {
                expect({ page, url, integrity: /\bintegrity="sha512-[A-Za-z0-9+/=]{40,}"/.test(tag) }).toEqual({
                    page,
                    url,
                    integrity: true
                });
                expect({ page, url, crossorigin: /\bcrossorigin="anonymous"/.test(tag) }).toEqual({
                    page,
                    url,
                    crossorigin: true
                });
            }
        }
    });

    test('theme preference boots before styles and exposes one toggle per page', () => {
        for (const page of SITE_PAGES) {
            const html = read(page);
            const scriptPos = html.search(/<script\b[^>]*src="[^"]*theme\.js"[^>]*>/i);
            const stylePos = html.search(/<link\b[^>]*href="[^"]*theme\.css"[^>]*>/i);

            expect({ page, scriptPos }).toEqual({ page, scriptPos: expect.any(Number) });
            expect({ page, bootsBeforeStyles: scriptPos >= 0 && stylePos > scriptPos }).toEqual({
                page,
                bootsBeforeStyles: true
            });

            const buttons = [...html.matchAll(/<button\b[^>]*data-theme-toggle[^>]*>/gi)].map(match => match[0]);
            expect({ page, count: buttons.length }).toEqual({ page, count: 1 });
            for (const button of buttons) {
                expect({ page, type: /\btype="button"/.test(button) }).toEqual({ page, type: true });
                expect({ page, label: /\baria-label="Theme"/.test(button) }).toEqual({ page, label: true });
                expect({ page, pressed: /\baria-pressed="false"/.test(button) }).toEqual({ page, pressed: true });
            }
        }
    });

    test('the homepage keeps its editorial layout landmarks', () => {
        const html = read('index.html');
        expect(html).toMatch(/<div class="site-mast" id="top">/);
        expect(html).toMatch(/<section class="credential-strip"/);
        expect((html.match(/class="strip-item"/g) || []).length).toBe(8);
        expect(html).toMatch(/<section class="focus-band" aria-labelledby="focus-title"/);
        expect((html.match(/class="focus-item"/g) || []).length).toBe(3);
        expect(html).toMatch(/class="focus-link" href="cves\.html"/);
        expect(html).toMatch(/<section class="podcast-band" aria-labelledby="podcast-title"/);
        expect(html).toContain('podcasts.apple.com/us/podcast/critical-thinking-bug-bounty-podcast/id1663945029');
        expect(html).toContain('open.spotify.com/show/4GiJnv8f4a4ZR6Jc6TQJ3k');
        expect(html).toContain('criticalthinkingpodcast.io');
        expect(html).toContain('href="#archive">Work');
        expect(html).toContain('id="archive"');
        expect(html).toMatch(/class="hero-proof" href="#recognition"/);
        expect(html).toContain('id="recognition"');
        expect(html).toMatch(/<section class="contact-band" id="contact"/);
        expect(html).toMatch(/class="footer-inner"/);
        expect(html).not.toContain('honor-list');
    });

    test('the space backdrop is local and wired to the paper field', () => {
        expect(fs.existsSync(path.join(DOCS, 'img', 'space-pattern.svg'))).toBe(true);
        const css = cssSource('homepage.css');
        expect(css).toMatch(/space-pattern\.svg/);
        expect(css).toMatch(/\.main-container::before/);
        expect(css).toMatch(/\.podcast-band::before/);
        expect(css).toMatch(/\.contact-band::before/);
    });

    test('the homepage masthead uses the high-resolution avatar badge', () => {
        const html = read('index.html');
        const heading = html.match(/<h1>([\s\S]*?)<\/h1>/);
        expect(heading).not.toBeNull();
        expect(heading[1]).toContain('class="moose-mark"');
        expect(heading[1]).toContain('src="img/hackerone-avatar-0xmoose.png"');
        expect(heading[1]).toContain('width="1024" height="1024"');
        expect(heading[1]).toContain('aria-hidden="true"');
        expect(heading[1]).toContain('ADS DAWSON');
        expect(heading[1]).toContain('@0xmoose');
        expect(heading[1]).not.toContain('🫎');
        expect(cssSource('homepage.css')).toMatch(/\.moose-mark\s*\{/);
        expect(cssSource('homepage.css')).toMatch(/border-radius:\s*50%/);
        expect(cssSource('homepage.css')).toMatch(/object-fit:\s*cover/);
        expect(fs.existsSync(path.join(DOCS, 'img', 'hackerone-avatar-0xmoose.png'))).toBe(true);
    });

    test('the theme fonts are self-hosted and present', () => {
        const source = cssSource('theme.css');
        const fontUrls = [...source.matchAll(/url\("(\.\.\/fonts\/[^"]+)"\)/g)].map(match => match[1]);
        expect(fontUrls).toHaveLength(4);

        for (const url of fontUrls) {
            const file = path.resolve(DOCS, 'css', url);
            expect({ url, exists: fs.existsSync(file) }).toEqual({ url, exists: true });
            expect({ url, woff2: file.endsWith('.woff2') }).toEqual({ url, woff2: true });
        }

        for (const page of SITE_PAGES) {
            expect({ page, externalFonts: /fonts\.(googleapis|gstatic)\.com/i.test(read(page)) }).toEqual({
                page,
                externalFonts: false
            });
        }
    });

    test('page stylesheets do not hardcode colours', () => {
        for (const sheet of ['style.css', 'homepage.css', 'cves.css', 'content-viewer.css', 'achievement.css', 'leaderboards.css', 'collections.css']) {
            const source = cssSource(sheet).replace(/\/\*[\s\S]*?\*\//g, '');
            const hardcoded = source.match(/#[0-9a-f]{3,8}\b|rgba?\(/i);
            expect({ sheet, hardcoded: hardcoded ? hardcoded[0] : null }).toEqual({ sheet, hardcoded: null });
        }
    });

    test('no retired font family survives in the shipped pages or stylesheets', () => {
        const sources = [...SITE_PAGES.map(read), ...LIVE_CSS.map(cssSource)];
        for (const source of sources) {
            for (const pattern of LEGACY_FONT_PATTERNS) {
                expect(source).not.toMatch(pattern);
            }
        }
    });

    test('every custom property used by the shipped stylesheets is declared', () => {
        const live = LIVE_CSS.map(cssSource).join('\n');
        const declared = declaredTokens(live);
        const used = usedTokens(live);
        // Set on each content card at render time by the homepage script.
        const runtime = new Set(['--card-accent']);

        const missing = [...used].filter(token => !declared.has(token) && !runtime.has(token));
        expect(missing).toEqual([]);
    });

    test('the dark scheme overrides every semantic token', () => {
        const source = cssSource('theme.css');
        const lightBlock = source.match(/:root\s*\{([^}]*)\}/)[1];
        const darkMatch = source.match(/@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*:root:not\(\[data-theme\]\)\s*\{([^}]*)\}/);
        const manualMatch = source.match(/:root\[data-theme="dark"\]\s*\{([^}]*)\}/);
        expect(darkMatch).not.toBeNull();
        expect(manualMatch).not.toBeNull();
        const darkBlock = darkMatch[1];
        const manualBlock = manualMatch[1];

        const required = [
            '--paper',
            '--paper-2',
            '--surface',
            '--surface-2',
            '--field',
            '--ink',
            '--ink-2',
            '--ink-3',
            '--accent-ink',
            '--focus',
            '--grain-opacity',
            '--grain-blend'
        ];

        for (const token of required) {
            expect({ token, light: lightBlock.includes(`${token}:`) }).toEqual({ token, light: true });
            expect({ token, dark: darkBlock.includes(`${token}:`) }).toEqual({ token, dark: true });
            expect({ token, manual: manualBlock.includes(`${token}:`) }).toEqual({ token, manual: true });
        }

        const values = block => new Map(
            [...block.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)].map(match => [match[1], match[2].trim()])
        );
        const mediaTokens = values(darkBlock);
        const manualTokens = values(manualBlock);
        expect([...manualTokens.keys()].sort()).toEqual([...mediaTokens.keys()].sort());
        for (const [token, value] of manualTokens) {
            expect({ token, manual: value, media: mediaTokens.get(token) }).toEqual({
                token,
                manual: value,
                media: value
            });
        }
    });

    test('both schemes keep their text colours readable', () => {
        const source = cssSource('theme.css');
        const lightBlock = source.match(/:root\s*\{([^}]*)\}/)[1];
        const darkBlock = source.match(/@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*:root:not\(\[data-theme\]\)\s*\{([^}]*)\}/)[1];

        const pairs = [
            ['--ink', '--paper', 7],
            ['--ink-3', '--paper', 4.5],
            ['--accent-ink', '--paper', 4.5],
            ['--on-accent', '--pink', 4.5],
            ['--on-accent', '--orange', 4.5],
            ['--on-accent', '--teal', 4.5],
            ['--on-accent', '--blue', 4.5],
            ['--on-accent', '--yellow', 4.5],
            ['--on-accent', '--lime', 4.5],
            ['--focus', '--paper', 3],
            ['--focus', '--surface', 3],
            ['--on-inverse', '--inverse', 3],
            ['--pink', '--inverse', 3]
        ];

        for (const [scheme, block] of [['light', lightBlock], ['dark', darkBlock]]) {
            for (const [foregroundToken, backgroundToken, minimum] of pairs) {
                const foreground = tokenValue(block, foregroundToken) || tokenValue(lightBlock, foregroundToken);
                const background = tokenValue(block, backgroundToken) || tokenValue(lightBlock, backgroundToken);
                expect({ scheme, foregroundToken, foreground }).not.toEqual({ scheme, foregroundToken, foreground: null });
                expect({ scheme, backgroundToken, background }).not.toEqual({ scheme, backgroundToken, background: null });
                expect({
                    scheme,
                    pair: `${foregroundToken}/${backgroundToken}`,
                    ratio: contrast(foreground, background) >= minimum
                }).toEqual({
                    scheme,
                    pair: `${foregroundToken}/${backgroundToken}`,
                    ratio: true
                });
            }
        }
    });
});

describe('Site page safety rails', () => {
    test('each page keeps its document basics', () => {
        for (const page of SITE_PAGES) {
            const html = read(page);
            expect({ page, lang: /<html[^>]*\blang="[a-z-]+"/i.test(html) }).toEqual({ page, lang: true });
            expect({ page, viewport: /name="viewport"/i.test(html) }).toEqual({ page, viewport: true });
            expect({ page, h1Count: (html.match(/<h1\b/gi) || []).length }).toEqual({ page, h1Count: 1 });
            expect({ page, main: /<main\b/i.test(html) }).toEqual({ page, main: true });

            const levels = [...html.matchAll(/<h([1-6])\b/gi)].map(match => Number(match[1]));
            expect({ page, firstHeading: levels[0] }).toEqual({ page, firstHeading: 1 });
            const skipped = levels.filter((level, index) => index > 0 && level > levels[index - 1] + 1);
            expect({ page, skipped }).toEqual({ page, skipped: [] });

            const skip = html.match(/<a class="skip-link" href="#([^"]+)"/i);
            expect({ page, skipLink: Boolean(skip) }).toEqual({ page, skipLink: true });
            expect({ page, skipTarget: new RegExp(`id="${skip[1]}"`).test(html) }).toEqual({
                page,
                skipTarget: true
            });
        }
    });

    test('internal links resolve to a local file, page or record', () => {
        for (const page of SITE_PAGES) {
            const html = read(page);
            const base = path.dirname(path.join(DOCS, page));
            const refs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map(match => match[1]);

            for (const ref of new Set(refs)) {
                if (/^(https?:|mailto:|tel:|#|data:|javascript:)/i.test(ref)) continue;
                expect({ page, ref, rootAbsolute: ref.startsWith('/') }).toEqual({
                    page,
                    ref,
                    rootAbsolute: false
                });

                const clean = decodeURIComponent(ref.split(/[?#]/)[0]);
                const target = path.resolve(base, clean);
                const resolved = fs.existsSync(target) && fs.statSync(target).isFile()
                    ? true
                    : [path.join(target, 'index.html'), path.join(target, 'README.md')].some(candidate => fs.existsSync(candidate));
                expect({ page, ref, resolved }).toEqual({ page, ref, resolved: true });
            }
        }
    });

    test('external windows are isolated and unsafe schemes are absent', () => {
        for (const page of SITE_PAGES) {
            const html = read(page);
            const anchors = [...html.matchAll(/<a\b[^>]*>/gi)].map(match => match[0]);

            for (const anchor of anchors) {
                const tag = anchor.replace(/\s+/g, ' ');
                expect({ page, tag, unsafe: /href="\s*(javascript|data|vbscript):/i.test(tag) }).toEqual({
                    page,
                    tag,
                    unsafe: false
                });
                if (/target="_blank"/i.test(tag)) {
                    expect({ page, tag, isolated: /rel="[^"]*noopener[^"]*noreferrer|rel="[^"]*noreferrer[^"]*noopener/i.test(tag) }).toEqual({
                        page,
                        tag,
                        isolated: true
                    });
                }
            }
        }
    });
});
