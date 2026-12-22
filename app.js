const CLOUDFLARE_WORKER_URL = "https://scomposizione-ai.viacavallotti3.workers.dev";

let db = { teoria: [], esercizi: [] };
let esercizioCorrente = null;
let scoreOk = 0;
let scoreKo = 0;

// Stato Test
let testDomande = [];
let testIndice = 0;
let testCorretti = 0;
let testStudente = "";
let testDettagli = [];

document.addEventListener("DOMContentLoaded", async () => {
    try {
        const res = await fetch("data.json");
        db = await res.json();
        renderTeoria();
        caricaEsercizioLocale();
    } catch (err) {
        console.error("Errore nel caricamento di data.json:", err);
    }

    document.getElementById("filtro-metodo")?.addEventListener("change", caricaEsercizioLocale);
    document.getElementById("btn-nuovo-esercizio")?.addEventListener("click", caricaEsercizioLocale);
    document.getElementById("btn-verifica").addEventListener("click", verificaRisposta);
    document.getElementById("btn-indizio").addEventListener("click", () => {
        mostraFeedback(esercizioCorrente?.indizio || "Nessun indizio.", "alert-warning");
    });
    document.getElementById("btn-soluzione").addEventListener("click", () => {
        mostraFeedback(`Soluzione corretta: <strong>${esercizioCorrente?.soluzione}</strong>`, "alert-info");
    });
    document.getElementById("risposta-utente").addEventListener("keydown", (e) => {
        if (e.key === "Enter") verificaRisposta();
    });

   // Funzione di supporto per aggiornare il testo/icona della pillola
    function collegaTestoLavagna(collapseEl, targetSelector, testoApri, testoChiudi) {
        const btn = document.querySelector(`[data-bs-target="${targetSelector}"]`);
        if (!collapseEl || !btn) return;

        collapseEl.addEventListener("shown.bs.collapse", () => {
            btn.innerHTML = `<i class="fa-solid fa-chevron-up me-1"></i>${testoChiudi}`;
        });
        collapseEl.addEventListener("hidden.bs.collapse", () => {
            btn.innerHTML = `<i class="fa-solid fa-pen-nib me-1"></i>${testoApri}`;
        });
    }

    // Inizializza lavagnetta Esercizi
    const collapseLavagna = document.getElementById("collapse-lavagna");
    if (collapseLavagna) {
        collapseLavagna.addEventListener("shown.bs.collapse", () => resizeCanvas(canvas));
        collegaTestoLavagna(
            collapseLavagna,
            "#collapse-lavagna",
            "Lavagnetta per scrivere col dito / penna",
            "Chiudi lavagnetta"
        );
        initLavagna();
    }

    // Inizializza lavagnetta Test
    const collapseTestLavagna = document.getElementById("collapse-test-lavagna");
    if (collapseTestLavagna) {
        collapseTestLavagna.addEventListener("shown.bs.collapse", () => resizeCanvas(testCanvas));
        collegaTestoLavagna(
            collapseTestLavagna,
            "#collapse-test-lavagna",
            "Lavagnetta per scrivere col dito / penna",
            "Chiudi lavagnetta"
        );
        initTestLavagna();
    }

   // Ridimensiona correttamente la lavagnetta quando si ruota il telefono (portrait <-> landscape)
    let resizeTimer1, resizeTimer2;
    const handleRotate = () => {
        clearTimeout(resizeTimer1);
        clearTimeout(resizeTimer2);
        const ridimensiona = () => {
            if (collapseLavagna?.classList.contains("show")) resizeCanvas(canvas);
            if (collapseTestLavagna?.classList.contains("show")) resizeCanvas(testCanvas);
        };
        resizeTimer1 = setTimeout(ridimensiona, 150);
        resizeTimer2 = setTimeout(ridimensiona, 400);
    };
    window.addEventListener("resize", handleRotate);
    window.addEventListener("orientationchange", handleRotate);

    // Eventi Test
    document.getElementById("form-dati-studente").addEventListener("submit", avviaTest);
    document.getElementById("btn-test-avanti").addEventListener("click", avantiTest);
    document.getElementById("btn-test-ripeti").addEventListener("click", resetTest);
});

