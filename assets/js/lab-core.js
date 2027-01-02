/* ==================== MOTORE CONDIVISO DEI LABORATORI (lab-core.js) ==================== */
const CLOUDFLARE_WORKER_URL = "https://api.carloghelfi.it";

// Stato globale condiviso
let db = { teoria: [], esercizi: [] };
let esercizioCorrente = null;
let difficoltaCorrente = "medio"; // "base" | "medio" | "avanzato"

// Profilo didattico globale (letto da includes/layout.js)
const PROFILO_ATTIVO = window.PROFILO_DIDATTICO
    || new URLSearchParams(window.location.search).get("profilo")
    || localStorage.getItem("profiloDidattico")
    || "standard";

let modalitaBES = PROFILO_ATTIVO === "bes" || PROFILO_ATTIVO === "tutor";

let scoreOk = 0;
let scoreKo = 0;

// Stato Test
let testDomande = [];
let testIndice = 0;
let testCorretti = 0;
let testStudente = "";
let testDettagli = [];

// Stato Lavagnette & Microfono
let canvas, ctx;
let testCanvas, testCtx;
let modalitaGomma = false; // false = penna, true = gomma
let recognition = null;
let micAttivo = false;
let mediaRecorder = null;
let audioChunks = [];
let streamAttivo = null;

// Restituisce la traduzione della chiave dal dizionario globale (con fallback)
function _tLab(key, fallback) {
    const lang = (typeof LINGUA_ATTIVA !== "undefined") ? LINGUA_ATTIVA : "it";
    if (typeof DIZIONARIO_I18N !== "undefined" && DIZIONARIO_I18N[lang]?.[key]) {
        return DIZIONARIO_I18N[lang][key];
    }
    return fallback;
}

/**
 * Inizializza l'intero laboratorio usando la configurazione fornita dal modulo specifico
 * (es. assets/js/laboratori/scomposizione.js).
 *
 * @param {Object} config
 * @param {string} config.dataUrl - Percorso del JSON della teoria (es. "data.json").
 * @param {string} config.storageAudioKey - Chiave localStorage per audio automatico.
 * @param {string} config.pageUrl - URL pubblico della pagina per condivisione WhatsApp.
 * @param {string} config.titoloCondivisione - Titolo usato nei messaggi WhatsApp del test.
 * @param {Array<string>} config.metodiDisponibili - Lista ID argomenti del laboratorio.
 * @param {Object} config.guideTutor - Mappa { metodo: { regola, passi } } per il profilo Tutor.
 * @param {Function} config.generaEsercizio - Funzione (metodo, difficolta) => oggetto esercizio.
 */

function initLab(config) {
    window.LAB_CONFIG = config;

    // 1. Funzione che carica il file JSON della lingua attiva (con fallback all'italiano)
    async function caricaDatiLingua() {
        const lang = (typeof LINGUA_ATTIVA !== "undefined") ? LINGUA_ATTIVA : "it";
        const base = config.dataDir || config.dataUrl || "data.json";
        const url = config.dataDir
            ? `${base}/${lang}.json`
            : (lang === "it" ? base : base.replace(/\.json$/i, `-${lang}.json`));

        const res = await fetch(url);
        if (res.ok) return await res.json();

        // Fallback automatico all'italiano se la lingua non esiste ancora
        const fallbackUrl = config.dataDir ? `${base}/it.json` : base;
        return await (await fetch(fallbackUrl)).json();
    }

    document.addEventListener("DOMContentLoaded", async () => {
        document.body.setAttribute("data-profilo", PROFILO_ATTIVO);

        // 2. Caricamento iniziale usando caricaDatiLingua()
        try {
            db = await caricaDatiLingua();
            renderTeoria();
            await apriDaUrlCondiviso();
        } catch (err) {
            console.error(`Errore nel caricamento dei dati:`, err);
        }

        // 3. Ricarica teoria e formule MathJax quando l'utente clicca IT / EN / ES
        document.addEventListener("linguaCambiata", async () => {
            try {
                db = await caricaDatiLingua();
                renderTeoria();
                if (window.MathJax && MathJax.typesetPromise) {
                    MathJax.typesetPromise();
                }
            } catch (err) {
                console.error("Errore nel cambio lingua dei dati:", err);
            }
        });

        // Toggle lettura vocale automatica (usa funzione centralizzata in accessibilita.js)
        if (typeof inizializzaToggleAudio === "function") {
            inizializzaToggleAudio("toggle-audio-auto", config.storageAudioKey || "audioAutoMath");
        }

        // Eventi Esercizi
        document.getElementById("filtro-metodo")?.addEventListener("change", caricaEsercizioLocale);
        document.getElementById("btn-nuovo-esercizio")?.addEventListener("click", caricaEsercizioLocale);

        document.getElementById("btn-indizio")?.addEventListener("click", () => {
            const testoIndizio = esercizioCorrente?.indizio || _tLab("lbl_nessun_indizio", "Nessun indizio.");
            const lblIndizio = _tLab("lbl_indizio", "Indizio:");
            const lblAscolta = _tLab("lbl_ascolta", "Ascolta");
            mostraFeedback(
                `<i class="fa-solid fa-lightbulb me-2"></i><strong>${lblIndizio}</strong> ${testoIndizio}
                 <button type="button" class="btn btn-sm btn-outline-primary rounded-pill ms-2"
                         onclick="toggleLetturaVocale(this.dataset.testo, this)"
                         data-testo="${testoIndizio.replace(/"/g, '&quot;')}"
                         aria-label="${lblAscolta}">
                     <i class="fa-solid fa-volume-high"></i> ${lblAscolta}
                 </button>`,
                "alert-warning"
            );
            leggiTesto(`${lblIndizio} ${testoIndizio}`);
        });

        document.getElementById("btn-soluzione")?.addEventListener("click", () => {
            const sol = esercizioCorrente?.soluzione || "";
            const lblSol = _tLab("lbl_soluzione_corretta", "Soluzione corretta:");
            const lblAscolta = _tLab("lbl_ascolta", "Ascolta");
            mostraFeedback(
                `<i class="fa-solid fa-eye me-2"></i>${lblSol} <strong>\\(${sol}\\)</strong>
                 <button type="button" class="btn btn-sm btn-outline-primary rounded-pill ms-2"
                         onclick="toggleLetturaVocale(this.dataset.testo, this)"
                         data-testo="${lblSol} ${sol.replace(/"/g, '&quot;')}"
                         aria-label="${lblAscolta}">
                     <i class="fa-solid fa-volume-high"></i> ${lblAscolta}
                 </button>`,
                "alert-info"
            );
            leggiTesto(`${lblSol} ${sol}`);
        });

        // Selettore Difficoltà (Base / Medio / Avanzato)
        document.querySelectorAll("[data-difficolta]").forEach(btn => {
            btn.addEventListener("click", () => {
                document.querySelectorAll("[data-difficolta]").forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
                difficoltaCorrente = btn.dataset.difficolta;
                caricaEsercizioLocale();
            });
        });

        // Inizializza lavagnette e microfono
        initLavagna();
        initTestLavagna();
        initMicrofono();

        document.getElementById("esercizi-tab")?.addEventListener("shown.bs.tab", () => {
            setTimeout(() => resizeCanvas(canvas), 80);
        });
        document.getElementById("test-tab")?.addEventListener("shown.bs.tab", () => {
            setTimeout(() => resizeCanvas(testCanvas), 80);
        });

        let resizeTimer1, resizeTimer2;
        const handleRotate = () => {
            clearTimeout(resizeTimer1);
            clearTimeout(resizeTimer2);
            const ridimensiona = () => {
                resizeCanvas(canvas);
                resizeCanvas(testCanvas);
            };
            resizeTimer1 = setTimeout(ridimensiona, 150);
            resizeTimer2 = setTimeout(ridimensiona, 400);
        };
        window.addEventListener("resize", handleRotate);
        window.addEventListener("orientationchange", handleRotate);

        // Eventi Test
        document.getElementById("form-dati-studente")?.addEventListener("submit", avviaTest);
        document.getElementById("btn-test-avanti")?.addEventListener("click", avantiTest);
        document.getElementById("btn-test-ripeti")?.addEventListener("click", resetTest);
        document.getElementById("btn-test-stampa")?.addEventListener("click", () => window.print());
        document.getElementById("btn-test-whatsapp")?.addEventListener("click", condividiTestWhatsApp);
        document.getElementById("btn-esercizio-whatsapp")?.addEventListener("click", condividiEsercizioWhatsApp);
    });
}

