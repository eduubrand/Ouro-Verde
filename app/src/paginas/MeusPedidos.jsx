import { Link } from "react-router";
import { useDados } from "../api.js";
import PaginaInterna from "../componentes/PaginaInterna.jsx";
import Status from "../componentes/Status.jsx";
import Tabela from "../componentes/Tabela.jsx";
import { useSessao } from "../contextos/Sessao.jsx";
import { dataBR, moeda, nomeEntrega, nomePagamento } from "../formatos.js";

const COLUNAS = [
    { titulo: "Pedido", celula: (r) => <><Link to={`/pedido/${r.idReserva}`}>#{r.idReserva} · ver</Link><br /><small>feito em {dataBR(r.dataSolicitacao)}</small></> },
    { titulo: "Evento", celula: (r) => dataBR(r.dataEvento) },
    {
        titulo: "Itens", celula: (r) => (
            <>
                {r.servico.precoBase > 0 && <div>{r.servico.nome}</div>}
                {r.itens.map((i) => <div key={i.idMaterial}>{i.quantidade}x {i.nome}</div>)}
            </>
        )
    },
    { titulo: "Entrega", celula: (r) => nomeEntrega(r.tipoEntrega) },
    { titulo: "Status", celula: (r) => <Status valor={r.status} /> },
    {
        titulo: "Pagamento", celula: (r) => {
            const pagas = r.parcelas.filter((p) => p.status === "PAGO").length;
            return <>{nomePagamento(r.formaPagamento)}<br /><small>{pagas}/{r.parcelas.length} parcela(s) paga(s)</small>
                {r.pagarAte && <><br /><small>pague até {dataBR(r.pagarAte)}</small></>}</>;
        }
    },
    { titulo: "Total", celula: (r) => <strong>{moeda(r.valorTotal)}</strong> }
];

export default function MeusPedidos() {
    const { cliente, sair } = useSessao();
    const { dados: pedidos, erro } = useDados("/pedidos");

    const botaoSair = <a href="/" onClick={(e) => { e.preventDefault(); sair("cliente", "/"); }}>Sair</a>;
    return (
        <PaginaInterna sobretitulo="Sua conta" titulo="Meus pedidos" subtitulo={<>Olá, {cliente.nome} · {botaoSair}</>}>
            <section className="painel painel-tabela">
                <Tabela colunas={COLUNAS} linhas={pedidos} chave="idReserva" erro={erro} vazio="Você ainda não possui pedidos." />
            </section>
        </PaginaInterna>
    );
}
