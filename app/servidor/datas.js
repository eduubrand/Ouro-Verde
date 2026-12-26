/* Datas sempre no formato "2026-12-25" (ano-mes-dia).
   O servidor da hospedagem fica em outro fuso; por isso "hoje" e calculado no fuso do Ceara. */

export function hoje() {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Fortaleza", year: "numeric", month: "2-digit", day: "2-digit"
    }).format(new Date());
}

export function dataValida(texto) {
    if (typeof texto !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
    const data = new Date(`${texto}T00:00:00Z`);
    // 2026-02-31 "viraria" 03/03: se mudou, a data nao existe
    return !Number.isNaN(data.getTime()) && data.toISOString().startsWith(texto);
}

/** Soma meses. 31/01 + 1 mes = 28/02 (ultimo dia do mes, sem pular para marco). */
export function somarMeses(texto, meses) {
    const [ano, mes, dia] = texto.split("-").map(Number);
    const ultimoDia = new Date(Date.UTC(ano, mes + meses, 0)).getUTCDate();
    return new Date(Date.UTC(ano, mes - 1 + meses, Math.min(dia, ultimoDia))).toISOString().slice(0, 10);
}

const MAX_PARCELAS = 3;

/** Quantas parcelas cabem ate o evento: uma hoje e as outras, uma por mes. O site e a API usam esta mesma conta. */
export function maxParcelas(dataEvento) {
    let quantidade = 1;
    while (quantidade < MAX_PARCELAS && somarMeses(hoje(), quantidade) <= dataEvento) quantidade++;
    return quantidade;
}

export function formatarBR(texto) {
    return texto.split("-").reverse().join("/");
}
