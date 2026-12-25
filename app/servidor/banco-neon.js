/* Banco de verdade, no Neon. Precisa da variavel DATABASE_URL. */

import { Client, neon } from "@neondatabase/serverless";
import { usarBanco } from "./banco.js";

function endereco() {
    if (!process.env.DATABASE_URL) throw new Error("Falta a variavel DATABASE_URL.");
    return process.env.DATABASE_URL;
}

usarBanco({
    // Um SQL so: vai por HTTP, que e o jeito mais rapido.
    consultar: (sql, valores) => neon(endereco()).query(sql, valores),

    // Varios SQLs juntos: precisa de uma conexao aberta do comeco ao fim.
    // Na Cloudflare ela nao pode passar de um acesso para outro; por isso abre e fecha aqui.
    async transacao(tarefa) {
        const cliente = new Client(endereco());
        // Conexao que cai depois de pronta: registra no log em vez de derrubar o servidor.
        cliente.on("error", (erro) => console.error("Conexao com o banco caiu:", erro.message));
        try {
            await cliente.connect();
            await cliente.query("BEGIN");
            const resultado = await tarefa(async (sql, valores) => (await cliente.query(sql, valores)).rows);
            await cliente.query("COMMIT");
            return resultado;
        } catch (erro) {
            await cliente.query("ROLLBACK").catch(() => {});
            throw erro;
        } finally {
            // Sem "await": ja esta tudo salvo, o cliente nao precisa esperar a conexao fechar.
            cliente.end().catch(() => {});
        }
    }
});
