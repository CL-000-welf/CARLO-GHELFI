/* ==================== ACCESSIBILITÀ CONDIVISA (carloghelfi.it) ==================== */
let audioAutoAttivo = false;
let pulsanteAudioAttivo = null;
let htmlOriginalePulsanteAudio = "";

function _langAudio() {
    return (typeof LINGUA_ATTIVA !== "undefined" && ["it", "en", "es"].includes(LINGUA_ATTIVA))
        ? LINGUA_ATTIVA
        : (localStorage.getItem("linguaLab") || "it");
}

function _tAudio(key, fallback) {
    const lang = _langAudio();
    if (typeof DIZIONARIO_I18N !== "undefined" && DIZIONARIO_I18N[lang]?.[key]) {
        return DIZIONARIO_I18N[lang][key];
    }
    return fallback;
}

/**
 * Sceglie automaticamente la voce più naturale disponibile nel browser per la lingua attiva.
 */
function scegliVoceMigliore(lang = _langAudio()) {
    if (!("speechSynthesis" in window)) return null;
    const voci = window.speechSynthesis.getVoices() || [];
    const candidate = voci.filter(v => v.lang && v.lang.toLowerCase().startsWith(lang));
    if (!candidate.length) return null;

    // Ordine di preferenza: voci neurali / naturali / potenziate rispetto a quelle robotiche base
    const priorita = [
        new RegExp(`google\\s+(italiano|us english|uk english|español)`, "i"),
        /natural|neural|online/i,
        /elsa|isabella|diego|federica|luca|paola|alice|samantha|aria|monica|jorge/i,
        /enhanced|premium|migliorat/i
    ];

    for (const regex of priorita) {
        const trovata = candidate.find(v => regex.test(v.name));
        if (trovata) return trovata;
    }
    return candidate[0];
}

// Le voci vengono caricate in modo asincrono da Chrome/Safari
if ("speechSynthesis" in window) {
    window.speechSynthesis.onvoiceschanged = () => {
        // Ricalcolata dinamicamente in toggleLetturaVocale in base a _langAudio()
    };
}

/**
 * Converte testo + formule LaTeX in una lettura naturale nella lingua attiva (IT/EN/ES).
 * Alleggerisce le parentesi usando "aperta / chiusa" ("open / close", "abre / cierra").
 */
