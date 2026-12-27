document.addEventListener("DOMContentLoaded", async () => {
    const loadPartial = async (selector, url) => {
        const el = document.querySelector(selector);
        if (!el) return;
        try {
            const res = await fetch(url);
            if (!res.ok) return;
            el.innerHTML = await res.text();
        } catch (err) {
            console.error(`Errore nel caricamento di ${url}:`, err);
        }
    };

    await loadPartial("#site-header", "includes/header.html");
    await loadPartial("#site-footer", "includes/footer.html");
document.addEventListener("DOMContentLoaded", async () => {
    const loadPartial = async (selector, url) => {
        const el = document.querySelector(selector);
        if (!el) return;
        try {
            const res = await fetch(url);
            if (!res.ok) return;
            el.innerHTML = await res.text();
        } catch (err) {
            console.error(`Errore nel caricamento di ${url}:`, err);
        }
    };

    await loadPartial("#site-header", "includes/header.html");
    await loadPartial("#site-footer", "includes/footer.html");

    // Aggiornamento automatico Copyright (2026 -> 2026-2027...) e data ultima modifica
    const startYear = 2026;
    const currentYear = new Date().getFullYear();
    const yearEl = document.getElementById("footer-year");
    if (yearEl) {
        yearEl.textContent = currentYear > startYear ? `${startYear}-${currentYear}` : `${startYear}`;
    }

    const updateEl = document.getElementById("footer-last-update");
    if (updateEl && document.lastModified) {
        const modDate = new Date(document.lastModified);
        if (!isNaN(modDate.getTime())) {
            const formatted = modDate.toLocaleDateString("it-IT", {
                month: "long",
                year: "numeric"
            });
            updateEl.textContent = formatted;
        }
    }

    // Cambia icona hamburger <-> X sul menu mobile
    const mainNav = document.getElementById("mainNav");
    const toggleIcon = document.getElementById("nav-toggle-icon");
    if (mainNav && toggleIcon) {
        mainNav.addEventListener("show.bs.collapse", () => {
            toggleIcon.classList.remove("fa-bars");
            toggleIcon.classList.add("fa-xmark");
        });
        mainNav.addEventListener("hide.bs.collapse", () => {
            toggleIcon.classList.remove("fa-xmark");
            toggleIcon.classList.add("fa-bars");
        });
    }
});
