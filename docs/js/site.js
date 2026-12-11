// Homepage extras: the local visit counter and the footer year.
// Both are harmless when the elements are absent, so the file stays reusable.
(() => {
    'use strict';

    const counter = document.getElementById('visit-counter');
    if (counter) {
        let visits = 1;
        try {
            visits = (parseInt(localStorage.getItem('portfolio-visits'), 10) || 0) + 1;
            localStorage.setItem('portfolio-visits', String(visits));
        } catch (error) {
            // Storage blocked (private mode, cookie policy): show the current visit only.
        }
        counter.textContent = String(visits).padStart(7, '0');
    }

    const year = document.getElementById('footer-year');
    if (year) year.textContent = new Date().getFullYear();
})();
