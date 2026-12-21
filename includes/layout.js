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