/* ==================== SEZIONE TEORIA (CON ZOOM E AUDIO) ==================== */
function renderTeoria() {
    const container = document.getElementById("teoria-container");
    if (!container) return;

   container.innerHTML = db.teoria.map(item => {
        const lblEsempio = _tLab("lbl_esempio", "Esempio:");
        const testoCompletoCard = `${item.titolo}. ${item.descrizione}. Formula: ${item.formula}. ${lblEsempio} ${item.esempio}`;
        const formulaPulita = String(item.formula || "").replace(/^\$\$|\$\$$/g, "").trim();

        return `
        <div class="col-12 col-md-6">
            <div class="card h-100 shadow-sm border-0 teoria-card">
                <div class="card-body">
                    <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <h5 class="card-title text-navy fw-bold mb-0">${item.titolo}</h5>
                        <button type="button"
                                class="btn btn-sm btn-outline-primary rounded-pill flex-shrink-0"
                                onclick="toggleLetturaVocale(this.dataset.testo, this)"
                                data-testo="${testoCompletoCard.replace(/"/g, '&quot;')}"
                                aria-label="Ascolta ${item.titolo}">
                            <i class="fa-solid fa-volume-high"></i>
                        </button>
                    </div>
                    <p class="card-text text-muted small">${item.descrizione}</p>
                    <div class="formula-badge formula-zoomable"
                         role="button"
                         tabindex="0"
                         title="Clicca per ingrandire la formula"
                         data-formula="${formulaPulita.replace(/"/g, '&quot;')}"
                         data-titolo="${String(item.titolo || "").replace(/"/g, '&quot;')}"
                         onclick="apriZoomFormula(this.dataset.formula, this.dataset.titolo)">
                        ${item.formula}
                    </div>
                    <p class="mb-0 small"><strong>${lblEsempio}</strong> ${item.esempio}</p>
                </div>
            </div>
        </div>
        `;
    }).join("");

    if (window.MathJax?.typesetPromise) MathJax.typesetPromise();
}

/* ==================== HELPER MATEMATICI CONDIVISI ==================== */
function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    return b === 0 ? a : gcd(b, a % b);
}

