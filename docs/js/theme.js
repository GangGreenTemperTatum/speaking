/**
 * Theme preference: system light/dark by default, manual sticker toggle override.
 *
 * Loaded synchronously in <head> so data-theme is set before the stylesheets
 * paint. The same key is read on every page, so the choice follows navigation.
 */
(() => {
    'use strict';

    const STORAGE_KEY = 'portfolio-theme';
    const root = document.documentElement;
    const media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    const validTheme = value => value === 'light' || value === 'dark';

    let stored = null;
    try {
        stored = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
        stored = null;
    }
    stored = validTheme(stored) ? stored : null;

    const currentTheme = () => (root.dataset.theme === 'dark' ? 'dark' : 'light');

    const render = () => {
        const dark = currentTheme() === 'dark';
        document.querySelectorAll('[data-theme-toggle]').forEach(button => {
            button.setAttribute('aria-pressed', String(dark));
            button.setAttribute('aria-label', dark ? 'Dark theme' : 'Light theme');

            const icon = button.querySelector('i');
            if (icon) icon.className = dark ? 'fas fa-moon' : 'fas fa-sun';

            const label = button.querySelector('.theme-toggle-label');
            if (label) label.textContent = dark ? 'Dark' : 'Light';
        });
    };

    const apply = (theme, persist) => {
        root.dataset.theme = theme;
        if (persist) {
            stored = theme;
            try {
                localStorage.setItem(STORAGE_KEY, theme);
            } catch (error) {
                /* Private modes can reject storage; keep the choice for this page. */
            }
        }
        render();
    };

    root.dataset.theme = stored || (media && media.matches ? 'dark' : 'light');

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', render, { once: true });
    } else {
        render();
    }

    document.addEventListener('click', event => {
        const target = event.target instanceof Element ? event.target.closest('[data-theme-toggle]') : null;
        if (!target) return;
        apply(currentTheme() === 'dark' ? 'light' : 'dark', true);
    });

    if (media) {
        const followSystem = event => {
            if (!stored) apply(event.matches ? 'dark' : 'light', false);
        };
        if (media.addEventListener) media.addEventListener('change', followSystem);
        else if (media.addListener) media.addListener(followSystem);
    }
})();