function renderTeoria() {
    const container = document.getElementById("teoria-container");
    container.innerHTML = db.teoria.map(item => `
        <div class="col-12 col-md-6">
            <div class="card h-100 shadow-sm border-0 teoria-card">
                <div class="card-body">
                    <h5 class="card-title text-navy fw-bold">${item.titolo}</h5>
                    <p class="card-text text-muted small">${item.descrizione}</p>
                    <div class="formula-badge">${item.formula}</div>
                    <p class="mb-0 small"><strong>Esempio:</strong> ${item.esempio}</p>
                </div>
            </div>
        </div>
    `).join("");

    if (window.MathJax?.typesetPromise) MathJax.typesetPromise();
}

/* ==================== GENERATORE MATEMATICO CASUALE ==================== */
function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randChoice(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function generaEsercizioCasuale(metodo = "tutti") {
    const metodiDisponibili = [
        "totale",
        "differenza_quadrati",
        "quadrato_binomio",
        "trinomio_caratteristico",
        "somma_diff_cubi",
        "mcd_polinomi",
        "mcm_polinomi"
    ];

    const m = (metodo === "tutti" || !metodiDisponibili.includes(metodo))
        ? randChoice(metodiDisponibili)
        : metodo;

    if (m === "totale") {
        const k = randInt(2, 6);
        const a = randInt(1, 4);
        const b = randInt(1, 5);
        const segno = randChoice(["+", "-"]);
        const coef1 = k * a === 1 ? "" : k * a;
        const inner1 = a === 1 ? "x" : `${a}x`;
        return {
            metodo: "totale",
            polinomio: `${coef1}x^2 ${segno} ${k * b}x`,
            soluzione: `${k}x(${inner1}${segno}${b})`,
            indizio: `Raccogli il fattore comune ${k}x.`
        };
    }

    if (m === "differenza_quadrati") {
        const a = randInt(1, 5);
        const b = randInt(1, 9);
        const a2 = a === 1 ? "" : a * a;
        const ax = a === 1 ? "x" : `${a}x`;
        return {
            metodo: "differenza_quadrati",
            polinomio: `${a2}x^2 - ${b * b}`,
            soluzione: `(${ax}-${b})(${ax}+${b})`,
            indizio: `Applica la formula A^2 - B^2 = (A-B)(A+B).`
        };
    }

    if (m === "quadrato_binomio") {
        const a = randInt(1, 4);
        const b = randInt(1, 7);
        const segno = randChoice(["+", "-"]);
        const a2 = a === 1 ? "" : a * a;
        const ax = a === 1 ? "x" : `${a}x`;
        const doppio = 2 * a * b;
        return {
            metodo: "quadrato_binomio",
            polinomio: `${a2}x^2 ${segno} ${doppio}x + ${b * b}`,
            soluzione: `(${ax}${segno}${b})^2`,
            indizio: `Controlla se il termine centrale è il doppio prodotto 2·${ax}·${b}.`
        };
    }

    if (m === "trinomio_caratteristico") {
        let p = randInt(-7, 7);
        let q = randInt(-7, 7);
        while (p === 0) p = randInt(-7, 7);
        while (q === 0) q = randInt(-7, 7);
        const s = p + q;
        const prod = p * q;
        const sStr = s === 0 ? "" : (s > 0 ? `+ ${s === 1 ? "" : s}x` : `- ${Math.abs(s) === 1 ? "" : Math.abs(s)}x`);
        const pStr = prod > 0 ? `+ ${prod}` : `- ${Math.abs(prod)}`;
        const fmt = (n) => n > 0 ? `(x+${n})` : `(x${n})`;
        return {
            metodo: "trinomio_caratteristico",
            polinomio: `x^2 ${sStr} ${pStr}`.replace(/\s+/g, " ").trim(),
            soluzione: `${fmt(p)}${fmt(q)}`,
            indizio: `Cerca due numeri con somma ${s} e prodotto ${prod}.`
        };
    }

    if (m === "somma_diff_cubi") {
        const b = randInt(1, 5);
        const b3 = b * b * b;
        const isSomma = randChoice([true, false]);
        if (isSomma) {
            return {
                metodo: "somma_diff_cubi",
                polinomio: `x^3 + ${b3}`,
                soluzione: `(x+${b})(x^2-${b}x+${b * b})`,
                indizio: `Somma di cubi: (a+b)(a^2-ab+b^2).`
            };
        } else {
            return {
                metodo: "somma_diff_cubi",
                polinomio: `x^3 - ${b3}`,
                soluzione: `(x-${b})(x^2+${b}x+${b * b})`,
                indizio: `Differenza di cubi: (a-b)(a^2+ab+b^2).`
            };
        }
    }

    if (m === "mcd_polinomi") {
        const a = randInt(1, 5);
        return {
            metodo: "mcd_polinomi",
            polinomio: `\\text{M.C.D.}\\big((x-${a})^2,\\; x^2-${a * a}\\big)`,
            soluzione: `(x-${a})`,
            indizio: `Scomponi x^2-${a * a} = (x-${a})(x+${a}) e prendi solo i fattori comuni col minimo esponente.`
        };
    }

    // mcm_polinomi
    const a = randInt(1, 5);
    return {
        metodo: "mcm_polinomi",
        polinomio: `\\text{m.c.m.}\\big((x-${a})^2,\\; x^2-${a * a}\\big)`,
        soluzione: `(x-${a})^2(x+${a})`,
        indizio: `Scomponi x^2-${a * a} = (x-${a})(x+${a}) e prendi fattori comuni e non comuni col massimo esponente.`
    };
}

function caricaEsercizioLocale() {
    const filtro = document.getElementById("filtro-metodo").value;
    esercizioCorrente = generaEsercizioCasuale(filtro);
    mostraEsercizio(esercizioCorrente);
}

async function generaEsercizioAI() {
    const filtro = document.getElementById("filtro-metodo").value;
    const loading = document.getElementById("loading-ai");
    const area = document.getElementById("area-esercizio");

    loading.classList.remove("d-none");
    area.classList.add("d-none");

    try {
        const response = await fetch(CLOUDFLARE_WORKER_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ metodo: filtro })
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (!data || !data.polinomio || !data.soluzione) throw new Error("JSON AI non valido");
        esercizioCorrente = data;
        mostraEsercizio(data);
    } catch (error) {
        console.error("Errore chiamata Worker AI:", error);
        mostraFeedback(`<i class="fa-solid fa-triangle-exclamation me-2"></i>AI non raggiungibile (${error.message}). Carico un esercizio locale.`, "alert-warning");
        caricaEsercizioLocale();
    } finally {
        loading.classList.add("d-none");
        area.classList.remove("d-none");
    }
}

