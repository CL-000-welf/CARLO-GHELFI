/* ==================== SISTEMA MULTILINGUA (i18n.js) ==================== */
const DIZIONARIO_I18N = {
    it: {
        // Tab e navigazione
        tab_teoria: "Teoria",
        tab_esercizi: "Esercizi",
        tab_test: "Test",
        // Strumenti lavagna
        tool_penna: "Penna",
        tool_gomma: "Gomma",
        tool_detta: "Detta",
        tool_stop: "Stop",
        tool_pulisci: "Pulisci",
        // Azioni Esercizi e Test
        lbl_scegli_argomento: "Scegli argomento",
        lbl_difficolta: "Difficoltà",
        diff_base: "Base",
        diff_medio: "Medio",
        diff_avanzato: "Avanzato",
        btn_nuovo_esercizio: "Nuovo esercizio",
        btn_indizio: "Indizio",
        btn_soluzione: "Soluzione",
        btn_verifica: "Verifica",
        btn_aiuto_sfida: "Aiuto / Sfida",
        btn_conferma_invia: "Conferma e invia",
        lbl_leggo_risposta: "Leggo la risposta...",
        lbl_risposta_rilevata: "Risposta rilevata:",
        lbl_lettura_auto: "Lettura automatica",
        test_titolo: "Verifica di Scomposizione",
        btn_inizia_test: "Inizia il Test",
        btn_conferma: "Conferma",
        btn_stampa_pdf: "Stampa / Salva PDF",
        btn_nuovo_test: "Nuovo Test",
        btn_condividi_sfida: "Condividi / Sfida",
        // Feedback
        fb_esatto: "Esatto! Ottimo lavoro:",
        fb_quasi_parentesi: "Il ragionamento è giusto! Hai solo dimenticato di chiudere una parentesi:",
        fb_quasi_potenza: "Ottimo lavoro! Ricorda che i fattori uguali si possono scrivere come potenza:",
        fb_errore_inclusivo: "Ci sei vicino, riproviamo!",
        fb_errore_std: "Non proprio."
    },
    en: {
        tab_teoria: "Theory",
        tab_esercizi: "Practice",
        tab_test: "Test",
        tool_penna: "Pen",
        tool_gomma: "Eraser",
        tool_detta: "Speak",
        tool_stop: "Stop",
        tool_pulisci: "Clear",
        lbl_scegli_argomento: "Choose topic",
        lbl_difficolta: "Difficulty",
        diff_base: "Easy",
        diff_medio: "Medium",
        diff_avanzato: "Advanced",
        btn_nuovo_esercizio: "New exercise",
        btn_indizio: "Hint",
        btn_soluzione: "Solution",
        btn_verifica: "Check",
        btn_aiuto_sfida: "Help / Challenge",
        btn_conferma_invia: "Confirm & send",
        lbl_leggo_risposta: "Reading answer...",
        lbl_risposta_rilevata: "Detected answer:",
        lbl_lettura_auto: "Auto-read aloud",
        test_titolo: "Factoring Test",
        btn_inizia_test: "Start Test",
        btn_conferma: "Confirm",
        btn_stampa_pdf: "Print / Save PDF",
        btn_nuovo_test: "New Test",
        btn_condividi_sfida: "Share / Challenge",
        fb_esatto: "Correct! Great job:",
        fb_quasi_parentesi: "Good reasoning! You just forgot to close a parenthesis:",
        fb_quasi_potenza: "Great job! Remember repeated factors can be written as a power:",
        fb_errore_inclusivo: "You're close, let's try again!",
        fb_errore_std: "Not quite."
    },
    es: {
        tab_teoria: "Teoría",
        tab_esercizi: "Ejercicios",
        tab_test: "Test",
        tool_penna: "Lápiz",
        tool_gomma: "Goma",
        tool_detta: "Dictar",
        tool_stop: "Parar",
        tool_pulisci: "Borrar",
        lbl_scegli_argomento: "Elegir tema",
        lbl_difficolta: "Dificultad",
        diff_base: "Básico",
        diff_medio: "Medio",
        diff_avanzato: "Avanzado",
        btn_nuovo_esercizio: "Nuevo ejercicio",
        btn_indizio: "Pista",
        btn_soluzione: "Solución",
        btn_verifica: "Comprobar",
        btn_aiuto_sfida: "Ayuda / Reto",
        btn_conferma_invia: "Confirmar y enviar",
        lbl_leggo_risposta: "Leyendo respuesta...",
        lbl_risposta_rilevata: "Respuesta detectada:",
        lbl_lettura_auto: "Lectura automática",
        test_titolo: "Prueba de Factorización",
        btn_inizia_test: "Iniciar Prueba",
        btn_conferma: "Confirmar",
        btn_stampa_pdf: "Imprimir / Guardar PDF",
        btn_nuovo_test: "Nueva Prueba",
        btn_condividi_sfida: "Compartir / Reto",
        fb_esatto: "¡Correcto! Buen trabajo:",
        fb_quasi_parentesi: "¡Buen razonamiento! Solo olvidaste cerrar un paréntesis:",
        fb_quasi_potenza: "¡Buen trabajo! Recuerda que los factores iguales se escriben como potencia:",
        fb_errore_inclusivo: "¡Estás cerca, intentémoslo de nuevo!",
        fb_errore_std: "No exactamente."
    }
};

let LINGUA_ATTIVA = localStorage.getItem("linguaLab") || "it";

function t(chiave, fallback = "") {
    return DIZIONARIO_I18N[LINGUA_ATTIVA]?.[chiave]
        || DIZIONARIO_I18N.it[chiave]
        || fallback
        || chiave;
}

function applicaTraduzioni() {
    document.documentElement.lang = LINGUA_ATTIVA;
    document.querySelectorAll("[data-i18n]").forEach(el => {
        const key = el.getAttribute("data-i18n");
        const testo = t(key);
        if (testo) el.textContent = testo;
    });

    // Evidenzia il pulsante lingua attivo
    document.querySelectorAll("[data-lang]").forEach(btn => {
        btn.classList.toggle("active", btn.getAttribute("data-lang") === LINGUA_ATTIVA);
    });
}

// Trigger che avvisa il laboratorio di ridisegnarsi quando cambia lingua
function impostaLingua(lang) {
    if (!DIZIONARIO_I18N[lang]) return;
    LINGUA_ATTIVA = lang;
    localStorage.setItem("linguaLab", lang);
    applicaTraduzioni();
    // Avvisa il laboratorio attivo di aggiornare i contenuti dinamici (es. card di teoria)
    document.dispatchEvent(new CustomEvent("linguaCambiata", { detail: { lingua: lang } }));
}

document.addEventListener("DOMContentLoaded", applicaTraduzioni);