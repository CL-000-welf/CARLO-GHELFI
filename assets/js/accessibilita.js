/* ==================== ACCESSIBILITÀ CONDIVISA (carloghelfi.it) ==================== */
let audioAutoAttivo = false;

function latexToVoce(testo) {
    return String(testo || "")
        .replace(/\\\(|\\\)|\$\$/g, " ")
        .replace(/\\text\{([^}]+)\}/g, "$1")
        .replace(/\\big/g, " ")
        .replace(/\\;/g, ", ")
        .replace(/\\cdot/g, " per ")
        .replace(/\\pm/g, " più o meno ")
        .replace(/\\mp/g, " meno o più ")
        .replace(/\^2/g, " alla seconda ")
        .replace(/\^3/g, " alla terza ")
        .replace(/\^(\d+)/g, " alla $1 ")
        .replace(/\(/g, " aperta parentesi ")
        .replace(/\)/g, " chiusa parentesi ")
        .replace(/-/g, " meno ")
        .replace(/\+/g, " più ")
        .replace(/=/g, " uguale ")
        .replace(/\\/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function leggiTesto(testo, forza = false) {
    if (!("speechSynthesis" in window)) return;
    if (!forza && !audioAutoAttivo) return;
    window.speechSynthesis.cancel();
    const msg = new SpeechSynthesisUtterance(latexToVoce(testo));
    msg.lang = "it-IT";
    msg.rate = 0.92;
    window.speechSynthesis.speak(msg);
}

function inizializzaToggleAudio(toggleId = "toggle-audio-auto", storageKey = "audioAutoMath") {
    const toggleAudio = document.getElementById(toggleId);
    if (!toggleAudio) return;
    audioAutoAttivo = localStorage.getItem(storageKey) === "true";
    toggleAudio.checked = audioAutoAttivo;
    toggleAudio.addEventListener("change", () => {
        audioAutoAttivo = toggleAudio.checked;
        localStorage.setItem(storageKey, audioAutoAttivo);
        if (audioAutoAttivo) {
            leggiTesto("Lettura vocale automatica attivata.", true);
        } else {
            window.speechSynthesis?.cancel();
        }
    });
}

function apriZoomFormula(latexFormula, titolo = "") {
    let modalEl = document.getElementById("modal-zoom-formula");
    if (!modalEl) {
        modalEl = document.createElement("div");
        modalEl.id = "modal-zoom-formula";
        modalEl.className = "modal fade";
        modalEl.tabIndex = -1;
        modalEl.innerHTML = `
            <div class="modal-dialog modal-dialog-centered modal-lg">
                <div class="modal-content border-0 shadow-lg rounded-4">
                    <div class="modal-header border-0 pb-0">
                        <h5 class="modal-title fw-bold text-navy" id="zoom-formula-titolo"></h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Chiudi"></button>
                    </div>
                    <div class="modal-body text-center py-5">
                        <div id="zoom-formula-corpo" class="fs-2 text-dark"></div>
                    </div>
                    <div class="modal-footer border-0 justify-content-center pt-0 pb-4">
                        <button type="button" class="btn btn-outline-primary rounded-pill px-4" id="btn-zoom-ascolta">
                            <i class="fa-solid fa-volume-high me-2"></i>Ascolta formula
                        </button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modalEl);
    }

    document.getElementById("zoom-formula-titolo").textContent = titolo;
    document.getElementById("zoom-formula-corpo").innerHTML = `$$${latexFormula}$$`;
    document.getElementById("btn-zoom-ascolta").onclick = () => leggiTesto(latexFormula, true);

    if (window.MathJax?.typesetPromise) {
        MathJax.typesetPromise([document.getElementById("zoom-formula-corpo")]);
    }
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    modal.show();
}
