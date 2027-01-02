/* ==================== LABORATORIO: SCOMPOSIZIONE DI POLINOMI ==================== */

const METODI_SCOMPOSIZIONE = [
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

function _langLab() {
    return (typeof LINGUA_ATTIVA !== "undefined" && ["it", "en", "es"].includes(LINGUA_ATTIVA))
        ? LINGUA_ATTIVA
        : (localStorage.getItem("linguaLab") || "it");
}

function _txt(it, en, es) {
    const l = _langLab();
    if (l === "en") return en;
    if (l === "es") return es;
    return it;
}

const GUIDE_TUTOR_SCOMPOSIZIONE = {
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

/**
 * Genera un esercizio di scomposizione in base al metodo e alla difficoltà.
 */
function generaEsercizioScomposizione(metodo = "tutti", difficolta = "medio") {
    const m = (metodo === "tutti" || !METODI_SCOMPOSIZIONE.includes(metodo))
        ? randChoice(METODI_SCOMPOSIZIONE)
        : metodo;

    const maxK = difficolta === "base" ? 3 : difficolta === "medio" ? 6 : 9;
    const maxB = difficolta === "base" ? 4 : difficolta === "medio" ? 7 : 10;

    if (m === "totale") {
        let k = randInt(2, maxK);
        let a = difficolta === "avanzato" ? randInt(2, 5) : (difficolta === "medio" ? randInt(1, 3) : 1);
        let b = randInt(1, maxB);
        const d = gcd(a, b);
        if (d > 1) { k *= d; a /= d; b /= d; }
        const segno = difficolta === "base" ? "+" : randChoice(["+", "-"]);
        const coef1 = k * a === 1 ? "" : k * a;
        const inner1 = a === 1 ? "x" : `${a}x`;
        return {
            metodo: "totale",
            polinomio: `${coef1}x^2 ${segno} ${k * b}x`,
            soluzione: `${k}x(${inner1}${segno}${b})`,
            indizio: _txt(
                `Raccogli il fattore comune \\(${k}x\\).`,
                `Factor out the common factor \\(${k}x\\).`,
                `Saca el factor común \\(${k}x\\).`
            )
        };
    }

    if (m === "parziale") {
        let a = randInt(1, difficolta === "base" ? 3 : 5);
        const b = randInt(1, difficolta === "base" ? 3 : 5);
        let k = difficolta === "avanzato" ? randInt(2, 4) : 1;
        const d = gcd(k, a);
        if (d > 1) { k /= d; a /= d; }
        const segno = difficolta === "base" ? "+" : randChoice(["+", "-"]);
        const c1 = k === 1 ? "" : k;
        const c2 = a === 1 ? "" : a;
        const c3 = k * b === 1 ? "" : k * b;
        const kx = k === 1 ? "x" : `${k}x`;
        const bIndizio = segno === "+" ? `${b}` : `-${b}`;
        const f1 = `(${kx}+${a})`;
        const f2 = `(x${segno}${b})`;
        return {
            metodo: "parziale",
            polinomio: `${c1}x^2 + ${c2}x ${segno} ${c3}x ${segno} ${a * b}`,
            soluzione: (f1 === f2) ? `${f1}^2` : `${f1}${f2}`,
            indizio: _txt(
                `Raggruppa a due a due: raccogli \\(x\\) nei primi due termini e \\(${bIndizio}\\) negli ultimi due.`,
                `Group in pairs: factor out \\(x\\) from the first two terms and \\(${bIndizio}\\) from the last two.`,
                `Agrupa de dos en dos: saca \\(x\\) en los dos primeros términos y \\(${bIndizio}\\) en los dos últimos.`
            )
        };
    }

    if (m === "differenza_quadrati") {
        const a = difficolta === "avanzato" ? randInt(2, 5) : (difficolta === "medio" ? randInt(1, 3) : 1);
        const b = randInt(1, maxB);
        const g = gcd(a, b);
        const aRed = a / g, bRed = b / g;
        const a2 = a === 1 ? "" : a * a;
        const ax = aRed === 1 ? "x" : `${aRed}x`;
        const fattore = g === 1 ? "" : `${g * g}`;
        return {
            metodo: "differenza_quadrati",
            polinomio: `${a2}x^2 - ${b * b}`,
            soluzione: `${fattore}(${ax}-${bRed})(${ax}+${bRed})`,
            indizio: g > 1
                ? _txt(
                    `Prima fai un raccoglimento totale di \\(${g * g}\\), poi applica \\(A^2 - B^2 = (A-B)(A+B)\\).`,
                    `First factor out \\(${g * g}\\), then apply \\(A^2 - B^2 = (A-B)(A+B)\\).`,
                    `Primero saca factor común \\(${g * g}\\), luego aplica \\(A^2 - B^2 = (A-B)(A+B)\\).`
                )
                : _txt(
                    `Applica la formula \\(A^2 - B^2 = (A-B)(A+B)\\).`,
                    `Apply the formula \\(A^2 - B^2 = (A-B)(A+B)\\).`,
                    `Aplica la fórmula \\(A^2 - B^2 = (A-B)(A+B)\\).`
                )
        };
    }

    if (m === "quadrato_binomio") {
        const a = difficolta === "avanzato" ? randInt(2, 5) : 1;
        const b = randInt(difficolta === "base" ? 1 : 2, difficolta === "base" ? 4 : (difficolta === "medio" ? 7 : 9));
        const segno = difficolta === "base" ? "+" : randChoice(["+", "-"]);
        const g = gcd(a, b);
        const aRed = a / g, bRed = b / g;
        const a2 = a === 1 ? "" : a * a;
        const ax = aRed === 1 ? "x" : `${aRed}x`;
        const fattore = g === 1 ? "" : `${g * g}`;
        return {
            metodo: "quadrato_binomio",
            polinomio: `${a2}x^2 ${segno} ${2 * a * b}x + ${b * b}`,
            soluzione: `${fattore}(${ax}${segno}${bRed})^2`,
            indizio: g > 1
                ? _txt(
                    `Prima fai un raccoglimento totale di \\(${g * g}\\), poi riconosci il quadrato di binomio.`,
                    `First factor out \\(${g * g}\\), then recognize the perfect square trinomial.`,
                    `Primero saca factor común \\(${g * g}\\), luego reconoce el trinomio cuadrado perfecto.`
                )
                : _txt(
                    `Controlla se il termine centrale è il doppio prodotto \\(2 \\cdot ${ax} \\cdot ${bRed}\\).`,
                    `Check if the middle term is twice the product \\(2 \\cdot ${ax} \\cdot ${bRed}\\).`,
                    `Comprueba si el término central es el doble producto \\(2 \\cdot ${ax} \\cdot ${bRed}\\).`
                )
        };
    }

    if (m === "cubo_binomio") {
        const a = difficolta === "avanzato" ? randInt(2, 3) : 1;
        const b = randInt(1, difficolta === "base" ? 2 : 4);
        const isPiu = difficolta === "base" ? true : randChoice([true, false]);
        const s = isPiu ? "+" : "-";
        const g = gcd(a, b);
        const aRed = a / g, bRed = b / g;
        const c3 = a * a * a, c2 = 3 * a * a * b, c1 = 3 * a * b * b, c0 = b * b * b;
        const ax = aRed === 1 ? "x" : `${aRed}x`;
        const p3 = c3 === 1 ? "x^3" : `${c3}x^3`;
        const fattore = g === 1 ? "" : `${g * g * g}`;
        return {
            metodo: "cubo_binomio",
            polinomio: `${p3} ${s} ${c2}x^2 + ${c1}x ${s} ${c0}`,
            soluzione: `${fattore}(${ax}${s}${bRed})^3`,
            indizio: g > 1
                ? _txt(
                    `Prima fai un raccoglimento totale di \\(${g * g * g}\\), poi riconosci il cubo di binomio.`,
                    `First factor out \\(${g * g * g}\\), then recognize the cube of a binomial.`,
                    `Primero saca factor común \\(${g * g * g}\\), luego reconoce el cubo de un binomio.`
                )
                : _txt(
                    `Riconosci lo sviluppo del cubo di un binomio: \\((A \\pm B)^3 = A^3 \\pm 3A^2B + 3AB^2 \\pm B^3\\).`,
                    `Recognize the cube of a binomial expansion: \\((A \\pm B)^3 = A^3 \\pm 3A^2B + 3AB^2 \\pm B^3\\).`,
                    `Reconoce el desarrollo del cubo de un binomio: \\((A \\pm B)^3 = A^3 \\pm 3A^2B + 3AB^2 \\pm B^3\\).`
                )
        };
    }

    if (m === "somma_diff_cubi") {
        const a = difficolta === "avanzato" ? randInt(2, 3) : 1;
        const b = randInt(1, difficolta === "base" ? 3 : 5);
        const isSomma = randChoice([true, false]);
        const s1 = isSomma ? "+" : "-", s2 = isSomma ? "-" : "+";
        const g = gcd(a, b);
        const aRed = a / g, bRed = b / g;
        const p3 = a * a * a === 1 ? "x^3" : `${a * a * a}x^3`;
        const ax = aRed === 1 ? "x" : `${aRed}x`;
        const a2x2 = aRed === 1 ? "x^2" : `${aRed * aRed}x^2`;
        const ab = aRed * bRed;
        const abx = ab === 1 ? "x" : `${ab}x`;
        const fattore = g === 1 ? "" : `${g * g * g}`;
        return {
            metodo: "somma_diff_cubi",
            polinomio: `${p3} ${s1} ${b * b * b}`,
            soluzione: `${fattore}(${ax}${s1}${bRed})(${a2x2}${s2}${abx}+${bRed * bRed})`,
            indizio: g > 1
                ? _txt(
                    `Prima fai un raccoglimento totale di \\(${g * g * g}\\), poi applica \\(A^3 ${s1} B^3 = (A ${s1} B)(A^2 ${s2} AB + B^2)\\).`,
                    `First factor out \\(${g * g * g}\\), then apply \\(A^3 ${s1} B^3 = (A ${s1} B)(A^2 ${s2} AB + B^2)\\).`,
                    `Primero saca factor común \\(${g * g * g}\\), luego aplica \\(A^3 ${s1} B^3 = (A ${s1} B)(A^2 ${s2} AB + B^2)\\).`
                )
                : _txt(
                    `Riconosci ${isSomma ? "la somma" : "la differenza"} di cubi: \\(A^3 ${s1} B^3 = (A ${s1} B)(A^2 ${s2} AB + B^2)\\).`,
                    `Recognize the ${isSomma ? "sum" : "difference"} of cubes: \\(A^3 ${s1} B^3 = (A ${s1} B)(A^2 ${s2} AB + B^2)\\).`,
                    `Reconoce la ${isSomma ? "suma" : "diferencia"} de cubos: \\(A^3 ${s1} B^3 = (A ${s1} B)(A^2 ${s2} AB + B^2)\\).`
                )
        };
    }

    if (m === "trinomio_caratteristico") {
        const range = difficolta === "base" ? 4 : difficolta === "medio" ? 7 : 9;
        let p = difficolta === "base" ? randInt(1, range) : randInt(-range, range);
        let q = difficolta === "base" ? randInt(1, range) : randInt(-range, range);
        while (p === 0) p = randInt(-range, range);
        while (q === 0) q = randInt(-range, range);
        const s = p + q, prod = p * q;
        const sStr = s === 0 ? "" : (s > 0 ? `+ ${s === 1 ? "" : s}x` : `- ${Math.abs(s) === 1 ? "" : Math.abs(s)}x`);
        const pStr = prod > 0 ? `+ ${prod}` : `- ${Math.abs(prod)}`;
        const fmt = (n) => n > 0 ? `(x+${n})` : `(x${n})`;
        return {
            metodo: "trinomio_caratteristico",
            polinomio: `x^2 ${sStr} ${pStr}`.replace(/\s+/g, " ").trim(),
            soluzione: `${fmt(p)}${fmt(q)}`,
            indizio: _txt(
                `Cerca due numeri con somma \\(${s}\\) e prodotto \\(${prod}\\).`,
                `Find two numbers with sum \\(${s}\\) and product \\(${prod}\\).`,
                `Busca dos números con suma \\(${s}\\) y producto \\(${prod}\\).`
            )
        };
    }

    if (m === "trinomio_generalizzato") {
        const p = randInt(2, difficolta === "avanzato" ? 4 : 3);
        const r = randInt(1, difficolta === "avanzato" ? 3 : 2);
        const q = randChoice([-1, 1]) * randInt(1, 5);
        const s = randChoice([-1, 1]) * randInt(1, 5);
        const g1 = gcd(p, q), g2 = gcd(r, s), gTot = g1 * g2;
        const pRed = p / g1, qRed = q / g1, rRed = r / g2, sRed = s / g2;
        const A = p * r, B = p * s + q * r, C = q * s;
        const termA = A === 1 ? "x^2" : `${A}x^2`;
        const termB = B === 0 ? "" : (B > 0 ? `+ ${B === 1 ? "" : B}x` : `- ${Math.abs(B) === 1 ? "" : Math.abs(B)}x`);
        const termC = C > 0 ? `+ ${C}` : `- ${Math.abs(C)}`;
        const f1 = `(${pRed === 1 ? "x" : `${pRed}x`}${qRed > 0 ? `+${qRed}` : qRed})`;
        const f2 = `(${rRed === 1 ? "x" : `${rRed}x`}${sRed > 0 ? `+${sRed}` : sRed})`;
        return {
            metodo: "trinomio_generalizzato",
            polinomio: `${termA} ${termB} ${termC}`.replace(/\s+/g, " ").trim(),
            soluzione: `${gTot === 1 ? "" : gTot}${f1}${f2}`,
            indizio: gTot > 1
                ? _txt(
                    `Prima fai un raccoglimento totale di \\(${gTot}\\), poi scomponi il trinomio cercando due numeri con prodotto \\(A \\cdot C\\) e somma \\(B\\).`,
                    `First factor out \\(${gTot}\\), then factor the trinomial by finding two numbers with product \\(A \\cdot C\\) and sum \\(B\\).`,
                    `Primero saca factor común \\(${gTot}\\), luego factoriza el trinomio buscando dos números con producto \\(A \\cdot C\\) y suma \\(B\\).`
                )
                : _txt(
                    `Cerca due numeri con prodotto \\(${A * C}\\) e somma \\(${B}\\) per spezzare il termine in \\(x\\) e raccogliere parzialmente.`,
                    `Find two numbers with product \\(${A * C}\\) and sum \\(${B}\\) to split the \\(x\\) term and factor by grouping.`,
                    `Busca dos números con producto \\(${A * C}\\) y suma \\(${B}\\) para dividir el término en \\(x\\) y agrupar.`
                )
        };
    }

    if (m === "ruffini") {
        const k = difficolta === "avanzato" ? randInt(1, 3) : 1;
        const r1 = randChoice([-3, -2, -1, 1, 2, 3]);
        const b = randChoice([-2, -1, 1, 2]);
        const c = randInt(2, 4);
        const c3 = k, c2 = k * (b - r1), c1 = k * (c - b * r1), c0 = k * (-c * r1);
        const fmtTerm = (coeff, pow, first = false) => {
            if (coeff === 0) return "";
            const absC = Math.abs(coeff);
            const sign = first ? (coeff < 0 ? "-" : "") : (coeff > 0 ? " + " : " - ");
            const num = (absC === 1 && pow > 0) ? "" : `${absC}`;
            const varPart = pow === 0 ? "" : (pow === 1 ? "x" : `x^${pow}`);
            return `${sign}${num}${varPart}`;
        };
        const poli = `${fmtTerm(c3, 3, true)}${fmtTerm(c2, 2)}${fmtTerm(c1, 1)}${fmtTerm(c0, 0)}`;
        const lin = `(x${-r1 > 0 ? `+${-r1}` : -r1})`;
        const quad = `(x^2${b > 0 ? `+${b === 1 ? "" : b}x` : `${b === -1 ? "-" : b}x`}+${c})`;
        return {
            metodo: "ruffini",
            polinomio: poli,
            soluzione: `${k === 1 ? "" : k}${lin}${quad}`,
            indizio: k > 1
                ? _txt(
                    `Prima fai un raccoglimento totale di \\(${k}\\), poi cerca una radice tra i divisori del termine noto con la regola di Ruffini.`,
                    `First factor out \\(${k}\\), then find a root among the divisors of the constant term using Ruffini's rule.`,
                    `Primero saca factor común \\(${k}\\), luego busca una raíz entre los divisores del término independiente con Ruffini.`
                )
                : _txt(
                    `Cerca uno zero del polinomio tra i divisori di \\(${Math.abs(c0)}\\) e applica la regola di Ruffini.`,
                    `Find a root of the polynomial among the divisors of \\(${Math.abs(c0)}\\) and apply Ruffini's rule.`,
                    `Busca una raíz del polinomio entre los divisores de \\(${Math.abs(c0)}\\) y aplica la regla de Ruffini.`
                )
        };
    }

    if (m === "mcd_polinomi") {
        const a = randInt(1, difficolta === "base" ? 3 : 6);
        return {
            metodo: "mcd_polinomi",
            polinomio: `\\text{${_txt("M.C.D.", "GCF", "M.C.D.")}}\\big((x-${a})^2,\\; x^2-${a * a}\\big)`,
            soluzione: `(x-${a})`,
            indizio: _txt(
                `Scomponi \\(x^2-${a * a} = (x-${a})(x+${a})\\) e prendi solo i fattori comuni col minimo esponente.`,
                `Factor \\(x^2-${a * a} = (x-${a})(x+${a})\\) and take only the common factors with the lowest exponent.`,
                `Factoriza \\(x^2-${a * a} = (x-${a})(x+${a})\\) y toma solo los factores comunes con el menor exponente.`
            )
        };
    }

    const a = randInt(1, difficolta === "base" ? 3 : 6);
    return {
        metodo: "mcm_polinomi",
        polinomio: `\\text{${_txt("m.c.m.", "LCM", "m.c.m.")}}\\big((x-${a})^2,\\; x^2-${a * a}\\big)`,
        soluzione: `(x-${a})^2(x+${a})`,
        indizio: _txt(
            `Scomponi \\(x^2-${a * a} = (x-${a})(x+${a})\\) e prendi fattori comuni e non comuni col massimo esponente.`,
            `Factor \\(x^2-${a * a} = (x-${a})(x+${a})\\) and take all factors (common and uncommon) with the highest exponent.`,
            `Factoriza \\(x^2-${a * a} = (x-${a})(x+${a})\\) y toma factores comunes y no comunes con el mayor exponente.`
        )
    };
}

// Avvia il laboratorio collegando il modulo al motore condiviso
initLab({
    dataDir: "../../assets/data/scomposizione",
    storageAudioKey: "audioAutoPolinomi",
    pageUrl: "https://carloghelfi.it/laboratori/scomposizione/scomposizione.html",
    titoloCondivisione: _txt("Scomposizione di Polinomi", "Polynomial Factoring", "Factorización de Polinomios"),
    metodiDisponibili: METODI_SCOMPOSIZIONE,
    guideTutor: GUIDE_TUTOR_SCOMPOSIZIONE,
    generaEsercizio: generaEsercizioScomposizione
});