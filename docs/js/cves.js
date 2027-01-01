(() => {
    'use strict';

    const list = document.getElementById('cve-list');
    const count = document.getElementById('cve-count');
    const metaNote = document.getElementById('cve-meta-note');
    const toolbar = document.getElementById('cve-toolbar');
    const search = document.getElementById('cve-search');
    const severitySelect = document.getElementById('cve-severity');
    const titleEl = document.getElementById('cve-title');
    const eyebrowEl = document.getElementById('cve-eyebrow');
    const dekEl = document.getElementById('cve-dek');
    const backLink = document.querySelector('.back-link');
    const records = Array.isArray(window.ContentData?.cves) ? window.ContentData.cves.filter(record => record && typeof record === 'object') : [];
    const requestedId = new URLSearchParams(window.location.search).get('id');
    const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'NONE'];

    function escapeHTML(value) {
        return String(value ?? '')
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;')
            .replaceAll("'", '&#039;');
    }

    function safeUrl(value) {
        const url = String(value ?? '');
        return /^(https:\/\/|cves\.html(?:[?#]|$))/i.test(url) ? url : '#';
    }

    function dateLabel(value) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) return value || 'Not specified';
        return new Intl.DateTimeFormat('en', {
            dateStyle: 'medium',
            timeZone: 'UTC'
        }).format(new Date(`${value}T00:00:00Z`));
    }

    function timestampLabel(value) {
        if (!/^\d{4}-\d{2}-\d{2}T/.test(value ?? '')) return 'Not specified';
        const timestamp = new Date(value);
        if (Number.isNaN(timestamp.getTime())) return 'Not specified';
        return `${new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(timestamp)} UTC`;
    }

    function severityOf(record) {
        const value = String(record?.cvss?.severity || '').toUpperCase();
        return SEVERITIES.includes(value) ? value : 'NONE';
    }

    function shortTitle(record) {
        return String(record.title ?? '').replace(`${String(record.cveId ?? '')} — `, '');
    }

    function externalLink(reference) {
        const source = reference && typeof reference === 'object' ? reference : {};
        const url = safeUrl(source.url);
        const external = /^https:\/\//i.test(url);
        return `<li><a href="${escapeHTML(url)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escapeHTML(source.label || 'Reference')} <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i></a></li>`;
    }

    function renderCard(record) {
        const cvss = record.cvss || {};
        const severity = severityOf(record);
        const title = shortTitle(record);
        return `
            <a class="cve-card" href="cves.html?id=${encodeURIComponent(record.id)}" data-severity="${severity}">
                <div class="cve-card-top">
                    <span class="cve-card-year">${escapeHTML(record.year || 'CVE')}</span>
                    <span class="cve-card-state">${escapeHTML(record.state || 'PUBLISHED')}</span>
                </div>
                <div class="cve-card-score">
                    <strong>${escapeHTML(cvss.score ?? '—')}</strong>
                    <span>${escapeHTML(severity)}</span>
                </div>
                <h2>${escapeHTML(record.cveId)}</h2>
                <p class="cve-card-title">${escapeHTML(title)}</p>
                <p class="cve-card-desc">${escapeHTML(record.description)}</p>
                <div class="cve-card-foot">
                    <span>${escapeHTML(record.cwe || 'CVE')} · ${escapeHTML(dateLabel(record.date))}</span>
                    <span class="cve-card-open">Open case file <i class="fas fa-arrow-right" aria-hidden="true"></i></span>
                </div>
            </a>
        `;
    }

    function renderDetail(record) {
        const cvss = record.cvss || {};
        const cisa = record.cisaEnrichment;
        const severity = severityOf(record);
        const references = Array.isArray(record.references) ? record.references.map(externalLink).join('') : '';
        const reportLink = safeUrl(record.reportUrl);
        const reportTarget = /^https:\/\//i.test(reportLink) ? ' target="_blank" rel="noopener noreferrer"' : '';

        return `
            <article class="cve-entry" id="${escapeHTML(record.id)}" data-severity="${severity}" aria-labelledby="cve-detail-title">
                <header class="cve-entry-header">
                    <div>
                        <div class="cve-index">Case file / ${escapeHTML(record.year)}</div>
                        <h2 id="cve-detail-title">${escapeHTML(record.organization)} ${escapeHTML(record.product)}</h2>
                        <p class="cve-lead">${escapeHTML(record.description)}.</p>
                        <div class="cve-badges" aria-label="CVE status and severity">
                            <span class="badge badge-status">${escapeHTML(record.state)}</span>
                            <span class="badge badge-severity">${escapeHTML(severity)} / ${escapeHTML(cvss.score)}</span>
                        </div>
                    </div>
                    <div class="cve-detail-score" data-severity="${severity}">
                        <span class="meta-label">CVSS 3.1</span>
                        <strong>${escapeHTML(cvss.score)}</strong>
                        <span>${escapeHTML(severity)}</span>
                    </div>
                </header>
                <div class="cve-entry-body">
                    <aside class="cve-rail" data-severity="${severity}" aria-label="CVE facts">
                        <div class="fact"><span class="meta-label">CVE</span><span class="fact-value">${escapeHTML(record.cveId)}</span></div>
                        <div class="fact"><span class="meta-label">Vendor</span><span class="fact-value">${escapeHTML(record.organization)}</span></div>
                        <div class="fact"><span class="meta-label">Product</span><span class="fact-value">${escapeHTML(record.product)}</span></div>
                        <div class="fact"><span class="meta-label">Weakness</span><span class="fact-value">${escapeHTML(record.cwe)}</span></div>
                        <div class="fact"><span class="meta-label">Reporter</span><span class="fact-value">${escapeHTML(record.researcher)}</span></div>
                        <div class="fact"><span class="meta-label">Published</span><span class="fact-value">${escapeHTML(dateLabel(record.date))}</span></div>
                        <div class="fact"><span class="meta-label">Affected</span><span class="fact-value">${escapeHTML(record.affectedVersion)}</span></div>
                        <div class="fact"><span class="meta-label">Unaffected from</span><span class="fact-value">${escapeHTML(record.unaffectedFrom)}</span></div>
                    </aside>
                    <div class="cve-article">
                        <section class="cve-section">
                            <h2>Report context</h2>
                            <p>Researcher-provided context from the HackerOne disclosure:</p>
                            <p class="evidence"><code>${escapeHTML(record.reportContext)}</code></p>
                            <p class="source-note"><a href="${escapeHTML(reportLink)}"${reportTarget}>Read the original HackerOne report <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i></a></p>
                        </section>
                        <section class="cve-section">
                            <h2>CVSS 3.1</h2>
                            <div class="cvss-panel" data-severity="${severity}">
                                <strong>${escapeHTML(cvss.score)}</strong>
                                <span>${escapeHTML(cvss.severity)}</span>
                                <p class="vector">${escapeHTML(cvss.vector)}</p>
                            </div>
                        </section>
                        <section class="cve-section">
                            <h2>Record timeline</h2>
                            <div class="timeline" aria-label="Record timeline">
                                <div class="timeline-item"><span class="meta-label">Reserved</span><strong>${escapeHTML(timestampLabel(record.dateReserved))}</strong></div>
                                <div class="timeline-item"><span class="meta-label">Published</span><strong>${escapeHTML(timestampLabel(record.datePublished))}</strong></div>
                                <div class="timeline-item"><span class="meta-label">Record updated</span><strong>${escapeHTML(timestampLabel(record.dateUpdated))}</strong></div>
                            </div>
                        </section>
                        ${cisa ? `<section class="cve-section"><h2>CISA ADP enrichment</h2><p class="enrichment"><strong>SSVC:</strong> Exploitation ${escapeHTML(cisa.exploitation)} · Automatable ${escapeHTML(cisa.automatable)} · Technical impact ${escapeHTML(cisa.technicalImpact)}. Recorded ${escapeHTML(timestampLabel(cisa.timestamp))}.</p></section>` : ''}
                        <section class="cve-section">
                            <h2>Authoritative references</h2>
                            <ul class="reference-list">${references}</ul>
                        </section>
                    </div>
                </div>
            </article>
        `;
    }

    function renderEmpty(message) {
        list.innerHTML = `<p class="empty-state">${escapeHTML(message)} <a href="cves.html">View all CVE records.</a></p>`;
    }

    function renderHub() {
        const query = (search?.value || '').trim().toLowerCase();
        const severity = severitySelect?.value || 'all';
        const ordered = [...records].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
        const filtered = ordered.filter(record => {
            if (severity !== 'all' && severityOf(record) !== severity) return false;
            if (!query) return true;
            return [record.cveId, record.title, record.description, record.organization, record.product, record.cwe, record.year]
                .filter(Boolean).join(' ').toLowerCase().includes(query);
        });

        if (count) {
            count.textContent = filtered.length === records.length
                ? `${records.length} published ${records.length === 1 ? 'record' : 'records'}`
                : `${filtered.length} of ${records.length} records`;
        }
        if (!filtered.length) {
            renderEmpty('No CVE records match that filter.');
            list.setAttribute('aria-busy', 'false');
            return;
        }
        list.innerHTML = filtered.map(renderCard).join('');
        list.setAttribute('aria-busy', 'false');
    }

    function renderNotFound() {
        if (count) count.textContent = `${records.length} published ${records.length === 1 ? 'record' : 'records'}`;
        if (toolbar) toolbar.hidden = true;
        renderEmpty('That CVE record could not be found.');
        list.setAttribute('aria-busy', 'false');
    }

    if (!list) return;

    if (!records.length) {
        if (count) count.textContent = 'No published records';
        if (toolbar) toolbar.hidden = true;
        renderEmpty('No CVE records are available yet.');
        list.setAttribute('aria-busy', 'false');
        return;
    }

    if (requestedId) {
        const record = records.find(item => item.id === requestedId || String(item.cveId ?? '').toLowerCase() === requestedId.toLowerCase());
        if (!record) {
            renderNotFound();
            return;
        }
        const severity = severityOf(record);
        const cvss = record.cvss || {};
        if (toolbar) toolbar.hidden = true;
        list.classList.add('cve-grid--detail');
        if (eyebrowEl) eyebrowEl.textContent = `CVE case file / ${record.year}`;
        if (titleEl) titleEl.textContent = record.cveId;
        if (dekEl) dekEl.textContent = shortTitle(record);
        if (count) count.textContent = `${record.state || 'PUBLISHED'} · ${severity} / ${cvss.score}`;
        if (metaNote) metaNote.textContent = `${record.organization} · ${record.product}`;
        if (backLink) {
            backLink.href = 'cves.html';
            backLink.innerHTML = '<i class="fas fa-arrow-left" aria-hidden="true"></i> All CVE records';
        }
        document.title = `${record.cveId} | CVE Case File | Ads Dawson`;
        list.innerHTML = renderDetail(record);
        list.setAttribute('aria-busy', 'false');
        return;
    }

    if (severitySelect) {
        const present = [...new Set(records.map(severityOf))].sort((a, b) => SEVERITIES.indexOf(a) - SEVERITIES.indexOf(b));
        for (const severity of present) {
            const option = document.createElement('option');
            option.value = severity;
            option.textContent = severity.charAt(0) + severity.slice(1).toLowerCase();
            severitySelect.appendChild(option);
        }
        severitySelect.addEventListener('change', renderHub);
    }
    search?.addEventListener('input', renderHub);
    renderHub();
})();
