import { Link, useParams } from "react-router";
import { useDados } from "../api.js";
import PaginaInterna from "../componentes/PaginaInterna.jsx";
import { dataBR, moeda } from "../formatos.js";

function Instrucoes({ pedido }) {
    if (pedido.formaPagamento === "PRESENCIAL") {
        return (
            <div className="instrucoes">
                <h3>Pagamento presencial</h3>
                <p>O pagamento é feito no balcão, na retirada ou na entrega.</p>
                <small>Aceitamos dinheiro, débito e crédito.</small>
            </div>
        );
    }
    return (
        <div className="instrucoes">
            <h3>Pagamento via Pix</h3>
            <p>Use a chave abaixo e informe o código do pedido <strong>#{pedido.idReserva}</strong>.</p>
            <span className="chave">Telefone: (88) 98861-6090</span>
            <small>Ouro Verde Buffet Ltda</small>
        </div>
    );
}

export default function PedidoRecebido() {
    const { id } = useParams(); // o numero que vem no endereco: /pedido/12
    const { dados: pedido, erro } = useDados(`/pedidos/${id}`);

    if (!pedido) {
        return <PaginaInterna aba="Pedido"><section className="painel sucesso"><p>{erro ?? "Carregando..."}</p></section></PaginaInterna>;
    }
    return (
        <PaginaInterna aba="Pedido recebido">
            <section className="painel sucesso">
                <div className="selo-ok">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"
                        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                </div>
                <h1>Pedido recebido</h1>
                <p>Pedido <strong>#{pedido.idReserva}</strong> registrado para o dia <strong>{dataBR(pedido.dataEvento)}</strong>.</p>

                <div className="resumo-financeiro">
                    <div className="linha-resumo total">
                        <span>Total · {pedido.tipoEntrega === "ENTREGA" ? "entrega no endereço" : "retirada no Ouro Verde"}</span>
                        <span>{moeda(pedido.valorTotal)}</span>
                    </div>
                    <table className="tabela">
                        <thead><tr><th>Parcela</th><th>Vencimento</th><th>Valor</th></tr></thead>
                        <tbody>
                            {pedido.parcelas.map((p) => (
                                <tr key={p.numero}><td>{p.numero}ª</td><td>{dataBR(p.vencimento)}</td><td>{moeda(p.valor)}</td></tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <Instrucoes pedido={pedido} />

                <p className="dica rodape-sucesso">Em breve nossa equipe entra em contato para confirmar os detalhes.</p>
                <div className="acoes">
                    <Link to="/" className="btn btn-contorno">Voltar ao catálogo</Link>
                    <Link to="/meus-pedidos" className="btn btn-primario">Ver meus pedidos</Link>
                </div>
            </section>
        </PaginaInterna>
    );
}