function randChoice(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function caricaEsercizioLocale() {
    const filtro = document.getElementById("filtro-metodo")?.value || "tutti";
    esercizioCorrente = window.LAB_CONFIG.generaEsercizio(filtro, difficoltaCorrente);
    mostraEsercizio(esercizioCorrente);
}

function mostraEsercizio(ex) {
    document.getElementById("badge-metodo").textContent = (ex.metodo || "").replace(/_/g, " ").toUpperCase();
    document.getElementById("polinomio-testo").innerHTML = `$$${ex.polinomio}$$`;
    document.getElementById("risposta-utente").value = "";
    document.getElementById("risposta-preview-box")?.classList.add("d-none");
    document.getElementById("feedback-box")?.classList.add("d-none");
    pulisciCanvas(canvas);
    resizeCanvas(canvas);

    aggiornaBoxTutor(ex);

    if (window.MathJax?.typesetPromise) MathJax.typesetPromise();
}

/* ==================== SUPPORTO DIDATTICO: PROFILO TUTOR / SOSTEGNO ==================== */
function aggiornaBoxTutor(ex) {
    if (PROFILO_ATTIVO !== "tutor" || !ex) return;

    const guide = window.LAB_CONFIG?.guideTutor || {};
    const guida = guide[ex.metodo];
    if (!guida) return;

    let box = document.getElementById("tutor-helper-box");
    if (!box) {
        const target = document.getElementById("polinomio-testo");
        if (!target) return;
        box = document.createElement("div");
        box.id = "tutor-helper-box";
        box.className = "alert alert-primary text-start mt-3 mb-3 border-0 shadow-sm";
        target.insertAdjacentElement("afterend", box);
    }

    const passiHtml = guida.passi
        .map(p => `<li class="mb-1">${p}</li>`)
        .join("");

    const testoVoce = `Regola: ${guida.regola.replace(/\\\(|\\\)/g, "").replace(/\\/g, "")}. Passaggi: ${guida.passi.join(" ")}`;

    box.innerHTML = `
        <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
            <div class="small">
                <span class="badge bg-primary me-1"><i class="fa-solid fa-chalkboard-user me-1"></i>Guida Tutor</span>
                <strong>Regola sempre visibile:</strong> ${guida.regola}
            </div>
            <button type="button"
                    class="btn btn-sm btn-outline-primary rounded-pill flex-shrink-0"
                    onclick="toggleLetturaVocale(this.dataset.testo, this)"
                    data-testo="${testoVoce.replace(/"/g, '&quot;')}"
                    aria-label="Ascolta la regola e i passaggi">
                <i class="fa-solid fa-volume-high"></i>
            </button>
        </div>
        <button type="button"
                class="btn btn-sm btn-primary rounded-pill"
                data-bs-toggle="collapse"
                data-bs-target="#tutor-passi-collapse"
                aria-expanded="false">
            <i class="fa-solid fa-list-ol me-1"></i>Mostra / nascondi guida passo-passo
        </button>
        <div class="collapse mt-2" id="tutor-passi-collapse">
            <div class="bg-white rounded p-2 px-3 small text-dark border">
                <ul class="list-unstyled mb-0">${passiHtml}</ul>
            </div>
        </div>
    `;

    if (window.MathJax?.typesetPromise) {
        MathJax.typesetPromise([box]).catch(err => console.warn(err));
    }
}

/* ==================== CONFRONTO RISPOSTE & OCR ==================== */
function pulisciOutputOCR(str) {
    let s = (str || "")
        .replace(/\\begin\{[a-z]+\}/gi, "")
        .replace(/\\end\{[a-z]+\}/gi, "")
        .replace(/(\d)\\times\(/gi, "$1x(")
        .replace(/\\times/gi, "")
        .replace(/\\cdot/gi, "")
        .replace(/\\\\/g, "")
        .replace(/[\u2212\u2013\u2014]/g, "-")
        .replace(/²/g, "^2")
        .replace(/³/g, "^3")
        .replace(/\s+/g, "");

    if (s.includes("=")) {
        const parti = s.split("=").filter(p => p.length > 0);
        if (parti.length > 0) s = parti[parti.length - 1];
    }

    return s;
}

function normalizza(str) {
    let s = pulisciOutputOCR(str).toLowerCase().replace(/[×·\*]/g, "");
    s = s.replace(/^\(([0-9a-z]+)\)\(/i, "$1(");
    return s;
}

function togliParentesiEsterne(s) {
    let str = (s || "").trim();
    while (str.startsWith("(") && str.endsWith(")")) {
        let livello = 0;
        let chiudeAllaFine = true;
        for (let i = 0; i < str.length - 1; i++) {
            if (str[i] === "(") livello++;
            else if (str[i] === ")") livello--;
            if (livello === 0) {
                chiudeAllaFine = false;
                break;
            }
        }
        if (chiudeAllaFine) str = str.slice(1, -1).trim();
        else break;
    }
    return str;
}

function chiudiParentesiMancanti(str) {
    let s = String(str || "");
    const aperte = (s.match(/\(/g) || []).length;
    const chiuse = (s.match(/\)/g) || []).length;
    if (aperte > chiuse) s += ")".repeat(aperte - chiuse);
    return s;
}

function espandiPotenzeFattori(fattori) {
    const espansi = [];
    for (const f of fattori) {
        const m = f.match(/^(\([^()]+\))\^(\d+)$/);
        if (m) {
            const base = m[1];
            const exp = parseInt(m[2], 10);
            for (let i = 0; i < exp; i++) espansi.push(base);
        } else {
            espansi.push(f);
        }
    }
    return espansi.sort().join("*");
}

function firmaAlgebrica(str) {
    let s = normalizza(str).replace(/\)\s*\/\s*\(/g, ")(");
    s = togliParentesiEsterne(s);

    const matchPrefisso = s.match(/^([0-9a-z^]+)(\(.+)$/i);
    if (matchPrefisso) {
        const resto = matchPrefisso[2].match(/\([^()]+\)(\^\d+)?/g);
        if (resto && resto.join("") === matchPrefisso[2]) {
            return `${matchPrefisso[1]}|${espandiPotenzeFattori(resto)}`;
        }
    }

    const matchSuffisso = s.match(/^(.+\))([0-9a-z][0-9a-z^]*)$/i);
    if (matchSuffisso) {
        const resto = matchSuffisso[1].match(/\([^()]+\)(\^\d+)?/g);
        if (resto && resto.join("") === matchSuffisso[1]) {
            return `${matchSuffisso[2]}|${espandiPotenzeFattori(resto)}`;
        }
    }

    if (/^(\([^()]+\)(\^\d+)?)+$/.test(s)) {
        return espandiPotenzeFattori(s.match(/\([^()]+\)(\^\d+)?/g));
    }
    return s;
}

function hasFattoriRipetuti(str) {
    const s = normalizza(str).replace(/\)\s*\/\s*\(/g, ")(");
    const fattori = s.match(/\([^()]+\)(?!\^)/g);
    if (!fattori || fattori.length < 2) return false;
    return new Set(fattori).size < fattori.length;
}

function valutaRisposta(utente, attesa, profilo = PROFILO_ATTIVO) {
    const rawU = String(utente || "").trim();
    const rawA = String(attesa || "").trim();
    if (!rawU) return { stato: "ko", ok: false, motivo: "vuoto" };

    if (firmaAlgebrica(rawU) === firmaAlgebrica(rawA)) {
        if (hasFattoriRipetuti(rawU) && /\^/.test(rawA)) {
            return { stato: "quasi", ok: true, motivo: "potenza", corretta: rawA };
        }
        return { stato: "ok", ok: true, motivo: "esatto" };
    }

    if (profilo === "bes" || profilo === "tutor") {
        const corretta = chiudiParentesiMancanti(rawU);
        if (corretta !== rawU && firmaAlgebrica(corretta) === firmaAlgebrica(rawA)) {
            return { stato: "quasi", ok: true, motivo: "parentesi", corretta };
        }
    }

    return { stato: "ko", ok: false, motivo: "contenuto" };
}

function aggiornaPreviewRisposta(valore) {
    const input = document.getElementById("risposta-utente");
    const box = document.getElementById("risposta-preview-box");
    const text = document.getElementById("risposta-preview-text");
    if (input) input.value = valore;

    if (box && text) {
        if (valore) {
            text.innerHTML = `\\(${valore}\\)`;
            box.classList.remove("d-none");
            if (window.MathJax?.typesetPromise) {
                MathJax.typesetPromise([box]).catch(err => console.warn(err));
            }
        } else {
            text.innerHTML = "";
            box.classList.add("d-none");
        }
    }
}

function verificaRisposta() {
    if (!esercizioCorrente) return;
    const input = document.getElementById("risposta-utente").value;
    const attesa = esercizioCorrente.soluzione;
    const esito = valutaRisposta(input, attesa, PROFILO_ATTIVO);
    const isInclusivo = PROFILO_ATTIVO === "bes" || PROFILO_ATTIVO === "tutor";

    if (esito.stato === "ok") {
        scoreOk++;
        document.getElementById("score-ok").textContent = scoreOk;
        const testoVoceOk = `Esatto! Ottimo lavoro: ${input}`;
        mostraFeedback(
            `<i class="fa-solid fa-circle-check me-2"></i>Esatto! Ottimo lavoro: \\(${input}\\)
             <button type="button" class="btn btn-sm btn-outline-success rounded-pill ms-2 mt-2 mt-sm-0"
                     onclick="toggleLetturaVocale(this.dataset.testo, this)"
                     data-testo="${testoVoceOk.replace(/"/g, '&quot;')}"
                     aria-label="Ascolta esito ad alta voce">
                 <i class="fa-solid fa-volume-high"></i> Ascolta
             </button>`,
            "alert-success"
        );
        leggiTesto(testoVoceOk);
    } else if (esito.stato === "quasi") {
        scoreOk++;
        document.getElementById("score-ok").textContent = scoreOk;
        const isPotenza = esito.motivo === "potenza";
        const testoVoceQuasi = isPotenza
            ? (isInclusivo
                ? `Ottimo lavoro! Il ragionamento è giusto. Ricorda solo che i fattori uguali si possono scrivere come potenza: ${esito.corretta}`
                : `Giusto, ma per completare la scomposizione scrivi i fattori uguali come potenza: ${esito.corretta}`)
            : `Il ragionamento è giusto! Hai solo dimenticato di chiudere una parentesi: ${esito.corretta}`;

        const htmlMsgQuasi = isPotenza
            ? (isInclusivo
                ? `<strong>Ottimo lavoro!</strong> Il ragionamento è giusto. Ricorda solo che i fattori uguali si possono scrivere come potenza: \\(${esito.corretta}\\)`
                : `<strong>Giusto!</strong> Per completare la scomposizione scrivi i fattori uguali come potenza: \\(${esito.corretta}\\)`)
            : `<strong>Il ragionamento è giusto!</strong> Hai solo dimenticato di chiudere una parentesi: \\(${esito.corretta}\\)`;

        mostraFeedback(
            `<i class="fa-solid fa-circle-exclamation me-2"></i>${htmlMsgQuasi}
             <button type="button" class="btn btn-sm btn-outline-dark rounded-pill ms-2 mt-2 mt-sm-0"
                     onclick="toggleLetturaVocale(this.dataset.testo, this)"
                     data-testo="${testoVoceQuasi.replace(/"/g, '&quot;')}"
                     aria-label="Ascolta feedback ad alta voce">
                 <i class="fa-solid fa-volume-high"></i> Ascolta
             </button>`,
            "alert-warning"
        );
        leggiTesto(testoVoceQuasi);
    } else {
        scoreKo++;
        document.getElementById("score-ko").textContent = scoreKo;
        const msgUtente = input ? `\\(${input}\\)` : `<em>(vuoto)</em>`;
        const extraSuggerimento = esercizioCorrente.metodo === "totale"
            ? " Controlla i segni, gli esponenti e assicurati di aver raccolto il <strong>M.C.D. completo</strong> (sia i numeri che le lettere)."
            : " Rivedi con calma i segni, i numeri, gli esponenti o i fattori.";

        const intestazioneKo = isInclusivo ? "Ci sei vicino, riproviamo!" : "Non proprio.";
        const iconaKo = isInclusivo ? "fa-seedling" : "fa-circle-xmark";
        const testoVoceKo = `${intestazioneKo} Hai scritto ${input || "niente"}.${extraSuggerimento.replace(/<[^>]+>/g, "")}`;

        mostraFeedback(
            `<i class="fa-solid ${iconaKo} me-2"></i>${intestazioneKo} Hai scritto ${msgUtente}.${extraSuggerimento}
             <button type="button" class="btn btn-sm btn-outline-danger rounded-pill ms-2 mt-2 mt-sm-0"
                     onclick="toggleLetturaVocale(this.dataset.testo, this)"
                     data-testo="${testoVoceKo.replace(/"/g, '&quot;')}"
                     aria-label="Ascolta errore ad alta voce">
                 <i class="fa-solid fa-volume-high"></i> Ascolta
             </button>`,
            "alert-danger"
        );
        leggiTesto(testoVoceKo);
    }
}

function mostraFeedback(html, classe) {
    const box = document.getElementById("feedback-box");
    if (!box) return;
    box.className = `mt-3 alert ${classe}`;
    box.innerHTML = html;
    if (window.MathJax?.typesetPromise) {
        MathJax.typesetPromise([box]).catch(err => console.warn(err));
    }
    box.scrollIntoView({ behavior: "smooth", block: "center" });
}

/* ==================== LAVAGNETTA TOUCH / PENNA ==================== */
function pulisciCanvas(el) {
    if (!el) return;
    const context = el.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    context.save();
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, el.width / dpr, el.height / dpr);
    context.restore();

    const overlayId = el.id === "test-lavagna-canvas"
        ? "test-lavagna-latex-overlay"
        : "lavagna-latex-overlay";
    const overlay = document.getElementById(overlayId);
    if (overlay) {
        overlay.classList.add("d-none");
        overlay.innerHTML = "";
    }
}

function impostaModalitaLavagna(gomma) {
    modalitaGomma = gomma;
    ["btn-tool-penna", "btn-test-tool-penna"].forEach(id => {
        document.getElementById(id)?.classList.toggle("active", !gomma);
    });
    ["btn-tool-gomma", "btn-test-tool-gomma"].forEach(id => {
        document.getElementById(id)?.classList.toggle("active", gomma);
    });
}

function setupDisegno(el) {
    const context = el.getContext("2d");
    let disegnando = false;
    let punti = [];
    let ultimoMid = null;
    let timerOcr = null;

    const getCoords = (e) => {
        const rect = el.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const applicaStile = () => {
        context.lineCap = "round";
        context.lineJoin = "round";
        if (modalitaGomma) {
            context.globalCompositeOperation = "destination-out";
            context.lineWidth = 22;
        } else {
            context.globalCompositeOperation = "source-over";
            context.strokeStyle = "#163a52";
            context.lineWidth = 2.8;
        }
    };

    const start = (e) => {
        clearTimeout(timerOcr); // Se riprende a scrivere, annulla la lettura in corso
        disegnando = true;
        const p = getCoords(e);
        punti = [p];
        ultimoMid = p;
        applicaStile();
        context.beginPath();
        context.arc(p.x, p.y, (modalitaGomma ? 11 : 1.4), 0, Math.PI * 2);
        context.fillStyle = modalitaGomma ? "#000" : "#163a52";
        context.fill();
    };

    const move = (e) => {
        if (!disegnando) return;
        const p = getCoords(e);
        const ultimo = punti[punti.length - 1];
        if (Math.hypot(p.x - ultimo.x, p.y - ultimo.y) < 2) return;

        punti.push(p);
        applicaStile();
        const mid = { x: (ultimo.x + p.x) / 2, y: (ultimo.y + p.y) / 2 };

        context.beginPath();
        context.moveTo(ultimoMid.x, ultimoMid.y);
        context.quadraticCurveTo(ultimo.x, ultimo.y, mid.x, mid.y);
        context.stroke();
        ultimoMid = mid;
    };

    const stop = () => {
        if (!disegnando) return;
        disegnando = false;
        if (punti.length >= 2 && ultimoMid) {
            const fine = punti[punti.length - 1];
            applicaStile();
            context.beginPath();
            context.moveTo(ultimoMid.x, ultimoMid.y);
            context.lineTo(fine.x, fine.y);
            context.stroke();
        }
        punti = [];
        ultimoMid = null;

        // Auto-OCR dopo 1,2 secondi dallo stacco di penna o dito (in Test blocca il tasto finché legge)
        const isTest = el.id === "test-lavagna-canvas";
        const btnTest = isTest ? document.getElementById("btn-test-avanti") : null;
        if (btnTest && !isCanvasVuoto(el)) {
            btnTest.disabled = true;
            btnTest.innerHTML = `<i class="fa-solid fa-spinner fa-spin me-2"></i>Leggo la risposta...`;
        }

        clearTimeout(timerOcr);
        timerOcr = setTimeout(async () => {
            if (isCanvasVuoto(el)) {
                if (btnTest) {
                    btnTest.disabled = false;
                    btnTest.innerHTML = `Conferma e invia <i class="fa-solid fa-arrow-right ms-1"></i>`;
                }
                return;
            }
            const inputId = isTest ? "test-risposta" : "risposta-utente";
            const btnId = isTest ? "btn-test-avanti" : "btn-ocr-verifica";
            const btn = document.getElementById(btnId);
            if (btn) await leggiTestoDaLavagna(el, btn, inputId, false);
            if (btnTest) {
                btnTest.disabled = false;
                btnTest.innerHTML = `Conferma e invia <i class="fa-solid fa-arrow-right ms-1"></i>`;
            }
        }, 1200);
    };

    el.addEventListener("pointerdown", start);
    el.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    el.addEventListener("contextmenu", e => e.preventDefault());
    return context;
}

function initLavagna() {
    canvas = document.getElementById("lavagna-canvas");
    if (!canvas) return;
    ctx = setupDisegno(canvas);

    document.getElementById("btn-pulisci-lavagna")?.addEventListener("click", () => {
        pulisciCanvas(canvas);
        aggiornaPreviewRisposta("");
    });

    const btnOcr = document.getElementById("btn-ocr-verifica");
    if (btnOcr) {
        btnOcr.addEventListener("click", () => {
            const valVoce = document.getElementById("risposta-utente")?.value || "";
            if (valVoce.trim().length > 0 && isCanvasVuoto(canvas)) {
                verificaRisposta();
            } else {
                leggiTestoDaLavagna(canvas, btnOcr, "risposta-utente", true);
            }
        });
    }
}

function initTestLavagna() {
    testCanvas = document.getElementById("test-lavagna-canvas");
    if (!testCanvas) return;
    testCtx = setupDisegno(testCanvas);

    document.getElementById("btn-pulisci-test-lavagna")?.addEventListener("click", () => {
        pulisciCanvas(testCanvas);
        document.getElementById("test-risposta").value = "";
        document.getElementById("test-risposta-preview-box")?.classList.add("d-none");
        document.getElementById("test-risposta-preview-text").innerHTML = "";
    });
}

function isCanvasVuoto(el) {
    if (!el || el.width === 0 || el.height === 0) return true;
    const pixels = el.getContext("2d").getImageData(0, 0, el.width, el.height).data;
    for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] !== 0) return false;
    }
    return true;
}

