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

    await loadPartial("#site-header", "/includes/header.html");
    await loadPartial("#site-footer", "/includes/footer.html");
    
    // Così i pulsanti della lingua appena caricati si illuminano subito sulla lingua attiva
    if (typeof applicaTraduzioni === "function") applicaTraduzioni();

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

/* ==================== GESTIONE PROFILO DIDATTICO (SCALABILE) ==================== */
(function () {
    const params = new URLSearchParams(window.location.search);
    const daUrl = params.get("profilo");
    const validi = ["autonomia", "bes", "tutor"];

    const profilo = validi.includes(daUrl)
        ? daUrl
        : (validi.includes(localStorage.getItem("profiloDidattico"))
            ? localStorage.getItem("profiloDidattico")
            : "autonomia");

    // Salva sempre il profilo attivo
    localStorage.setItem("profiloDidattico", profilo);
    // Colore automatico in base alla modalità (Autonomia / BES / Sostegno)
    document.body.classList.add(`tema-${profilo}`);

    // Espone una variabile globale comoda per app.js e i futuri laboratori
    window.PROFILO_DIDATTICO = profilo;

    // 1. Mostra il badge "Modalità attiva" dove presente (#profilo-badge-container)
    const container = document.getElementById("profilo-badge-container");
    if (container) {
        const etichette = {
            autonomia: { key: "prof_standard", testo: "Autonomia", classe: "bg-navy-soft text-navy" },
            bes: { key: "prof_bes", testo: "BES / DSA", classe: "bg-success-subtle text-success" },
            tutor: { key: "prof_tutor", testo: "Tutor / Sostegno", classe: "bg-primary-subtle text-primary" }
        };
        const info = etichette[profilo];
        container.innerHTML = `
            <span class="badge ${info.classe} rounded-pill px-3 py-2 fw-semibold">
                <span data-i18n="modalita_attiva">Modalità attiva:</span>
                <span data-i18n="${info.key}">${info.testo}</span>
                <a href="/modalita.html" class="ms-2 text-decoration-underline text-reset fw-normal" data-i18n="btn_cambia">Cambia</a>
            </span>
        `;
        if (typeof applicaTraduzioni === "function") applicaTraduzioni();
    }

    // 2. Propaga ?profilo=... a TUTTI i link dei laboratori (oggi scomposizione, domani retta, coniche, ecc.)
    document.querySelectorAll("a.link-laboratorio").forEach(link => {
        const url = new URL(link.getAttribute("href"), window.location.href);
        url.searchParams.set("profilo", profilo);
        link.setAttribute("href", url.pathname + url.search);
    });
})();
