/** Erro com uma mensagem que pode ser mostrada para o usuario. */
export class ErroApi extends Error {
    constructor(status, mensagem) {
        super(mensagem);
        this.status = status;
    }
}

export const naoEncontrado = (mensagem) => new ErroApi(404, mensagem);
export const regraQuebrada = (mensagem) => new ErroApi(400, mensagem);

// Codigos de erro do PostgreSQL que tem uma explicacao simples
const ERROS_DO_BANCO = {
    23503: [409, "Este registro está em uso e não pode ser alterado."],
    23505: [409, "Já existe um registro com estes dados."],
    22001: [400, "Um dos campos passou do tamanho permitido."],
    22003: [400, "Um dos números é grande demais."]
};

/** Transforma qualquer erro em { message: "..." }, que as telas sabem mostrar. */
export function responderErro(erro, c) {
    if (erro instanceof ErroApi) return c.json({ message: erro.message }, erro.status);
    if (erro instanceof SyntaxError) return c.json({ message: "Dados enviados em formato inválido." }, 400);

    const conhecido = ERROS_DO_BANCO[erro.code];
    if (conhecido) return c.json({ message: conhecido[1] }, conhecido[0]);

    console.error(erro);
    return c.json({ message: "Algo deu errado no servidor. Tente de novo em instantes." }, 500);
}

/* ---------------- VALIDACAO ---------------- */

export function textoObrigatorio(valor, mensagem) {
    if (typeof valor !== "string" || !valor.trim()) throw regraQuebrada(mensagem);
    return valor.trim();
}

export function textoOpcional(valor) {
    return typeof valor === "string" && valor.trim() ? valor.trim() : null;
}

/** Id que vem na URL (ex.: /materiais/5). */
export function lerId(valor) {
    const id = Number(valor);
    if (!Number.isInteger(id) || id <= 0 || id > 2147483647) throw naoEncontrado("Registro não encontrado.");
    return id;
}