function resizeCanvas(el) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dpr = window.devicePixelRatio || 1;
    const newWidth = Math.round(rect.width * dpr);
    const newHeight = Math.round(rect.height * dpr);
    if (el.width === newWidth && el.height === newHeight) return;

    let backup = null;
    if (el.width > 0 && el.height > 0) {
        backup = document.createElement("canvas");
        backup.width = el.width;
        backup.height = el.height;
        backup.getContext("2d").drawImage(el, 0, 0);
    }

    el.width = newWidth;
    el.height = newHeight;
    const context = el.getContext("2d");
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (backup) {
        const oldW = backup.width / dpr;
        const oldH = backup.height / dpr;
        const scale = Math.min(rect.width / oldW, rect.height / oldH, 1);
        const drawW = oldW * scale;
        const drawH = oldH * scale;
        const offsetX = (rect.width - drawW) / 2;
        const offsetY = (rect.height - drawH) / 2;
        context.drawImage(backup, 0, 0, backup.width, backup.height, offsetX, offsetY, drawW, drawH);
    }
}

async function leggiTestoDaLavagna(targetCanvas, btn, inputId, verificaSubito = false) {
    const testErr = document.getElementById("test-ocr-feedback");
    if (testErr) testErr.classList.add("d-none");

    if (!targetCanvas || targetCanvas.width === 0 || targetCanvas.height === 0) {
        const msg = "Scrivi la tua risposta sulla lavagnetta o usa il microfono.";
        if (verificaSubito) mostraFeedback(msg, "alert-warning");
        else if (testErr) {
            testErr.textContent = msg;
            testErr.classList.remove("d-none");
        }
        return;
    }

    const testoOriginale = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>Lettura...`;

    try {
        const tmp = document.createElement("canvas");
        tmp.width = targetCanvas.width;
        tmp.height = targetCanvas.height;
        const tctx = tmp.getContext("2d");
        tctx.fillStyle = "#ffffff";
        tctx.fillRect(0, 0, tmp.width, tmp.height);
        tctx.drawImage(targetCanvas, 0, 0);

        const response = await fetch(CLOUDFLARE_WORKER_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "ocr", image: tmp.toDataURL("image/png") })
        });

        if (!response.ok) throw new Error(`HTTP ${response.status} — ${await response.text()}`);
        const data = await response.json();
        if (!data.testo) throw new Error("Nessuna scrittura riconosciuta");

        const pulito = pulisciOutputOCR(data.testo);
        if (inputId === "risposta-utente") aggiornaPreviewRisposta(pulito);
        else if (inputId === "test-risposta") aggiornaPreviewTestRisposta(pulito);
        else document.getElementById(inputId).value = pulito;

        if (verificaSubito) verificaRisposta();
    } catch (err) {
        console.error("Errore OCR:", err);
        if (verificaSubito) {
            mostraFeedback(
                `<i class="fa-solid fa-triangle-exclamation me-2"></i>Impossibile leggere la scrittura (${err.message}). Prova a scrivere più grande o a usare il microfono.`,
                "alert-warning"
            );
        } else if (testErr) {
            testErr.textContent = `Impossibile leggere la scrittura (${err.message}).`;
            testErr.classList.remove("d-none");
        }
    } finally {
        btn.disabled = false;
        btn.innerHTML = testoOriginale;
    }
}

/* ==================== DETTATURA VOCALE (WHISPER) ==================== */
function convertiVoceInMatematica(frase) {
    let s = (frase || "").toLowerCase().trim();
    s = s.replace(/[.,;:!?]/g, " ");
    s = s.replace(/\b(e+h+m*|m+h*|a+h+)\b/g, " ");
    s = s.replace(/più|piu/g, " + ");
    s = s.replace(/\bmeno\b|\bmen\b/g, " - ");
    s = s.replace(/\s+/g, " ").trim();

    s = s.replace(/^(.+?)\s+tutto\s+(al\s+quadrato|alla\s+seconda)\b/g, "($1)^2");
    s = s.replace(/^(.+?)\s+tutto\s+(al\s+cubo|alla\s+terza)\b/g, "($1)^3");
    s = s.replace(/\b(per|\*)\s*([0-9a-z\s+\-^]+?)\s+tra\s+parentesi\b/g, "($2)");
    s = s.replace(/([0-9a-z\s+\-^]+?)\s+tra\s+parentesi\b/g, "($1)");

    s = s
        .replace(/aperta\s+la\s+parentesi\s+tonda|aperta\s+parentesi\s+tonda|aperta\s+la\s+tonda|apri\s+la\s+tonda|aperta\s+parentesi|apri\s+parentesi|aperta\s+tonda|apri\s+tonda/g, "(")
        .replace(/chius[aeo]\s+la\s+parentesi\s+tonda|chius[aeo]\s+parentesi\s+tonda|chius[aeo]\s+la\s+tonda|chiudi\s+la\s+tonda|chius[aeo]\s+parentesi|chiudi\s+parentesi|chius[aeo]\s+tonda|chiudi\s+tonda/g, ")")
        .replace(/\baperta\b|\bapri\b|\baperte\b|\baperto\b/g, "(")
        .replace(/\bchiusa\b|\bchiudi\b|\bchiuse\b|\bchiuso\b/g, ")")
        .replace(/alla\s+seconda|al\s+quadrato/g, "^2")
        .replace(/alla\s+terza|al\s+cubo/g, "^3")
        .replace(/per|\*|×|·/g, "")
        .replace(/\bics\b|\bix\b/g, "x")
        .replace(/\bzero\b/g, "0").replace(/\buno\b|\buna\b/g, "1")
        .replace(/\bdue\b/g, "2").replace(/\btre\b/g, "3")
        .replace(/\bquattro\b/g, "4").replace(/\bcinque\b/g, "5")
        .replace(/\bsei\b/g, "6").replace(/\bsette\b/g, "7")
        .replace(/\botto\b/g, "8").replace(/\bnove\b/g, "9")
        .replace(/\s+/g, "");

    return pulisciOutputOCR(s);
}

function fermaMicrofonoUI() {
    ["btn-tool-mic", "btn-test-tool-mic"].forEach(id => {
        const btn = document.getElementById(id);
        if (!btn) return;
        btn.classList.remove("btn-danger", "active", "listening");
        btn.classList.add("btn-outline-primary");
        btn.innerHTML = `<i class="fa-solid fa-microphone"></i><span class="d-none d-sm-inline ms-1">Detta</span>`;
    });
    ["mic-status", "test-mic-status"].forEach(id => {
        document.getElementById(id)?.classList.add("d-none");
    });
}

function aggiornaPreviewTestRisposta(valore) {
    const input = document.getElementById("test-risposta");
    const box = document.getElementById("test-risposta-preview-box");
    const text = document.getElementById("test-risposta-preview-text");
    if (input) input.value = valore;

    if (box && text) {
        if (valore) {
            text.innerHTML = `\\(${valore}\\)`;
            box.classList.remove("d-none");
            if (window.MathJax?.typesetPromise) {
                MathJax.typesetPromise([box]).catch(err => console.warn(err));
            }
        } else {
            text.innerHTML = "";
            box.classList.add("d-none");
        }
    }
}

function collegaMicrofono(config) {
    const btnMic = document.getElementById(config.btnId);
    const status = document.getElementById(config.statusId);
    if (!btnMic) return;

    const WORKER_TRASCRIVI_URL = `${CLOUDFLARE_WORKER_URL}/trascrivi`;

    const resetUI = (nascondiStatus = true) => {
        micAttivo = false;
        btnMic.disabled = false;
        btnMic.classList.remove("listening", "btn-danger", "recording");
        btnMic.innerHTML = `<i class="fa-solid fa-microphone"></i><span class="d-none d-sm-inline ms-1">Detta</span>`;
        if (nascondiStatus && status) {
            status.classList.add("d-none");
            status.innerHTML = "";
        }
    };

    btnMic.addEventListener("click", async () => {
        if (micAttivo && mediaRecorder && mediaRecorder.state === "recording") {
            mediaRecorder.stop();
            btnMic.disabled = true;
            btnMic.classList.remove("listening");
            btnMic.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i><span class="d-none d-sm-inline ms-1">Elaboro...</span>`;
            if (status) {
                status.innerHTML = `<i class="fa-solid fa-spinner fa-spin me-1"></i>Elaboro la formula dettata...`;
                status.classList.remove("d-none");
            }
            return;
        }

        try {
            streamAttivo = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioChunks = [];
            const mimeType = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
            mediaRecorder = new MediaRecorder(streamAttivo, { mimeType });

            mediaRecorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) audioChunks.push(e.data);
            };

            mediaRecorder.onstop = async () => {
                let mantieniStatusVisibile = false;
                if (streamAttivo) {
                    streamAttivo.getTracks().forEach(t => t.stop());
                    streamAttivo = null;
                }

                const audioBlob = new Blob(audioChunks, { type: mimeType });
                try {
                    const res = await fetch(WORKER_TRASCRIVI_URL, {
                        method: "POST",
                        headers: { "Content-Type": mimeType },
                        body: audioBlob
                    });
                    const data = await res.json();
                    const formula = convertiVoceInMatematica((data.testo || "").trim());

                    if (!formula) {
                        if (status) {
                            status.textContent = "Non ho sentito una formula valida, riprova.";
                            status.classList.remove("d-none");
                            mantieniStatusVisibile = true;
                        }
                        return;
                    }

                    const targetCanvas = config.getCanvas();
                    if (targetCanvas) pulisciCanvas(targetCanvas);
                    config.updatePreview(formula);

                    const overlay = document.getElementById(config.overlayId);
                    if (overlay) {
                        overlay.innerHTML = `\\(${formula}\\)`;
                        overlay.classList.remove("d-none");
                        if (window.MathJax?.typesetPromise) {
                            MathJax.typesetPromise([overlay]).catch(() => { overlay.textContent = formula; });
                        }
                    }
                } catch (err) {
                    console.error("Errore trascrizione:", err);
                    if (status) {
                        status.textContent = "Errore di connessione durante la trascrizione.";
                        status.classList.remove("d-none");
                        mantieniStatusVisibile = true;
                    }
                } finally {
                    resetUI(!mantieniStatusVisibile);
                }
            };

            mediaRecorder.start();
            micAttivo = true;
            btnMic.classList.add("listening");
            btnMic.innerHTML = `<i class="fa-solid fa-stop"></i><span class="d-none d-sm-inline ms-1">Stop</span>`;
            if (status) {
                status.innerHTML = `<i class="fa-solid fa-circle-dot fa-fade me-1"></i>Ti sto ascoltando... <strong>premi Stop quando hai finito</strong>`;
                status.classList.remove("d-none");
            }
        } catch (err) {
            console.warn("Errore avvio microfono:", err);
            if (status) {
                status.textContent = "Permesso microfono negato o non disponibile.";
                status.classList.remove("d-none");
            }
            resetUI(false);
        }
    });
}

