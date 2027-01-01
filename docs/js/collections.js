(() => {
    'use strict';

    const body = document.body;
    const collection = body.dataset.collection || '';
    const root = body.dataset.root || '../';
    const contentData = window.ContentData || {};

    const CONFIG = {
        conferences: {
            dataKey: 'conferences',
            type: 'conference',
            kicker: 'Conference',
            plural: 'entries',
            displayName: item => item.displayName || item.name || item.title || 'Untitled talk',
            meta: item => [item.name, formatDate(item.date)]
        },
        podcasts: {
            dataKey: 'podcasts',
            type: 'podcast',
            kicker: 'Podcast',
            plural: 'podcasts',
            displayName: item => item.displayName || item.name || item.title || 'Untitled podcast',
            meta: item => [formatDate(item.date)]
        },
        publications: {
            dataKey: 'publications',
            type: 'publication',
            kicker: 'Publication',
            plural: 'publications',
            displayName: item => item.title || 'Untitled publication',
            meta: item => [item.publisher, formatDate(item.date)]
        },
        volunteering: {
            dataKey: 'volunteering',
            type: 'volunteering',
            kicker: 'Volunteering',
            plural: 'volunteering entries',
            displayName: item => item.title || 'Untitled volunteering entry',
            meta: item => [item.organization, item.date || formatDate(item.dateStart)]
        },
        television: {
            dataKey: 'television',
            type: 'television',
            kicker: 'Television',
            plural: 'TV appearances',
            displayName: item => item.title || item.displayName || item.name || 'Untitled appearance',
            meta: item => [item.title ? item.name : '', formatDate(item.date)]
        },
        achievements: {
            dataKey: 'achievements',
            type: 'achievement',
            kicker: 'Accolade',
            plural: 'accolades',
            displayName: item => item.title || 'Untitled accolade',
            meta: item => [item.organization, formatDate(item.date)]
        }
    };

    const config = CONFIG[collection];
    if (!config) return;

    const grid = document.getElementById('collection-grid');
    const status = document.getElementById('collection-status');
    const search = document.getElementById('collection-search');
    const yearSelect = document.getElementById('collection-year');
    const totalBadge = document.getElementById('collection-total');
    if (!grid) return;

    const records = Array.isArray(contentData[config.dataKey])
        ? contentData[config.dataKey].filter(item => item && typeof item === 'object')
        : [];

    function escapeHTML(value) {
        return String(value ?? '')
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;')
            .replaceAll("'", '&#039;');
    }

    function formatDate(value) {
        const raw = String(value || '');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
        return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' })
            .format(new Date(`${raw}T00:00:00Z`));
    }

    function compareRecords(a, b) {
        const dateA = String(a.dateStart || a.date || '');
        const dateB = String(b.dateStart || b.date || '');
        if (dateA !== dateB) return dateB.localeCompare(dateA);
        return String(b.year || '').localeCompare(String(a.year || ''));
    }

    function recordURL(item) {
        if (collection === 'achievements' && item.id === 'hackerone-us-leaderboard-2026') {
            return `${root}hackerone-2026.html`;
        }
        const params = new URLSearchParams({
            type: item.type || config.type,
            id: item.id || ''
        });
        return `${root}content-viewer.html?${params.toString()}`;
    }

    function recordSearchText(item) {
        return [
            config.displayName(item),
            item.description,
            item.name,
            item.publisher,
            item.organization,
            item.sector,
            item.year
        ].filter(Boolean).join(' ').toLowerCase();
    }

    records.sort(compareRecords);
    const years = [...new Set(records.map(item => String(item.year || '')).filter(Boolean))].sort((a, b) => b.localeCompare(a));

    if (totalBadge) totalBadge.textContent = `${records.length}`;
    const footerYear = document.getElementById('footer-year');
    if (footerYear) footerYear.textContent = new Date().getFullYear();

    if (yearSelect) {
        for (const year of years) {
            const option = document.createElement('option');
            option.value = year;
            option.textContent = year;
            yearSelect.appendChild(option);
        }
    }

    function render() {
        const query = (search?.value || '').trim().toLowerCase();
        const year = yearSelect?.value || 'all';
        const filtered = records.filter(item => {
            if (year !== 'all' && String(item.year || '') !== year) return false;
            return !query || recordSearchText(item).includes(query);
        });
        const showFeatured = !query && year === 'all' && records.length > 2;

        grid.innerHTML = '';
        grid.setAttribute('aria-busy', 'false');

        if (status) {
            status.textContent = filtered.length === records.length
                ? `${records.length} ${config.plural}`
                : `${filtered.length} of ${records.length} ${config.plural}`;
        }

        if (!filtered.length) {
            grid.innerHTML = '<div class="collection-empty"><i class="fas fa-search" aria-hidden="true"></i><p>No matching entries. Try a different search or year.</p></div>';
            return;
        }

        filtered.forEach((item, index) => {
            const card = document.createElement('a');
            const featured = showFeatured && index === 0;
            card.className = featured ? 'collection-card collection-card--featured' : 'collection-card';
            card.href = recordURL(item);

            const title = config.displayName(item);
            const meta = config.meta(item).filter(Boolean);
            const icon = item.icon || 'fas fa-folder-open';

            card.innerHTML = `
                <div class="collection-card-top">
                    <span class="collection-card-kicker"><i class="${escapeHTML(icon)}" aria-hidden="true"></i> ${escapeHTML(config.kicker)}</span>
                    ${item.year ? `<span class="collection-card-year">${escapeHTML(item.year)}</span>` : ''}
                </div>
                <h3>${escapeHTML(title)}</h3>
                ${item.description ? `<p class="collection-card-desc">${escapeHTML(item.description)}</p>` : ''}
                <div class="collection-card-foot">
                    <span class="collection-card-meta">${escapeHTML(meta.join(' · '))}</span>
                    <span class="collection-card-open">Open record <i class="fas fa-arrow-right" aria-hidden="true"></i></span>
                </div>
            `;
            grid.appendChild(card);
        });
    }

    search?.addEventListener('input', render);
    yearSelect?.addEventListener('change', render);
    render();
})();
