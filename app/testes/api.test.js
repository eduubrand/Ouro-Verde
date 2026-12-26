/* Testa a API inteira com um banco temporario em memoria. Rode com: npm test */

import assert from "node:assert/strict";
import { test } from "node:test";

process.env.BANCO_LOCAL = "memory://";

const { app } = await import("../servidor/local.js");
const { consultar } = await import("../servidor/banco.js");
const { dividirEmParcelas } = await import("../servidor/reservas.js");
const { dataValida, hoje, maxParcelas, somarMeses } = await import("../servidor/datas.js");

async function chamar(metodo, caminho, corpo, cookie) {
    const resposta = await app.request(`/api${caminho}`, {
        method: metodo,
        headers: { "Content-Type": "application/json", ...(cookie && { Cookie: cookie }) },
        body: corpo === undefined ? undefined : JSON.stringify(corpo)
    });
    const texto = await resposta.text();
    return {
        status: resposta.status,
        dados: texto ? JSON.parse(texto) : null,
        cookie: resposta.headers.get("set-cookie")?.split(";")[0]
    };
}

const entrar = async (tipo, email, senha) => (await chamar("POST", `/${tipo}/entrar`, { email, senha })).cookie;
const maria = await entrar("clientes", "larissa@email.com", "senha123");
const joao = await entrar("clientes", "JOAO@email.com", "senha123");
const admin = await entrar("admin", "admin@ouroverde.com", "123456");

const pedidoBase = { dataEvento: "2099-12-20", itens: [{ idMaterial: 1, quantidade: 1 }] };
const pedir = (mudancas, cookie = maria) => chamar("POST", "/pedidos", { ...pedidoBase, ...mudancas }, cookie);

test("datas e parcelas", () => {
    assert.deepEqual(dividirEmParcelas(10000, 3), [3334, 3333, 3333]);
    assert.equal(somarMeses("2027-01-31", 1), "2027-02-28");
    assert.equal(somarMeses("2026-12-15", 1), "2027-01-15");
    assert.equal(dataValida("2026-02-31"), false);
    assert.match(hoje(), /^\d{4}-\d{2}-\d{2}$/);
});

test("catalogo e publico e nao exige login", async () => {
    const { status, dados } = await chamar("GET", "/materiais");
    assert.equal(status, 200);
    assert.equal(dados.length, 5);
    assert.equal(typeof dados[0].preco, "number");
});

test("login recusa senha errada e troca a senha antiga por hash", async () => {
    assert.equal((await chamar("POST", "/clientes/entrar", { email: "larissa@email.com", senha: "errada" })).status, 401);
    assert.equal((await chamar("POST", "/clientes/entrar", { email: "larissa@email.com" })).status, 401);
    const [{ senha }] = await consultar("SELECT senha FROM cliente WHERE id_cliente = 1");
    assert.match(senha, /^\$2a\$/);
    // depois da troca, a mesma senha continua entrando
    assert.ok(await entrar("clientes", "larissa@email.com", "senha123"));
    // e o proprio hash nao serve como senha
    assert.equal((await chamar("POST", "/clientes/entrar", { email: "larissa@email.com", senha })).status, 401);
});

test("cookie de login: protegido, e so por HTTPS na hospedagem", async () => {
    const login = (site) => app.request(`${site}/api/clientes/entrar`, {
        method: "POST", body: JSON.stringify({ email: "larissa@email.com", senha: "senha123" })
    }).then((r) => r.headers.get("set-cookie"));
    assert.match(await login("https://exemplo.com"), /HttpOnly.*Secure|Secure.*HttpOnly/);
    assert.doesNotMatch(await login("http://localhost"), /Secure/);
});

test("rotas protegidas", async () => {
    assert.equal((await chamar("GET", "/pedidos")).status, 401);
    assert.equal((await chamar("GET", "/admin/pedidos")).status, 401);
    assert.equal((await chamar("GET", "/admin/pedidos", undefined, maria)).status, 401);
    assert.equal((await chamar("DELETE", "/materiais/1", undefined, maria)).status, 401);
    assert.equal((await chamar("POST", "/materiais", {}, undefined)).status, 401);
    // cookie de cliente renomeado para admin, ou com o id trocado, nao passa
    assert.equal((await chamar("GET", "/admin/pedidos", undefined, maria.replace("_cliente", "_admin"))).status, 401);
    assert.equal((await chamar("GET", "/pedidos", undefined, maria.replace("cliente.1.", "cliente.2."))).status, 401);
});