function initMicrofono() {
    collegaMicrofono({
        btnId: "btn-tool-mic",
        statusId: "mic-status",
        overlayId: "lavagna-latex-overlay",
        getCanvas: () => canvas,
        updatePreview: aggiornaPreviewRisposta
    });
    collegaMicrofono({
        btnId: "btn-test-tool-mic",
        statusId: "test-mic-status",
        overlayId: "test-lavagna-latex-overlay",
        getCanvas: () => testCanvas,
        updatePreview: aggiornaPreviewTestRisposta
    });
}

/* ==================== MODALITÀ TEST ==================== */
function avviaTest(e) {
    e.preventDefault();
    const classe = document.getElementById("stud-classe")?.value.trim() || "";
    const sezione = document.getElementById("stud-sezione")?.value.trim().toUpperCase() || "";
    const id = document.getElementById("stud-id")?.value.trim() || "";
    const numDomande = parseInt(document.getElementById("test-num-domande")?.value || "5", 10);
    const diffTest = document.getElementById("test-difficolta")?.value || difficoltaCorrente;

    const classeCompleta = (classe || sezione) ? `Classe ${classe}${sezione}` : "";
    const partiIdentita = [classeCompleta, id].filter(Boolean);
    testStudente = partiIdentita.length > 0
        ? `${partiIdentita.join(" — ")} (Difficoltà: ${diffTest.toUpperCase()})`
        : `Sessione libera (Difficoltà: ${diffTest.toUpperCase()})`;

    const poolMetodi = [...(window.LAB_CONFIG?.metodiDisponibili || [])];
    for (let i = poolMetodi.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [poolMetodi[i], poolMetodi[j]] = [poolMetodi[j], poolMetodi[i]];
    }

    testDomande = [];
    for (let i = 0; i < numDomande; i++) {
        const metodoScelto = poolMetodi[i % poolMetodi.length];
        testDomande.push(window.LAB_CONFIG.generaEsercizio(metodoScelto, diffTest));
    }

    testIndice = 0;
    testCorretti = 0;
    testDettagli = [];

    document.getElementById("test-intro").classList.add("d-none");
    document.getElementById("test-risultato").classList.add("d-none");
    document.getElementById("test-run").classList.remove("d-none");
    document.getElementById("test-studente-label").textContent = testStudente;

    mostraDomandaTest();
}

