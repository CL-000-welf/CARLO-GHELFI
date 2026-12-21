const CLOUDFLARE_WORKER_URL = "https://scomposizione-ai.viacavallotti3.workers.dev";

let db = { teoria: [], esercizi: [] };
let esercizioCorrente = null;
let scoreOk = 0;
let scoreKo = 0;

document.addEventListener("DOMContentLoaded", async () => {
    try {
        const res = await fetch("data.json");
        db = await res.json();
        renderTeoria();
        caricaEsercizioLocale();
    } catch (err) {
        console.error("Errore nel caricamento di data.json:", err);
    }

    // Aggiorna subito l'esercizio quando cambi voce nella tendina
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

    // Permette di premere Invio nel campo risposta
    document.getElementById("risposta-utente").addEventListener("keydown", (e) => {
        if (e.key === "Enter") verificaRisposta();
    });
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

    if (window.MathJax) MathJax.typesetPromise();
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

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();
        if (!data || !data.polinomio || !data.soluzione) {
            throw new Error("Formato JSON AI non valido");
        }

        esercizioCorrente = data;
        mostraEsercizio(data);
    } catch (error) {
        console.error("Errore chiamata Worker AI:", error);
        mostraFeedback(
            `<i class="fa-solid fa-triangle-exclamation me-2"></i>AI non raggiungibile (${error.message}). Carico un esercizio locale.`,
            "alert-warning"
        );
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
    if (window.MathJax) MathJax.typesetPromise();
}

function normalizza(str) {
    return (str || "").toLowerCase().replace(/\s+/g, "").replace(/\*/g, "");
}

function verificaRisposta() {
    if (!esercizioCorrente) return;
    const input = normalizza(document.getElementById("risposta-utente").value);
    const attesa = normalizza(esercizioCorrente.soluzione);

    if (input === attesa) {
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