test("cadastro valida, recusa repetidos e nao devolve a senha", async () => {
    const novo = { nome: "Ana", cpfCnpj: "999", email: "Ana@Teste.com", senha: "segredo1", telefone: "(88) 9" };
    assert.equal((await chamar("POST", "/clientes", { ...novo, senha: "123" })).status, 400);
    const criado = await chamar("POST", "/clientes", novo);
    assert.equal(criado.status, 201);
    assert.equal(criado.dados.email, "ana@teste.com");
    assert.equal("senha" in criado.dados, false);
    assert.equal((await chamar("GET", "/sessao", undefined, criado.cookie)).dados.cliente.nome, "Ana");
    assert.match((await chamar("POST", "/clientes", { ...novo, cpfCnpj: "1" })).dados.message, /e-mail/);
    assert.match((await chamar("POST", "/clientes", { ...novo, email: "b@b.com" })).dados.message, /CPF/);
});

test("pedido calcula total e parcelas, e so o dono enxerga", async () => {
    const { status, dados } = await pedir({
        quantidadeParcelas: 3, tipoEntrega: "ENTREGA", enderecoEntrega: " Rua A, 10 ",
        itens: [{ idMaterial: 2, quantidade: 3 }, { idMaterial: 2, quantidade: 4 }], idServico: 2
    });
    assert.equal(status, 201);
    assert.equal(dados.valorTotal, 105); // 7 x 15 (espaco enviado pelo navegador e ignorado)
    assert.equal(dados.enderecoEntrega, "Rua A, 10");
    assert.equal(dados.servico.precoBase, 0);
    assert.equal(dados.itens[0].quantidade, 7);
    assert.deepEqual(dados.parcelas.map((p) => p.valor), [35, 35, 35]);
    assert.equal(dados.parcelas[0].vencimento, hoje());
    assert.equal(dados.status, "PENDENTE");
    assert.equal((await chamar("GET", `/pedidos/${dados.idReserva}`, undefined, maria)).status, 200);
    assert.equal((await chamar("GET", `/pedidos/${dados.idReserva}`, undefined, joao)).status, 404);
    assert.equal((await chamar("GET", "/pedidos", undefined, joao)).dados.length, 0);
});

test("pedido invalido e recusado", async () => {
    assert.equal((await pedir({ dataEvento: "2020-01-01" })).status, 400);
    assert.equal((await pedir({ dataEvento: "2099-02-31" })).status, 400);
    assert.equal((await pedir({ quantidadeParcelas: 4 })).status, 400);
    assert.equal((await pedir({ itens: [] })).status, 400);
    assert.equal((await pedir({ itens: [{ idMaterial: 1, quantidade: -1 }] })).status, 400);
    assert.equal((await pedir({ itens: [{ idMaterial: 999, quantidade: 1 }] })).status, 404);
    assert.equal((await pedir({ tipoEntrega: "DRONE" })).status, 400);
    assert.equal((await pedir({ idServico: 2, itens: [] })).status, 400); // espaco sozinho nao e mais alugado
});

test("estoque e contado por data e volta quando cancela", async () => {
    const dataEvento = "2099-05-10";
    const sofas = (quantidade) => [{ idMaterial: 1, quantidade }];
    const livre = async () => (await chamar("GET", `/materiais/disponibilidade?data=${dataEvento}`))
        .dados.find((d) => d.idMaterial === 1).disponivel;

    const primeiro = await pedir({ dataEvento, itens: sofas(8) });
    assert.equal(await livre(), 2);
    const recusado = await pedir({ dataEvento, itens: sofas(3) }, joao);
    assert.equal(recusado.status, 422);
    assert.match(recusado.dados.message, /10\/05\/2099: pedido 3, disponível 2/);
    assert.equal((await pedir({ dataEvento: "2099-05-12", itens: sofas(10) }, joao)).status, 201);

    await chamar("PATCH", `/admin/pedidos/${primeiro.dados.idReserva}/status`, { status: "CANCELADO" }, admin);
    assert.equal(await livre(), 10);
});

test("pedidos ao mesmo tempo nao passam do estoque", async () => {
    const respostas = await Promise.all(Array.from({ length: 5 }, () =>
        pedir({ dataEvento: "2099-07-07", itens: [{ idMaterial: 1, quantidade: 4 }] })));
    assert.equal(respostas.filter((r) => r.status === 201).length, 2);
    assert.equal(respostas.filter((r) => r.status === 422).length, 3);
});