function mostraDomandaTest() {
    const d = testDomande[testIndice];
    document.getElementById("test-progresso").textContent = `Domanda ${testIndice + 1} di ${testDomande.length}`;
    document.getElementById("test-progress-bar").style.width = `${((testIndice + 1) / testDomande.length) * 100}%`;
    document.getElementById("test-polinomio").innerHTML = `$$${d.polinomio}$$`;
    document.getElementById("test-risposta").value = "";

    document.getElementById("test-ocr-feedback")?.classList.add("d-none");
    document.getElementById("boxConfermaRispostaTest")?.classList.add("d-none");
    document.getElementById("test-risposta-preview-box")?.classList.add("d-none");
    const previewText = document.getElementById("test-risposta-preview-text");
    if (previewText) previewText.innerHTML = "";

    pulisciCanvas(testCanvas);
    setTimeout(() => resizeCanvas(testCanvas), 80);

    if (window.MathJax?.typesetPromise) MathJax.typesetPromise();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function registraEProseguiTest(rispostaFinale) {
    const inputEl = document.getElementById("test-risposta");
    const attesaGrezza = testDomande[testIndice].soluzione;
    const esito = valutaRisposta(rispostaFinale, attesaGrezza, PROFILO_ATTIVO);
    if (esito.ok) testCorretti++;

    testDettagli.push({
        polinomio: testDomande[testIndice].polinomio,
        utente: rispostaFinale,
        attesa: attesaGrezza,
        ok: esito.ok,
        stato: esito.stato,
        corretta: esito.corretta || attesaGrezza
    });

    document.getElementById("boxConfermaRispostaTest")?.classList.add("d-none");
    pulisciCanvas(testCanvas);
    if (inputEl) inputEl.value = "";
    document.getElementById("test-risposta-preview-box")?.classList.add("d-none");
    const previewText = document.getElementById("test-risposta-preview-text");
    if (previewText) previewText.innerHTML = "";

    testIndice++;
    if (testIndice < testDomande.length) mostraDomandaTest();
    else mostraEsitoTest();
}

function mostraConfermaRispostaTest(latexRiconosciuto, onConfermaDefinitiva) {
    const box = document.getElementById("boxConfermaRispostaTest");
    const preview = document.getElementById("previewLatexTest");
    const input = document.getElementById("inputModificaLatexTest");
    const btnTorna = document.getElementById("btnTornaLavagnaTest");
    const btnInvia = document.getElementById("btnInviaDefinitivoTest");
    const letturaAttiva = document.getElementById("toggleLetturaTest")?.checked;

    input.value = latexRiconosciuto;
    preview.innerHTML = `\\(${latexRiconosciuto}\\)`;
    box.classList.remove("d-none");

    if (window.MathJax?.typesetPromise) MathJax.typesetPromise([preview]).catch(err => console.warn(err));

    input.oninput = () => {
        const val = input.value.trim();
        preview.innerHTML = val ? `\\(${val}\\)` : `<em>(vuoto)</em>`;
        if (window.MathJax?.typesetPromise) MathJax.typesetPromise([preview]).catch(() => {});
    };

    if (letturaAttiva && typeof leggiTesto === "function") {
        const testoLetto = latexRiconosciuto
            ? `Vuoi inviare questa risposta: ${latexRiconosciuto}`
            : "La risposta è vuota. Vuoi inviarla comunque o modificarla?";
        leggiTesto(testoLetto, true);
    }

    btnTorna.onclick = () => box.classList.add("d-none");
    btnInvia.onclick = () => {
        box.classList.add("d-none");
        onConfermaDefinitiva(input.value.trim());
    };
}

async function avantiTest() {
    if (recognition) {
        try {
            recognition.onresult = null;
            recognition.onend = null;
            recognition.onerror = null;
            recognition.stop();
        } catch (_) {}
        recognition = null;
    }
    fermaMicrofonoUI();

    const btnAvanti = document.getElementById("btn-test-avanti");
    const inputEl = document.getElementById("test-risposta");
    const giaDecodificata = inputEl.value.trim();

    if (giaDecodificata) {
        registraEProseguiTest(giaDecodificata);
        return;
    }

    if (!isCanvasVuoto(testCanvas)) {
        await leggiTestoDaLavagna(testCanvas, btnAvanti, "test-risposta", false);
        registraEProseguiTest(inputEl.value.trim());
        return;
    }

    registraEProseguiTest("");
}

function mostraEsitoTest() {
    document.getElementById("test-run").classList.add("d-none");
    document.getElementById("test-risultato").classList.remove("d-none");
    document.getElementById("test-riepilogo-studente").textContent = testStudente;
    document.getElementById("test-punteggio-finale").textContent = `${testCorretti} / ${testDomande.length}`;

    const icona = document.getElementById("test-esito-icon");
    const titolo = document.getElementById("test-esito-titolo");
    const perc = testDomande.length > 0 ? testCorretti / testDomande.length : 0;

    if (perc === 1) {
        icona.className = "fa-solid fa-trophy text-warning display-4 mb-3";
        titolo.textContent = "Eccellente! Tutte corrette!";
    } else if (perc >= 0.8) {
        icona.className = "fa-solid fa-award text-success display-4 mb-3";
        titolo.textContent = "Ottimo lavoro!";
    } else if (perc >= 0.6) {
        icona.className = "fa-solid fa-thumbs-up text-navy display-4 mb-3";
        titolo.textContent = "Sufficiente, ma puoi migliorare!";
    } else {
        icona.className = "fa-solid fa-book-open-reader text-danger display-4 mb-3";
        titolo.textContent = "Da ripassare, riprova!";
    }

    const boxDettaglio = document.getElementById("test-dettaglio-risposte");
    if (boxDettaglio) {
        boxDettaglio.innerHTML = testDettagli.map((item, i) => {
            const isQuasi = item.stato === "quasi";
            const coloreTua = isQuasi ? "text-warning" : (item.ok ? "text-success" : "text-danger");
            const iconaEsito = isQuasi
                ? "fa-circle-exclamation text-warning"
                : (item.ok ? "fa-circle-check text-success" : "fa-circle-xmark text-danger");
            const notaFormale = isQuasi ? ` <span class="badge bg-warning-subtle text-warning-emphasis ms-1">Svista formale</span>` : "";

            const tuaHtml = item.utente
                ? `<span class="${coloreTua} fw-semibold">\\(${item.utente}\\)</span>${notaFormale}`
                : `<em class="text-danger">(vuoto)</em>`;
            const attesaHtml = item.ok && !isQuasi
                ? ""
                : ` — <span class="text-success fw-semibold">Attesa: \\(${item.corretta || item.attesa}\\)</span>`;

            return `
            <div class="d-flex justify-content-between align-items-center border-bottom py-2 small">
                <div>
                    <strong>${i + 1}.</strong> \\(${item.polinomio}\\)<br>
                    <span class="text-muted">Tua:</span> ${tuaHtml}${attesaHtml}
                </div>
                <i class="fa-solid ${iconaEsito} fs-5"></i>
            </div>`;
        }).join("");
        if (window.MathJax?.typesetPromise) MathJax.typesetPromise([boxDettaglio]).catch(err => console.warn(err));
    }
}

function resetTest() {
    document.getElementById("test-risultato").classList.add("d-none");
    document.getElementById("test-intro").classList.remove("d-none");
}

/* ==================== CONDIVISIONE WHATSAPP & URL ==================== */
function condividiTestWhatsApp() {
    if (!testDomande.length) return;
    const diff = document.getElementById("test-difficolta")?.value || "medio";
    const num = testDomande.length;
    const pageUrl = window.LAB_CONFIG?.pageUrl || window.location.href.split("?")[0];
    const titolo = window.LAB_CONFIG?.titoloCondivisione || "Laboratorio di Matematica";
    const urlSfida = `${pageUrl}?tab=test&diff=${encodeURIComponent(diff)}&n=${num}`;

    const percentuale = Math.round((testCorretti / testDomande.length) * 100);
    const fraseSfida = percentuale >= 80
        ? "Riesci a battermi? Accetta la sfida qui:"
        : "Proviamo a fare di meglio! Ecco la sfida:";

    const messaggio = `Ho fatto ${testCorretti}/${testDomande.length} nel test di ${titolo} (livello ${diff}) su carloghelfi.it!\n${fraseSfida}\n${urlSfida}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(messaggio)}`, "_blank", "noopener,noreferrer");
}