function latexToVoce(testo, lang = _langAudio()) {
    let s = String(testo || "")
        // 1. Rimuove delimitatori LaTeX (inclusi i singoli "$", che altrimenti vengono letti "dollari"!)
        .replace(/\\\(|\\\)|\$\$|\$/g, " ")
        // 2. Pulisce parentesi descrittive ridondanti nella teoria
        .replace(/\(\s*M\.?C\.?D\.?\s*\)/gi, "")
        .replace(/\(\s*m\.?c\.?m\.?\s*\)/gi, "")
        .replace(/\(\s*GCF\s*\)/gi, "")
        .replace(/\(\s*LCM\s*\)/gi, "");

    if (lang === "en") {
        s = s
            .replace(/\\text\{([^}]+)\}/g, "$1")
            .replace(/\\big/g, " ")
            .replace(/\\;/g, ", ")
            .replace(/\\cdot|\\times|·/g, " times ")
            .replace(/\\pm/g, " plus or minus ")
            .replace(/\\mp/g, " minus or plus ")
            .replace(/\^2\b/g, " squared ")
            .replace(/\^3\b/g, " cubed ")
            .replace(/\^(\d+)/g, " to the power of $1 ")
            .replace(/\^\(([^)]+)\)/g, " to the power of $1 ")
            .replace(/\^\{([^}]+)\}/g, " to the power of $1 ")
            .replace(/\^([a-zA-Z])/g, " to the power of $1 ")
            .replace(/\^/g, " to the power of ")
            .replace(/(\d)([a-zA-Z])/g, "$1 $2")
            .replace(/\b([abcxyzkmn])([abcxyzkmn])\b/g, "$1 $2")
            .replace(/\b([abcxyzkmn])([abcxyzkmn])([abcxyzkmn])\b/g, "$1 $2 $3")
            .replace(/\(/g, ", open, ")
            .replace(/\)/g, ", close, ")
            .replace(/-/g, " minus ")
            .replace(/\+/g, " plus ")
            .replace(/=/g, ", equals, ");
    } else if (lang === "es") {
        s = s
            .replace(/\\text\{([^}]+)\}/g, "$1")
            .replace(/\\big/g, " ")
            .replace(/\\;/g, ", ")
            .replace(/\\cdot|\\times|·/g, " por ")
            .replace(/\\pm/g, " más o menos ")
            .replace(/\\mp/g, " menos o más ")
            .replace(/\^2\b/g, " al cuadrado ")
            .replace(/\^3\b/g, " al cubo ")
            .replace(/\^(\d+)/g, " a la $1 ")
            .replace(/\^\(([^)]+)\)/g, " elevado a $1 ")
            .replace(/\^\{([^}]+)\}/g, " elevado a $1 ")
            .replace(/\^([a-zA-Z])/g, " a la $1 ")
            .replace(/\^/g, " elevado a ")
            .replace(/(\d)([a-zA-Z])/g, "$1 $2")
            .replace(/\b([abcxyzkmn])([abcxyzkmn])\b/g, "$1 $2")
            .replace(/\b([abcxyzkmn])([abcxyzkmn])([abcxyzkmn])\b/g, "$1 $2 $3")
            .replace(/\(/g, ", abre, ")
            .replace(/\)/g, ", cierra, ")
            .replace(/-/g, " menos ")
            .replace(/\+/g, " más ")
            .replace(/=/g, ", igual a, ");
    } else {
        // Italiano (default)
        s = s
            .replace(/\bsx\b/gi, "esse x")
            .replace(/\bdx\b/gi, "di x")
            .replace(/\\text\{([^}]+)\}/g, "$1")
            .replace(/\\big/g, " ")
            .replace(/\\;/g, ", ")
            .replace(/\\cdot|\\times|·/g, " per ")
            .replace(/\\pm/g, " più o meno ")
            .replace(/\\mp/g, " meno o più ")
            .replace(/\^2\b/g, " alla seconda ")
            .replace(/\^3\b/g, " alla terza ")
            .replace(/\^(\d+)/g, " alla $1 ")
            .replace(/\^\(([^)]+)\)/g, " elevato alla $1 ")
            .replace(/\^\{([^}]+)\}/g, " elevato alla $1 ")
            .replace(/\^([a-zA-Z])/g, " alla $1 ")
            .replace(/\^/g, " elevato a ")
            .replace(/(\d)([a-zA-Z])/g, "$1 $2")
            .replace(/\b([abcxyzkmn])([abcxyzkmn])\b/g, "$1 $2")
            .replace(/\b([abcxyzkmn])([abcxyzkmn])([abcxyzkmn])\b/g, "$1 $2 $3")
            .replace(/\(/g, ", aperta, ")
            .replace(/\)/g, ", chiusa, ")
            .replace(/-/g, " meno ")
            .replace(/\+/g, " più ")
            .replace(/=/g, ", uguale, ");
    }

    return s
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

    const lang = _langAudio();
    const pulito = latexToVoce(testo, lang);
    if (!pulito) return;

    const mappaLang = { it: "it-IT", en: "en-US", es: "es-ES" };
    const msg = new SpeechSynthesisUtterance(pulito);
    msg.lang = mappaLang[lang] || "it-IT";
    const voce = scegliVoceMigliore(lang);
    if (voce) msg.voice = voce;

    msg.rate = 0.95;   // ritmo naturale e comprensibile
    msg.pitch = 1.0;   // tono naturale

    if (btn) {
        pulsanteAudioAttivo = btn;
        htmlOriginalePulsanteAudio = btn.innerHTML;
        btn.classList.add("audio-attivo");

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
            const lang = _langAudio();
            const msgOn = lang === "en"
                ? "Automatic voice read-aloud enabled."
                : lang === "es"
                    ? "Lectura de voz automática activada."
                    : "Lettura vocale automatica attivata.";
            leggiTesto(msgOn, true);
        } else {
            window.speechSynthesis?.cancel();
            ripristinaPulsanteAudio();
        }
    });
}

/**
 * Apre il modale di zoom della formula con pulsante "Ascolta formula" in modalità Play/Stop.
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

        modalEl.addEventListener("hidden.bs.modal", () => {
            window.speechSynthesis?.cancel();
            ripristinaPulsanteAudio();
        });
    }

    document.getElementById("zoom-formula-titolo").textContent = titolo;
    document.getElementById("zoom-formula-corpo").innerHTML = `$$${latexFormula}$$`;

    const lang = _langAudio();
    const lblAscoltaFormula = lang === "en"
        ? "Listen to formula"
        : lang === "es"
            ? "Escuchar fórmula"
            : _tAudio("lbl_ascolta_formula", "Ascolta formula");

    const btnAscolta = document.getElementById("btn-zoom-ascolta");
    btnAscolta.innerHTML = `<i class="fa-solid fa-volume-high me-2"></i>${lblAscoltaFormula}`;
    btnAscolta.onclick = () => toggleLetturaVocale(latexFormula, btnAscolta);

    if (window.MathJax?.typesetPromise) {
        MathJax.typesetPromise([document.getElementById("zoom-formula-corpo")]);
    }
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    modal.show();
}