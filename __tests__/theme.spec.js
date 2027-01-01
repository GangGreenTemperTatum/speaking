const { test, expect } = require('@playwright/test');

const PAGES = [
    { path: 'index.html', name: 'home' },
    { path: 'hackerone-2026.html', name: 'HackerOne #1' },
    { path: 'leaderboards.html', name: 'Event leaderboards' },
    { path: 'cves.html', name: 'cve hub' },
    { path: 'cves.html?id=cve-2026-86490', name: 'cve case file' },
    { path: 'content-viewer.html?type=conference&id=blackhat-2026', name: 'conference case file' },
    { path: 'content-viewer.html?type=television&id=bbc-2026', name: 'television case file' },
    { path: 'content-viewer.html?type=television&id=bbc-ethical-hacking-2026-12-11', name: 'BBC ethical hacking case file' },
    { path: '404.html', name: '404' },
    { path: 'conferences/index.html', name: 'conferences' },
    { path: 'podcasts/index.html', name: 'podcasts' },
    { path: 'publications/index.html', name: 'publications' },
    { path: 'television/index.html', name: 'television' },
    { path: 'volunteering/index.html', name: 'volunteering' },
    { path: 'accolades/index.html', name: 'accolades' }
];

const WIDTHS = [320, 375, 768, 1024, 1440];

function hexToRgb(hex) {
    const value = hex.replace('#', '');
    const expanded = value.length === 3 ? value.split('').map(part => part + part).join('') : value;
    return [0, 2, 4].map(offset => parseInt(expanded.slice(offset, offset + 2), 16));
}

