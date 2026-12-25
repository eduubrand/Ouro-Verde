/* Ponto unico de acesso ao banco. Quem liga o servidor escolhe qual banco usar:
   - no computador: banco-local.js (um PostgreSQL dentro do Node, sem Docker)
   - na internet:   banco-neon.js */

let conexao;

export function usarBanco(novaConexao) {
    conexao = novaConexao;
}

/** Executa um SQL e devolve as linhas. Use $1, $2... para os valores (evita SQL injection). */
export async function consultar(sql, valores = []) {
    return (await conexao).consultar(sql, valores);
}

/** Executa varios SQLs como uma coisa so: ou todos valem, ou nenhum vale. */
export async function transacao(tarefa) {
    return (await conexao).transacao(tarefa);
}
