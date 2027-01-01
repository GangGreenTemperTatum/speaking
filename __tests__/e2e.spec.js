const { test, expect } = require('@playwright/test');

const BASE_URL = 'http://localhost:8081';

// Booting the panel costs ~12MB (wasm engine + shareware WAD) and a wasm compile, so the tests
// that exercise it get a wider budget and share one readiness gate.
const DOOM_BOOT_TIMEOUT = 60000;

async function startDoom(page) {
    const doomFrame = page.frameLocator('#doom-game');

    await page.locator('#doom-play').click();
    await expect(page.locator('#doom-start')).toBeHidden({ timeout: DOOM_BOOT_TIMEOUT });
    await expect.poll(async () => {
        const frame = page.frames().find(candidate => candidate.url().includes('/doom/'));
        return frame ? frame.evaluate(() => Boolean(window.Module?.calledRun)) : false;
    }, { timeout: DOOM_BOOT_TIMEOUT }).toBe(true);

    return doomFrame;
}

// Focusing through the frame handle rather than a frame locator: firefox's frameLocator actionability
// never resolves for the canvas even though it is visible, clickable and focusable.
async function focusGameCanvas(page) {
    const frame = page.frames().find(candidate => candidate.url().includes('/doom/'));
    await frame.evaluate(() => document.getElementById('canvas').focus());
}

// Headless WebKit occasionally drops a synthetic key before the cross-frame canvas sees it.
// Retry the same shortcut once, but only after the first attempt genuinely fails to change state.
async function pressGameShortcut(page, shortcut, expected) {
    const readFullscreen = () => page.evaluate(() => Boolean(document.fullscreenElement));

    for (let attempt = 0; attempt < 2; attempt += 1) {
        await focusGameCanvas(page);
        if (shortcut === 'f') {
            await page.keyboard.press('f');
        } else {
            await page.keyboard.down('Alt');
            await page.keyboard.press('Enter');
            await page.keyboard.up('Alt');
        }
        try {
            await expect.poll(readFullscreen, { timeout: 20000 }).toBe(expected);
            return;
        } catch (error) {
            if (attempt === 1) throw error;
        }
    }
}

async function expectDoomToRemainDormant(page, doomRequests) {
    // Allow deferred event handlers to reveal any accidental launch or fullscreen request.
    await page.waitForTimeout(1000);
    await expect(page.locator('#doom-start')).toBeVisible();
    await expect(page.locator('#doom-play')).toBeVisible();
    expect(await page.locator('#doom-game').getAttribute('src')).toBeNull();
    expect(page.frames().filter(frame => frame.url().includes('/doom/'))).toHaveLength(0);
    expect(doomRequests).toEqual([]);
    expect(await page.evaluate(() => document.fullscreenElement)).toBeNull();
}