function formattaMatematicaPerWhatsApp(latex) {
    const mappaApici = {
        "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
        "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
        "+": "⁺", "-": "⁻", "(": "⁽", ")": "⁾",
        "a": "ᵃ", "b": "ᵇ", "n": "ⁿ", "x": "ˣ", "y": "ʸ"
    };
    const convertiApice = (str) => str.split("").map((c) => mappaApici[c] || c).join("");

    return String(latex || "")
        .replace(/\\text\{([^}]+)\}/g, "$1")
        .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "($1)/($2)")
        .replace(/\\cdot/g, "·")
        .replace(/\\times/g, "×")
        .replace(/\\big|\\;/g, "")
        .replace(/\^\{([^}]+)\}/g, (_, exp) => convertiApice(exp))
        .replace(/\^([0-9+\-()abnxy])/g, (_, exp) => convertiApice(exp))
        .replace(/-/g, "−")
        .replace(/\s+/g, " ")
        .trim();
}

async function condividiEsercizioWhatsApp() {
    if (!esercizioCorrente) return;
    const pageUrl = window.LAB_CONFIG?.pageUrl || window.location.href.split("?")[0];
    let urlEsercizio = "";

    try {
        const res = await fetch("https://api.carloghelfi.it/short", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                metodo: esercizioCorrente.metodo || "",
                polinomio: esercizioCorrente.polinomio || "",
                soluzione: esercizioCorrente.soluzione || "",
                indizio: esercizioCorrente.indizio || ""
            })
        });
        if (res.ok) {
            const data = await res.json();
            if (data.id) urlEsercizio = `https://carloghelfi.it/s/${encodeURIComponent(data.id)}`;
        }
    } catch (err) {
        console.warn("Errore creazione short-link:", err);
    }

    if (!urlEsercizio) {
        const params = new URLSearchParams({
            tab: "esercizi",
            metodo: esercizioCorrente.metodo || "",
            poli: esercizioCorrente.polinomio || "",
            sol: esercizioCorrente.soluzione || "",
            indizio: esercizioCorrente.indizio || ""
        });
        urlEsercizio = `${pageUrl}?${params.toString()}`;
    }

    const polinomioPulito = formattaMatematicaPerWhatsApp(esercizioCorrente.polinomio);
    const messaggio = `Riesci a risolvere questo esercizio o mi dai una mano?\n\n${polinomioPulito}\n\nApri questo esercizio:\n${urlEsercizio}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(messaggio)}`, "_blank", "noopener,noreferrer");
}

