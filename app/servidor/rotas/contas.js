/* Login, cadastro e sessao de clientes e do admin. */

import { Hono } from "hono";
import { consultar, transacao } from "../banco.js";
import { ErroApi, regraQuebrada, textoObrigatorio, textoOpcional } from "../erros.js";
import { encerrarSessao, idLogado, iniciarSessao } from "../seguranca.js";

export const contas = new Hono();

/* O banco guarda so o "hash" da senha: da para conferir, mas nao para descobrir qual e.
   Quem calcula e o proprio PostgreSQL (extensao pgcrypto, funcao crypt). */
const HASH = (valor) => `crypt(${valor}, gen_salt('bf', 10))`;

const CAMPOS_CLIENTE = `id_cliente AS id, nome, email, rua, numero, bairro, cidade, cep`;

const TABELAS = {
    cliente: { tabela: "cliente", id: "id_cliente" },
    admin: { tabela: "administrador", id: "id_admin" }
};

async function entrar(c, tipo) {
    const { email, senha } = await c.req.json();
    const { tabela, id } = TABELAS[tipo];
    if (typeof senha !== "string") throw new ErroApi(401, "E-mail ou senha incorretos.");

    // Contas do sistema antigo tem a senha em texto puro: aceita e troca pelo hash em seguida.
    const [conta] = await consultar(`
        SELECT ${id} AS id, senha LIKE '$2a$%' AS "temHash",
               CASE WHEN senha LIKE '$2a$%' THEN crypt($2, senha) = senha ELSE senha = $2 END AS confere
          FROM ${tabela} WHERE lower(trim(email)) = lower($1)`, [String(email ?? "").trim(), senha]);

    if (!conta?.confere) throw new ErroApi(401, "E-mail ou senha incorretos.");
    if (!conta.temHash) {
        await consultar(`UPDATE ${tabela} SET senha = ${HASH("$2")} WHERE ${id} = $1`, [conta.id, senha]);
    }
    await iniciarSessao(c, tipo, conta.id);
    return conta.id;
}

async function dadosDoCliente(id) {
    const [cliente] = await consultar(`SELECT ${CAMPOS_CLIENTE} FROM cliente WHERE id_cliente = $1`, [id]);
    return cliente ?? null;
}

async function dadosDoAdmin(id) {
    const [admin] = await consultar("SELECT id_admin AS id, nome, email FROM administrador WHERE id_admin = $1", [id]);
    return admin ?? null;
}

/** As telas chamam isto ao abrir, para saber quem esta logado. */
contas.get("/sessao", async (c) => {
    const [idCliente, idAdmin] = [await idLogado(c, "cliente"), await idLogado(c, "admin")];
    return c.json({
        cliente: idCliente ? await dadosDoCliente(idCliente) : null,
        admin: idAdmin ? await dadosDoAdmin(idAdmin) : null
    });
});

contas.post("/clientes/entrar", async (c) => c.json(await dadosDoCliente(await entrar(c, "cliente"))));
contas.post("/admin/entrar", async (c) => c.json(await dadosDoAdmin(await entrar(c, "admin"))));

contas.post("/clientes/sair", (c) => { encerrarSessao(c, "cliente"); return c.body(null, 204); });
contas.post("/admin/sair", (c) => { encerrarSessao(c, "admin"); return c.body(null, 204); });

contas.post("/clientes", async (c) => {
    const dados = await c.req.json();
    const nome = textoObrigatorio(dados.nome, "Informe o nome.");
    const cpfCnpj = textoObrigatorio(dados.cpfCnpj, "Informe o CPF ou CNPJ.");
    const email = textoObrigatorio(dados.email, "Informe o e-mail.").toLowerCase();
    if (!email.includes("@")) throw regraQuebrada("E-mail inválido.");
    if (typeof dados.senha !== "string" || dados.senha.length < 6) {
        throw regraQuebrada("A senha deve ter pelo menos 6 caracteres.");
    }

    const id = await transacao(async (sql) => {
        const [repetido] = await sql(
            "SELECT lower(email) = $1 AS email FROM cliente WHERE lower(email) = $1 OR cpf_cnpj = $2 LIMIT 1", [email, cpfCnpj]);
        if (repetido) {
            throw regraQuebrada(`Já existe uma conta com este ${repetido.email ? "e-mail" : "CPF/CNPJ"}.`);
        }
        const [novo] = await sql(`
            INSERT INTO cliente (nome, cpf_cnpj, email, senha, rua, numero, bairro, cidade, cep)
            VALUES ($1, $2, $3, ${HASH("$4")}, $5, $6, $7, $8, $9) RETURNING id_cliente AS id`,
            [nome, cpfCnpj, email, dados.senha, ...["rua", "numero", "bairro", "cidade", "cep"].map((k) => textoOpcional(dados[k]))]);

        const telefone = textoOpcional(dados.telefone);
        if (telefone) await sql("INSERT INTO telefone_cliente (id_cliente, numero) VALUES ($1, $2)", [novo.id, telefone]);
        return novo.id;
    });

    await iniciarSessao(c, "cliente", id);
    return c.json(await dadosDoCliente(id), 201);
});
