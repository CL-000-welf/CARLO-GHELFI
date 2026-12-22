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

    document.getElementById("filtro-metodo").addEventListener("change", caricaEsercizioLocale);
    document.getElementById("btn-nuovo-locale").addEventListener("click", caricaEsercizioLocale);
    document.getElementById("btn-nuovo-ai").addEventListener("click", generaEsercizioAI);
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

    // Inizializza lavagnetta Esercizi
    const collapseLavagna = document.getElementById("collapse-lavagna");
    if (collapseLavagna) {
        collapseLavagna.addEventListener("shown.bs.collapse", () => resizeCanvas(canvas));
        initLavagna();
    }

    // Inizializza lavagnetta Test
    const collapseTestLavagna = document.getElementById("collapse-test-lavagna");
    if (collapseTestLavagna) {
        collapseTestLavagna.addEventListener("shown.bs.collapse", () => resizeCanvas(testCanvas));
        initTestLavagna();
    }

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

function caricaEsercizioLocale() {
    const filtro = document.getElementById("filtro-metodo").value;
    const pool = filtro === "tutti"
        ? db.esercizi
        : db.esercizi.filter(e => e.metodo === filtro);

    if (pool.length === 0) return;
    esercizioCorrente = pool[Math.floor(Math.random() * pool.length)];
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
    if (window.MathJax?.typesetPromise) MathJax.typesetPromise();
}

/* ==================== CONFRONTO RISPOSTE ==================== */
function normalizza(str) {
    return (str || "")
        .toLowerCase()
        .replace(/[\u2212\u2013\u2014]/g, "-") // meno tipografico -> -
        .replace(/[×·\*]/g, "")                // simboli di moltiplicazione
        .replace(/²/g, "^2")
        .replace(/³/g, "^3")
        .replace(/\s+/g, "");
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
        mostraFeedback(`<i class="fa-solid fa-circle-xmark me-2"></i>Non proprio. Controlla segni, esponenti o l'ordine dei fattori.`, "alert-danger");
    }
}

function mostraFeedback(html, classe) {
    const box = document.getElementById("feedback-box");
    box.className = `mt-3 alert ${classe}`;
    box.innerHTML = html;
}

/* ==================== LAVAGNETTA TOUCH / PENNA ==================== */
let canvas, ctx;
let testCanvas, testCtx;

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
        context.strokeStyle = "#163a52";
        context.lineWidth = 2.5;
        context.lineCap = "round";
        context.lineJoin = "round";
        context.stroke();
    };

    const stop = () => {
        disegnando = false;
    };

    el.addEventListener("pointerdown", start);
    el.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);

    return context;
}

function initLavagna() {
    canvas = document.getElementById("lavagna-canvas");
    if (!canvas) return;
    ctx = setupDisegno(canvas);

    document.getElementById("btn-pulisci-lavagna")?.addEventListener("click", () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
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
        testCtx.clearRect(0, 0, testCanvas.width, testCanvas.height);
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
    el.width = rect.width;
    el.height = rect.height;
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

        document.getElementById(inputId).value = data.testo;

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

    // Mescola gli esercizi e prende il numero richiesto (senza superare la lunghezza di data.json)
    testDomande = [...db.esercizi].sort(() => Math.random() - 0.5).slice(0, numDomande);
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
    if (testCtx && testCanvas) {
        testCtx.clearRect(0, 0, testCanvas.width, testCanvas.height);
    }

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
