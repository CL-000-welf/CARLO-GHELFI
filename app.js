/* ==================== CONFIGURAZIONE GLOBALE ==================== */
const CLOUDFLARE_WORKER_URL = "https://api.carloghelfi.it";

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

/* ==================== INIZIALIZZAZIONE ==================== */
document.addEventListener("DOMContentLoaded", async () => {
  document.body.setAttribute("data-profilo", PROFILO_ATTIVO);

  try {
    const res = await fetch("data.json");
    db = await res.json();
    renderTeoria();
    await apriDaUrlCondiviso();
  } catch (err) {
    console.error("Errore nel caricamento di data.json:", err);
  }

    // Accessibilità: interruttore Audio automatico
    const toggleAudio = document.getElementById("toggle-audio-auto");
    if (toggleAudio) {
        audioAutoAttivo = localStorage.getItem("audioAutoPolinomi") === "true";
        toggleAudio.checked = audioAutoAttivo;
        toggleAudio.addEventListener("change", () => {
            audioAutoAttivo = toggleAudio.checked;
            localStorage.setItem("audioAutoPolinomi", audioAutoAttivo);
            if (audioAutoAttivo) {
                leggiTesto("Lettura vocale automatica attivata.", true);
            } else {
                window.speechSynthesis?.cancel();
            }
        });
    }

    // Eventi Esercizi
    document.getElementById("filtro-metodo")?.addEventListener("change", caricaEsercizioLocale);
    document.getElementById("btn-nuovo-esercizio")?.addEventListener("click", caricaEsercizioLocale);

    document.getElementById("btn-indizio")?.addEventListener("click", () => {
        const testoIndizio = esercizioCorrente?.indizio || "Nessun indizio.";
        mostraFeedback(
            `<i class="fa-solid fa-lightbulb me-2"></i><strong>Indizio:</strong> ${testoIndizio}
             <button type="button" class="btn btn-sm btn-outline-primary rounded-pill ms-2"
                     onclick="toggleLetturaVocale(this.dataset.testo, this)"
                     data-testo="${testoIndizio.replace(/"/g, '&quot;')}"
                     aria-label="Ascolta indizio ad alta voce">
                 <i class="fa-solid fa-volume-high"></i> Ascolta
             </button>`,
            "alert-warning"
        );
        leggiTesto(`Indizio: ${testoIndizio}`);
    });

    document.getElementById("btn-soluzione")?.addEventListener("click", () => {
        const sol = esercizioCorrente?.soluzione || "";
        mostraFeedback(
            `<i class="fa-solid fa-eye me-2"></i>Soluzione corretta: <strong>\\(${sol}\\)</strong>
             <button type="button" class="btn btn-sm btn-outline-primary rounded-pill ms-2"
                     onclick="toggleLetturaVocale(this.dataset.testo, this)"
                     data-testo="La soluzione corretta è ${sol.replace(/"/g, '&quot;')}"
                     aria-label="Ascolta soluzione ad alta voce">
                 <i class="fa-solid fa-volume-high"></i> Ascolta
             </button>`,
            "alert-info"
        );
        leggiTesto(`La soluzione corretta è: ${sol}`);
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

    // Inizializza lavagnette (ora sempre visibili)
    initLavagna();
    initTestLavagna();
    initMicrofono();

    // Ridimensiona il canvas quando si apre la scheda Esercizi o Test
    document.getElementById("esercizi-tab")?.addEventListener("shown.bs.tab", () => {
        setTimeout(() => resizeCanvas(canvas), 80);
    });
    document.getElementById("test-tab")?.addEventListener("shown.bs.tab", () => {
        setTimeout(() => resizeCanvas(testCanvas), 80);
    });

    // Ridimensionamento sicuro su rotazione smartphone (portrait <-> landscape)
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
   // document.getElementById("btn-test-csv")?.addEventListener("click", scaricaCsvTest);
    document.getElementById("btn-test-stampa")?.addEventListener("click", () => window.print());
    // Per condivisione su WhatsApp
    document.getElementById("btn-test-whatsapp")?.addEventListener("click", condividiTestWhatsApp);
    document.getElementById("btn-esercizio-whatsapp")?.addEventListener("click", condividiEsercizioWhatsApp);
});

/* ==================== SEZIONE TEORIA (CON ZOOM E AUDIO) ==================== */

/**
 * Renderizza le card della sezione Teoria leggendo i dati da `db.teoria`.
 * Ogni card include titolo, descrizione, pulsante audio Play/Stop (via `toggleLetturaVocale`),
 * box formula cliccabile per lo zoom in modale ed esempio svolto.
 */
function renderTeoria() {
    const container = document.getElementById("teoria-container");
    if (!container) return;

    container.innerHTML = db.teoria.map(item => {
        const testoCompletoCard = `${item.titolo}. ${item.descrizione}. Formula: ${item.formula}. Esempio: ${item.esempio}`;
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
                    <p class="mb-0 small"><strong>Esempio:</strong> ${item.esempio}</p>
                </div>
            </div>
        </div>
        `;
    }).join("");

    if (window.MathJax?.typesetPromise) MathJax.typesetPromise();
}

/* ==================== GENERATORE MATEMATICO CASUALE ==================== */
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

/**
 * Genera un esercizio in base al metodo e alla difficoltà (base | medio | avanzato)
 */
function generaEsercizioCasuale(metodo = "tutti", difficolta = difficoltaCorrente) {
    const metodiDisponibili = [
        "totale",
        "parziale",
        "differenza_quadrati",
        "quadrato_binomio",
        "cubo_binomio",
        "somma_diff_cubi",
        "trinomio_caratteristico",
        "trinomio_generalizzato",
        "ruffini",
        "mcd_polinomi",
        "mcm_polinomi"
    ];

    const m = (metodo === "tutti" || !metodiDisponibili.includes(metodo))
        ? randChoice(metodiDisponibili)
        : metodo;

    const maxK = difficolta === "base" ? 3 : difficolta === "medio" ? 6 : 9;
    const maxB = difficolta === "base" ? 4 : difficolta === "medio" ? 7 : 10;

 // 1. Raccoglimento totale
    if (m === "totale") {
        const mcd = (x, y) => (y === 0 ? Math.abs(x) : mcd(y, x % y));

        let k = randInt(2, maxK);
        let a = difficolta === "avanzato" ? randInt(2, 5) : (difficolta === "medio" ? randInt(1, 3) : 1);
        let b = randInt(1, maxB);

        // Garantisce che il M.C.D. raccolto sia sempre quello completo (a e b coprimi)
        const d = mcd(a, b);
        if (d > 1) {
            k *= d;
            a /= d;
            b /= d;
        }

        const segno = difficolta === "base" ? "+" : randChoice(["+", "-"]);
        const coef1 = k * a === 1 ? "" : k * a;
        const inner1 = a === 1 ? "x" : `${a}x`;

        return {
            metodo: "totale",
            polinomio: `${coef1}x^2 ${segno} ${k * b}x`,
            soluzione: `${k}x(${inner1}${segno}${b})`,
            indizio: `Raccogli il fattore comune \\(${k}x\\).`
        };
    }

   // 2. Raccoglimento parziale
    if (m === "parziale") {
        const mcd = (x, y) => (y === 0 ? Math.abs(x) : mcd(y, x % y));

        let a = randInt(1, difficolta === "base" ? 3 : 5);
        const b = randInt(1, difficolta === "base" ? 3 : 5);
        let k = difficolta === "avanzato" ? randInt(2, 4) : 1;

        // Garantisce che (kx + a) sia irriducibile (k e a coprimi)
        const d = mcd(k, a);
        if (d > 1) {
            k /= d;
            a /= d;
        }

        const segno = difficolta === "base" ? "+" : randChoice(["+", "-"]);
        const c1 = k === 1 ? "" : k;
        const c2 = a === 1 ? "" : a;
        const c3 = k * b === 1 ? "" : k * b;
        const kx = k === 1 ? "x" : `${k}x`;
        const bIndizio = segno === "+" ? `${b}` : `-${b}`;

        // Forma canonica: se i due fattori sono identici usa la potenza (es. (x+2)^2)
        const f1 = `(${kx}+${a})`;
        const f2 = `(x${segno}${b})`;
        const soluzioneCanon = (f1 === f2) ? `${f1}^2` : `${f1}${f2}`;

        // (kx + a)(x +/- b) = kx^2 + ax +/- kbx +/- ab
        return {
            metodo: "parziale",
            polinomio: `${c1}x^2 + ${c2}x ${segno} ${c3}x ${segno} ${a * b}`,
            soluzione: soluzioneCanon,
            indizio: `Raggruppa a due a due: raccogli \\(x\\) nei primi due termini e \\(${bIndizio}\\) negli ultimi due.`
        };
    }

    // 3. Differenza di quadrati (con raccoglimento totale prioritario se presente)
    if (m === "differenza_quadrati") {
        const a = difficolta === "avanzato" ? randInt(2, 5) : (difficolta === "medio" ? randInt(1, 3) : 1);
        const b = randInt(1, maxB);
        const g = gcd(a, b);
        const aRed = a / g;
        const bRed = b / g;
        const a2 = a === 1 ? "" : a * a;
        const ax = aRed === 1 ? "x" : `${aRed}x`;
        const fattore = g === 1 ? "" : `${g * g}`;
        return {
            metodo: "differenza_quadrati",
            polinomio: `${a2}x^2 - ${b * b}`,
            soluzione: `${fattore}(${ax}-${bRed})(${ax}+${bRed})`,
            indizio: g > 1
                ? `Prima fai un raccoglimento totale di \\(${g * g}\\), poi applica \\(A^2 - B^2 = (A-B)(A+B)\\).`
                : `Applica la formula \\(A^2 - B^2 = (A-B)(A+B)\\).`
        };
    }

    // 4. Quadrato di binomio (con raccoglimento totale prioritario se presente)
    if (m === "quadrato_binomio") {
        const a = difficolta === "avanzato" ? randInt(2, 5) : 1;
        const b = randInt(difficolta === "base" ? 1 : 2, difficolta === "base" ? 4 : (difficolta === "medio" ? 7 : 9));
        const segno = difficolta === "base" ? "+" : randChoice(["+", "-"]);
        const g = gcd(a, b);
        const aRed = a / g;
        const bRed = b / g;
        const a2 = a === 1 ? "" : a * a;
        const ax = aRed === 1 ? "x" : `${aRed}x`;
        const doppio = 2 * a * b;
        const fattore = g === 1 ? "" : `${g * g}`;
        return {
            metodo: "quadrato_binomio",
            polinomio: `${a2}x^2 ${segno} ${doppio}x + ${b * b}`,
            soluzione: `${fattore}(${ax}${segno}${bRed})^2`,
            indizio: g > 1
                ? `Prima fai un raccoglimento totale di \\(${g * g}\\), poi riconosci il quadrato di binomio.`
                : `Controlla se il termine centrale è il doppio prodotto \\(2 \\cdot ${ax} \\cdot ${bRed}\\).`
        };
    }

    // 5. Cubo di binomio (con raccoglimento totale prioritario se presente)
    if (m === "cubo_binomio") {
        const a = difficolta === "avanzato" ? randInt(2, 3) : 1;
        const b = randInt(1, difficolta === "base" ? 2 : 4);
        const isPiu = difficolta === "base" ? true : randChoice([true, false]);
        const s = isPiu ? "+" : "-";
        const g = gcd(a, b);
        const aRed = a / g;
        const bRed = b / g;
        const c3 = a * a * a;
        const c2 = 3 * a * a * b;
        const c1 = 3 * a * b * b;
        const c0 = b * b * b;
        const ax = aRed === 1 ? "x" : `${aRed}x`;
        const p3 = c3 === 1 ? "x^3" : `${c3}x^3`;
        const fattore = g === 1 ? "" : `${g * g * g}`;
        return {
            metodo: "cubo_binomio",
            polinomio: `${p3} ${s} ${c2}x^2 + ${c1}x ${s} ${c0}`,
            soluzione: `${fattore}(${ax}${s}${bRed})^3`,
            indizio: g > 1
                ? `Prima fai un raccoglimento totale di \\(${g * g * g}\\), poi riconosci il cubo di binomio.`
                : `Riconosci lo sviluppo del cubo di un binomio: \\((A \\pm B)^3 = A^3 \\pm 3A^2B + 3AB^2 \\pm B^3\\).`
        };
    }

   // 6. Somma e differenza di cubi (con raccoglimento totale prioritario se presente)
    if (m === "somma_diff_cubi") {
        const a = difficolta === "avanzato" ? randInt(2, 3) : 1;
        const b = randInt(1, difficolta === "base" ? 3 : 5);
        const isSomma = randChoice([true, false]);
        const s1 = isSomma ? "+" : "-";
        const s2 = isSomma ? "-" : "+";

        const g = gcd(a, b);
        const aRed = a / g;
        const bRed = b / g;

        const c3 = a * a * a;
        const b3 = b * b * b;
        const p3 = c3 === 1 ? "x^3" : `${c3}x^3`;

        const ax = aRed === 1 ? "x" : `${aRed}x`;
        const a2x2 = aRed === 1 ? "x^2" : `${aRed * aRed}x^2`;
        const ab = aRed * bRed;
        const abx = ab === 1 ? "x" : `${ab}x`;
        const b2 = bRed * bRed;
        const fattore = g === 1 ? "" : `${g * g * g}`;

        return {
            metodo: "somma_diff_cubi",
            polinomio: `${p3} ${s1} ${b3}`,
            soluzione: `${fattore}(${ax}${s1}${bRed})(${a2x2}${s2}${abx}+${b2})`,
            indizio: g > 1
                ? `Prima fai un raccoglimento totale di \\(${g * g * g}\\), poi applica \\(A^3 ${s1} B^3 = (A ${s1} B)(A^2 ${s2} AB + B^2)\\).`
                : `Riconosci ${isSomma ? "la somma" : "la differenza"} di cubi: \\(A^3 ${s1} B^3 = (A ${s1} B)(A^2 ${s2} AB + B^2)\\).`
        };
    }

    // 7. Trinomio caratteristico
    if (m === "trinomio_caratteristico") {
        const range = difficolta === "base" ? 4 : difficolta === "medio" ? 7 : 9;
        let p = difficolta === "base" ? randInt(1, range) : randInt(-range, range);
        let q = difficolta === "base" ? randInt(1, range) : randInt(-range, range);
        while (p === 0) p = randInt(-range, range);
        while (q === 0) q = randInt(-range, range);
        const s = p + q;
        const prod = p * q;
        const sStr = s === 0 ? "" : (s > 0 ? `+ ${s === 1 ? "" : s}x` : `- ${Math.abs(s) === 1 ? "" : Math.abs(s)}x`);
        const pStr = prod > 0 ? `+ ${prod}` : `- ${Math.abs(prod)}`;
        const fmt = (n) => n > 0 ? `(x+${n})` : `(x${n})`;
        return {
            metodo: "trinomio_caratteristico",
            polinomio: `x^2 ${sStr} ${pStr}`.replace(/\s+/g, " ").trim(),
            soluzione: `${fmt(p)}${fmt(q)}`,
            indizio: `Cerca due numeri con somma \\(${s}\\) e prodotto \\(${prod}\\).`
        };
    }

    // 8. Trinomio generalizzato (px + q)(rx + s) con raccoglimento totale prioritario
    if (m === "trinomio_generalizzato") {
        const p = randInt(2, difficolta === "avanzato" ? 4 : 3);
        const r = randInt(1, difficolta === "avanzato" ? 3 : 2);
        const q = randChoice([-1, 1]) * randInt(1, 5);
        const s = randChoice([-1, 1]) * randInt(1, 5);

        const g1 = gcd(p, q);
        const g2 = gcd(r, s);
        const gTot = g1 * g2;

        const pRed = p / g1;
        const qRed = q / g1;
        const rRed = r / g2;
        const sRed = s / g2;

        const A = p * r;
        const B = p * s + q * r;
        const C = q * s;

        const termA = A === 1 ? "x^2" : `${A}x^2`;
        const termB = B === 0 ? "" : (B > 0 ? `+ ${B === 1 ? "" : B}x` : `- ${Math.abs(B) === 1 ? "" : Math.abs(B)}x`);
        const termC = C > 0 ? `+ ${C}` : `- ${Math.abs(C)}`;

        const f1 = `(${pRed === 1 ? "x" : `${pRed}x`}${qRed > 0 ? `+${qRed}` : qRed})`;
        const f2 = `(${rRed === 1 ? "x" : `${rRed}x`}${sRed > 0 ? `+${sRed}` : sRed})`;
        const fattore = gTot === 1 ? "" : `${gTot}`;

        return {
            metodo: "trinomio_generalizzato",
            polinomio: `${termA} ${termB} ${termC}`.replace(/\s+/g, " ").trim(),
            soluzione: `${fattore}${f1}${f2}`,
            indizio: gTot > 1
                ? `Prima fai un raccoglimento totale di \\(${gTot}\\), poi scomponi il trinomio cercando due numeri con prodotto \\(A \\cdot C\\) e somma \\(B\\).`
                : `Cerca due numeri con prodotto \\(${A * C}\\) e somma \\(${B}\\) per spezzare il termine in \\(x\\) e raccogliere parzialmente.`
        };
    }

    // 9. Regola di Ruffini (con raccoglimento totale prioritario se presente)
    if (m === "ruffini") {
        // Esempio: k * (x - r1)(x^2 + bx + c) con radice intera r1
        const k = difficolta === "avanzato" ? randInt(1, 3) : 1;
        const r1 = randChoice([-3, -2, -1, 1, 2, 3]);
        const b = randChoice([-2, -1, 1, 2]);
        const c = randInt(2, 4);

        const c3 = k;
        const c2 = k * (b - r1);
        const c1 = k * (c - b * r1);
        const c0 = k * (-c * r1);

        const fmtTerm = (coeff, pow, first = false) => {
            if (coeff === 0) return "";
            const absC = Math.abs(coeff);
            const sign = first ? (coeff < 0 ? "-" : "") : (coeff > 0 ? " + " : " - ");
            const num = (absC === 1 && pow > 0) ? "" : `${absC}`;
            const varPart = pow === 0 ? "" : (pow === 1 ? "x" : `x^${pow}`);
            return `${sign}${num}${varPart}`;
        };

        const poli = `${fmtTerm(c3, 3, true)}${fmtTerm(c2, 2)}${fmtTerm(c1, 1)}${fmtTerm(c0, 0)}`;
        const fattore = k === 1 ? "" : `${k}`;
        const lin = `(x${-r1 > 0 ? `+${-r1}` : -r1})`;
        const quad = `(x^2${b > 0 ? `+${b === 1 ? "" : b}x` : `${b === -1 ? "-" : b}x`}+${c})`;

        return {
            metodo: "ruffini",
            polinomio: poli,
            soluzione: `${fattore}${lin}${quad}`,
            indizio: k > 1
                ? `Prima fai un raccoglimento totale di \\(${k}\\), poi cerca una radice tra i divisori del termine noto con la regola di Ruffini.`
                : `Cerca uno zero del polinomio tra i divisori di \\(${Math.abs(c0)}\\) e applica la regola di Ruffini.`
        };
    }

    // 10. M.C.D. tra polinomi
    if (m === "mcd_polinomi") {
        const a = randInt(1, difficolta === "base" ? 3 : 6);
        return {
            metodo: "mcd_polinomi",
            polinomio: `\\text{M.C.D.}\\big((x-${a})^2,\\; x^2-${a * a}\\big)`,
            soluzione: `(x-${a})`,
            indizio: `Scomponi \\(x^2-${a * a} = (x-${a})(x+${a})\\) e prendi solo i fattori comuni col minimo esponente.`
        };
    }

    // 11. m.c.m. tra polinomi
    const a = randInt(1, difficolta === "base" ? 3 : 6);
    return {
        metodo: "mcm_polinomi",
        polinomio: `\\text{m.c.m.}\\big((x-${a})^2,\\; x^2-${a * a}\\big)`,
        soluzione: `(x-${a})^2(x+${a})`,
        indizio: `Scomponi \\(x^2-${a * a} = (x-${a})(x+${a})\\) e prendi fattori comuni e non comuni col massimo esponente.`
    };
}

function caricaEsercizioLocale() {
    const filtro = document.getElementById("filtro-metodo")?.value || "tutti";
    esercizioCorrente = generaEsercizioCasuale(filtro, difficoltaCorrente);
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
    
    // Richiama function aggiornaBoxTutor(ex)
    aggiornaBoxTutor(ex);
    
    if (window.MathJax?.typesetPromise) MathJax.typesetPromise();
}

/* ==================== SUPPORTO DIDATTICO: PROFILO TUTOR / SOSTEGNO ==================== */
const GUIDE_TUTOR = {
    totale: {
        regola: "Cerca il numero e la lettera con l'esponente più piccolo che dividono TUTTI i termini.",
        passi: [
            "1. Guarda i numeri davanti alla x e trova il loro M.C.D. (il divisore più grande comune).",
            "2. Guarda le lettere: prendi quelle presenti in tutti i termini con l'esponente più piccolo.",
            "3. Scrivi questo fattore davanti alla parentesi aperta.",
            "4. Dentro la parentesi scrivi il risultato della divisione di ogni termine per il fattore raccolto."
        ]
    },
    parziale: {
        regola: "Dividi il polinomio in due coppie e raccogli qualcosa dentro ciascuna coppia.",
        passi: [
            "1. Fai un primo gruppo con i primi due termini e un secondo gruppo con gli altri due.",
            "2. Raccogli il fattore comune nel primo gruppo e nel secondo gruppo.",
            "3. Controlla che le due parentesi ottenute siano IDENTICHE.",
            "4. Raccogli quella parentesi comune e metti nell'altra ciò che era rimasto fuori."
        ]
    },
    differenza_quadrati: {
        regola: "\\(A^2 - B^2 = (A - B)(A + B)\\)",
        passi: [
            "1. Controlla che ci siano solo due termini con il segno MENO in mezzo.",
            "2. Fai la radice quadrata del primo termine (ottieni A) e del secondo (ottieni B).",
            "3. Scrivi due parentesi: nella prima metti A - B, nella seconda metti A + B."
        ]
    },
    quadrato_binomio: {
        regola: "\\(A^2 \\pm 2AB + B^2 = (A \\pm B)^2\\)",
        passi: [
            "1. Trova i due termini che sono quadrati perfetti e fanne la radice quadrata (ottieni A e B).",
            "2. Verifica che il termine centrale sia uguale al doppio del loro prodotto (2 · A · B).",
            "3. Scrivi (A + B)² se il termine centrale è positivo, oppure (A - B)² se è negativo."
        ]
    },
    cubo_binomio: {
        regola: "\\(A^3 \\pm 3A^2B + 3AB^2 \\pm B^3 = (A \\pm B)^3\\)",
        passi: [
            "1. Conta i termini: devono essere 4.",
            "2. Trova i due termini che sono cubi perfetti e fanne la radice cubica (ottieni A e B).",
            "3. Guarda il segno del secondo e quarto termine: se sono entrambi meno, usa il meno.",
            "4. Scrivi (A ± B)³."
        ]
    },
    somma_diff_cubi: {
        regola: "\\(A^3 \\pm B^3 = (A \\pm B)(A^2 \\mp AB + B^2)\\)",
        passi: [
            "1. Fai la radice cubica dei due termini (ottieni A e B).",
            "2. Prima parentesi: scrivi A e B con lo stesso segno della traccia.",
            "3. Seconda parentesi (falso quadrato): quadrato del primo, prodotto cambiato di segno, quadrato del secondo."
        ]
    },
    trinomio_caratteristico: {
        regola: "\\(x^2 + (p+q)x + (p \\cdot q) = (x+p)(x+q)\\)",
        passi: [
            "1. Guarda il numero senza x (il termine noto): è il PRODOTTO.",
            "2. Guarda il numero davanti alla x: è la SOMMA.",
            "3. Trova due numeri che moltiplicati diano il prodotto e sommati diano la somma.",
            "4. Scrivi (x + primo numero)(x + secondo numero) rispettando i segni."
        ]
    },
    trinomio_generalizzato: {
        regola: "Spezza il termine in x usando due numeri con prodotto \\(A \\cdot C\\) e somma \\(B\\).",
        passi: [
            "1. Moltiplica il primo numero (A) per l'ultimo (C): questo è il prodotto.",
            "2. Trova due numeri che moltiplicati diano A · C e sommati diano il numero centrale B.",
            "3. Riscrivi il polinomio in 4 termini spezzando Bx con quei due numeri.",
            "4. Esegui un raccoglimento parziale a due a due."
        ]
    },
    ruffini: {
        regola: "Trova un numero \\(r\\) che annulla il polinomio, poi dividi per \\((x - r)\\).",
        passi: [
            "1. Elenca i divisori del termine noto (sia positivi che negativi).",
            "2. Sostituiscili uno alla volta al posto della x finché il risultato fa 0.",
            "3. Costruisci la griglia di Ruffini con quel numero in basso a sinistra.",
            "4. Il risultato è (x - numero trovato) moltiplicato per il polinomio abbassato di un grado."
        ]
    },
    mcd_polinomi: {
        regola: "Scomponi entrambi i polinomi e prendi solo i fattori COMUNI con l'esponente PIÙ PICCOLO.",
        passi: [
            "1. Scomponi in fattori il primo e il secondo polinomio.",
            "2. Cerchia solo le parentesi che compaiono in ENTRAMBI.",
            "3. Di ciascuna parentesi comune scegli quella con l'esponente minore."
        ]
    },
    mcm_polinomi: {
        regola: "Scomponi entrambi i polinomi e prendi fattori COMUNI e NON COMUNI con l'esponente PIÙ GRANDE.",
        passi: [
            "1. Scomponi in fattori il primo e il secondo polinomio.",
            "2. Prendi tutte le parentesi diverse (sia comuni che non comuni), una sola volta.",
            "3. Di ogni parentesi scegli quella con l'esponente maggiore."
        ]
    }
};

// Crea automaticamente il pannello azzurro sotto la traccia solo quando il profilo attivo è tutor
function aggiornaBoxTutor(ex) {
    // Mostra il supporto solo nel profilo Tutor / Sostegno
    if (PROFILO_ATTIVO !== "tutor" || !ex) return;

    const guida = GUIDE_TUTOR[ex.metodo];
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

    // Se lo studente ha scritto i passaggi con "=", considera solo l'ultimo risultato dopo "="
    if (s.includes("=")) {
        const parti = s.split("=").filter(p => p.length > 0);
        if (parti.length > 0) {
            s = parti[parti.length - 1];
        }
    }

    return s;
}

function normalizza(str) {
    let s = pulisciOutputOCR(str).toLowerCase().replace(/[×·\*]/g, "");
    s = s.replace(/^\(([0-9a-z]+)\)\(/i, "$1(");
    return s;
}

function estraiFattori(str) {
    const s = normalizza(str);
    if (/^(\([^()]+\)(\^\d+)?)+$/.test(s)) {
        return s.match(/\([^()]+\)(\^\d+)?/g).sort().join("");
    }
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

/**
 * Chiude automaticamente eventuali parentesi tonde rimaste aperte alla fine dell'espressione.
 * Utile per la tolleranza formale nei profili BES / DSA e Tutor / Sostegno.
 */
function chiudiParentesiMancanti(str) {
    let s = String(str || "");
    const aperte = (s.match(/\(/g) || []).length;
    const chiuse = (s.match(/\)/g) || []).length;
    if (aperte > chiuse) s += ")".repeat(aperte - chiuse);
    return s;
}

/**
 * Espande le potenze di fattori tra parentesi (es. "(x+3)^2" -> "(x+3)*(x+3)")
 * e li ordina alfabeticamente per consentire un confronto algebrico indipendente dall'ordine.
 */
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

/**
 * Genera una "firma" canonica dell'espressione algebrica per verificare l'equivalenza
 * (gestisce commutatività dei fattori, prefissi/suffissi numerici o letterali e potenze).
 */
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

    // Esclude esponenti come "^2" dopo la parentesi chiusa (devono essere gestiti da espandiPotenzeFattori)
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

/**
 * Rileva se l'espressione contiene fattori identici ripetuti senza usare la notazione a potenza
 * (es. restituisce true per "(x+3)(x+3)", false per "(x+3)^2").
 */
function hasFattoriRipetuti(str) {
    const s = normalizza(str).replace(/\)\s*\/\s*\(/g, ")(");
    const fattori = s.match(/\([^()]+\)(?!\^)/g);
    if (!fattori || fattori.length < 2) return false;
    return new Set(fattori).size < fattori.length;
}

/**
 * Valuta la risposta dello studente confrontandola con la soluzione attesa.
 * Gestisce equivalenza algebrica, notazione a potenza canonica (es. "(x+3)^2")
 * e tolleranza sulle parentesi chiuse per i profili inclusivi (BES / Tutor).
 */
function valutaRisposta(utente, attesa, profilo = PROFILO_ATTIVO) {
    const rawU = String(utente || "").trim();
    const rawA = String(attesa || "").trim();
    if (!rawU) return { stato: "ko", ok: false, motivo: "vuoto" };

    // 1. Esatta o algebricamente equivalente (commutatività)
    if (firmaAlgebrica(rawU) === firmaAlgebrica(rawA)) {
        // Se la forma attesa usa la potenza (es. (x+3)^2) ma l'utente ha ripetuto i fattori (es. (x+3)(x+3))
        if (hasFattoriRipetuti(rawU) && /\^/.test(rawA)) {
            return {
                stato: "quasi",
                ok: true,
                motivo: "potenza",
                corretta: rawA
            };
        }
        return { stato: "ok", ok: true, motivo: "esatto" };
    }

    // 2. Tolleranza formale per BES / DSA e Tutor / Sostegno
    if (profilo === "bes" || profilo === "tutor") {
        const corretta = chiudiParentesiMancanti(rawU);
        if (corretta !== rawU && firmaAlgebrica(corretta) === firmaAlgebrica(rawA)) {
            return { stato: "quasi", ok: true, motivo: "parentesi", corretta };
        }
    }

    return { stato: "ko", ok: false, motivo: "contenuto" };
}

/**
 * Wrapper booleano rapido che restituisce true se la risposta è considerata corretta (o "quasi" corretta).
 */
function risposteUguali(utente, attesa) {
    return valutaRisposta(utente, attesa, PROFILO_ATTIVO).ok;
}

function aggiornaPreviewRisposta(valore) {
    const input = document.getElementById("risposta-utente");
    const box = document.getElementById("risposta-preview-box");
    const text = document.getElementById("risposta-preview-text");
    if (input) input.value = valore;

    if (box && text) {
        if (valore) {
            // Mostra la formula in LaTeX (es. \( 2x(x+3) \))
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

/**
 * Valuta la risposta dell'utente nella sezione Esercizi, aggiorna il punteggio
 * e mostra il banner di feedback (esatto, quasi/svista formale o da rivedere)
 * con pulsante Play/Stop per la lettura vocale e lettura automatica opzionale.
 */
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

/**
 * Mostra il contenitore di feedback negli Esercizi, renderizza le formule LaTeX
 * con MathJax e scorre dolcemente la vista per renderlo ben visibile.
 */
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

    // Nasconde e svuota l'overlay LaTeX quando si pulisce o si cambia esercizio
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

// Disegna ogni singolo pezzetto una sola volta con curve morbide, gestisce anche i punti e i tratti corti, e mantiene il filtro anti-tremore
function setupDisegno(el) {
    const context = el.getContext("2d");
    let disegnando = false;
    let punti = [];
    let ultimoMid = null;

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
        disegnando = true;
        const p = getCoords(e);
        punti = [p];
        ultimoMid = p;
        applicaStile();

        // Disegna subito un puntino (utile per segni brevi o punti)
        context.beginPath();
        context.arc(p.x, p.y, (modalitaGomma ? 11 : 1.4), 0, Math.PI * 2);
        context.fillStyle = modalitaGomma ? "#000" : "#163a52";
        context.fill();
    };

    const move = (e) => {
        if (!disegnando) return;
        const p = getCoords(e);
        const ultimo = punti[punti.length - 1];

        // Filtro anti-tremore leggero (ignora micro-scatti sotto i 2px)
        if (Math.hypot(p.x - ultimo.x, p.y - ultimo.y) < 2) return;

        punti.push(p);
        applicaStile();

        const mid = {
            x: (ultimo.x + p.x) / 2,
            y: (ultimo.y + p.y) / 2
        };

        // Disegna SOLO il nuovo segmento curvo (senza ridisegnare tutto il tratto)
        context.beginPath();
        context.moveTo(ultimoMid.x, ultimoMid.y);
        context.quadraticCurveTo(ultimo.x, ultimo.y, mid.x, mid.y);
        context.stroke();

        ultimoMid = mid;
    };

    const stop = () => {
        if (!disegnando) return;
        disegnando = false;

        // Chiude l'ultimo pezzetto fino al punto finale reale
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
            // Se c'è già una risposta dettata a voce, verifica subito senza rilanciare OCR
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

        const dataUrl = tmp.toDataURL("image/png");

        const response = await fetch(CLOUDFLARE_WORKER_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "ocr", image: dataUrl })
        });

        if (!response.ok) {
            const errBody = await response.text();
            throw new Error(`HTTP ${response.status} — ${errBody}`);
        }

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

/* ==================== DETTATURA VOCALE MATEMATICA (WEB SPEECH API) ==================== */
function convertiVoceInMatematica(frase) {
    let s = (frase || "").toLowerCase().trim();

    // 0. Rimuove punteggiatura di Whisper e riempitivi vocali ("eeh", "eh", "ehm", "mmm")
    s = s.replace(/[.,;:!?]/g, " ");
    s = s.replace(/\b(e+h+m*|m+h*|a+h+)\b/g, " ");

    // 1. Converte "più"/"piu" e "meno" anche se attaccati (es. "2xpiù6")
    s = s.replace(/più|piu/g, " + ");
    s = s.replace(/\bmeno\b|\bmen\b/g, " - ");
    s = s.replace(/\s+/g, " ").trim();

    // 2. Gestisce "tutto al quadrato / tutto alla seconda / tutto al cubo" e "... tra parentesi"
    s = s.replace(/^(.+?)\s+tutto\s+(al\s+quadrato|alla\s+seconda)\b/g, "($1)^2");
    s = s.replace(/^(.+?)\s+tutto\s+(al\s+cubo|alla\s+terza)\b/g, "($1)^3");
    s = s.replace(/\b(per|\*)\s*([0-9a-z\s+\-^]+?)\s+tra\s+parentesi\b/g, "($2)");
    s = s.replace(/([0-9a-z\s+\-^]+?)\s+tra\s+parentesi\b/g, "($1)");
    
    // 3. Parentesi esplicite (dalla più lunga alla più corta, inclusa "chiuse"/"chiuso")
    s = s
        .replace(/aperta\s+la\s+parentesi\s+tonda|aperta\s+parentesi\s+tonda|aperta\s+la\s+tonda|apri\s+la\s+tonda|aperta\s+parentesi|apri\s+parentesi|aperta\s+tonda|apri\s+tonda/g, "(")
        .replace(/chius[aeo]\s+la\s+parentesi\s+tonda|chius[aeo]\s+parentesi\s+tonda|chius[aeo]\s+la\s+tonda|chiudi\s+la\s+tonda|chius[aeo]\s+parentesi|chiudi\s+parentesi|chius[aeo]\s+tonda|chiudi\s+tonda/g, ")")
        .replace(/\baperta\b|\bapri\b|\baperte\b|\baperto\b/g, "(")
        .replace(/\bchiusa\b|\bchiudi\b|\bchiuse\b|\bchiuso\b/g, ")")
        // Potenze
        .replace(/alla\s+seconda|al\s+quadrato/g, "^2")
        .replace(/alla\s+terza|al\s+cubo/g, "^3")
        // Operatori
        .replace(/per|\*|×|·/g, "")
        // Variabile x
        .replace(/\bics\b|\bix\b/g, "x")
        // Numeri in lettere
        .replace(/\bzero\b/g, "0")
        .replace(/\buno\b|\buna\b/g, "1")
        .replace(/\bdue\b/g, "2")
        .replace(/\btre\b/g, "3")
        .replace(/\bquattro\b/g, "4")
        .replace(/\bcinque\b/g, "5")
        .replace(/\bsei\b/g, "6")
        .replace(/\bsette\b/g, "7")
        .replace(/\botto\b/g, "8")
        .replace(/\bnove\b/g, "9")
        .replace(/\s+/g, "");

    return pulisciOutputOCR(s);
}

 // MICROFONO PER ESERCIZI E TEST
let micTimer = null;
let micTargetBtnId = "btn-tool-mic";

/**
 * Ripristina lo stato visivo di tutti i pulsanti del microfono ("Detta")
 * e nasconde sempre i banner azzurri di ascolto ("Ti sto ascoltando..."),
 * sia nella sezione Esercizi che nella sezione Test.
 */
function fermaMicrofonoUI() {
    ["btn-tool-mic", "btn-test-tool-mic"].forEach(id => {
        const btn = document.getElementById(id);
        if (!btn) return;
        btn.classList.remove("btn-danger", "active");
        btn.classList.add("btn-outline-primary");
        btn.innerHTML = `<i class="fa-solid fa-microphone me-1"></i>Detta`;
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

let mediaRecorder = null;
let audioChunks = [];
let streamAttivo = null;

/**
 * Collega un pulsante microfono al flusso di registrazione audio continua
 * con invio al Worker Cloudflare (/trascrivi) per la trascrizione tramite Whisper.
 * Gestisce avvio/stop, pulizia del canvas, aggiornamento anteprima e overlay LaTeX,
 * nonché il ripristino pulito dello stato visivo e del banner di ascolto.
 *
 * @param {Object} config
 * @param {string} config.btnId - ID del pulsante microfono ("Detta" / "Stop").
 * @param {string} config.statusId - ID del banner testuale di stato ("Ti sto ascoltando...").
 * @param {string} config.overlayId - ID dell'overlay MathJax sopra la lavagna.
 * @param {Function} config.getCanvas - Funzione che restituisce il canvas target (Esercizi o Test).
 * @param {Function} config.updatePreview - Callback per aggiornare l'input e l'anteprima della risposta rilevata.
 */
function collegaMicrofono(config) {
    const btnMic = document.getElementById(config.btnId);
    const status = document.getElementById(config.statusId);
    if (!btnMic) return;

    const WORKER_TRASCRIVI_URL = `${CLOUDFLARE_WORKER_URL}/trascrivi`;

    /**
     * Ripristina il pulsante microfono allo stato iniziale ("Detta")
     * e, se richiesto, nasconde il banner di stato.
     */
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
        // 1. Se sta già registrando -> FERMA la registrazione e prepara l'invio a Whisper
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

        // 2. Avvia la registrazione audio continua (stile vocale WhatsApp)
        try {
            streamAttivo = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioChunks = [];

            const mimeType = MediaRecorder.isTypeSupported("audio/webm")
                ? "audio/webm"
                : "audio/mp4";

            mediaRecorder = new MediaRecorder(streamAttivo, { mimeType });

            mediaRecorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) audioChunks.push(e.data);
            };

            mediaRecorder.onstop = async () => {
                let mantieniStatusVisibile = false;

                // Rilascia subito il microfono hardware (fondamentale su iOS/Safari)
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
                    const fraseCompleta = (data.testo || "").trim();
                    const formula = convertiVoceInMatematica(fraseCompleta);

                    if (!formula) {
                        if (status) {
                            status.textContent = "Non ho sentito una formula valida, riprova.";
                            status.classList.remove("d-none");
                            mantieniStatusVisibile = true;
                        }
                        return;
                    }

                    // Pulisce il canvas prima di mostrare la formula in LaTeX
                    const targetCanvas = config.getCanvas();
                    if (targetCanvas) {
                        const context = targetCanvas.getContext("2d");
                        const dpr = window.devicePixelRatio || 1;
                        context.save();
                        context.setTransform(dpr, 0, 0, dpr, 0, 0);
                        context.clearRect(0, 0, targetCanvas.width / dpr, targetCanvas.height / dpr);
                        context.restore();
                    }

                    // Aggiorna il campo nascosto e l'anteprima "Risposta rilevata"
                    config.updatePreview(formula);

                    // Renderizza la formula LaTeX nell'overlay sopra la lavagna
                    const overlay = document.getElementById(config.overlayId);
                    if (overlay) {
                        overlay.innerHTML = `\\(${formula}\\)`;
                        overlay.classList.remove("d-none");
                        if (window.MathJax?.typesetPromise) {
                            MathJax.typesetPromise([overlay]).catch(() => {
                                overlay.textContent = formula;
                            });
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
                    // Se c'è stato un errore o audio vuoto lascia il messaggio; altrimenti nasconde tutto
                    resetUI(!mantieniStatusVisibile);
                }
            };

            mediaRecorder.start();
            micAttivo = true;
            btnMic.classList.add("listening");
            btnMic.innerHTML = `<i class="fa-solid fa-stop"></i><span class="d-none d-sm-inline ms-1">Stop</span>`;
            if (status) {
                status.innerHTML = `<i class="fa-solid fa-circle-dot fa-fade me-1"></i>Ti sto ascoltando... <strong>premi Stop quando hai finito</strong> <span class="fw-normal text-muted d-block d-sm-inline">(es: <em>"20 x aperta parentesi x meno 1 chiusa parentesi"</em> oppure <em>"x alla seconda meno 4"</em>)</span>`;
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

/**
 * Inizializza i controlli vocali collegando i pulsanti microfono,
 * i banner di stato e gli overlay LaTeX sia per la lavagna Esercizi
 * che per la lavagna Test.
 */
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

/**
 * Inizializza e avvia una nuova sessione di Test.
 * Legge i dati opzionali dello studente (classe, sezione, ID), numero di domande e difficoltà,
 * mescola gli argomenti disponibili (algoritmo Fisher-Yates) per evitare doppioni
 * e mostra la prima domanda.
 */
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

    const poolMetodi = [
        "totale",
        "parziale",
        "differenza_quadrati",
        "quadrato_binomio",
        "cubo_binomio",
        "somma_diff_cubi",
        "trinomio_caratteristico",
        "trinomio_generalizzato",
        "ruffini",
        "mcd_polinomi",
        "mcm_polinomi"
    ];

    // Mescola gli argomenti (Fisher-Yates) per evitare doppioni nel test
    for (let i = poolMetodi.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [poolMetodi[i], poolMetodi[j]] = [poolMetodi[j], poolMetodi[i]];
    }

    testDomande = [];
    for (let i = 0; i < numDomande; i++) {
        const metodoScelto = poolMetodi[i % poolMetodi.length];
        testDomande.push(generaEsercizioCasuale(metodoScelto, diffTest));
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

/**
 * Carica e renderizza la domanda corrente del Test.
 * Aggiorna la barra di progresso, stampa il polinomio con MathJax,
 * pulisce lavagna/input/anteprima e riporta lo scroll in cima alla pagina.
 */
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

/**
 * Registra la risposta finale dello studente, aggiorna il punteggio,
 * pulisce lavagna e anteprima e passa alla domanda successiva (o all'esito finale).
 */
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

    // Pulisce subito lavagna, overlay e anteprima prima di passare avanti
    document.getElementById("boxConfermaRispostaTest")?.classList.add("d-none");
    pulisciCanvas(testCanvas);
    if (inputEl) inputEl.value = "";
    document.getElementById("test-risposta-preview-box")?.classList.add("d-none");
    const previewText = document.getElementById("test-risposta-preview-text");
    if (previewText) previewText.innerHTML = "";

    testIndice++;
    if (testIndice < testDomande.length) {
        mostraDomandaTest();
    } else {
        mostraEsitoTest();
    }
}

/**
 * Mostra un pannello di conferma/modifica in LaTeX (usato come sicurezza quando
 * il testo viene letto via OCR al momento del click senza anteprima già visibile).
 */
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

    if (window.MathJax?.typesetPromise) {
        MathJax.typesetPromise([preview]).catch(err => console.warn(err));
    }

    // Aggiorna l'anteprima LaTeX in tempo reale se lo studente corregge il testo
    input.oninput = () => {
        const val = input.value.trim();
        preview.innerHTML = val ? `\\(${val}\\)` : `<em>(vuoto)</em>`;
        if (window.MathJax?.typesetPromise) {
            MathJax.typesetPromise([preview]).catch(() => {});
        }
    };

    // Se è attiva la lettura automatica, legge cosa sta per essere inviato
    if (letturaAttiva && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const testoLetto = latexRiconosciuto
            ? `Vuoi inviare questa risposta: ${latexRiconosciuto.replace(/\^/g, " alla ")}`
            : "La risposta è vuota. Vuoi inviarla comunque o modificarla?";
        const u = new SpeechSynthesisUtterance(testoLetto);
        u.lang = "it-IT";
        window.speechSynthesis.speak(u);
    }

    btnTorna.onclick = () => {
        box.classList.add("d-none");
    };

    btnInvia.onclick = () => {
        box.classList.add("d-none");
        onConfermaDefinitiva(input.value.trim());
    };
}

/**
 * Gestisce il click su "Conferma" nel Test.
 * - Ferma eventuale riconoscimento vocale ancora attivo.
 * - Se la risposta è già decodificata e visibile (es. dettatura o OCR già fatto), invia subito in 1 solo clic.
 * - Se lo studente ha scritto a mano sulla lavagna senza averla ancora letta, esegue l'OCR
 *   e mostra il box di conferma LaTeX per evitare invii alla cieca.
 */
async function avantiTest() {
    // Disattiva subito le callback così un ultimo evento vocale non riscrive sulla domanda nuova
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

    // Caso 1 (1 clic secco): la risposta è già presente e visibile in anteprima LaTeX
    if (giaDecodificata) {
        registraEProseguiTest(giaDecodificata);
        return;
    }

    // Caso 2: ha scritto a mano sulla lavagna ma non l'ha ancora letta -> OCR automatico + conferma visiva
    if (!isCanvasVuoto(testCanvas)) {
        await leggiTestoDaLavagna(testCanvas, btnAvanti, "test-risposta", false);
        const letto = inputEl.value.trim();
        mostraConfermaRispostaTest(letto, (rispostaFinale) => {
            registraEProseguiTest(rispostaFinale);
        });
        return;
    }

    // Caso 3: risposta completamente vuota -> chiede conferma per evitare salti accidentali
    mostraConfermaRispostaTest("", (rispostaFinale) => {
        registraEProseguiTest(rispostaFinale);
    });
}

/**
 * Mostra la schermata di riepilogo finale del Test con punteggio,
 * icona/messaggio motivazionale in base alla percentuale e lista dettagliata
 * di ogni esercizio (evidenziando eventuali sviste formali "quasi").
 */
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
            const notaFormale = isQuasi
                ? ` <span class="badge bg-warning-subtle text-warning-emphasis ms-1">Svista formale</span>`
                : "";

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
            </div>
        `;
        }).join("");
        if (window.MathJax?.typesetPromise) {
            MathJax.typesetPromise([boxDettaglio]).catch(err => console.warn(err));
        }
    }
}

/**
 * Riporta la vista alla schermata iniziale del Test per avviare una nuova sessione.
 */
function resetTest() {
    document.getElementById("test-risultato").classList.add("d-none");
    document.getElementById("test-intro").classList.remove("d-none");
}

/**
 * Genera e scarica un file CSV (UTF-8 con BOM, separatore ';')
 * con il riepilogo completo della sessione di Test per il docente o lo studente.
 */
function scaricaCsvTest() {
    if (!testDettagli.length) return;
    const dataOggi = new Date().toLocaleDateString("it-IT");
    const righe = [
        ["Data", dataOggi],
        ["Sessione", testStudente],
        ["Punteggio", `${testCorretti} / ${testDomande.length}`],
        [],
        ["#", "Polinomio", "Tua risposta", "Soluzione attesa", "Esito"]
    ];

    testDettagli.forEach((item, i) => {
        righe.push([
            i + 1,
            item.polinomio.replace(/;/g, ","),
            (item.utente || "(vuoto)").replace(/;/g, ","),
            item.attesa.replace(/;/g, ","),
            item.stato === "quasi" ? "Corretto (svista formale)" : (item.ok ? "Corretto" : "Da rivedere")
        ]);
    });

    const csvContent = "\uFEFF" + righe
        .map(r => r.map(campo => `"${String(campo).replace(/"/g, '""')}"`).join(";"))
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `riepilogo-test-polinomi-${dataOggi.replace(/\//g, "-")}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}
/* ==================== CONDIVISIONE WHATSAPP ==================== */
function condividiTestWhatsApp() {
    if (!testDomande.length) return;
    const diff = document.getElementById("test-difficolta")?.value || "medio";
    const num = testDomande.length;
    const urlSfida = `https://carloghelfi.it/scomposizione.html?tab=test&diff=${encodeURIComponent(diff)}&n=${num}`;

    const percentuale = Math.round((testCorretti / testDomande.length) * 100);
    const fraseSfida = percentuale >= 80
        ? "Riesci a battermi? Accetta la sfida qui:"
        : "Proviamo a fare di meglio! Ecco la sfida:";

    const messaggio = `Ho fatto ${testCorretti}/${testDomande.length} nel test di Scomposizione di Polinomi (livello ${diff}) su carloghelfi.it!\n${fraseSfida}\n${urlSfida}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(messaggio)}`, "_blank", "noopener,noreferrer");
}