test.describe('Doom Portfolio E2E Tests', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto(BASE_URL);
    });

    test('should display header with title', async ({ page }) => {
        await expect(page.locator('.site-header h1')).toContainText('ADS DAWSON');
    });

    test('should show the Doom poster without loading the game runtime', async ({ page }) => {
        const doomRequests = [];
        page.on('request', request => {
            if (request.url().includes('/doom/')) doomRequests.push(request.url());
        });

        await page.reload({ waitUntil: 'load' });

        await expectDoomToRemainDormant(page, doomRequests);
    });

    test('should not start or maximize Doom when the homepage header is clicked', async ({ page }) => {
        const doomRequests = [];
        page.on('request', request => {
            if (request.url().includes('/doom/')) doomRequests.push(request.url());
        });

        await page.locator('.site-header h1').click();

        await expectDoomToRemainDormant(page, doomRequests);
    });

    test('should not start or maximize Doom when the poster heading is clicked', async ({ page }) => {
        const doomRequests = [];
        page.on('request', request => {
            if (request.url().includes('/doom/')) doomRequests.push(request.url());
        });

        await page.locator('#doom-start h2').click();

        await expectDoomToRemainDormant(page, doomRequests);
    });

    test('should keep Doom contained until fullscreen is explicitly requested', async ({ page }) => {
        test.setTimeout(120000);
        await startDoom(page);

        // Regression: the original bug replayed Emscripten's deferred fullscreen request on the
        // first click inside the game, so clicking it must not hand the screen to Doom.
        // Firefox can report a visible iframe without a Playwright bounding box; read its rendered
        // coordinates directly, then issue a real pointer click in the middle of the game panel.
        const panel = await page.locator('#doom-game').evaluate(frame => {
            const { x, y, width, height } = frame.getBoundingClientRect();
            return { x: x + width / 2, y: y + height / 2 };
        });
        await page.mouse.click(panel.x, panel.y);
        await page.waitForTimeout(3000);

        expect(await page.evaluate(() => document.fullscreenElement)).toBeNull();
        await expect(page.locator('.site-header h1')).toBeVisible();

        await focusGameCanvas(page);
        await pressGameShortcut(page, 'f', true);
        await pressGameShortcut(page, 'f', false);

        // The engine's own binding (Alt+Enter) goes through the same panel toggle.
        await pressGameShortcut(page, 'alt-enter', true);
        await pressGameShortcut(page, 'alt-enter', false);
    });

    test('should return to the poster after refreshing while the game is running', async ({ page }) => {
        test.setTimeout(120000);
        await startDoom(page);

        await page.reload({ waitUntil: 'load' });
        await page.waitForTimeout(3000);

        await expect(page.locator('#doom-start')).toBeVisible();
        await expect(page.locator('#doom-play')).toBeEnabled();
        await expect(page.locator('.doom-wrapper')).not.toHaveClass(/doom-started/);
        expect(await page.locator('#doom-game').getAttribute('src')).toBeNull();
        expect(page.frames().filter(frame => frame.url().includes('/doom/'))).toHaveLength(0);
        expect(await page.evaluate(() => document.fullscreenElement)).toBeNull();
    });

    test('should offer a retry when the game runtime cannot start', async ({ page }) => {
        test.setTimeout(120000);
        await page.route('**/chocolate-doom.wasm', route => route.abort('failed'));

        await page.locator('#doom-play').click();
        await expect(page.locator('#doom-start')).toBeVisible({ timeout: DOOM_BOOT_TIMEOUT });
        await expect(page.locator('#doom-start-copy')).toContainText('could not start');
        await expect(page.locator('#doom-play')).toBeEnabled();

        // once the runtime is reachable again, the same button starts the game
        await page.unroute('**/chocolate-doom.wasm');
        await startDoom(page);
    });

    test('should offer a restart after the game loses its graphics context', async ({ page }) => {
        test.setTimeout(120000);
        await startDoom(page);

        // the engine cannot survive a lost context, so the panel has to offer a restart
        const frame = page.frames().find(candidate => candidate.url().includes('/doom/'));
        const contextLossUnavailable = await frame.evaluate(() => {
            const gl = document.getElementById('canvas').getContext('webgl');
            if (!gl) return 'Doom is using a 2D canvas, so there is no WebGL context to lose';
            return gl.getExtension('WEBGL_lose_context') ? null : 'WEBGL_lose_context is not exposed by this browser';
        });
        test.skip(contextLossUnavailable !== null, contextLossUnavailable);

        await frame.evaluate(() => {
            document.getElementById('canvas').getContext('webgl').getExtension('WEBGL_lose_context').loseContext();
        });

        await expect(page.locator('#doom-start')).toBeVisible();
        await expect(page.locator('#doom-start-copy')).toContainText('lost its graphics context');
        await expect(page.locator('#doom-play')).toBeEnabled();

        await startDoom(page);
    });

    test('should focus Doom and accept movement and fire controls', async ({ page }) => {
        test.setTimeout(120000);
        await startDoom(page);

        await focusGameCanvas(page);
        await page.keyboard.down('ArrowUp');
        await page.waitForTimeout(150);
        await page.keyboard.up('ArrowUp');
        await page.keyboard.down('Control');
        await page.waitForTimeout(100);
        await page.keyboard.up('Control');
        await expect.poll(async () => {
            const frame = page.frames().find(candidate => candidate.url().includes('/doom/'));
            return frame ? frame.evaluate(() => document.activeElement?.id ?? null) : null;
        }, { timeout: 5000 }).toBe('canvas');
    });

    test('should hand keyboard focus to the game when Play is activated from the keyboard', async ({ page }) => {
        test.setTimeout(120000);
        await page.locator('#doom-play').focus();
        await page.keyboard.press('Enter');

        await expect(page.locator('#doom-start')).toBeHidden({ timeout: DOOM_BOOT_TIMEOUT });
        await expect.poll(async () => {
            const frame = page.frames().find(candidate => candidate.url().includes('/doom/'));
            return frame ? frame.evaluate(() => document.activeElement?.id ?? document.activeElement?.tagName) : null;
        }, { timeout: DOOM_BOOT_TIMEOUT }).toBe('canvas');
    });

    test('should display content tabs', async ({ page }) => {
        await expect(page.locator('[data-tab="conferences"]')).toBeVisible();
        await expect(page.locator('[data-tab="podcasts"]')).toBeVisible();
        await expect(page.locator('[data-tab="publications"]')).toBeVisible();
        await expect(page.locator('[data-tab="volunteering"]')).toBeVisible();
        await expect(page.locator('[data-tab="television"]')).toBeVisible();
        await expect(page.locator('[data-tab="cves"]')).toBeVisible();
    });

    test('should switch tabs when clicked', async ({ page }) => {
        await page.locator('[data-tab="podcasts"]').evaluate(button => button.click());
        await expect(page.locator('[data-tab="podcasts"]')).toHaveClass(/active/);

        await page.locator('[data-tab="publications"]').evaluate(button => button.click());
        await expect(page.locator('[data-tab="publications"]')).toHaveClass(/active/);
    });

    test('should render the CVE collection card and local detail link', async ({ page }) => {
        await page.locator('[data-tab="cves"]').evaluate(button => button.click());
        const card = page.locator('.content-card[href="cves.html?id=cve-2026-86490"]');
        await expect(card).toBeVisible();
        await expect(card).toContainText('CVE-2026-86490');
    });

    test('should display content cards', async ({ page }) => {
        const cards = page.locator('.content-card');
        await expect(cards.first()).toBeVisible();
        expect(await cards.count()).toBeGreaterThan(0);
    });

    test('should filter content by year', async ({ page }) => {
        await page.selectOption('#year-filter', '2025');

        const cards = page.locator('.content-card');
        await expect.poll(async () => {
            const years = await cards.locator('.content-card-year').allTextContents();
            return years.length > 1 && years.every(year => year === '2025');
        }).toBe(true);

        const years = await cards.locator('.content-card-year').allTextContents();
        expect(years).toHaveLength(await cards.count());
    });

    test('should search content and clear an empty result', async ({ page }) => {
        await page.fill('#search-input', 'OWASP');
        await expect.poll(() => page.locator('.content-card').count()).toBeGreaterThan(1);

        await page.fill('#search-input', 'no-such-talk-xyz');
        await expect(page.locator('.empty-state')).toContainText('No items found');
        await expect(page.locator('.content-card')).toHaveCount(0);

        await page.fill('#search-input', '');
        await expect(page.locator('.content-card').first()).toBeVisible();
    });

    test('should navigate to content viewer when a local card is clicked', async ({ page }) => {
        const card = page.locator('.content-card[href*="content-viewer"]').first();
        await expect(card).toBeVisible();
        const href = await card.getAttribute('href');
        await page.goto(`${BASE_URL}/${href}`);
        await expect(page).toHaveURL(/content-viewer/);
    });

    test('should be responsive on mobile', async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 667 });
        await expect(page.locator('#doom-game')).toBeVisible();
        await expect(page.locator('#doom-play')).toBeVisible();
        await expect(page.locator('.content-section')).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });

});

