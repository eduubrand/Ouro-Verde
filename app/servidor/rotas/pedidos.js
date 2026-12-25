/* Pedidos (reservas). O cliente so enxerga os dele; o admin enxerga todos. */

import { Hono } from "hono";
import { lerId, naoEncontrado } from "../erros.js";
import * as reservas from "../reservas.js";
import { exigir } from "../seguranca.js";

export const pedidos = new Hono();

/* ---------------- CLIENTE ---------------- */

pedidos.get("/pedidos", exigir("cliente"), async (c) => c.json(await reservas.listarDoCliente(c.get("idLogado"))));

pedidos.get("/pedidos/:id", exigir("cliente"), async (c) => {
    const reserva = await reservas.buscar(lerId(c.req.param("id")));
    // Pedido de outra pessoa: responde como se nao existisse.
    if (reserva.cliente.idCliente !== c.get("idLogado")) throw naoEncontrado("Pedido não encontrado.");
    return c.json(reserva);
});

// O dono do pedido vem da sessao, nunca do que o navegador enviou.
pedidos.post("/pedidos", exigir("cliente"), async (c) =>
    c.json(await reservas.criar(c.get("idLogado"), await c.req.json()), 201));

/* ---------------- ADMIN ---------------- */

pedidos.get("/admin/pedidos", exigir("admin"), async (c) => c.json(await reservas.listarTodas()));

pedidos.patch("/admin/pedidos/:id/status", exigir("admin"), async (c) =>
    c.json(await reservas.mudarStatus(lerId(c.req.param("id")), (await c.req.json()).status)));

pedidos.post("/admin/pedidos/:id/parcelas/:numero/pagar", exigir("admin"), async (c) =>
    c.json(await reservas.pagarParcela(lerId(c.req.param("id")), lerId(c.req.param("numero")))));
