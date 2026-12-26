/* Produtos (materiais) e categorias.
   Qualquer pessoa pode ver; so o admin pode mudar. */

import { Hono } from "hono";
import { consultar } from "../banco.js";
import { ErroApi, lerId, naoEncontrado, regraQuebrada, textoObrigatorio, textoOpcional } from "../erros.js";
import { disponibilidade, maiorReserva } from "../reservas.js";
import { exigir } from "../seguranca.js";

export const catalogo = new Hono();

/* ---------------- LEITURA (publica) ---------------- */

catalogo.get("/materiais", async (c) => c.json(await consultar(`
    SELECT m.id_material AS id, m.nome, m.preco_unitario::float8 AS preco, m.quantidade_estoque AS estoque,
           m.url_imagem AS imagem, m.id_categoria AS "idCategoria", k.nome AS categoria
      FROM material m JOIN categoria_material k USING (id_categoria)
     ORDER BY m.nome`)));

catalogo.get("/materiais/disponibilidade", async (c) => c.json(await disponibilidade(c.req.query("data"))));

catalogo.get("/categorias", async (c) =>
    c.json(await consultar("SELECT id_categoria AS id, nome FROM categoria_material ORDER BY id_categoria")));

/* ---------------- PRODUTOS (admin) ---------------- */

async function validarProduto(c) {
    const { nome, preco, estoque, idCategoria, imagem } = await c.req.json();
    const nomeLimpo = textoObrigatorio(nome, "Informe o nome do produto.");
    if (typeof preco !== "number" || !(preco >= 0)) throw regraQuebrada("Informe um preço válido (maior ou igual a zero).");
    if (!Number.isInteger(estoque) || estoque < 0) throw regraQuebrada("Informe um estoque válido (maior ou igual a zero).");
    if (!Number.isInteger(idCategoria)) throw regraQuebrada("Escolha uma categoria.");
    const [categoria] = await consultar("SELECT 1 FROM categoria_material WHERE id_categoria = $1", [idCategoria]);
    if (!categoria) throw regraQuebrada("Esta categoria não existe mais.");
    return [nomeLimpo, preco, estoque, idCategoria, textoOpcional(imagem)];
}

catalogo.post("/materiais", exigir("admin"), async (c) => {
    const [novo] = await consultar(`
        INSERT INTO material (nome, preco_unitario, quantidade_estoque, id_categoria, url_imagem)
        VALUES ($1, $2, $3, $4, $5) RETURNING id_material AS id`, await validarProduto(c));
    return c.json(novo, 201);
});

catalogo.put("/materiais/:id", exigir("admin"), async (c) => {
    const valores = await validarProduto(c);
    const id = lerId(c.req.param("id"));
    const { estoque, confirmarEstoque } = await c.req.json();
    const reservado = await maiorReserva(id);
    if (estoque < reservado && !confirmarEstoque) {
        throw new ErroApi(409, `Já existem ${reservado} unidades reservadas para eventos, e o estoque ficaria em ${estoque}.`);
    }
    const [produto] = await consultar(`
        UPDATE material SET nome = $1, preco_unitario = $2, quantidade_estoque = $3, id_categoria = $4, url_imagem = $5
         WHERE id_material = $6 RETURNING id_material AS id`, [...valores, id]);
    if (!produto) throw naoEncontrado("Produto não encontrado.");
    return c.json(produto);
});

catalogo.delete("/materiais/:id", exigir("admin"), async (c) => {
    const id = lerId(c.req.param("id"));
    const [usado] = await consultar("SELECT 1 FROM reserva_material WHERE id_material = $1 LIMIT 1", [id]);
    if (usado) {
        throw regraQuebrada("Este produto já aparece em pedidos e não pode ser excluído. "
            + "Para tirá-lo do catálogo, edite e coloque o estoque em 0.");
    }
    await consultar("DELETE FROM material WHERE id_material = $1", [id]);
    return c.body(null, 204);
});

/* ---------------- CATEGORIAS (admin) ---------------- */

const lerNomeCategoria = async (c) => textoObrigatorio((await c.req.json()).nome, "Informe o nome da categoria.");

catalogo.post("/categorias", exigir("admin"), async (c) => {
    const [nova] = await consultar(
        "INSERT INTO categoria_material (nome) VALUES ($1) RETURNING id_categoria AS id, nome", [await lerNomeCategoria(c)]);
    return c.json(nova, 201);
});

catalogo.put("/categorias/:id", exigir("admin"), async (c) => {
    const [categoria] = await consultar(
        "UPDATE categoria_material SET nome = $1 WHERE id_categoria = $2 RETURNING id_categoria AS id, nome",
        [await lerNomeCategoria(c), lerId(c.req.param("id"))]);
    if (!categoria) throw naoEncontrado("Categoria não encontrada.");
    return c.json(categoria);
});

catalogo.delete("/categorias/:id", exigir("admin"), async (c) => {
    const id = lerId(c.req.param("id"));
    const [usada] = await consultar("SELECT 1 FROM material WHERE id_categoria = $1 LIMIT 1", [id]);
    if (usada) throw regraQuebrada("Existem produtos nesta categoria. Mova-os para outra categoria antes de excluir.");
    await consultar("DELETE FROM categoria_material WHERE id_categoria = $1", [id]);
    return c.body(null, 204);
});
