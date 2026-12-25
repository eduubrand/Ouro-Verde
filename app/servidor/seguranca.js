/* Sessao: quem esta logado. (As senhas sao conferidas em rotas/contas.js.) */

import { deleteCookie, getSignedCookie, setSignedCookie } from "hono/cookie";
import { ErroApi } from "./erros.js";

const DURACAO_SESSAO = 60 * 60 * 24 * 7; // 7 dias, em segundos

/* ---------------- SESSAO ----------------
   Fica em um cookie assinado: o navegador envia sozinho, o JavaScript da pagina
   nao consegue ler e, se alguem alterar o conteudo, a assinatura deixa de bater. */

function segredo() {
    if (!process.env.SESSAO_SEGREDO) throw new Error("Falta a variavel SESSAO_SEGREDO.");
    return process.env.SESSAO_SEGREDO;
}

const nomeCookie = (tipo) => `ouroverde_${tipo}`; // tipo: "cliente" ou "admin"

export async function iniciarSessao(c, tipo, id) {
    const expira = Math.floor(Date.now() / 1000) + DURACAO_SESSAO;
    await setSignedCookie(c, nomeCookie(tipo), `${tipo}.${id}.${expira}`, segredo(), {
        path: "/",
        httpOnly: true,
        sameSite: "Lax",
        secure: new URL(c.req.url).protocol === "https:",
        maxAge: DURACAO_SESSAO
    });
}

export function encerrarSessao(c, tipo) {
    deleteCookie(c, nomeCookie(tipo), { path: "/" });
}

/** Devolve o id de quem esta logado, ou null. */
export async function idLogado(c, tipo) {
    const valor = await getSignedCookie(c, segredo(), nomeCookie(tipo));
    if (!valor) return null;
    const [tipoGravado, id, expira] = valor.split(".");
    if (tipoGravado !== tipo || Number(expira) < Date.now() / 1000) return null;
    return Number(id);
}

/** Colocado antes de uma rota, so deixa passar quem esta logado. */
export function exigir(tipo) {
    return async (c, proximo) => {
        const id = await idLogado(c, tipo);
        if (!id) throw new ErroApi(401, "Entre na sua conta para continuar.");
        c.set("idLogado", id);
        await proximo();
    };
}
