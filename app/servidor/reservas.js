/* Regras de negocio das reservas (antes: ReservaService.java). */

import { consultar, transacao } from "./banco.js";
import { dataValida, formatarBR, hoje, somarMeses } from "./datas.js";
import { ErroApi, naoEncontrado, regraQuebrada } from "./erros.js";

const STATUS = ["PENDENTE", "CONFIRMADO", "EM_ANDAMENTO", "CONCLUIDO", "CANCELADO"];
const STATUS_FINAIS = ["CONCLUIDO", "CANCELADO"];
const MAX_PARCELAS = 3;

/* ---------------- CONSULTAS ---------------- */

// Traz a reserva ja com cliente, servico, itens e parcelas dentro.
const SQL_RESERVA = `
    SELECT r.id_reserva AS "idReserva",
           to_char(r.data_solicitacao, 'YYYY-MM-DD') AS "dataSolicitacao",
           to_char(r.data_evento, 'YYYY-MM-DD') AS "dataEvento",
           r.status, r.tipo_entrega AS "tipoEntrega", r.forma_pagamento AS "formaPagamento",
           r.valor_total::float8 AS "valorTotal",
           json_build_object('idCliente', c.id_cliente, 'nome', c.nome, 'email', c.email, 'cpfCnpj', c.cpf_cnpj,
                             'rua', c.rua, 'numero', c.numero, 'bairro', c.bairro, 'cidade', c.cidade, 'cep', c.cep,
                             'telefones', (SELECT coalesce(json_agg(t.numero ORDER BY t.id_telefone), '[]')
                                             FROM telefone_cliente t WHERE t.id_cliente = c.id_cliente)) AS cliente,
           json_build_object('idServico', s.id_servico, 'nome', s.nome, 'precoBase', s.preco_base) AS servico,
           (SELECT coalesce(json_agg(json_build_object('idMaterial', m.id_material, 'nome', m.nome,
                       'quantidade', rm.quantidade_alocada, 'preco', rm.preco_no_momento) ORDER BY m.id_material), '[]')
              FROM reserva_material rm JOIN material m USING (id_material)
             WHERE rm.id_reserva = r.id_reserva) AS itens,
           (SELECT coalesce(json_agg(json_build_object('numero', p.numero_parcela, 'valor', p.valor_parcela,
                       'vencimento', to_char(p.data_vencimento, 'YYYY-MM-DD'), 'status', p.status_pagamento,
                       'pagoEm', to_char(p.data_pagamento, 'YYYY-MM-DD')) ORDER BY p.numero_parcela), '[]')
              FROM parcela p WHERE p.id_reserva = r.id_reserva) AS parcelas
      FROM reserva r
      JOIN cliente c USING (id_cliente)
      JOIN servico s USING (id_servico)`;

export function listarTodas() {
    return consultar(`${SQL_RESERVA} ORDER BY r.id_reserva DESC`);
}

export function listarDoCliente(idCliente) {
    return consultar(`${SQL_RESERVA} WHERE r.id_cliente = $1 ORDER BY r.id_reserva DESC`, [idCliente]);
}

export async function buscar(idReserva) {
    const [reserva] = await consultar(`${SQL_RESERVA} WHERE r.id_reserva = $1`, [idReserva]);
    if (!reserva) throw naoEncontrado(`Pedido não encontrado: ${idReserva}`);
    return reserva;
}

/** O estoque e o total que a empresa possui. Livre na data = estoque - ja reservado para aquele dia. */
export function disponibilidade(data) {
    if (!dataValida(data)) throw regraQuebrada("Data inválida.");
    return consultar(`
        SELECT m.id_material AS "idMaterial",
               greatest(0, m.quantidade_estoque - coalesce(sum(rm.quantidade_alocada), 0))::int AS disponivel
          FROM material m
          LEFT JOIN (reserva_material rm JOIN reserva r ON r.id_reserva = rm.id_reserva
                     AND r.data_evento = $1 AND r.status <> 'CANCELADO') ON rm.id_material = m.id_material
         GROUP BY m.id_material`, [data]);
}