function formattaMatematicaPerWhatsApp(latex) {
    const mappaApici = {
        "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
        "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
        "+": "⁺", "-": "⁻", "(": "⁽", ")": "⁾",
        "a": "ᵃ", "b": "ᵇ", "n": "ⁿ", "x": "ˣ", "y": "ʸ"
    };

    const convertiApice = (str) =>
        str.split("").map((c) => mappaApici[c] || c).join("");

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
            if (data.id) {
                urlEsercizio = `https://carloghelfi.it/s/${encodeURIComponent(data.id)}`;
            }
        }
    } catch (err) {
        console.warn("Errore creazione short-link:", err);
    }

    // Fallback all'URL completo solo se lo short-link non risponde
    if (!urlEsercizio) {
        const params = new URLSearchParams({
            tab: "esercizi",
            metodo: esercizioCorrente.metodo || "",
            poli: esercizioCorrente.polinomio || "",
            sol: esercizioCorrente.soluzione || "",
            indizio: esercizioCorrente.indizio || ""
        });
        urlEsercizio = `https://carloghelfi.it/scomposizione.html?${params.toString()}`;
    }

    const polinomioPulito = formattaMatematicaPerWhatsApp(esercizioCorrente.polinomio);
    const messaggio = `Riesci a scomporre questo polinomio o mi dai una mano?\n\n${polinomioPulito}\n\nApri questo esercizio:\n${urlEsercizio}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(messaggio)}`, "_blank", "noopener,noreferrer");
}