async function open(page, relativePath) {
    const errors = [];
    page.on('console', message => {
        if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', error => errors.push(error.message));

    await page.goto(`/${relativePath}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready).catch(() => {});
    return errors;
}

async function audit(page) {
    return page.evaluate(() => {
        const root = getComputedStyle(document.documentElement);
        const paper = root.getPropertyValue('--paper').trim();
        const ink = root.getPropertyValue('--ink').trim();

        const parse = color => {
            const match = String(color).match(/rgba?\(([^)]+)\)/);
            if (!match) return null;
            const parts = match[1].split(/[ ,/]+/).filter(Boolean).map(Number);
            return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
        };
        const luminance = color => {
            const channel = value => {
                const normalized = value / 255;
                return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
            };
            return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
        };
        const contrast = (a, b) => {
            const first = luminance(a);
            const second = luminance(b);
            return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
        };
        const backgroundFor = element => {
            let node = element;
            while (node && node !== document.documentElement) {
                const background = parse(getComputedStyle(node).backgroundColor);
                if (background && background.a > 0.5) return background;
                node = node.parentElement;
            }
            return parse(getComputedStyle(document.body).backgroundColor);
        };

        const lowContrast = [];
        const selectors = ['h1', 'h2', 'h3', 'p', 'li', 'a', 'button', '.sticker', '.content-card-tag', '.meta-label', 'i[class*="fa-"]'];
        const seen = new Set();
        for (const selector of selectors) {
            for (const element of document.querySelectorAll(selector)) {
                if (seen.has(element) || element.closest('[hidden]') || element.closest('.skip-link')) continue;
                seen.add(element);
                const style = getComputedStyle(element);
                if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.9) continue;
                const box = element.getBoundingClientRect();
                if (box.width < 2 || box.height < 2) continue;

                const isIcon = element.matches('i[class*="fa-"]');
                const text = (element.innerText || element.textContent || '').trim();
                if (!text && !isIcon) continue;

                const foreground = parse(style.color);
                const background = backgroundFor(element);
                if (!foreground || !background) continue;

                const size = parseFloat(style.fontSize);
                const weight = Number(style.fontWeight) || 400;
                const large = size >= 24 || (size >= 18.66 && weight >= 700);
                const minimum = isIcon ? 3 : large ? 3 : 4.5;
                const ratio = contrast(foreground, background);
                if (ratio < minimum) {
                    lowContrast.push({
                        selector,
                        text: text.slice(0, 40),
                        color: style.color,
                        background: `rgb(${background.r}, ${background.g}, ${background.b})`,
                        ratio: Math.round(ratio * 100) / 100,
                        minimum
                    });
                }
            }
        }

        return {
            paper,
            ink,
            bodyBackground: getComputedStyle(document.body).backgroundColor,
            grain: getComputedStyle(document.body, '::after').backgroundImage,
            headingFont: getComputedStyle(document.querySelector('h1')).fontFamily,
            overflow: document.documentElement.scrollWidth > window.innerWidth,
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            lowContrast: lowContrast.slice(0, 8),
            legacySkin: Boolean(document.querySelector('[class*="y2k" i]'))
        };
    });
}

function rgbString(hex) {
    return `rgb(${hexToRgb(hex).join(', ')})`;
}

function luminance(hex) {
    const channels = hexToRgb(hex).map(channel => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

test.describe('Neo-brutalist theme on every page', () => {
    for (const viewportWidth of WIDTHS) {
        test(`applies the paper theme without overflow at ${viewportWidth}px`, async ({ page }) => {
            await page.setViewportSize({ width: viewportWidth, height: 900 });

            for (const entry of PAGES) {
                const errors = await open(page, entry.path);
                const result = await audit(page);

                expect({ page: entry.name, errors }).toEqual({ page: entry.name, errors: [] });
                expect({ page: entry.name, overflow: result.overflow, scrollWidth: result.scrollWidth, innerWidth: result.innerWidth }).toEqual({
                    page: entry.name,
                    overflow: false,
                    scrollWidth: viewportWidth,
                    innerWidth: viewportWidth
                });
                expect({ page: entry.name, background: result.bodyBackground }).toEqual({
                    page: entry.name,
                    background: rgbString(result.paper)
                });
                expect({ page: entry.name, grain: result.grain.includes('svg') }).toEqual({ page: entry.name, grain: true });
                expect({ page: entry.name, legacySkin: result.legacySkin }).toEqual({ page: entry.name, legacySkin: false });
                expect({ page: entry.name, lowContrast: result.lowContrast }).toEqual({ page: entry.name, lowContrast: [] });
            }
        });
    }

    test('uses the display face for headings on every page', async ({ page }) => {
        for (const entry of PAGES) {
            await open(page, entry.path);
            const result = await audit(page);
            const loaded = await page.evaluate(() => document.fonts.check('16px "Archivo Black"'));
            expect({ page: entry.name, display: result.headingFont.includes('Archivo Black') }).toEqual({
                page: entry.name,
                display: true
            });
            expect({ page: entry.name, loaded: Boolean(loaded) }).toEqual({ page: entry.name, loaded: true });
        }
    });
});

test.describe('Dark scheme', () => {
    test.use({ colorScheme: 'dark' });

    test('inverts the palette while keeping text readable', async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 1000 });

        for (const entry of PAGES) {
            const errors = await open(page, entry.path);
            const result = await audit(page);

            expect({ page: entry.name, errors }).toEqual({ page: entry.name, errors: [] });
            expect({ page: entry.name, overflow: result.overflow }).toEqual({ page: entry.name, overflow: false });
            expect({ page: entry.name, background: result.bodyBackground }).toEqual({
                page: entry.name,
                background: rgbString(result.paper)
            });
            expect({ page: entry.name, paperIsDark: luminance(result.paper) < 0.1 }).toEqual({ page: entry.name, paperIsDark: true });
            expect({ page: entry.name, lowContrast: result.lowContrast }).toEqual({ page: entry.name, lowContrast: [] });
        }
    });

    test('keeps narrow dark pages inside the viewport', async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 800 });

        for (const entry of PAGES) {
            await open(page, entry.path);
            const result = await audit(page);
            expect({ page: entry.name, overflow: result.overflow }).toEqual({ page: entry.name, overflow: false });
        }
    });
});

test.describe('Interaction details', () => {
    test('focus targets show a visible ring', async ({ page }) => {
        for (const entry of PAGES) {
            await open(page, entry.path);
            await page.keyboard.press('Tab');
            const outline = await page.evaluate(() => {
                const read = element => {
                    const style = getComputedStyle(element);
                    const box = element.getBoundingClientRect();
                    return {
                        tag: element.tagName,
                        style: style.outlineStyle,
                        width: parseFloat(style.outlineWidth),
                        onScreen: box.top >= 0 && box.bottom <= window.innerHeight + 1 && box.width > 0
                    };
                };
                const active = document.activeElement;
                // WebKit only tabs through form controls by default; fall back to the first
                // focusable element so the focus-ring contract is still exercised there.
                if (!active || active === document.body) {
                    const first = document.querySelector('a[href], button, input, select, textarea');
                    if (!first) return null;
                    first.focus();
                    return read(first);
                }
                return read(active);
            });
            expect({ page: entry.name, focused: outline && outline.tag !== 'BODY' }).toEqual({
                page: entry.name,
                focused: true
            });
            expect({ page: entry.name, outline: outline.style !== 'none' && outline.width >= 2 }).toEqual({
                page: entry.name,
                outline: true
            });
            expect({ page: entry.name, onScreen: outline.onScreen }).toEqual({ page: entry.name, onScreen: true });
        }
    });

    test('icon-only controls and form fields meet the 44px touch baseline on phones', async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 800 });

        for (const entry of PAGES) {
            await open(page, entry.path);
            const undersized = await page.evaluate(() => {
                const bad = [];
                for (const element of document.querySelectorAll('a[href], button, input, select, textarea')) {
                    if (element.closest('[hidden]')) continue;
                    if (element.tagName === 'A' && (element.innerText || '').trim()) continue;
                    const imageAlt = [...element.querySelectorAll('img[alt]')].map(image => image.alt).join(' ').trim();
                    const isTextLink = element.tagName === 'A' && imageAlt;
                    if (isTextLink) continue;
                    const box = element.getBoundingClientRect();
                    if (box.width > 0 && (box.width < 44 || box.height < 44)) {
                        bad.push({
                            tag: element.tagName,
                            label: (element.getAttribute('aria-label') || element.getAttribute('title') || element.id || element.className || '').toString().slice(0, 50),
                            width: Math.round(box.width),
                            height: Math.round(box.height)
                        });
                    }
                }
                return bad.slice(0, 8);
            });
            expect({ page: entry.name, undersized }).toEqual({ page: entry.name, undersized: [] });
        }
    });

    test('text resized to 200% still reflows inside a phone viewport', async ({ page }) => {
        for (const width of [320, 375]) {
            await page.setViewportSize({ width, height: 800 });

            for (const entry of PAGES) {
                await open(page, entry.path);
                const result = await page.evaluate(() => {
                    document.documentElement.style.fontSize = '32px';
                    const clipped = [];
                    for (const element of document.querySelectorAll('body *')) {
                        if (element.classList.contains('visually-hidden')) continue;
                        const style = getComputedStyle(element);
                        if (style.overflowX !== 'hidden' || element.scrollWidth <= element.clientWidth + 1) continue;
                        clipped.push((element.className || element.tagName).toString().slice(0, 50));
                    }
                    return {
                        scrollWidth: document.documentElement.scrollWidth,
                        innerWidth: window.innerWidth,
                        clipped: clipped.slice(0, 6)
                    };
                });
                expect({ width, page: entry.name, overflow: result.scrollWidth > result.innerWidth }).toEqual({
                    width,
                    page: entry.name,
                    overflow: false
                });
                expect({ width, page: entry.name, clipped: result.clipped }).toEqual({ width, page: entry.name, clipped: [] });
            }
        }
    });

    test('the arcade poster fits its stage at 200% text', async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 800 });
        await open(page, 'index.html');

        for (const width of [320, 1440]) {
            await page.setViewportSize({ width, height: 900 });
            const result = await page.evaluate(() => {
                document.documentElement.style.fontSize = '32px';
                const stage = document.querySelector('.doom-stage').getBoundingClientRect();
                const overlay = document.querySelector('.game-overlay').getBoundingClientRect();
                const play = document.querySelector('#doom-play').getBoundingClientRect();
                return {
                    stageHeight: stage.height,
                    overlayHeight: overlay.height,
                    playBottom: play.bottom - stage.top,
                    playTop: play.top - stage.top
                };
            });
            expect({ width, fits: result.overlayHeight <= result.stageHeight + 1 }).toEqual({ width, fits: true });
            expect({ width, playVisible: result.playTop >= -1 && result.playBottom <= result.stageHeight + 1 }).toEqual({
                width,
                playVisible: true
            });
        }
    });

    test('every interactive control has an accessible name and external links are isolated', async ({ page }) => {
        for (const entry of PAGES) {
            await open(page, entry.path);
            const result = await page.evaluate(() => {
                const unnamed = [];
                for (const control of document.querySelectorAll('a[href], button')) {
                    if (control.closest('[hidden]')) continue;
                    const imageAlt = [...control.querySelectorAll('img[alt]')].map(image => image.alt).join(' ');
                    const name = (control.getAttribute('aria-label') || control.innerText || imageAlt || '').trim();
                    if (!name) unnamed.push(control.outerHTML.slice(0, 80));
                }
                const unisolated = [...document.querySelectorAll('a[target="_blank"]')]
                    .filter(link => !/noopener/.test(link.rel) || !/noreferrer/.test(link.rel))
                    .map(link => link.outerHTML.slice(0, 80));
                const unsafeScheme = [...document.querySelectorAll('a[href], link[href], script[src], img[src]')]
                    .filter(element => {
                        const value = element.getAttribute(element.tagName === 'A' || element.tagName === 'LINK' ? 'href' : 'src');
                        if (!value) return false;
                        try {
                            return /^(javascript|data|vbscript):/i.test(new URL(value, location.href).protocol);
                        } catch (error) {
                            return true;
                        }
                    })
                    .map(element => element.outerHTML.slice(0, 80));
                return { unnamed, unisolated, unsafeScheme, blankTargets: document.querySelectorAll('a[target="_blank"]').length };
            });
            expect({ page: entry.name, unnamed: result.unnamed }).toEqual({ page: entry.name, unnamed: [] });
            expect({ page: entry.name, unisolated: result.unisolated }).toEqual({ page: entry.name, unisolated: [] });
            expect({ page: entry.name, unsafeScheme: result.unsafeScheme }).toEqual({ page: entry.name, unsafeScheme: [] });
            expect({ page: entry.name, blankTargets: result.blankTargets > 0 }).toEqual({ page: entry.name, blankTargets: true });
        }
    });

    test('skip links move focus into the main landmark', async ({ page }) => {
        for (const entry of PAGES) {
            await open(page, entry.path);
            const href = await page.locator('.skip-link').getAttribute('href');
            await page.locator('.skip-link').focus();
            await page.keyboard.press('Enter');
            await expect.poll(() => page.evaluate(() => document.activeElement?.id || '')).toBe(href.slice(1));
        }
    });

    test('skeleton motifs render and stay decorative', async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 1000 });
        await open(page, 'index.html');
        const home = await page.evaluate(() => {
            const sticker = document.querySelector('.skull-sticker');
            const skeleton = document.querySelector('.hero-skeleton');
            const band = getComputedStyle(document.querySelector('.site-header'), '::before');
            const stickerBox = sticker?.getBoundingClientRect();
            const skeletonBox = skeleton?.getBoundingClientRect();
            const dinos = [...document.querySelectorAll('.hero-dino')].map(dino => {
                const box = dino.getBoundingClientRect();
                return {
                    height: Math.round(box.height),
                    width: Math.round(box.width),
                    pointer: getComputedStyle(dino).pointerEvents,
                    hidden: dino.getAttribute('aria-hidden')
                };
            });
            const moose = document.querySelector('.moose-mark');
            const mooseBox = moose?.getBoundingClientRect();
            return {
                stickerWidth: stickerBox ? Math.round(stickerBox.width) : 0,
                skeletonHeight: skeletonBox ? Math.round(skeletonBox.height) : 0,
                moose: {
                    height: mooseBox ? Math.round(mooseBox.height) : 0,
                    width: mooseBox ? Math.round(mooseBox.width) : 0,
                    pointer: moose ? getComputedStyle(moose).pointerEvents : '',
                    hidden: moose?.getAttribute('aria-hidden'),
                    naturalWidth: moose?.naturalWidth || 0,
                    heading: document.querySelector('h1')?.innerText.trim()
                },
                dinos,
                mask: (band.maskImage || band.webkitMaskImage || '').includes('skeleton-pattern'),
                pointer: sticker ? getComputedStyle(sticker).pointerEvents : ''
            };
        });
        expect({ sticker: home.stickerWidth >= 64 }).toEqual({ sticker: true });
        expect({ skeleton: home.skeletonHeight >= 180 }).toEqual({ skeleton: true });
        expect({ count: home.dinos.length }).toEqual({ count: 2 });
        expect({ heights: home.dinos.every(dino => dino.height >= 120 && dino.width >= 180) }).toEqual({ heights: true });
        expect({ pointer: home.dinos.every(dino => dino.pointer === 'none') }).toEqual({ pointer: true });
        expect({ hidden: home.dinos.every(dino => dino.hidden === 'true') }).toEqual({ hidden: true });
        const doodles = await page.locator('.space-doodle').evaluateAll(nodes => nodes.map(node => {
            const box = node.getBoundingClientRect();
            const style = getComputedStyle(node);
            return { width: Math.round(box.width), pointer: style.pointerEvents, opacity: Number(style.opacity), hidden: node.getAttribute('aria-hidden') };
        }));
        expect({ count: doodles.length }).toEqual({ count: 4 });
        expect({ widths: doodles.every(doodle => doodle.width >= 150) }).toEqual({ widths: true });
        expect({ pointer: doodles.every(doodle => doodle.pointer === 'none') }).toEqual({ pointer: true });
        expect({ opacity: doodles.every(doodle => doodle.opacity <= 0.2) }).toEqual({ opacity: true });
        expect({ hidden: doodles.every(doodle => doodle.hidden === 'true') }).toEqual({ hidden: true });
        expect({ mask: home.mask }).toEqual({ mask: true });
        expect({ pointerEvents: home.pointer }).toEqual({ pointerEvents: 'none' });
        expect({ width: home.moose.width >= 100, height: home.moose.height >= 100 }).toEqual({ width: true, height: true });
        expect({ naturalWidth: home.moose.naturalWidth >= 1024 }).toEqual({ naturalWidth: true });
        expect({ pointer: home.moose.pointer }).toEqual({ pointer: 'none' });
        expect({ hidden: home.moose.hidden }).toEqual({ hidden: 'true' });
        expect({ heading: home.moose.heading }).toEqual({ heading: 'ADS DAWSON @0xmoose' });

        await page.setViewportSize({ width: 1024, height: 800 });
        await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.hero-dino')].every(dino => getComputedStyle(dino).display === 'none'))).toBe(true);
        await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.space-doodle--planet,.space-doodle--probe')].every(doodle => getComputedStyle(doodle).display === 'none'))).toBe(true);
        await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.space-doodle--podcast,.space-doodle--contact')].every(doodle => getComputedStyle(doodle).display !== 'none'))).toBe(true);

        await open(page, 'publications/index.html');
        const category = await page.evaluate(() => {
            const emblem = document.querySelector('.col-emblem');
            const pattern = getComputedStyle(document.querySelector('.col-hero'), '::before');
            const box = emblem?.getBoundingClientRect();
            return {
                emblemWidth: box ? Math.round(box.width) : 0,
                mask: (pattern.maskImage || pattern.webkitMaskImage || '').includes('bug-pattern')
            };
        });
        expect({ emblem: category.emblemWidth >= 120 }).toEqual({ emblem: true });
        expect({ mask: category.mask }).toEqual({ mask: true });
    });

    test('document references are internally consistent', async ({ page }) => {
        for (const entry of PAGES) {
            await open(page, entry.path);
            const result = await page.evaluate(() => {
                const ids = [...document.querySelectorAll('[id]')].map(element => element.id);
                const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
                const missing = [];
                for (const element of document.querySelectorAll('[aria-controls], [aria-labelledby], [aria-describedby], label[for]')) {
                    const attributes = ['aria-controls', 'aria-labelledby', 'aria-describedby', 'for'];
                    for (const attribute of attributes) {
                        const value = element.getAttribute(attribute);
                        if (!value) continue;
                        for (const reference of value.split(/\s+/)) {
                            if (!document.getElementById(reference)) {
                                missing.push(`${attribute}=${reference}`);
                            }
                        }
                    }
                }
                const imagesWithoutAlt = [...document.querySelectorAll('img:not([alt])')].map(image => image.outerHTML.slice(0, 80));
                return { duplicates, missing, imagesWithoutAlt };
            });
            expect({ page: entry.name, duplicates: [...new Set(result.duplicates)] }).toEqual({ page: entry.name, duplicates: [] });
            expect({ page: entry.name, missing: result.missing }).toEqual({ page: entry.name, missing: [] });
            expect({ page: entry.name, imagesWithoutAlt: result.imagesWithoutAlt.slice(0, 5) }).toEqual({
                page: entry.name,
                imagesWithoutAlt: []
            });
        }
    });

    test('tabs expose their state and announce the result count', async ({ page }) => {
        await open(page, 'index.html');

        const controls = await page.locator('.tab-btn').evaluateAll(buttons => buttons.map(button => button.getAttribute('aria-controls')));
        for (const control of controls) {
            expect(await page.locator(`#${control}`).count()).toBe(1);
        }

        await expect(page.locator('.content-card').first()).toHaveClass(/content-card--lead/);
        const leadTag = page.locator('.content-card-tag--lead');
        await expect(leadTag).toHaveCount(1);
        await expect.poll(() => leadTag.evaluate(el => getComputedStyle(el).backgroundColor)).toBe('rgb(244, 112, 53)');

        await page.locator('[data-tab="podcasts"]').click();
        await expect(page.locator('[data-tab="podcasts"]')).toHaveAttribute('aria-pressed', 'true');
        await expect(page.locator('[data-tab="conferences"]')).toHaveAttribute('aria-pressed', 'false');
        await expect(page.locator('#content-status')).toHaveText(/\d+ items shown/);

        await page.locator('[data-tab="publications"]').focus();
        await page.keyboard.press('Enter');
        await expect(page.locator('[data-tab="publications"]')).toHaveAttribute('aria-pressed', 'true');

        await page.fill('#search-input', 'zzzzzz');
        await expect(page.locator('#content-status')).toHaveText('0 items shown');
        await expect(page.locator('.content-card--lead')).toHaveCount(0);
    });

    test('focus rings stay visible on tinted surfaces', async ({ page }) => {
        await open(page, 'index.html');
        const footer = await page.evaluate(() => {
            const link = document.querySelector('.site-footer a');
            link.focus();
            const style = getComputedStyle(link);
            return { colour: style.outlineColor, style: style.outlineStyle };
        });
        expect(footer.style).toBe('solid');
        expect(footer.colour).toBe('rgb(246, 225, 198)');

        await open(page, 'publications/index.html');
        const panel = await page.evaluate(() => {
            const button = document.querySelector('.col-cta .col-btn');
            button.focus();
            const style = getComputedStyle(button);
            return { colour: style.outlineColor, style: style.outlineStyle };
        });
        expect(panel.style).toBe('solid');
        expect(panel.colour).toBe('rgb(20, 20, 20)');

        await open(page, 'hackerone-2026.html');
        const cta = await page.evaluate(() => {
            const button = document.querySelector('.ach-cta .ach-btn');
            button.focus();
            const style = getComputedStyle(button);
            return { colour: style.outlineColor, style: style.outlineStyle };
        });
        expect(cta.style).toBe('solid');
        expect(cta.colour).toBe('rgb(20, 20, 20)');

        const figure = await page.evaluate(() => {
            const link = document.querySelector('.ach-figure a');
            link.focus();
            const style = getComputedStyle(link);
            return { focusVisible: link.matches(':focus-visible'), offset: style.outlineOffset, style: style.outlineStyle, colour: style.outlineColor };
        });
        expect(figure).toEqual({ focusVisible: true, offset: '-5px', style: 'solid', colour: 'rgb(20, 20, 20)' });
    });
});