test("pagamento confirma o pedido e status final trava", async () => {
    const { idReserva } = (await pedir({ dataEvento: "2099-08-08", quantidadeParcelas: 2 })).dados;
    const pagar = (n) => chamar("POST", `/admin/pedidos/${idReserva}/parcelas/${n}/pagar`, undefined, admin);
    const mudar = (status) => chamar("PATCH", `/admin/pedidos/${idReserva}/status`, { status }, admin);

    const pago = await pagar(1);
    assert.equal(pago.dados.status, "CONFIRMADO");
    assert.equal(pago.dados.parcelas[0].pagoEm, hoje());
    assert.equal((await pagar(1)).status, 400);
    assert.equal((await pagar(9)).status, 404);
    assert.equal((await mudar("QUALQUER")).status, 400);
    assert.equal((await mudar("CANCELADO")).dados.status, "CANCELADO");
    assert.equal((await mudar("PENDENTE")).status, 400);
    assert.equal((await pagar(2)).status, 400);
});

test("item fica fora um dia antes e um dia depois do evento", async () => {
    const reservar = async (dataEvento, quantidade) =>
        (await pedir({ dataEvento, itens: [{ idMaterial: 1, quantidade }] })).status;
    const livre = async (data) => (await chamar("GET", `/materiais/disponibilidade?data=${data}`))
        .dados.find((d) => d.idMaterial === 1).disponivel;

    assert.equal(await reservar("2098-03-10", 10), 201);
    assert.equal(await livre("2098-03-08"), 10);
    assert.equal(await livre("2098-03-09"), 0);
    assert.equal(await livre("2098-03-11"), 0);
    assert.equal(await reservar("2098-03-11", 1), 422);
    assert.equal(await reservar("2098-03-12", 10), 201);

    // 6 pecas no dia 1 e as mesmas 6 no dia 3: para o dia 2 sobram 4, nao "10 - 12"
    assert.equal(await reservar("2098-04-01", 6), 201);
    assert.equal(await reservar("2098-04-03", 6), 201);
    assert.equal(await livre("2098-04-02"), 4);
    assert.equal(await reservar("2098-04-02", 4), 201);
    assert.equal(await livre("2098-04-01"), 0);
});

test("pedido no Pix sem pagamento e cancelado depois de 2 dias e devolve o estoque", async () => {
    const criar = async (dataEvento, mudancas) =>
        (await pedir({ dataEvento, itens: [{ idMaterial: 1, quantidade: 10 }], ...mudancas })).dados;
    const envelhecer = (id, dias) =>
        consultar(`UPDATE reserva SET data_solicitacao = $2::date - ${dias} WHERE id_reserva = $1`, [id, hoje()]);
    const status = async (id) => (await chamar("GET", `/pedidos/${id}`, undefined, maria)).dados.status;

    const pix = await criar("2098-05-10");
    assert.match(pix.pagarAte, /^\d{4}-\d{2}-\d{2}$/);
    await envelhecer(pix.idReserva, 2);
    assert.equal(await status(pix.idReserva), "PENDENTE"); // ultimo dia do prazo
    await envelhecer(pix.idReserva, 3);
    assert.equal((await pedir({ dataEvento: "2098-05-10", itens: [{ idMaterial: 1, quantidade: 10 }] }, joao)).status, 201);
    assert.equal(await status(pix.idReserva), "CANCELADO");
    assert.equal((await chamar("POST", `/admin/pedidos/${pix.idReserva}/parcelas/1/pagar`, undefined, admin)).status, 400);

    const pago = await criar("2098-06-10");
    await chamar("POST", `/admin/pedidos/${pago.idReserva}/parcelas/1/pagar`, undefined, admin);
    await envelhecer(pago.idReserva, 30);
    assert.equal(await status(pago.idReserva), "CONFIRMADO");

    const presencial = await criar("2098-07-10", { formaPagamento: "PRESENCIAL" });
    assert.equal(presencial.pagarAte, null);
    await envelhecer(presencial.idReserva, 30);
    assert.equal(await status(presencial.idReserva), "PENDENTE");
});

test("ultima parcela nunca vence depois do evento", async () => {
    const emMeses = (n) => somarMeses(hoje(), n);
    assert.deepEqual([hoje(), emMeses(1), emMeses(2), emMeses(9)].map(maxParcelas), [1, 2, 3, 3]);
    const parcelar = async (dataEvento, quantidadeParcelas) =>
        (await pedir({ dataEvento, quantidadeParcelas, itens: [{ idMaterial: 5, quantidade: 1 }] })).status;
    assert.equal(await parcelar(hoje(), 2), 400);
    assert.equal(await parcelar(hoje(), 1), 201);
    assert.equal(await parcelar(emMeses(1), 3), 400);
    assert.equal(await parcelar(emMeses(1), 2), 201);
});

