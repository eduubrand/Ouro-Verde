/* Quem esta logado. Qualquer tela pergunta com: const { cliente } = useSessao(); */

import { createContext, useContext, useEffect, useState } from "react";
import { chamarApi } from "../api.js";

const SessaoContexto = createContext(null);
const NINGUEM = { cliente: null, admin: null };

export function SessaoProvider({ children }) {
    const [sessao, setSessao] = useState(null); // null = ainda perguntando para o servidor

    useEffect(() => {
        const atualizar = () => chamarApi("/sessao").then(setSessao, () => setSessao(NINGUEM));
        atualizar();
        window.addEventListener("sessao-expirada", atualizar);
        return () => window.removeEventListener("sessao-expirada", atualizar);
    }, []);

    /** Depois do login: guardarConta("cliente", dados) */
    const guardarConta = (tipo, conta) => setSessao((atual) => ({ ...atual, [tipo]: conta }));

    /** Apaga a sessao no servidor e abre a pagina de destino do zero. */
    async function sair(tipo, destino) {
        await chamarApi(tipo === "admin" ? "/admin/sair" : "/clientes/sair", "POST");
        window.location.assign(destino);
    }

    const valor = { ...(sessao ?? NINGUEM), carregando: sessao === null, guardarConta, sair };
    return <SessaoContexto value={valor}>{children}</SessaoContexto>;
}

export const useSessao = () => useContext(SessaoContexto);
