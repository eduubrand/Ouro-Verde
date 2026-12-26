/* Conversa com a API. Site e API ficam no mesmo endereco, por isso basta "/api". */

import { useCallback, useEffect, useState } from "react";

/** chamarApi("/materiais")  ou  chamarApi("/pedidos", "POST", { ...dados }) */
export async function chamarApi(caminho, metodo = "GET", dados) {
    let resposta;
    try {
        resposta = await fetch(`/api${caminho}`, {
            method: metodo,
            headers: dados && { "Content-Type": "application/json" },
            body: dados && JSON.stringify(dados)
        });
    } catch {
        throw new Error("Não foi possível conectar ao servidor. Verifique sua internet.");
    }

    const corpo = await resposta.json().catch(() => null);
    if (!resposta.ok) {
        // Sessao vencida no meio do uso: avisa o contexto Sessao, que manda para o login.
        if (resposta.status === 401 && !caminho.endsWith("/entrar")) {
            window.dispatchEvent(new Event("sessao-expirada"));
        }
        const erro = new Error(corpo?.message ?? `Erro ${resposta.status} no servidor.`);
        erro.status = resposta.status; // 409 = algo mudou ou precisa de confirmacao
        throw erro;
    }
    return corpo;
}

const VAZIO = { dados: null, erro: null };

/**
 * Busca dados quando a tela abre (ou quando o caminho muda).
 * Uso: const { dados, erro, recarregar } = useDados("/materiais");
 * Enquanto carrega, dados e null. Com caminho null, nao busca nada.
 */
export function useDados(caminho) {
    const [resultado, setResultado] = useState(VAZIO);
    const [versao, setVersao] = useState(0);

    useEffect(() => {
        if (!caminho) return;
        let aindaVale = true; // vira false se a tela fechar ou o caminho mudar antes da resposta
        chamarApi(caminho).then(
            (dados) => aindaVale && setResultado({ caminho, dados, erro: null }),
            (erro) => aindaVale && setResultado({ caminho, dados: null, erro: erro.message })
        );
        return () => { aindaVale = false; };
    }, [caminho, versao]);

    const recarregar = useCallback(() => setVersao((v) => v + 1), []);
    const { dados, erro } = resultado.caminho === caminho ? resultado : VAZIO;
    return { dados, erro, recarregar };
}
