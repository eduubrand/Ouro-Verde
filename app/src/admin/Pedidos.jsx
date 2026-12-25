import { useState } from "react";
import { useSearchParams } from "react-router";
import { useDados } from "../api.js";
import Status from "../componentes/Status.jsx";
import Tabela from "../componentes/Tabela.jsx";
import { dataBR, moeda, NOMES_STATUS, nomeEntrega } from "../formatos.js";
import { contarStatus, receitaDoMes, totalPago } from "./contas.js";
import DetalhesPedido from "./DetalhesPedido.jsx";
import { Indicadores, TopoAdmin } from "./Moldura.jsx";

function resumoItens(pedido) {
    const unidades = pedido.itens.reduce((soma, i) => soma + i.quantidade, 0);
    return [
        pedido.servico.precoBase > 0 && pedido.servico.nome,
        unidades > 0 && `${unidades} ${unidades === 1 ? "item" : "itens"}`
    ].filter(Boolean).join(" + ");
}

export default function Pedidos() {
    const { dados: pedidos, erro, recarregar } = useDados("/admin/pedidos");
    const [filtro, setFiltro] = useState("");

    // O pedido aberto fica no endereco (/admin/pedidos?id=5): da para mandar o link para alguem.
    const [parametros, setParametros] = useSearchParams();
    const aberto = pedidos?.find((r) => r.idReserva === Number(parametros.get("id")));

    const colunas = [
        { titulo: "#", celula: (r) => r.idReserva },
        { titulo: "Cliente", celula: (r) => r.cliente.nome },
        { titulo: "Espaço / itens", celula: resumoItens },
        { titulo: "Evento", celula: (r) => dataBR(r.dataEvento) },
        { titulo: "Entrega", celula: (r) => nomeEntrega(r.tipoEntrega) },
        { titulo: "Total", celula: (r) => <strong>{moeda(r.valorTotal)}</strong> },
        { titulo: "Pago", celula: (r) => moeda(totalPago(r)) },
        { titulo: "Status", celula: (r) => <Status valor={r.status} /> },
        {
            titulo: "Ação", celula: (r) =>
                <button type="button" className="btn-action" onClick={() => setParametros({ id: r.idReserva })}>Ver</button>
        }
    ];

    return (
        <>
            <TopoAdmin titulo="Pedidos" />
            <Indicadores cartoes={[
                ["Receita do mês", pedidos && moeda(receitaDoMes(pedidos))],
                ["Pendentes", pedidos && contarStatus(pedidos, "PENDENTE")],
                ["Concluídos", pedidos && contarStatus(pedidos, "CONCLUIDO")]
            ]} />
            <section className="table-container">
                <div className="painel-topo">
                    <h2>Todos os pedidos</h2>
                    <div className="filtro-status">
                        <label htmlFor="filtroStatus">Status</label>
                        <select id="filtroStatus" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
                            <option value="">Todos</option>
                            {Object.entries(NOMES_STATUS).map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}
                        </select>
                    </div>
                </div>
                <Tabela colunas={colunas} chave="idReserva" erro={erro} vazio="Nenhum pedido encontrado."
                    linhas={pedidos?.filter((r) => !filtro || r.status === filtro)} />
            </section>
            {aberto && <DetalhesPedido key={aberto.idReserva} pedido={aberto} aoMudar={recarregar} aoFechar={() => setParametros({})} />}
        </>
    );
}
