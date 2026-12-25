/* Junta todas as rotas da API. Todas comecam com /api. */

import { Hono } from "hono";
import { responderErro } from "./erros.js";
import { catalogo } from "./rotas/catalogo.js";
import { contas } from "./rotas/contas.js";
import { pedidos } from "./rotas/pedidos.js";

export const app = new Hono();

app.use("/api/*", async (c, proximo) => {
    await proximo();
    c.header("Cache-Control", "no-store"); // dados sempre atuais, nada de versao antiga guardada
});

app.route("/api", contas);
app.route("/api", catalogo);
app.route("/api", pedidos);

app.all("/api/*", (c) => c.json({ message: "Endereço não encontrado na API." }, 404));
app.onError(responderErro);