test("preco que mudou no meio do caminho e entrega sem endereco sao recusados", async () => {
    const itens = [{ idMaterial: 5, quantidade: 2 }]; // 2 x 60
    assert.equal((await pedir({ itens, valorTotal: 100 })).status, 409);
    assert.equal((await pedir({ itens, valorTotal: 120 })).status, 201);
    assert.equal((await pedir({ itens, tipoEntrega: "ENTREGA" })).status, 400);
    assert.equal((await pedir({ itens, tipoEntrega: "ENTREGA", enderecoEntrega: "  " })).status, 400);
});

test("admin: avisa estoque menor que o reservado e nao conclui antes do evento", async () => {
    const mesa = (await chamar("GET", "/materiais")).dados.find((m) => m.id === 3);
    const { dados } = await pedir({ dataEvento: "2098-08-10", itens: [{ idMaterial: 3, quantidade: 8 }] });
    await pedir({ dataEvento: "2098-08-11", itens: [{ idMaterial: 3, quantidade: 5 }] });
    const salvar = (extra) => chamar("PUT", "/materiais/3", { ...mesa, ...extra }, admin);
    const aviso = await salvar({ estoque: 12 });
    assert.equal(aviso.status, 409);
    assert.match(aviso.dados.message, /13 unidades/); // 8 + 5, dias vizinhos
    assert.equal((await salvar({ estoque: 13 })).status, 200);
    assert.equal((await salvar({ estoque: 12, confirmarEstoque: true })).status, 200);

    const concluir = () => chamar("PATCH", `/admin/pedidos/${dados.idReserva}/status`, { status: "CONCLUIDO" }, admin);
    assert.equal((await concluir()).status, 400);
    await consultar("UPDATE reserva SET data_evento = $2 WHERE id_reserva = $1", [dados.idReserva, hoje()]);
    assert.equal((await concluir()).status, 200);
});

test("login aceita e-mail que foi salvo no banco com espaco sobrando", async () => {
    await consultar("UPDATE administrador SET email = ' Admin@ouroverde.com '");
    assert.ok(await entrar("admin", "admin@ouroverde.com", "123456"));
});

test("admin gerencia produtos e categorias", async () => {
    const produto = { nome: "Toalha", preco: 12.5, estoque: 40, idCategoria: 2, imagem: "" };
    assert.equal((await chamar("POST", "/materiais", { ...produto, preco: -1 }, admin)).status, 400);
    assert.equal((await chamar("POST", "/materiais", { ...produto, idCategoria: 99 }, admin)).status, 400);
    assert.equal((await chamar("POST", "/materiais", { ...produto, imagem: "h".repeat(300) }, admin)).status, 400);
    const { dados } = await chamar("POST", "/materiais", produto, admin);
    assert.equal((await chamar("PUT", `/materiais/${dados.id}`, { ...produto, estoque: 5 }, admin)).status, 200);
    assert.equal((await chamar("GET", "/materiais")).dados.find((m) => m.id === dados.id).estoque, 5);
    assert.equal((await chamar("DELETE", `/materiais/${dados.id}`, undefined, admin)).status, 204);
    assert.equal((await chamar("DELETE", "/materiais/1", undefined, admin)).status, 400); // ja usado em pedidos

    const nova = (await chamar("POST", "/categorias", { nome: " Louças " }, admin)).dados;
    assert.equal(nova.nome, "Louças");
    assert.equal((await chamar("PUT", `/categorias/${nova.id}`, { nome: "Taças" }, admin)).dados.nome, "Taças");
    assert.equal((await chamar("DELETE", `/categorias/${nova.id}`, undefined, admin)).status, 204);
    assert.equal((await chamar("DELETE", "/categorias/1", undefined, admin)).status, 400);
});

test("respostas de erro sao sempre { message }", async () => {
    const ruim = await app.request("/api/clientes/entrar", { method: "POST", body: "{nao-json" });
    assert.equal(ruim.status, 400);
    assert.ok((await ruim.json()).message);
    assert.equal((await chamar("GET", "/nao-existe")).status, 404);
    assert.equal((await chamar("PUT", "/materiais/abc", { nome: "a", preco: 1, estoque: 1, idCategoria: 1 }, admin)).status, 404);
});