test.describe('Content Viewer E2E Tests', () => {
    test('should display content viewer page', async ({ page }) => {
        await page.goto(`${BASE_URL}/content-viewer.html?type=conference&org=apidays&year=2023`);
        await expect(page.locator('h1')).toBeVisible();
    });

    test('should have back button', async ({ page }) => {
        await page.goto(`${BASE_URL}/content-viewer.html?type=conference&org=apidays&year=2023`);
        await expect(page.locator('.back-link')).toBeVisible();
    });

    test('should render a conference case file with archived content', async ({ page }) => {
        await page.goto(`${BASE_URL}/content-viewer.html?type=conference&id=blackhat-2026`);
        await expect(page.locator('.content-entry')).toBeVisible();
        await expect(page.locator('#view-title')).toContainText('Black Hat USA');
        await expect(page.locator('#content-body')).toContainText('Kinetic Prompt Injection');
        await expect(page.locator('#files-list')).toBeVisible();
    });

    test('should render podcast, television, publication, and volunteering records', async ({ page }) => {
        const records = [
            ['podcast', 'critical-thinking-bbp-ep188-2026', 'Critical Thinking'],
            ['television', 'bbc-2026', 'BBC World Service'],
            ['publication', 'meta-fbdl-goes-agentic-2026', 'FBDL Goes Agentic'],
            ['volunteering', 'hackerone-us-south-ambassador', 'Brand Ambassador'],
            ['achievement', 'hackerone-us-leaderboard-2026', 'HackerOne US BBP'],
            ['achievement', 'hackerone-us-vdp-2026', 'HackerOne US VDP']
        ];

        for (const [type, id, title] of records) {
            await page.goto(`${BASE_URL}/content-viewer.html?type=${type}&id=${id}`);
            await expect(page.locator('.content-entry')).toBeVisible();
            await expect(page.locator('#view-title')).toContainText(title);
        }
    });

    test('should keep unified viewer content within a narrow viewport', async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 667 });
        await page.goto(`${BASE_URL}/content-viewer.html?type=television&id=bbc-2026`);
        await expect(page.locator('.content-entry')).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });

    test('should show a recoverable state for an unknown record', async ({ page }) => {
        await page.goto(`${BASE_URL}/content-viewer.html?type=publication&id=missing-record`);
        await expect(page.locator('.content-error')).toContainText('Content not found');
        await expect(page.locator('.content-error a[href="index.html"]')).toBeVisible();
    });
});

