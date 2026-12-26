import { useState } from "react";
import { chamarApi } from "../api.js";
import Modal from "../componentes/Modal.jsx";
import Status from "../componentes/Status.jsx";
import Tabela from "../componentes/Tabela.jsx";
import { dataBR, moeda, NOMES_STATUS, nomePagamento } from "../formatos.js";
import { totalPago } from "./contas.js";

const COLUNAS_ITENS = [
    { titulo: "Produto", celula: (i) => i.nome },
    { titulo: "Qtd", celula: (i) => i.quantidade },
    { titulo: "Preço unit.", celula: (i) => moeda(i.preco) },
    { titulo: "Subtotal", celula: (i) => moeda(i.preco * i.quantidade) }
];

export default function DetalhesPedido({ pedido, aoMudar, aoFechar }) {
    const { cliente, servico } = pedido;
    const [novoStatus, setNovoStatus] = useState(pedido.status);
    const [ocupado, setOcupado] = useState(false);
    const [erro, setErro] = useState("");

    const encerrado = pedido.status === "CANCELADO" || pedido.status === "CONCLUIDO";
    const endereco = [cliente.rua, cliente.numero, cliente.bairro, cliente.cidade, cliente.cep].filter(Boolean).join(", ");

    async function executar(caminho, metodo, dados) {
        setErro("");
        setOcupado(true);
        try {
            const atualizado = await chamarApi(`/admin/pedidos/${pedido.idReserva}${caminho}`, metodo, dados);
            setNovoStatus(atualizado.status);
            aoMudar(); // pede para a lista buscar de novo; esta janela se atualiza junto
        } catch (e) {
            setErro(e.message);
        }
        setOcupado(false);
    }

    function salvarStatus() {
        const pergunta = "Cancelar este pedido? Os itens voltam a ficar disponíveis e isso não pode ser desfeito.";
        if (novoStatus === "CANCELADO" && !window.confirm(pergunta)) return;
        if (novoStatus === "CONCLUIDO") {
            const falta = pedido.valorTotal - totalPago(pedido);
            const aviso = falta > 0 ? `Ainda falta receber ${moeda(falta)}. ` : "";
            if (!window.confirm(`${aviso}Concluir este pedido? O status não poderá mais ser alterado.`)) return;
        }
        executar("/status", "PATCH", { status: novoStatus });
    }

    function pagar(numero) {
        if (!window.confirm(`Confirmar o recebimento da ${numero}ª parcela do pedido #${pedido.idReserva}?`)) return;
        executar(`/parcelas/${numero}/pagar`, "POST");
    }

    const colunasParcelas = [
        { titulo: "Nº", celula: (p) => `${p.numero}ª` },
        { titulo: "Vencimento", celula: (p) => dataBR(p.vencimento) },
        { titulo: "Valor", celula: (p) => moeda(p.valor) },
        { titulo: "Situação", celula: (p) => <span className={`status ${p.status.toLowerCase()}`}>{p.status === "PAGO" ? "Pago" : "Pendente"}</span> },
        {
            titulo: "Ação", celula: (p) => {
                if (p.status === "PAGO") return `pago em ${dataBR(p.pagoEm)}`;
                if (pedido.status === "CANCELADO") return "-";
                return <button type="button" className="btn-action" disabled={ocupado} onClick={() => pagar(p.numero)}>Registrar pagamento</button>;
            }
        }
    ];

    return (
        <Modal className="modal-detalhes" aoFechar={aoFechar}>
            <div className="detalhe-topo">
                <div>
                    <span className="eyebrow">Pedido #{pedido.idReserva}</span>
                    <h2>{cliente.nome}</h2>
                </div>
                <Status valor={pedido.status} />
                <button type="button" className="btn-fechar" onClick={aoFechar} aria-label="Fechar">✕</button>
            </div>

            <div className="detalhe-grade">
                <dl>
                    <dt>Cliente</dt>
                    <dd>
                        {cliente.email}<br />
                        {cliente.telefones.length > 0 && <>{cliente.telefones.join(" · ")}<br /></>}
                        CPF/CNPJ {cliente.cpfCnpj}
                    </dd>
                    <dt>Endereço</dt>
                    <dd>{endereco || "não informado"}</dd>
                </dl>
                <dl>
                    <dt>Evento</dt>
                    <dd><strong>{dataBR(pedido.dataEvento)}</strong> · pedido em {dataBR(pedido.dataSolicitacao)}</dd>
                    {/* So pedidos antigos tem espaco; hoje o site aluga apenas materiais */}
                    {servico.precoBase > 0 && <><dt>Espaço</dt><dd>{servico.nome} · {moeda(servico.precoBase)}</dd></>}
                    <dt>Logística e pagamento</dt>
                    <dd>
                        {pedido.tipoEntrega === "ENTREGA"
                            ? `Entregar em: ${pedido.enderecoEntrega ?? "endereço do cliente"}` : "Retirada no Ouro Verde"}
                        {" · "}{nomePagamento(pedido.formaPagamento)}
                        {pedido.pagarAte && <><br /><strong>Sem pagamento registrado, cancela sozinho após {dataBR(pedido.pagarAte)}</strong></>}
                    </dd>
                </dl>
            </div>

            <h3 className="detalhe-titulo">Itens</h3>
            <Tabela colunas={COLUNAS_ITENS} linhas={pedido.itens} chave="idMaterial" vazio="Sem itens." />
            <div className="detalhe-totais">
                <span>Total <strong>{moeda(pedido.valorTotal)}</strong></span>
                <span>Pago <strong>{moeda(totalPago(pedido))}</strong></span>
            </div>

            <h3 className="detalhe-titulo">Parcelas</h3>
            <Tabela colunas={colunasParcelas} linhas={pedido.parcelas} chave="numero" />

            <div className="linha-status">
                <label htmlFor="novoStatus">Alterar status</label>
                <select id="novoStatus" value={novoStatus} disabled={encerrado} onChange={(e) => setNovoStatus(e.target.value)}>
                    {Object.entries(NOMES_STATUS).map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}
                </select>
                <button type="button" className="btn-action" onClick={salvarStatus}
                    disabled={encerrado || ocupado || novoStatus === pedido.status}>Salvar status</button>
                {encerrado && <small>Pedidos concluídos ou cancelados não podem mais ser alterados.</small>}
            </div>
            <p className="mensagem-erro" role="alert">{erro}</p>
        </Modal>
    );
}