/* ---------------- CRIAR PEDIDO ---------------- */

function escolher(valor, validos, campo) {
    if (!validos.includes(valor)) throw regraQuebrada(`${campo}: escolha uma opção válida.`);
    return valor;
}

/** Junta itens repetidos e devolve [[idMaterial, quantidade], ...] em ordem de id. */
function agruparItens(itens) {
    const quantidades = new Map();
    for (const { idMaterial, quantidade } of Array.isArray(itens) ? itens : []) {
        if (!Number.isInteger(idMaterial)) throw regraQuebrada("Item do carrinho sem identificação.");
        if (!Number.isInteger(quantidade) || quantidade <= 0) {
            throw regraQuebrada("A quantidade de cada item deve ser maior que zero.");
        }
        quantidades.set(idMaterial, (quantidades.get(idMaterial) ?? 0) + quantidade);
    }
    // Sempre na mesma ordem: dois pedidos simultaneos nao travam um esperando o outro.
    return [...quantidades].sort(([a], [b]) => a - b);
}

/** Divide sem perder centavos: 100,00 em 3x = 33,34 + 33,33 + 33,33. */
export function dividirEmParcelas(totalCentavos, quantidade) {
    const base = Math.floor(totalCentavos / quantidade);
    const sobra = totalCentavos - base * quantidade;
    return Array.from({ length: quantidade }, (_, i) => base + (i === 0 ? sobra : 0));
}

export async function criar(idCliente, pedido) {
    const { dataEvento, idServico, quantidadeParcelas = 1 } = pedido;
    if (!dataValida(dataEvento)) throw regraQuebrada("Informe a data do evento.");
    if (dataEvento < hoje()) throw regraQuebrada("A data do evento não pode estar no passado.");
    if (!Number.isInteger(idServico)) throw regraQuebrada("Informe o serviço.");
    if (!Number.isInteger(quantidadeParcelas) || quantidadeParcelas < 1 || quantidadeParcelas > MAX_PARCELAS) {
        throw regraQuebrada(`O número de parcelas deve ser entre 1 e ${MAX_PARCELAS}.`);
    }
    const tipoEntrega = escolher(pedido.tipoEntrega ?? "RETIRADA", ["ENTREGA", "RETIRADA"], "Entrega ou retirada");
    const formaPagamento = escolher(pedido.formaPagamento ?? "PIX", ["PIX", "PRESENCIAL"], "Forma de pagamento");
    const itens = agruparItens(pedido.itens);

    const idReserva = await transacao(async (sql) => {
        const [cliente] = await sql("SELECT 1 FROM cliente WHERE id_cliente = $1", [idCliente]);
        if (!cliente) throw new ErroApi(401, "Sua sessão expirou. Entre novamente.");

        const [servico] = await sql("SELECT preco_base::float8 AS preco FROM servico WHERE id_servico = $1", [idServico]);
        if (!servico) throw naoEncontrado("Serviço não encontrado.");
        if (itens.length === 0 && servico.preco === 0) {
            throw regraQuebrada("Adicione pelo menos um item ao carrinho ou escolha um espaço.");
        }

        // Contas em centavos (numeros inteiros), para nao ter erro de arredondamento.
        let total = Math.round(servico.preco * 100);
        const alocados = [];

        for (const [idMaterial, quantidade] of itens) {
            // FOR UPDATE trava o produto ate o fim: dois clientes nao levam a mesma unidade.
            const [material] = await sql(`
                SELECT nome, quantidade_estoque AS estoque, preco_unitario::float8 AS preco
                  FROM material WHERE id_material = $1 FOR UPDATE`, [idMaterial]);
            if (!material) throw naoEncontrado("Um dos produtos do carrinho não existe mais.");

            const [{ reservado }] = await sql(`
                SELECT coalesce(sum(rm.quantidade_alocada), 0)::int AS reservado
                  FROM reserva_material rm JOIN reserva r USING (id_reserva)
                 WHERE rm.id_material = $1 AND r.data_evento = $2 AND r.status <> 'CANCELADO'`,
                [idMaterial, dataEvento]);

            const disponivel = Math.max(0, material.estoque - reservado);
            if (quantidade > disponivel) {
                throw new ErroApi(422, `Estoque insuficiente para "${material.nome}" em ${formatarBR(dataEvento)}: `
                    + `pedido ${quantidade}, disponível ${disponivel}.`);
            }
            total += Math.round(material.preco * 100) * quantidade;
            alocados.push([idMaterial, quantidade, material.preco]);
        }

        const solicitadoEm = hoje();
        const [{ id }] = await sql(`
            INSERT INTO reserva (id_cliente, id_servico, data_solicitacao, data_evento, status,
                                 tipo_entrega, forma_pagamento, valor_total)
            VALUES ($1, $2, $3, $4, 'PENDENTE', $5, $6, $7) RETURNING id_reserva AS id`,
            [idCliente, idServico, solicitadoEm, dataEvento, tipoEntrega, formaPagamento, total / 100]);

        for (const [idMaterial, quantidade, preco] of alocados) {
            await sql(`INSERT INTO reserva_material (id_reserva, id_material, quantidade_alocada, preco_no_momento)
                       VALUES ($1, $2, $3, $4)`, [id, idMaterial, quantidade, preco]);
        }

        // A 1a parcela vence no dia do pedido e as outras, uma por mes.
        for (const [i, valor] of dividirEmParcelas(total, quantidadeParcelas).entries()) {
            await sql(`INSERT INTO parcela (id_reserva, numero_parcela, data_vencimento, valor_parcela, status_pagamento)
                       VALUES ($1, $2, $3, $4, 'PENDENTE')`, [id, i + 1, somarMeses(solicitadoEm, i), valor / 100]);
        }
        return id;
    });

    return buscar(idReserva);
}

