/* Cuida do que todo formulario precisa: "enviando" e mensagem de erro.
   Uso: const { enviar, enviando, erro } = useEnvio();
        <form onSubmit={(e) => enviar(e, async (dados) => { ... })}> */

import { useState } from "react";

export function useEnvio() {
    const [enviando, setEnviando] = useState(false);
    const [erro, setErro] = useState("");

    async function enviar(evento, tarefa) {
        evento.preventDefault(); // sem isso o navegador recarregaria a pagina
        const formulario = evento.currentTarget;
        const dados = Object.fromEntries(new FormData(formulario)); // { email: "...", senha: "..." }
        setErro("");
        setEnviando(true);
        try {
            await tarefa(dados, formulario);
        } catch (e) {
            setErro(e.message);
        }
        setEnviando(false);
    }

    return { enviar, enviando, erro };
}