function mostraEsercizio(ex) {
    document.getElementById("badge-metodo").textContent = (ex.metodo || "").replace(/_/g, " ").toUpperCase();
    document.getElementById("polinomio-testo").innerHTML = `$$${ex.polinomio}$$`;
    document.getElementById("risposta-utente").value = "";
    document.getElementById("feedback-box").classList.add("d-none");
    pulisciCanvas(canvas);
    if (window.MathJax?.typesetPromise) MathJax.typesetPromise();
}

/* ==================== CONFRONTO RISPOSTE ==================== */
function pulisciOutputOCR(str) {
    let s = (str || "")
        .replace(/\\begin\{[a-z]+\}/gi, "")
        .replace(/\\end\{[a-z]+\}/gi, "")
        // Se l'OCR legge "4\times(" dopo un numero, nella scomposizione quasi certamente intende "4x("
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
    // Se un monomio è chiuso tra parentesi prima di un'altra parentesi es. (15x)(x+1) -> 15x(x+1)
    s = s.replace(/^\(([0-9a-z]+)\)\(/i, "$1(");
    return s;
}

function estraiFattori(str) {
    const s = normalizza(str);
    // Se sono solo parentesi moltiplicate tra loro es. (x+2)(x-2), le ordina alfabeticamente
    if (/^(\([^()]+\)(\^\d+)?)+$/.test(s)) {
        return s.match(/\([^()]+\)(\^\d+)?/g).sort().join("");
    }
    return s;
}

function risposteUguali(utente, attesa) {
    return normalizza(utente) === normalizza(attesa)
        || estraiFattori(utente) === estraiFattori(attesa);
}

function verificaRisposta() {
    if (!esercizioCorrente) return;
    const input = document.getElementById("risposta-utente").value;
    const attesa = esercizioCorrente.soluzione;

    if (risposteUguali(input, attesa)) {
        scoreOk++;
        document.getElementById("score-ok").textContent = scoreOk;
        mostraFeedback(`<i class="fa-solid fa-circle-check me-2"></i>Esatto! Ottimo lavoro.`, "alert-success");
    } else {
        scoreKo++;
        document.getElementById("score-ko").textContent = scoreKo;
        mostraFeedback(`<i class="fa-solid fa-circle-xmark me-2"></i>Non proprio. Controlla segni, esponenti o i fattori.`, "alert-danger");
    }
}

function mostraFeedback(html, classe) {
    const box = document.getElementById("feedback-box");
    box.className = `mt-3 alert ${classe}`;
    box.innerHTML = html;
    box.scrollIntoView({ behavior: "smooth", block: "center" }); /* ==== Scroll automatico alla notifica verde/rossa ==== */
}

/* ==================== LAVAGNETTA TOUCH / PENNA ==================== */
let canvas, ctx;
let testCanvas, testCtx;
let modalitaGomma = false; // false = penna, true = gomma

function pulisciCanvas(el) {
    if (!el) return;
    const context = el.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    context.save();
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, el.width / dpr, el.height / dpr);
    context.restore();
}