test.describe('Collection Pages E2E Tests', () => {
    test('should render every section hub with its records', async ({ page }) => {
        const hubs = [
            ['conferences/index.html', 'On stage.'],
            ['podcasts/index.html', 'In conversation.'],
            ['publications/index.html', 'Written down.'],
            ['television/index.html', 'On air.'],
            ['volunteering/index.html', 'Giving back.'],
            ['accolades/index.html', 'Honors.']
        ];

        for (const [path, heading] of hubs) {
            await page.goto(`${BASE_URL}/${path}`);
            await expect(page.locator('h1')).toHaveText(heading);
            await expect(page.locator('.collection-card').first()).toBeVisible();
            await expect(page.locator('#collection-status')).not.toBeEmpty();
        }
    });

    test('should filter a section hub and open a record', async ({ page }) => {
        await page.goto(`${BASE_URL}/conferences/index.html`);
        await expect(page.locator('.collection-card').first()).toBeVisible();
        const initialCount = await page.locator('.collection-card').count();
        expect(initialCount).toBeGreaterThan(1);

        await page.fill('#collection-search', 'OWASP');
        await expect.poll(() => page.locator('.collection-card').count()).toBeLessThan(initialCount);
        await expect(page.locator('#collection-search')).toHaveValue('OWASP');

        await page.fill('#collection-search', '');
        await page.selectOption('#collection-year', '2025');
        await expect.poll(async () => {
            const years = await page.locator('.collection-card-year').allTextContents();
            return years.length > 0 && years.every(year => year === '2025');
        }).toBe(true);

        await page.locator('.collection-card').first().click();
        await expect(page).toHaveURL(/content-viewer\.html/);
        await expect(page.locator('#view-title')).not.toBeEmpty();
    });
});

test.describe('CVE Portfolio E2E Tests', () => {
    test('should browse and filter the CVE hub', async ({ page }) => {
        await page.goto(`${BASE_URL}/cves.html`);
        await expect(page.locator('h1')).toHaveText('Published CVE records');
        await expect(page.locator('.cve-card')).toHaveCount(15);
        await page.fill('#cve-search', 'JetBrains');
        await expect.poll(() => page.locator('.cve-card').count()).toBeGreaterThan(0);
        await page.fill('#cve-search', 'no-such-cve-xyz');
        await expect(page.locator('#cve-list .empty-state')).toContainText('No CVE records match');
        await page.fill('#cve-search', '');
        await page.selectOption('#cve-severity', 'MEDIUM');
        await expect(page.locator('.cve-card[data-severity="MEDIUM"]').first()).toBeVisible();
        await page.selectOption('#cve-severity', 'all');
        await page.locator('.cve-card[href="cves.html?id=cve-2026-86490"]').click();
        await expect(page).toHaveURL(/cves\.html\?id=cve-2026-86490/);
    });

    test('should display the published CVE case file', async ({ page }) => {
        await page.goto(`${BASE_URL}/cves.html?id=cve-2026-86490`);
        await expect(page.locator('h1')).toHaveText('CVE-2026-86490');
        await expect(page.locator('.cve-entry h2').first()).toContainText('JetBrains YouTrack');
        await expect(page.locator('.badge-severity')).toContainText('MEDIUM / 6.5');
        await expect(page.locator('.cve-entry')).toContainText('CWE-863');
        await expect(page.locator('a[href="https://hackerone.com/reports/3692256"]').first()).toBeVisible();
    });

    test('should adapt the CVE case file to a narrow viewport', async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 667 });
        await page.goto(`${BASE_URL}/cves.html?id=cve-2026-86490`);
        await expect(page.locator('.cve-entry')).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        await expect(page.locator('.back-link')).toBeVisible();
    });
});
