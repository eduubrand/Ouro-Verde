/* Funcoes pequenas usadas em varias telas. */

import { useEffect } from "react";

export function moeda(valor) {
    return Number(valor ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** "2026-12-25" -> "25/12/2026" */
export function dataBR(data) {
    return data ? data.split("-").reverse().join("/") : "-";
}

/** Data de hoje no formato "2026-12-25". */
export function hoje() {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
}

export const NOMES_STATUS = {
    PENDENTE: "Pendente",
    CONFIRMADO: "Confirmado",
    EM_ANDAMENTO: "Em andamento",
    CONCLUIDO: "Concluído",
    CANCELADO: "Cancelado"
};

export const nomeEntrega = (tipo) => (tipo === "ENTREGA" ? "Entrega" : "Retirada");
export const nomePagamento = (forma) => (forma === "PRESENCIAL" ? "Presencial" : "Pix");

/** Texto da aba do navegador. */
export function useTitulo(titulo) {
    useEffect(() => { document.title = `${titulo} · Ouro Verde`; }, [titulo]);
}