function impostaModalitaLavagna(gomma) {
    modalitaGomma = gomma;
    const btnPenna = document.getElementById("btn-tool-penna");
    const btnGomma = document.getElementById("btn-tool-gomma");
    if (btnPenna && btnGomma) {
        btnPenna.classList.toggle("active", !gomma);
        btnGomma.classList.toggle("active", gomma);
    }
}

function setupDisegno(el) {
    const context = el.getContext("2d");
    let disegnando = false;

    const getCoords = (e) => {
        const rect = el.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const start = (e) => {
        disegnando = true;
        const p = getCoords(e);
        context.beginPath();
        context.moveTo(p.x, p.y);
    };

    const move = (e) => {
        if (!disegnando) return;
        const p = getCoords(e);
        context.lineTo(p.x, p.y);
        context.lineCap = "round";
        context.lineJoin = "round";
        if (modalitaGomma) {
            context.globalCompositeOperation = "destination-out";
            context.lineWidth = 22;
        } else {
            context.globalCompositeOperation = "source-over";
            context.strokeStyle = "#163a52";
            context.lineWidth = 2.5;
        }
        context.stroke();
    };

    const stop = () => {
        disegnando = false;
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
    });

    const btnOcr = document.getElementById("btn-ocr-verifica");
    if (btnOcr) {
        btnOcr.addEventListener("click", () => {
            leggiTestoDaLavagna(canvas, btnOcr, "risposta-utente", true);
        });
    }
}

function initTestLavagna() {
    testCanvas = document.getElementById("test-lavagna-canvas");
    if (!testCanvas) return;
    testCtx = setupDisegno(testCanvas);

    document.getElementById("btn-pulisci-test-lavagna")?.addEventListener("click", () => {
        pulisciCanvas(testCanvas);
    });

    const btnTestOcr = document.getElementById("btn-test-ocr");
    if (btnTestOcr) {
        btnTestOcr.addEventListener("click", () => {
            leggiTestoDaLavagna(testCanvas, btnTestOcr, "test-risposta", false);
        });
    }
}

