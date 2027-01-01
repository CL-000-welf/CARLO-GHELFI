/* ==================== ACCESSIBILITÀ CONDIVISA (carloghelfi.it) ==================== */
let audioAutoAttivo = false;
let voceItalianaScelta = null;
let pulsanteAudioAttivo = null;
let htmlOriginalePulsanteAudio = "";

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
 * Evita che la sintesi vocale espanda variabili algebriche come "sx" ("sinistra") o "dx" ("destra").
 */
function latexToVoce(testo) {
    return String(testo || "")
        // 1. Rimuove delimitatori LaTeX (inclusi i singoli "$", che altrimenti vengono letti "dollari"!)
        .replace(/\\\(|\\\)|\$\$|\$/g, " ")
        // 2. Pulisce parentesi descrittive ridondanti nella teoria (es. "(M.C.D.)" -> "")
        .replace(/\(\s*M\.?C\.?D\.?\s*\)/gi, "")
        .replace(/\(\s*m\.?c\.?m\.?\s*\)/gi, "")
        // 3. Evita false espansioni italiane su variabili algebriche
        .replace(/\bsx\b/gi, "esse x")
        .replace(/\bdx\b/gi, "di x")
        // 4. Comandi LaTeX comuni
        .replace(/\\text\{([^}]+)\}/g, "$1")
        .replace(/\\big/g, " ")
        .replace(/\\;/g, ", ")
        .replace(/\\cdot|\\times|·/g, " per ")
        .replace(/\\pm/g, " più o meno ")
        .replace(/\\mp/g, " meno o più ")
        // 5. Potenze (inclusi esponenti tra parentesi o graffe, es. 2^(x-1) o x^{n+1})
        .replace(/\^2\b/g, " alla seconda ")
        .replace(/\^3\b/g, " alla terza ")
        .replace(/\^(\d+)/g, " alla $1 ")
        .replace(/\^\(([^)]+)\)/g, " elevato alla $1 ")
        .replace(/\^\{([^}]+)\}/g, " elevato alla $1 ")
        .replace(/\^([a-zA-Z])/g, " alla $1 ")
        .replace(/\^/g, " elevato a ")
        // 6. Separa le variabili nei prodotti impliciti (es. "ab" -> "a b", "2xy" -> "2 x y", "3ax" -> "3 a x")
        .replace(/(\d)([a-zA-Z])/g, "$1 $2")
        .replace(/\b([abcxyzkmn])([abcxyzkmn])\b/g, "$1 $2")
        .replace(/\b([abcxyzkmn])([abcxyzkmn])([abcxyzkmn])\b/g, "$1 $2 $3")
        // 7. Parentesi e operatori matematici (con virgole per pause naturali TTS)
        .replace(/\(/g, ", aperta parentesi, ")
        .replace(/\)/g, ", chiusa parentesi, ")
        .replace(/-/g, " meno ")
        .replace(/\+/g, " più ")
        .replace(/=/g, ", uguale, ")
        // 8. Pulizia finale
        .replace(/\\/g, " ")
        .replace(/\s+([,.;:])/g, "$1")
        .replace(/\s+/g, " ")
        .trim();
}

/**
 * Ripristina il pulsante audio precedentemente attivo al suo aspetto originale.
 */
function ripristinaPulsanteAudio() {
    if (pulsanteAudioAttivo) {
        pulsanteAudioAttivo.innerHTML = htmlOriginalePulsanteAudio;
        pulsanteAudioAttivo.classList.remove("audio-attivo");
        pulsanteAudioAttivo = null;
        htmlOriginalePulsanteAudio = "";
    }
}

/**
 * Gestisce il Play/Stop unificato di qualsiasi pulsante di lettura vocale.
 * - Ricliccando lo stesso pulsante mentre sta leggendo -> ferma subito la lettura.
 * - Cliccando un altro pulsante -> ferma la lettura precedente e avvia la nuova.
 */
function toggleLetturaVocale(testo, btn = null) {
    if (!("speechSynthesis" in window)) return;

    const staLeggendo = window.speechSynthesis.speaking || window.speechSynthesis.pending;

    // 1. Se riclicco LO STESSO pulsante mentre sta parlando -> STOP immediato
    if (btn && pulsanteAudioAttivo === btn && staLeggendo) {
        window.speechSynthesis.cancel();
        ripristinaPulsanteAudio();
        return;
    }

    // 2. Ferma eventuale lettura precedente e ripristina il vecchio pulsante
    window.speechSynthesis.cancel();
    ripristinaPulsanteAudio();

    const pulito = latexToVoce(testo);
    if (!pulito) return;

    const msg = new SpeechSynthesisUtterance(pulito);
    msg.lang = "it-IT";
    if (!voceItalianaScelta) voceItalianaScelta = scegliVoceMigliore();
    if (voceItalianaScelta) msg.voice = voceItalianaScelta;

    msg.rate = 0.95;   // ritmo naturale e comprensibile
    msg.pitch = 1.0;   // tono naturale

    if (btn) {
        pulsanteAudioAttivo = btn;
        htmlOriginalePulsanteAudio = btn.innerHTML;
        btn.classList.add("audio-attivo");

        // Se è solo icona (card Teoria) mostra lo stop rosso; se ha testo mostra "Stop"
        const haTesto = btn.textContent.trim().length > 0;
        btn.innerHTML = haTesto
            ? `<i class="fa-solid fa-stop me-1"></i>Stop`
            : `<i class="fa-solid fa-stop text-danger"></i>`;
    }

    msg.onend = () => ripristinaPulsanteAudio();
    msg.onerror = () => ripristinaPulsanteAudio();

    window.speechSynthesis.speak(msg);
}

/**
 * Wrapper per la lettura automatica (senza pulsante) o chiamate legacy.
 */
function leggiTesto(testo, forza = false) {
    if (!("speechSynthesis" in window)) return;
    if (!forza && !audioAutoAttivo) return;
    toggleLetturaVocale(testo, null);
}

/**
 * Inizializza lo switch della lettura vocale automatica salvando la preferenza in localStorage.
 */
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
            ripristinaPulsanteAudio();
        }
    });
}

/**
 * Apre il modale di zoom della formula con pulsante "Ascolta formula" in modalità Play/Stop.
 * Ferma automaticamente la sintesi vocale quando il modale viene chiuso.
 */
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

        // Quando si chiude il modale, ferma subito la voce e ripristina il pulsante
        modalEl.addEventListener("hidden.bs.modal", () => {
            window.speechSynthesis?.cancel();
            ripristinaPulsanteAudio();
        });
    }

    document.getElementById("zoom-formula-titolo").textContent = titolo;
    document.getElementById("zoom-formula-corpo").innerHTML = `$$${latexFormula}$$`;

    const btnAscolta = document.getElementById("btn-zoom-ascolta");
    btnAscolta.innerHTML = `<i class="fa-solid fa-volume-high me-2"></i>Ascolta formula`;
    btnAscolta.onclick = () => toggleLetturaVocale(latexFormula, btnAscolta);

    if (window.MathJax?.typesetPromise) {
        MathJax.typesetPromise([document.getElementById("zoom-formula-corpo")]);
    }
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    modal.show();
}
