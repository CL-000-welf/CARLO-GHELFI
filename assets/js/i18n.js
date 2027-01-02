/* ==================== SISTEMA MULTILINGUA (i18n.js) ==================== */
const DIZIONARIO_I18N = {
    it: {
        // Home (index.html)
        home_contatti: "Contatti",
        home_linkedin: "Profilo LinkedIn",
        home_area_studenti_btn: "AREA STUDENTI",

        // Pagina modalita.html
        mod_titolo: "Come vuoi usare il laboratorio?",
        mod_sottotitolo: "Scegli il profilo più adatto: potrai cambiarlo in qualsiasi momento con un clic.",
        mod_auto_titolo: "Percorso Autonomo",
        mod_auto_desc: "Per studenti che lavorano in autonomia con verifica formale della scrittura matematica.",
        mod_auto_li1: "Equivalenza algebrica (ordine dei fattori)",
        mod_auto_li2: "Valutazione rigorosa di parentesi e segni",
        mod_auto_li3: "Indizi e soluzioni su richiesta",
        mod_auto_btn: "Entra in Autonomo",
        mod_bes_badge: "Inclusivo",
        mod_bes_titolo: "Percorso BES / DSA",
        mod_bes_desc: "Valorizza il procedimento e la comprensione rispetto alle sviste formali o di trascrizione.",
        mod_bes_rif: "Rif.: Legge 170/2010 · D.M. 27/12/2012 (PDP)",
        mod_bes_li1: "Tolleranza formale (es. parentesi dimenticate)",
        mod_bes_li2: "Lettura vocale naturale e zoom formule",
        mod_bes_li3: "Feedback costruttivo e non punitivo",
        mod_bes_btn: "Entra in BES / DSA",
        mod_tutor_badge: "Guidato",
        mod_tutor_titolo: "Tutor / Sostegno",
        mod_tutor_desc: "Pensato per docenti di sostegno (anche non specialisti di matematica) e tutor che affiancano lo studente.",
        mod_tutor_rif: "Rif.: Legge 104/1992 (PEI)",
        mod_tutor_li1: "Regola del metodo sempre visibile",
        mod_tutor_li2: "Guida passo-passo in italiano semplice",
        mod_tutor_li3: "Percorso graduale degli argomenti",
        mod_tutor_btn: "Entra in Tutor",

        // Pagina studenti.html
        stud_titolo: "Scegli un argomento",
        stud_sottotitolo: "Teoria, esercizi interattivi con AI e test di verifica.",
        stud_badge_disponibile: "Disponibile",
        stud_apri_lab: "Apri laboratorio",
        stud_scomp_desc: "Raccoglimento totale/parziale, prodotti notevoli, trinomio e regola di Ruffini.",
        stud_retta_desc: "Piano cartesiano, coefficiente angolare, rette parallele e perpendicolari.",
        stud_coniche_desc: "Equazioni, fuochi, vertici, asintoti e rappresentazione grafica.",
        stud_gonio_desc: "Circonferenza goniometrica, seno, coseno, tangente e teoremi dei triangoli.",
        stud_limiti_titolo: "Limiti & Continuità",
        stud_limiti_desc: "Forme indeterminate, limiti notevoli e classificazione delle discontinuità.",
        stud_derivate_titolo: "Derivate & Studio di Funzioni",
        stud_derivate_desc: "Regole di derivazione, massimi, minimi, flessi e grafici completi.",
        stud_integrali_desc: "Integrali indefiniti, definiti, calcolo di aree e volumi.",
        stud_prob_desc: "Calcolo combinatorio, eventi, media, varianza e distribuzioni.",

        // Traduce "Esempio:" nelle card e "Indizio:" / "Ascolta" negli esercizi
        lbl_esempio: "Esempio:", 
        lbl_indizio: "Indizio:", 
        lbl_soluzione_corretta: "Soluzione corretta:", 
        lbl_ascolta: "Ascolta", 
        lbl_nessun_indizio: "Nessun indizio.",
                
        // Header & Mega Menu
        nav_home: "Home",
        nav_studenti: "Area Studenti",
        menu_algebra: "Algebra",
        menu_scomp_titolo: "Scomposizione di polinomi",
        menu_scomp_desc: "Raccoglimento, prodotti notevoli, trinomio, Ruffini",
        badge_attivo: "Attivo",
        badge_in_arrivo: "In arrivo",
        menu_geom_analitica: "Geometria Analitica",
        menu_retta: "Retta",
        menu_coniche: "Coniche (Parabola, Circonferenza, Ellisse, Iperbole)",
        menu_gonio: "Goniometria & Trigonometria",
        menu_analisi: "Analisi & Statistica",
        menu_limiti: "Limiti, Derivate, Studio di funzioni",
        menu_integrali: "Integrali",
        menu_prob: "Probabilità & Statistica",
        menu_vedi_tutti: "Vedi tutti gli argomenti",

        // Badge modalità attiva
        modalita_attiva: "Modalità attiva:",
        btn_cambia: "Cambia",
        prof_standard: "Autonomia",
        prof_bes: "BES / DSA",
        prof_tutor: "Tutor / Sostegno",

        // Footer
        footer_desc: "Spazio personale e laboratorio didattico gratuito di matematica per studenti e docenti. Materiali di teoria, esercizi interattivi e verifiche.",
        footer_luogo: "Mantova, Italia",
        footer_esplora: "Esplora",
        footer_home_contatti: "Home & Contatti",
        footer_area_studenti: "Area Studenti",
        footer_legali: "Informazioni legali",
        footer_privacy: "Privacy Policy (GDPR)",
        footer_cookie: "Cookie Policy",
        footer_termini: "Termini e Condizioni",
        footer_linkedin: "Contatto LinkedIn",
        footer_diritti: "Tutti i diritti riservati.",
        footer_aggiornamento: "Ultimo aggiornamento:",
        footer_partner: "Partner web:",

        // Tab e navigazione laboratorio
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
        // Home (index.html)
        home_contatti: "Contact",
        home_linkedin: "LinkedIn Profile",
        home_area_studenti_btn: "STUDENT AREA",

        // Page modalita.html
        mod_titolo: "How would you like to use the lab?",
        mod_sottotitolo: "Choose the profile that suits you best: you can change it anytime with one click.",
        mod_auto_titolo: "Independent Path",
        mod_auto_desc: "For students working independently with formal verification of mathematical notation.",
        mod_auto_li1: "Algebraic equivalence (factor order)",
        mod_auto_li2: "Strict evaluation of brackets and signs",
        mod_auto_li3: "Hints and solutions on request",
        mod_auto_btn: "Enter Independent",
        mod_bes_badge: "Inclusive",
        mod_bes_titolo: "SEN / Inclusive Path",
        mod_bes_desc: "Values reasoning and understanding over minor formal or transcription slips.",
        mod_bes_rif: "Ref.: Italian Law 170/2010 · M.D. 27/12/2012 (PDP)",
        mod_bes_li1: "Formal tolerance (e.g. forgotten brackets)",
        mod_bes_li2: "Natural voice read-aloud and formula zoom",
        mod_bes_li3: "Constructive, non-punitive feedback",
        mod_bes_btn: "Enter SEN / Inclusive",
        mod_tutor_badge: "Guided",
        mod_tutor_titolo: "Tutor / Support",
        mod_tutor_desc: "Designed for support teachers (even non-math specialists) and tutors assisting the student.",
        mod_tutor_rif: "Ref.: Italian Law 104/1992 (PEI)",
        mod_tutor_li1: "Method rule always visible",
        mod_tutor_li2: "Step-by-step guide in plain language",
        mod_tutor_li3: "Gradual topic progression",
        mod_tutor_btn: "Enter Tutor",

        // Page studenti.html
        stud_titolo: "Choose a topic",
        stud_sottotitolo: "Theory, interactive AI exercises, and practice tests.",
        stud_badge_disponibile: "Available",
        stud_apri_lab: "Open lab",
        stud_scomp_desc: "Common factor, grouping, special products, trinomials, and Ruffini's rule.",
        stud_retta_desc: "Cartesian plane, slope, parallel and perpendicular lines.",
        stud_coniche_desc: "Equations, foci, vertices, asymptotes, and graphs.",
        stud_gonio_desc: "Unit circle, sine, cosine, tangent, and triangle theorems.",
        stud_limiti_titolo: "Limits & Continuity",
        stud_limiti_desc: "Indeterminate forms, notable limits, and classification of discontinuities.",
        stud_derivate_titolo: "Derivatives & Function Analysis",
        stud_derivate_desc: "Differentiation rules, maxima, minima, inflection points, and complete graphs.",
        stud_integrali_desc: "Indefinite and definite integrals, areas, and volumes.",
        stud_prob_desc: "Combinatorics, events, mean, variance, and distributions.",

        // Traduce "Esempio:" nelle card e "Indizio:" / "Ascolta" negli esercizi
        lbl_esempio: "Example:", 
        lbl_indizio: "Hint:", 
        lbl_soluzione_corretta: "Correct solution:", 
        lbl_ascolta: "Listen", 
        lbl_nessun_indizio: "No hint available.",

        // Header & Mega Menu
        nav_home: "Home",
        nav_studenti: "Student Area",
        menu_algebra: "Algebra",
        menu_scomp_titolo: "Polynomial Factoring",
        menu_scomp_desc: "Common factor, special products, trinomials, Ruffini",
        badge_attivo: "Active",
        badge_in_arrivo: "Coming soon",
        menu_geom_analitica: "Analytic Geometry",
        menu_retta: "Straight Line",
        menu_coniche: "Conics (Parabola, Circle, Ellipse, Hyperbola)",
        menu_gonio: "Goniometry & Trigonometry",
        menu_analisi: "Calculus & Statistics",
        menu_limiti: "Limits, Derivatives, Function Analysis",
        menu_integrali: "Integrals",
        menu_prob: "Probability & Statistics",
        menu_vedi_tutti: "View all topics",

        // Active mode badge
        modalita_attiva: "Active mode:",
        btn_cambia: "Change",
        prof_standard: "Independent",
        prof_bes: "SEN / Inclusive",
        prof_tutor: "Tutor / Support",

        // Footer
        footer_desc: "Personal space and free math teaching lab for students and teachers. Theory materials, interactive exercises, and quizzes.",
        footer_luogo: "Mantua, Italy",
        footer_esplora: "Explore",
        footer_home_contatti: "Home & Contact",
        footer_area_studenti: "Student Area",
        footer_legali: "Legal Information",
        footer_privacy: "Privacy Policy (GDPR)",
        footer_cookie: "Cookie Policy",
        footer_termini: "Terms and Conditions",
        footer_linkedin: "LinkedIn Contact",
        footer_diritti: "All rights reserved.",
        footer_aggiornamento: "Last updated:",
        footer_partner: "Web partner:",

        // Lab tabs & tools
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
        // Home (index.html)
        home_contatti: "Contacto",
        home_linkedin: "Perfil de LinkedIn",
        home_area_studenti_btn: "ÁREA DE ESTUDIANTES",

        // Página modalita.html
        mod_titolo: "¿Cómo quieres usar el laboratorio?",
        mod_sottotitolo: "Elige el perfil más adecuado: podrás cambiarlo en cualquier momento con un clic.",
        mod_auto_titolo: "Itinerario Autónomo",
        mod_auto_desc: "Para estudiantes que trabajan de forma autónoma con verificación formal de la notación matemática.",
        mod_auto_li1: "Equivalencia algebraica (orden de los factores)",
        mod_auto_li2: "Evaluación rigurosa de paréntesis y signos",
        mod_auto_li3: "Pistas y soluciones bajo demanda",
        mod_auto_btn: "Entrar en Autónomo",
        mod_bes_badge: "Inclusivo",
        mod_bes_titolo: "Itinerario NEE / Inclusivo",
        mod_bes_desc: "Valora el procedimiento y la comprensión por encima de pequeños errores formales o de transcripción.",
        mod_bes_rif: "Ref.: Ley italiana 170/2010 · D.M. 27/12/2012 (PDP)",
        mod_bes_li1: "Tolerancia formal (ej. paréntesis olvidados)",
        mod_bes_li2: "Lectura vocal natural y zoom en fórmulas",
        mod_bes_li3: "Feedback constructivo y no punitivo",
        mod_bes_btn: "Entrar en NEE / Inclusivo",
        mod_tutor_badge: "Guiado",
        mod_tutor_titolo: "Tutor / Apoyo",
        mod_tutor_desc: "Pensado para docentes de apoyo (incluso no especialistas en matemáticas) y tutores que acompañan al estudiante.",
        mod_tutor_rif: "Ref.: Ley italiana 104/1992 (PEI)",
        mod_tutor_li1: "Regla del método siempre visible",
        mod_tutor_li2: "Guía paso a paso en lenguaje sencillo",
        mod_tutor_li3: "Recorrido gradual de los temas",
        mod_tutor_btn: "Entrar en Tutor",

        // Página studenti.html
        stud_titolo: "Elige un tema",
        stud_sottotitolo: "Teoría, ejercicios interactivos con IA y pruebas de evaluación.",
        stud_badge_disponibile: "Disponible",
        stud_apri_lab: "Abrir laboratorio",
        stud_scomp_desc: "Factor común, agrupación, productos notables, trinomios y regla de Ruffini.",
        stud_retta_desc: "Plano cartesiano, pendiente, rectas paralelas y perpendiculares.",
        stud_coniche_desc: "Ecuaciones, focos, vértices, asíntotas y representación gráfica.",
        stud_gonio_desc: "Circunferencia goniométrica, seno, coseno, tangente y teoremas de triángulos.",
        stud_limiti_titolo: "Límites y Continuidad",
        stud_limiti_desc: "Formas indeterminadas, límites notables y clasificación de discontinuidades.",
        stud_derivate_titolo: "Derivadas y Estudio de Funciones",
        stud_derivate_desc: "Reglas de derivación, máximos, mínimos, inflexiones y gráficas completas.",
        stud_integrali_desc: "Integrales indefinidas, definidas, cálculo de áreas y volúmenes.",
        stud_prob_desc: "Combinatoria, sucesos, media, varianza y distribuciones.",

        // Traduce "Esempio:" nelle card e "Indizio:" / "Ascolta" negli esercizi
        lbl_esempio: "Ejemplo:", 
        lbl_indizio: "Pista:", 
        lbl_soluzione_corretta: "Solución correcta:", 
        lbl_ascolta: "Escuchar", 
        lbl_nessun_indizio: "Sin pistas.",

        // Header & Mega Menu
        nav_home: "Inicio",
        nav_studenti: "Área de Estudiantes",
        menu_algebra: "Álgebra",
        menu_scomp_titolo: "Factorización de polinomios",
        menu_scomp_desc: "Factor común, productos notables, trinomios, Ruffini",
        badge_attivo: "Activo",
        badge_in_arrivo: "Próximamente",
        menu_geom_analitica: "Geometría Analítica",
        menu_retta: "Recta",
        menu_coniche: "Cónicas (Parábola, Circunferencia, Elipse, Hipérbola)",
        menu_gonio: "Goniometría y Trigonometría",
        menu_analisi: "Análisis y Estadística",
        menu_limiti: "Límites, Derivadas, Estudio de funciones",
        menu_integrali: "Integrales",
        menu_prob: "Probabilidad y Estadística",
        menu_vedi_tutti: "Ver todos los temas",

        // Badge modo activo
        modalita_attiva: "Modo activo:",
        btn_cambia: "Cambiar",
        prof_standard: "Autonomía",
        prof_bes: "NEE / Inclusivo",
        prof_tutor: "Tutor / Apoyo",

        // Footer
        footer_desc: "Espacio personal y laboratorio didáctico gratuito de matemáticas para estudiantes y docentes. Materiales de teoría, ejercicios interactivos y pruebas.",
        footer_luogo: "Mantua, Italia",
        footer_esplora: "Explorar",
        footer_home_contatti: "Inicio y Contacto",
        footer_area_studenti: "Área de Estudiantes",
        footer_legali: "Información legal",
        footer_privacy: "Política de Privacidad (RGPD)",
        footer_cookie: "Política de Cookies",
        footer_termini: "Términos y Condiciones",
        footer_linkedin: "Contacto LinkedIn",
        footer_diritti: "Todos los derechos reservados.",
        footer_aggiornamento: "Última actualización:",
        footer_partner: "Socio web:",

        // Pestañas y herramientas del laboratorio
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