function attivaTabSicura(tabId) {
    const tabBtn = document.getElementById(tabId);
    if (!tabBtn) return;
    if (window.bootstrap?.Tab) new bootstrap.Tab(tabBtn).show();
    else tabBtn.click();
}

async function apriDaUrlCondiviso() {
    const params = new URLSearchParams(window.location.search);
    const shortId = params.get("s");
    const tab = params.get("tab");

    if (shortId) {
        try {
            const res = await fetch(`https://api.carloghelfi.it/s/${encodeURIComponent(shortId)}?json=1`);
            if (res.ok) {
                const data = await res.json();
                esercizioCorrente = {
                    metodo: data.metodo || "esercizio_condiviso",
                    polinomio: data.polinomio || "",
                    soluzione: data.soluzione || "",
                    indizio: data.indizio || "Prova a riconoscere il metodo adatto."
                };
                attivaTabSicura("esercizi-tab");
                mostraEsercizio(esercizioCorrente);
                return;
            }
        } catch (err) {
            console.warn("Errore recupero short-link:", err);
        }
    }

    if (tab === "test") {
        const diff = params.get("diff");
        const num = params.get("n");
        if (diff && document.getElementById("test-difficolta")) document.getElementById("test-difficolta").value = diff;
        if (num && document.getElementById("test-num-domande")) document.getElementById("test-num-domande").value = num;
        attivaTabSicura("test-tab");
        caricaEsercizioLocale();
        return;
    }

    const poliCondiviso = params.get("poli");
    const solCondivisa = params.get("sol");
    if (poliCondiviso && solCondivisa) {
        esercizioCorrente = {
            metodo: params.get("metodo") || "esercizio_condiviso",
            polinomio: poliCondiviso,
            soluzione: solCondivisa,
            indizio: params.get("indizio") || "Prova a riconoscere il metodo adatto."
        };
        attivaTabSicura("esercizi-tab");
        mostraEsercizio(esercizioCorrente);
        return;
    }

    caricaEsercizioLocale();
}