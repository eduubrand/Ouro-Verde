/* Contas feitas em cima da lista de pedidos. */

import { hoje } from "../formatos.js";

/** Soma dos pedidos nao cancelados com evento neste mes. */
export function receitaDoMes(pedidos) {
    const mesAtual = hoje().slice(0, 7); // "2026-12"
    return pedidos
        .filter((r) => r.status !== "CANCELADO" && r.dataEvento.startsWith(mesAtual))
        .reduce((soma, r) => soma + r.valorTotal, 0);
}

export const contarStatus = (pedidos, status) => pedidos.filter((r) => r.status === status).length;

export function totalPago(pedido) {
    return pedido.parcelas.filter((p) => p.status === "PAGO").reduce((soma, p) => soma + p.valor, 0);
}