test.describe('Theme toggle', () => {
    test('switches, persists across reloads and pages, and works by keyboard', async ({ page }) => {
        await open(page, 'index.html');

        const toggle = page.locator('[data-theme-toggle]');
        await expect(toggle).toHaveCount(1);
        await expect(toggle).toHaveAttribute('aria-pressed', 'false');
        await expect(toggle).toHaveAttribute('aria-label', 'Light theme');
        await expect(toggle.locator('.theme-toggle-label')).toHaveText('Light');
        const labelInName = async () => {
            const visible = (await toggle.locator('.theme-toggle-label').textContent()).toLowerCase();
            const accessible = (await toggle.getAttribute('aria-label')).toLowerCase();
            expect(accessible).toContain(visible);
        };
        await labelInName();

        const lightBackground = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        await toggle.focus();
        await page.keyboard.press('Enter');

        await expect(toggle).toHaveAttribute('aria-pressed', 'true');
        await expect(toggle).toHaveAttribute('aria-label', 'Dark theme');
        await expect(toggle.locator('.theme-toggle-label')).toHaveText('Dark');
        await labelInName();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        const darkBackground = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        expect(darkBackground).not.toBe(lightBackground);

        await page.reload({ waitUntil: 'networkidle' });
        await expect(page.locator('[data-theme-toggle]')).toHaveAttribute('aria-pressed', 'true');
        expect(await page.evaluate(() => localStorage.getItem('portfolio-theme'))).toBe('dark');

        await open(page, 'cves.html');
        await expect(page.locator('[data-theme-toggle]')).toHaveAttribute('aria-pressed', 'true');
        await page.locator('[data-theme-toggle]').click();
        await expect(page.locator('[data-theme-toggle]')).toHaveAttribute('aria-pressed', 'false');
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

        await open(page, 'television/index.html');
        await expect(page.locator('[data-theme-toggle]')).toHaveAttribute('aria-pressed', 'false');
        await expect(page.locator('.theme-toggle-label')).toHaveText('Light');
    });

    test('defaults to the system scheme until the visitor overrides it', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'dark' });
        await open(page, 'index.html');

        const toggle = page.locator('[data-theme-toggle]');
        await expect(toggle).toHaveAttribute('aria-pressed', 'true');
        await expect(toggle).toHaveAttribute('aria-label', 'Dark theme');
        await expect(toggle.locator('.theme-toggle-label')).toHaveText('Dark');
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        expect(await page.evaluate(() => localStorage.getItem('portfolio-theme'))).toBeNull();

        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-pressed', 'false');
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

        await page.reload({ waitUntil: 'networkidle' });
        await expect(page.locator('[data-theme-toggle]')).toHaveAttribute('aria-pressed', 'false');
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
        expect(await page.evaluate(() => localStorage.getItem('portfolio-theme'))).toBe('light');
    });

    test('follows the operating system until a choice is stored', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await open(page, 'index.html');

        const toggle = page.locator('[data-theme-toggle]');
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

        await page.emulateMedia({ colorScheme: 'dark' });
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await expect(toggle).toHaveAttribute('aria-pressed', 'true');

        await toggle.click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
        await page.emulateMedia({ colorScheme: 'dark' });
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    });

    test('falls back to the system scheme without JavaScript', async ({ browser }) => {
        const context = await browser.newContext({ colorScheme: 'dark', javaScriptEnabled: false });
        const page = await context.newPage();
        await page.goto('/index.html', { waitUntil: 'networkidle' });

        const state = await page.evaluate(() => ({
            attribute: document.documentElement.getAttribute('data-theme'),
            background: getComputedStyle(document.body).backgroundColor
        }));
        expect(state.attribute).toBeNull();
        expect(state.background).toBe('rgb(21, 18, 15)');
        await context.close();
    });

    test('every page exposes one visible 44px toggle', async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 800 });

        for (const entry of PAGES) {
            await open(page, entry.path);
            const toggle = page.locator('[data-theme-toggle]');
            expect({ page: entry.name, count: await toggle.count() }).toEqual({ page: entry.name, count: 1 });
            await expect(toggle).toBeVisible();
            await expect(toggle).toHaveAttribute('aria-label', /^(Light|Dark) theme$/);

            const box = await toggle.boundingBox();
            expect({ page: entry.name, boxed: Boolean(box) }).toEqual({ page: entry.name, boxed: true });
            expect({ page: entry.name, accessible: box.height >= 44 }).toEqual({ page: entry.name, accessible: true });

            const pressed = await toggle.getAttribute('aria-pressed');
            const scheme = await page.evaluate(() => document.documentElement.dataset.theme);
            expect({ page: entry.name, pressed, scheme }).toEqual({
                page: entry.name,
                pressed: scheme === 'dark' ? 'true' : 'false',
                scheme
            });
        }
    });
});