function resizeCanvas(el) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dpr = window.devicePixelRatio || 1;
    const newWidth = Math.round(rect.width * dpr);
    const newHeight = Math.round(rect.height * dpr);

    // Se le dimensioni non sono cambiate davvero, non fare nulla (evita cancellazioni inutili su mobile)
    if (el.width === newWidth && el.height === newHeight) return;

    // 1. Salva una copia del disegno attuale (se c'è già qualcosa)
    let backup = null;
    if (el.width > 0 && el.height > 0) {
        backup = document.createElement("canvas");
        backup.width = el.width;
        backup.height = el.height;
        backup.getContext("2d").drawImage(el, 0, 0);
    }

    // 2. Ridimensiona il canvas (questo pulisce la tela)
    el.width = newWidth;
    el.height = newHeight;

    const context = el.getContext("2d");
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 3. Rimette il disegno salvato adattandolo alla nuova dimensione senza schiacciarlo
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

    // controllo per evitare invii a lavagnetta vuota/chiusa
    if (!targetCanvas || targetCanvas.width === 0 || targetCanvas.height === 0) {
        const msg = "Apri prima la lavagnetta e scrivi la tua risposta.";
        if (verificaSubito) {
            mostraFeedback(msg, "alert-warning");
        } else if (testErr) {
            testErr.textContent = msg;
            testErr.classList.remove("d-none");
        }
        return;
    }

    const testoOriginale = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span>Lettura...`;

    try {
        // Esporta la lavagnetta su uno sfondo bianco solido (fondamentale per l'OCR)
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

        if (!data.testo) {
            throw new Error("Nessuna scrittura riconosciuta");
        }

        document.getElementById(inputId).value = pulisciOutputOCR(data.testo);

        if (verificaSubito) {
            verificaRisposta();
        }
    } catch (err) {
        console.error("Errore OCR:", err);
        if (verificaSubito) {
            mostraFeedback(
                `<i class="fa-solid fa-triangle-exclamation me-2"></i>Impossibile leggere la scrittura (${err.message}). Prova a scrivere più grande o a digitare la risposta.`,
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


/* ==================== MODALITÀ TEST ==================== */
function avviaTest(e) {
    e.preventDefault();
    const classe = document.getElementById("stud-classe").value;
    const sezione = document.getElementById("stud-sezione").value.toUpperCase();
    const id = document.getElementById("stud-id").value.trim();
    const numDomande = parseInt(document.getElementById("test-num-domande")?.value || "5", 10);

    testStudente = `Classe ${classe}${sezione} — ${id}`;

    // Genera domande sempre diverse per ogni studente
    testDomande = [];
    for (let i = 0; i < numDomande; i++) {
        testDomande.push(generaEsercizioCasuale("tutti"));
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

    const testErr = document.getElementById("test-ocr-feedback");
    if (testErr) testErr.classList.add("d-none");

    // Pulisce la lavagnetta del test ad ogni nuova domanda
    pulisciCanvas(testCanvas);
    
    if (window.MathJax?.typesetPromise) MathJax.typesetPromise();
}

function avantiTest() {
    const inputGrezzo = document.getElementById("test-risposta").value;
    const attesaGrezza = testDomande[testIndice].soluzione;
    const ok = risposteUguali(inputGrezzo, attesaGrezza);
    if (ok) testCorretti++;

    testDettagli.push({
        polinomio: testDomande[testIndice].polinomio,
        utente: inputGrezzo || "(vuoto)",
        attesa: attesaGrezza,
        ok
    });

    testIndice++;
    if (testIndice < testDomande.length) {
        mostraDomandaTest();
    } else {
        mostraEsitoTest();
    }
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
        boxDettaglio.innerHTML = testDettagli.map((item, i) => `
            <div class="d-flex justify-content-between align-items-center border-bottom py-2 small">
                <div>
                    <strong>${i + 1}.</strong> $${item.polinomio}$<br>
                    <span class="text-muted">Tua: <code>${item.utente}</code></span>
                    ${item.ok ? "" : ` — <span class="text-success">Attesa: <code>${item.attesa}</code></span>`}
                </div>
                <i class="fa-solid ${item.ok ? "fa-circle-check text-success" : "fa-circle-xmark text-danger"} fs-5"></i>
            </div>
        `).join("");
        if (window.MathJax?.typesetPromise) MathJax.typesetPromise();
    }
}

function resetTest() {
    document.getElementById("test-risultato").classList.add("d-none");
    document.getElementById("test-intro").classList.remove("d-none");
}
