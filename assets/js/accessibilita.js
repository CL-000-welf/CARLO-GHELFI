/* ==================== ACCESSIBILITÀ CONDIVISA (carloghelfi.it) ==================== */
let audioAutoAttivo = false;
let voceItalianaScelta = null;

/**
 * Sceglie automaticamente la voce italiana più naturale disponibile nel browser/dispositivo.
 */
function scegliVoceMigliore() {
    if (!("speechSynthesis" in window)) return null;
    const voci = window.speechSynthesis.getVoices() || [];
    const italiane = voci.filter(v => v.lang && v.lang.toLowerCase().startsWith("it"));
    if (!italiane.length) return null;

    // Ordine di preferenza: voci neurali / naturali / potenziate rispetto a quelle robotiche base
    const priorita = [
        /google italiano/i,
        /natural|neural|online/i,
        /elsa|isabella|diego|federica|luca|paola|alice/i,
        /enhanced|premium|migliorat/i
    ];

    for (const regex of priorita) {
        const trovata = italiane.find(v => regex.test(v.name));
        if (trovata) return trovata;
    }
    return italiane[0];
}

// Le voci vengono caricate in modo asincrono da Chrome/Safari
if ("speechSynthesis" in window) {
    voceItalianaScelta = scegliVoceMigliore();
    window.speechSynthesis.onvoiceschanged = () => {
        voceItalianaScelta = scegliVoceMigliore();
    };
}

/**
 * Converte testo + formule LaTeX in una lettura italiana naturale.
 */
function latexToVoce(testo) {
    return String(testo || "")
        // 1. Rimuove delimitatori LaTeX (inclusi i singoli "$", che altrimenti vengono letti "dollari"!)
        .replace(/\\\(|\\\)|\$\$|\$/g, " ")
        // 2. Pulisce parentesi descrittive ridondanti nella teoria (es. "(M.C.D.)" -> "")
        .replace(/\(\s*M\.?C\.?D\.?\s*\)/gi, "")
        .replace(/\(\s*m\.?c\.?m\.?\s*\)/gi, "")
        // 3. Comandi LaTeX comuni
        .replace(/\\text\{([^}]+)\}/g, "$1")
        .replace(/\\big/g, " ")
        .replace(/\\;/g, ", ")
        .replace(/\\cdot|\\times/g, " per ")
        .replace(/\\pm/g, " più o meno ")
        .replace(/\\mp/g, " meno o più ")
       // 4. Potenze (inclusi esponenti tra parentesi o graffe, es. 2^(x-1) o x^{n+1})
        .replace(/\^2\b/g, " alla seconda ")
        .replace(/\^3\b/g, " alla terza ")
        .replace(/\^(\d+)/g, " alla $1 ")
        .replace(/\^\(([^)]+)\)/g, " elevato alla $1 ")
        .replace(/\^\{([^}]+)\}/g, " elevato alla $1 ")
        .replace(/\^([a-zA-Z])/g, " alla $1 ")
        .replace(/\^/g, " elevato a ")
        // 5. Separa le variabili nei prodotti impliciti (es. "ab" -> "a b", "2xy" -> "2 x y", "3ax" -> "3 a x")
        .replace(/(\d)([a-zA-Z])/g, "$1 $2")
        .replace(/\b([abcxyzkmn])([abcxyzkmn])\b/g, "$1 $2")
        .replace(/\b([abcxyzkmn])([abcxyzkmn])([abcxyzkmn])\b/g, "$1 $2 $3")
        // 6. Parentesi e operatori matematici (con virgole per pause naturali TTS)
        .replace(/\(/g, ", aperta parentesi, ")
        .replace(/\)/g, ", chiusa parentesi, ")
        .replace(/-/g, " meno ")
        .replace(/\+/g, " più ")
        .replace(/=/g, ", uguale, ")
        // 7. Pulizia finale
        .replace(/\\/g, " ")
        .replace(/\s+([,.;:])/g, "$1")
        .replace(/\s+/g, " ")
        .trim();
}

function leggiTesto(testo, forza = false) {
    if (!("speechSynthesis" in window)) return;
    if (!forza && !audioAutoAttivo) return;

    window.speechSynthesis.cancel(); // ferma eventuali letture precedenti

    const pulito = latexToVoce(testo);
    if (!pulito) return;

    const msg = new SpeechSynthesisUtterance(pulito);
    msg.lang = "it-IT";
    if (!voceItalianaScelta) voceItalianaScelta = scegliVoceMigliore();
    if (voceItalianaScelta) msg.voice = voceItalianaScelta;

    msg.rate = 0.95;   // ritmo naturale e comprensibile
    msg.pitch = 1.0;   // tono naturale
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