function attivaTabSicura(tabId) {
    const tabBtn = document.getElementById(tabId);
    if (!tabBtn) return;
    if (window.bootstrap?.Tab) {
        new bootstrap.Tab(tabBtn).show();
    } else {
        tabBtn.click();
    }
}

async function apriDaUrlCondiviso() {
    const params = new URLSearchParams(window.location.search);
    const shortId = params.get("s");
    const tab = params.get("tab");

    // 1. Se arriva da uno short-link WhatsApp (?s=XXXXX)
    if (shortId) {
        try {
            const res = await fetch(`https://api.carloghelfi.it/s/${encodeURIComponent(shortId)}?json=1`);
            if (res.ok) {
                const data = await res.json();
                esercizioCorrente = {
                    metodo: data.metodo || "esercizio_condiviso",
                    polinomio: data.polinomio || "",
                    soluzione: data.soluzione || "",
                    indizio: data.indizio || "Prova a riconoscere il metodo di scomposizione adatto."
                };
                attivaTabSicura("esercizi-tab");
                mostraEsercizio(esercizioCorrente);
                return;
            }
        } catch (err) {
            console.warn("Errore recupero short-link:", err);
        }
    }

    // 2. Se arriva da un link "Condividi / Sfida" di fine Test
    if (tab === "test") {
        const diff = params.get("diff");
        const num = params.get("n");
        if (diff) {
            const selDiff = document.getElementById("test-difficolta");
            if (selDiff) selDiff.value = diff;
        }
        if (num) {
            const selNum = document.getElementById("test-num-domande");
            if (selNum) selNum.value = num;
        }
        attivaTabSicura("test-tab");
        caricaEsercizioLocale();
        return;
    }

    // 3. Fallback: se arriva da un vecchio link lungo (?poli=...&sol=...)
    const poliCondiviso = params.get("poli");
    const solCondivisa = params.get("sol");
    if (poliCondiviso && solCondivisa) {
        esercizioCorrente = {
            metodo: params.get("metodo") || "esercizio_condiviso",
            polinomio: poliCondiviso,
            soluzione: solCondivisa,
            indizio: params.get("indizio") || "Prova a riconoscere il metodo di scomposizione adatto."
        };
        attivaTabSicura("esercizi-tab");
        mostraEsercizio(esercizioCorrente);
        return;
    }

    // 4. Apertura normale
    caricaEsercizioLocale();
}