test.describe('Forced colors', () => {
    test.use({ forcedColors: 'active' });

    test('keeps the selected tab and the select affordance visible', async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'Forced-colors emulation is only exposed by Chromium');
        await open(page, 'index.html');
        const result = await page.evaluate(() => {
            const active = document.querySelector('.tab-btn[aria-pressed="true"]');
            const select = document.querySelector('#year-filter');
            return {
                outline: getComputedStyle(active).outlineStyle,
                appearance: getComputedStyle(select).appearance
            };
        });
        expect(result.outline).toBe('solid');
        expect(result.appearance).toBe('auto');
    });
});

test.describe('Reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    test('removes entrance animation and smooth scrolling', async ({ page }) => {
        await open(page, 'index.html');
        const home = await page.evaluate(() => ({
            scroll: getComputedStyle(document.documentElement).scrollBehavior,
            transition: parseFloat(getComputedStyle(document.querySelector('.tab-btn')).transitionDuration)
        }));
        expect(home.scroll).toBe('auto');
        expect(home.transition).toBeLessThanOrEqual(0.002);

        await open(page, 'publications/index.html');
        const panels = await page.evaluate(() => ({
            emblemAnimation: getComputedStyle(document.querySelector('.col-emblem')).animationName,
            maskAnimation: getComputedStyle(document.querySelector('.col-hero'), '::before').animationName
        }));
        expect(panels.emblemAnimation).toBe('none');
        expect(panels.maskAnimation).toBe('none');

        await open(page, 'leaderboards.html');
        const board = await page.evaluate(() => {
            const badge = document.querySelector('.lb-rank-badge');
            return {
                animation: getComputedStyle(badge).animationName,
                transform: getComputedStyle(badge).transform
            };
        });
        expect(board.animation).toBe('none');
        expect(board.transform).not.toBe('none');
    });
});
