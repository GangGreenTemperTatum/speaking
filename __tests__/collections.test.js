/**
 * @jest-environment jsdom
 */

describe('Collection hub renderer', () => {
    const scriptPath = require.resolve('../docs/js/collections.js');

    function mount(collection, data) {
        document.body.innerHTML = `
            <span id="collection-total"></span>
            <span id="footer-year"></span>
            <p id="collection-status"></p>
            <input id="collection-search" type="search">
            <select id="collection-year"><option value="all">All years</option></select>
            <div id="collection-grid"></div>
        `;
        document.body.dataset.collection = collection;
        document.body.dataset.root = '../';
        window.ContentData = data;
        jest.resetModules();
        require(scriptPath);
        return {
            grid: document.getElementById('collection-grid'),
            status: document.getElementById('collection-status'),
            search: document.getElementById('collection-search'),
            year: document.getElementById('collection-year'),
            total: document.getElementById('collection-total'),
            footerYear: document.getElementById('footer-year')
        };
    }

    afterEach(() => {
        document.body.innerHTML = '';
        delete window.ContentData;
    });

    test('sorts records, promotes the newest card, and links to the viewer', () => {
        const ui = mount('conferences', {
            conferences: [
                { id: 'older', name: 'OldConf', year: '2024', date: '2024-01-01', description: 'Older talk', type: 'conference' },
                { id: 'middle', name: 'MidConf', year: '2025', date: '2025-01-01', description: 'Middle talk', type: 'conference' },
                { id: 'newer', name: 'NewConf', displayName: 'Newer talk', year: '2026', date: '2026-05-01', description: 'Newer talk', type: 'conference', icon: 'fas fa-microphone-alt' }
            ]
        });

        const cards = [...ui.grid.querySelectorAll('.collection-card')];
        expect(cards).toHaveLength(3);
        expect(cards[0].classList.contains('collection-card--featured')).toBe(true);
        expect(cards[0].getAttribute('href')).toBe('../content-viewer.html?type=conference&id=newer');
        expect(cards[0].querySelector('h3').textContent).toBe('Newer talk');
        expect(cards[1].getAttribute('href')).toBe('../content-viewer.html?type=conference&id=middle');
        expect(ui.total.textContent).toBe('3');
        expect(ui.footerYear.textContent).toBe(String(new Date().getFullYear()));
        expect(ui.year.querySelectorAll('option')).toHaveLength(4);
    });

    test('filters by search and year and shows an empty state', () => {
        const ui = mount('conferences', {
            conferences: [
                { id: 'one', name: 'One', year: '2025', date: '2025-01-01', description: 'OWASP talk', type: 'conference' },
                { id: 'two', name: 'Two', year: '2026', date: '2026-01-01', description: 'Other topic', type: 'conference' }
            ]
        });

        ui.search.value = 'owasp';
        ui.search.dispatchEvent(new Event('input'));
        expect(ui.grid.querySelectorAll('.collection-card')).toHaveLength(1);
        expect(ui.grid.querySelector('.collection-card').classList.contains('collection-card--featured')).toBe(false);
        expect(ui.status.textContent).toBe('1 of 2 entries');

        ui.search.value = '';
        ui.year.value = '2026';
        ui.year.dispatchEvent(new Event('change'));
        expect(ui.grid.querySelectorAll('.collection-card')).toHaveLength(1);
        expect(ui.grid.querySelector('.collection-card h3').textContent).toBe('Two');

        ui.search.value = 'no-match';
        ui.search.dispatchEvent(new Event('input'));
        expect(ui.grid.querySelector('.collection-empty').textContent).toContain('No matching entries');
    });

    test('handles podcast titles, volunteering dateStart ordering, and the HackerOne accolade route', () => {
        const podcast = mount('podcasts', {
            podcasts: [
                { id: 'show', name: 'Show', displayName: 'Show — Co-Host', year: '2026', date: '2026-03-01', type: 'podcast' }
            ]
        });
        expect(podcast.grid.querySelector('h3').textContent).toBe('Show — Co-Host');

        const volunteering = mount('volunteering', {
            volunteering: [
                { id: 'old', title: 'Old role', organization: 'Org', year: '2024', date: 'Nov 2024 – Present', dateStart: '2024-11-01', type: 'volunteering' },
                { id: 'mid', title: 'Mid role', organization: 'Org', year: '2025', date: 'Jun 2025 – Present', dateStart: '2025-06-01', type: 'volunteering' },
                { id: 'new', title: 'New role', organization: 'Org', year: '2027', date: 'Jan – Mar 2027', dateStart: '2027-01-12', type: 'volunteering' }
            ]
        });
        expect(volunteering.grid.querySelector('.collection-card--featured h3').textContent).toBe('New role');

        const accolades = mount('achievements', {
            achievements: [
                { id: 'hackerone-us-leaderboard-2026', title: 'HackerOne US BBP', year: '2026', date: '2027-01-01', type: 'achievement' }
            ]
        });
        expect(accolades.grid.querySelector('.collection-card').classList.contains('collection-card--featured')).toBe(false);
        expect(accolades.grid.querySelector('.collection-card').getAttribute('href')).toBe('../hackerone-2026.html');
    });
});