/* ==================== SINTESI VOCALE (PLAY / STOP UNIFICATO) ==================== */

let audioAutoAttivo = false;
let pulsanteAudioAttivo = null;
let htmlOriginalePulsanteAudio = "";

/**
 * Evita che la sintesi vocale italiana interpreti variabili algebriche
 * come abbreviazioni comuni (es. "sx" -> "sinistra", "dx" -> "destra").
 */
function pulisciTestoPerVoce(testo) {
    return String(testo || "")
        .replace(/\\\(|\\\)|\$\$/g, " ")
        .replace(/\bsx\b/gi, "esse x")
        .replace(/\bdx\b/gi, "di x")
        .replace(/\\cdot/g, " per ")
        .replace(/·/g, " per ")
        .replace(/\\times/g, " per ")
        .replace(/\\pm/g, " più o meno ")
        .replace(/\\mp/g, " meno o più ")
        .replace(/\^2/g, " alla seconda ")
        .replace(/\^3/g, " al cubo ")
        .replace(/\^(\d+)/g, " alla $1 ");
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
 * Gestisce il Play/Stop di qualsiasi pulsante di lettura vocale (Teoria, modale formula,
 * indizi, soluzioni, guida Tutor e feedback).
 * - Se si clicca lo stesso pulsante mentre sta leggendo -> ferma subito la lettura.
 * - Se si clicca un altro pulsante -> ferma la lettura precedente e avvia la nuova.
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

    if (!testo || !testo.trim()) return;

    const testoPulito = pulisciTestoPerVoce(testo.trim());
    const utterance = new SpeechSynthesisUtterance(testoPulito);
    utterance.lang = "it-IT";
    utterance.rate = 0.95;

    if (btn) {
        pulsanteAudioAttivo = btn;
        htmlOriginalePulsanteAudio = btn.innerHTML;
        btn.classList.add("audio-attivo");

        const haTesto = btn.textContent.trim().length > 0;
        btn.innerHTML = haTesto
            ? `<i class="fa-solid fa-stop me-1"></i>Stop`
            : `<i class="fa-solid fa-stop text-danger"></i>`;
    }

    utterance.onend = () => ripristinaPulsanteAudio();
    utterance.onerror = () => ripristinaPulsanteAudio();

    window.speechSynthesis.speak(utterance);
}

/**
 * Wrapper per la lettura automatica (senza pulsante specifico) o forzata.
 */
function leggiTesto(testo, forza = false) {
    if (!forza && !audioAutoAttivo) return;
    toggleLetturaVocale(testo, null);
}
