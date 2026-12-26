/* Banco usado no computador e nos testes: PGlite, um PostgreSQL que roda dentro do Node.
   Os dados ficam na pasta dados-locais. Nao tem nenhuma ligacao com o Neon. */

import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { usarBanco } from "./banco.js";

process.env.SESSAO_SEGREDO ??= "segredo-usado-somente-no-computador-local";

async function abrir() {
    const db = await PGlite.create(process.env.BANCO_LOCAL ?? "./dados-locais", { extensions: { pgcrypto } });

    const { rows } = await db.query("SELECT to_regclass('public.reserva') AS tabela");
    if (!rows[0].tabela) {
        await db.exec(await readFile(new URL("../banco/criar-banco.sql", import.meta.url), "utf8"));
    }
    await db.exec(await readFile(new URL("../banco/atualizar-banco.sql", import.meta.url), "utf8"));
    return {
        consultar: async (sql, valores) => (await db.query(sql, valores)).rows,
        transacao: (tarefa) =>
            db.transaction((tx) => tarefa(async (sql, valores) => (await tx.query(sql, valores)).rows))
    };
}

usarBanco(abrir());