/* ---------------- ADMIN: STATUS E PAGAMENTO ---------------- */

async function travarReserva(sql, idReserva) {
    const [reserva] = await sql("SELECT status FROM reserva WHERE id_reserva = $1 FOR UPDATE", [idReserva]);
    if (!reserva) throw naoEncontrado(`Pedido não encontrado: ${idReserva}`);
    return reserva;
}

export async function mudarStatus(idReserva, novoStatus) {
    escolher(novoStatus, STATUS, "Status");
    await transacao(async (sql) => {
        const reserva = await travarReserva(sql, idReserva);
        if (reserva.status === novoStatus) return;
        // Reabrir um cancelado poderia alugar itens ja liberados para outra pessoa.
        if (STATUS_FINAIS.includes(reserva.status)) {
            throw regraQuebrada("Pedidos concluídos ou cancelados não podem mais ser alterados.");
        }
        await sql("UPDATE reserva SET status = $2 WHERE id_reserva = $1", [idReserva, novoStatus]);
    });
    return buscar(idReserva);
}

export async function pagarParcela(idReserva, numero) {
    await transacao(async (sql) => {
        const reserva = await travarReserva(sql, idReserva);
        if (reserva.status === "CANCELADO") {
            throw regraQuebrada("Não é possível registrar pagamento de um pedido cancelado.");
        }
        const [parcela] = await sql(`SELECT status_pagamento AS status FROM parcela
                                      WHERE id_reserva = $1 AND numero_parcela = $2`, [idReserva, numero]);
        if (!parcela) throw naoEncontrado("Parcela não encontrada.");
        if (parcela.status === "PAGO") throw regraQuebrada("Esta parcela já consta como paga.");

        await sql(`UPDATE parcela SET status_pagamento = 'PAGO', data_pagamento = $3
                    WHERE id_reserva = $1 AND numero_parcela = $2`, [idReserva, numero, hoje()]);
        // Recebeu o primeiro pagamento: o pedido fica confirmado.
        if (reserva.status === "PENDENTE") {
            await sql("UPDATE reserva SET status = 'CONFIRMADO' WHERE id_reserva = $1", [idReserva]);
        }
    });
    return buscar(idReserva);
}
