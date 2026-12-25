import { Link, useNavigate } from "react-router";
import { useDados } from "../api.js";
import Status from "../componentes/Status.jsx";
import Tabela from "../componentes/Tabela.jsx";
import { dataBR, moeda, nomeEntrega } from "../formatos.js";
import { contarStatus, receitaDoMes } from "./contas.js";
import { Indicadores, TopoAdmin } from "./Moldura.jsx";

export default function VisaoGeral() {
    const { dados: pedidos, erro } = useDados("/admin/pedidos");
    const { dados: produtos } = useDados("/materiais");
    const navegar = useNavigate();

    const colunas = [
        { titulo: "#", celula: (r) => r.idReserva },
        { titulo: "Cliente", celula: (r) => r.cliente.nome },
        { titulo: "Evento", celula: (r) => dataBR(r.dataEvento) },
        { titulo: "Entrega", celula: (r) => nomeEntrega(r.tipoEntrega) },
        { titulo: "Total", celula: (r) => moeda(r.valorTotal) },
        { titulo: "Status", celula: (r) => <Status valor={r.status} /> },
        {
            titulo: "Ação", celula: (r) =>
                <button type="button" className="btn-action" onClick={() => navegar(`/admin/pedidos?id=${r.idReserva}`)}>Ver</button>
        }
    ];

    return (
        <>
            <TopoAdmin titulo="Visão geral">
                <Link to="/admin/pedidos" className="btn btn-contorno">Todos os pedidos</Link>
                <Link to="/admin/produtos" className="btn btn-primario">Gerenciar produtos</Link>
            </TopoAdmin>
            <Indicadores cartoes={[
                ["Receita do mês", pedidos && moeda(receitaDoMes(pedidos))],
                ["Produtos cadastrados", produtos?.length],
                ["Pedidos pendentes", pedidos && contarStatus(pedidos, "PENDENTE")]
            ]} />
            <section className="table-container">
                <div className="painel-topo">
                    <h2>Pedidos recentes</h2>
                    <Link to="/admin/pedidos">Ver todos →</Link>
                </div>
                <Tabela colunas={colunas} linhas={pedidos?.slice(0, 5)} chave="idReserva" erro={erro} vazio="Nenhum pedido encontrado." />
            </section>
        </>
    );
}
