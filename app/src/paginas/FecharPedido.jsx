import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { maxParcelas } from "../../servidor/datas.js"; // a mesma conta que a API faz
import { chamarApi, useDados } from "../api.js";
import Campo from "../componentes/Campo.jsx";
import PaginaInterna from "../componentes/PaginaInterna.jsx";
import { useCarrinho } from "../contextos/Carrinho.jsx";
import { useSessao } from "../contextos/Sessao.jsx";
import { hoje, moeda } from "../formatos.js";

/** Grupo de opcoes em formato de cartao. opcoes: [[valor, titulo, explicacao], ...] */
function Opcoes({ nome, valor, aoMudar, opcoes }) {
    return (
        <div className="opcoes" role="radiogroup">
            {opcoes.map(([id, titulo, explicacao]) => (
                <label className="opcao" key={id}>
                    <input type="radio" name={nome} checked={valor === id} onChange={() => aoMudar(id)} />
                    <span><strong>{titulo}</strong><small>{explicacao}</small></span>
                </label>
            ))}
        </div>
    );
}

function Linha({ rotulo, valor, className = "" }) {
    return <div className={`linha-resumo ${className}`}><span>{rotulo}</span><span>{moeda(valor)}</span></div>;
}

/** Avisa antes de enviar se falta algum item no dia. A API confere de novo ao gravar. */
function AvisoDisponibilidade({ data, itens }) {
    const { dados: livres } = useDados(data ? `/materiais/disponibilidade?data=${data}` : null);
    if (!livres || itens.length === 0) return null;

    const faltando = itens.flatMap((item) => {
        const livre = livres.find((l) => l.idMaterial === item.id)?.disponivel ?? 0;
        return item.quantidade > livre ? [`${item.nome}: ${livre ? `só ${livre}` : "nenhum"} disponível nessa data`] : [];
    });
    return faltando.length
        ? <small className="aviso erro" role="status">{faltando.join(" · ")}</small>
        : <small className="aviso ok" role="status">Todos os itens disponíveis nessa data.</small>;
}

export default function FecharPedido() {
    const { cliente, sair } = useSessao();
    const { itens, total, esvaziar, conferirComCatalogo } = useCarrinho();
    const { dados: produtos, recarregar: recarregarProdutos } = useDados("/materiais");
    const navegar = useNavigate();

    // Cada useState e um campo do formulario. Mudou um, a tela inteira se recalcula sozinha.
    const [dataEvento, setDataEvento] = useState("");
    const [tipoEntrega, setTipoEntrega] = useState("RETIRADA");
    const [formaPagamento, setFormaPagamento] = useState("PIX");
    const [parcelas, setParcelas] = useState(1);
    const [enviando, setEnviando] = useState(false);
    const [erro, setErro] = useState("");

    // Comeca com o endereco do cadastro, mas a festa pode ser em outro lugar.
    const [enderecoEntrega, setEnderecoEntrega] = useState(
        [cliente.rua, cliente.numero, cliente.bairro, cliente.cidade].filter(Boolean).join(", "));

    // Precos e estoque podem ter mudado desde que o item entrou no carrinho.
    useEffect(() => { if (produtos) conferirComCatalogo(produtos); }, [produtos, conferirComCatalogo]);

    // Trocou para uma data mais proxima? As parcelas que nao cabem mais somem sozinhas.
    const limiteParcelas = dataEvento ? maxParcelas(dataEvento) : 3;
    const vezes = Math.min(parcelas, limiteParcelas);

    async function enviarPedido(evento) {
        evento.preventDefault();
        setErro("");
        setEnviando(true);
        try {
            const pedido = await chamarApi("/pedidos", "POST", {
                dataEvento, tipoEntrega, formaPagamento, quantidadeParcelas: vezes,
                enderecoEntrega, valorTotal: total,
                itens: itens.map((i) => ({ idMaterial: i.id, quantidade: i.quantidade }))
            });
            esvaziar();
            navegar(`/pedido/${pedido.idReserva}`, { replace: true });
        } catch (e) {
            setErro(e.message);
            if (e.status === 409) recarregarProdutos(); // preco mudou: mostra o novo
            setEnviando(false);
        }
    }

    if (itens.length === 0 && !enviando) {
        return (
            <PaginaInterna sobretitulo="Último passo" titulo="Finalizar pedido">
                <section className="painel">
                    <h2>Seu carrinho está vazio</h2>
                    <p className="dica">Escolha os itens no catálogo e volte aqui para marcar a data.</p>
                    <div className="acoes"><Link to="/#catalogo" className="btn btn-primario">Ver catálogo</Link></div>
                </section>
            </PaginaInterna>
        );
    }

    return (
        <PaginaInterna sobretitulo="Último passo" titulo="Finalizar pedido">
            <form className="checkout" onSubmit={enviarPedido}>
                <section className="painel">
                    <div className="painel-secao">
                        <h2>Seus dados</h2>
                        <div className="form-grade">
                            <Campo rotulo="Nome" value={cliente.nome} readOnly />
                            <Campo rotulo="E-mail" value={cliente.email} readOnly />
                            <p className="dica inteiro">Não é você? <a href="/entrar" onClick={(e) => {
                                e.preventDefault();
                                sair("cliente", "/entrar?voltar=/finalizar");
                            }}>Entrar com outra conta</a></p>
                        </div>
                    </div>

                    <div className="painel-secao">
                        <h2>Evento</h2>
                        <div className="form-pilha">
                            <Campo rotulo="Data do evento *" type="date" min={hoje()} value={dataEvento} required
                                onChange={(e) => setDataEvento(e.target.value)}
                                dica={<AvisoDisponibilidade data={dataEvento} itens={itens} />} />
                        </div>
                    </div>

                    <div className="painel-secao">
                        <h2>Entrega ou retirada</h2>
                        <Opcoes nome="tipoEntrega" valor={tipoEntrega} aoMudar={setTipoEntrega} opcoes={[
                            ["RETIRADA", "Retirar no Ouro Verde", "Você busca os itens com a gente."],
                            ["ENTREGA", "Entrega no endereço", "Levamos até o local do evento."]
                        ]} />
                        {tipoEntrega === "ENTREGA" && (
                            <Campo className="endereco-entrega" rotulo="Endereço do evento *" value={enderecoEntrega} maxLength={300}
                                placeholder="Rua, número, bairro e cidade" required
                                onChange={(e) => setEnderecoEntrega(e.target.value)} />
                        )}
                    </div>
                </section>

                <aside className="painel resumo">
                    <h2>Resumo</h2>
                    <div id="itensResumo">
                        {itens.map((i) => <Linha key={i.id} rotulo={`${i.quantidade}x ${i.nome}`} valor={i.preco * i.quantidade} />)}
                    </div>
                    <Linha className="total" rotulo="Total" valor={total} />

                    <div className="form-pilha">
                        <div className="campo">
                            <span className="rotulo">Forma de pagamento</span>
                            <Opcoes nome="formaPagamento" valor={formaPagamento} aoMudar={setFormaPagamento} opcoes={[
                                ["PIX", "Pix", "Chave enviada após o pedido"],
                                ["PRESENCIAL", "Pessoalmente", "Dinheiro ou cartão"]
                            ]} />
                        </div>
                        <Campo rotulo="Parcelas" dica={<small className="dica">
                            {vezes > 1 && `${vezes}x de aprox. ${moeda(total / vezes)}. `}
                            {limiteParcelas < 3 && "A última parcela precisa vencer até o dia do evento."}
                        </small>}>
                            {(id) => (
                                <select id={id} value={vezes} onChange={(e) => setParcelas(Number(e.target.value))}>
                                    {[1, 2, 3].slice(0, limiteParcelas).map((n) =>
                                        <option key={n} value={n}>{n === 1 ? "1x (à vista)" : `${n}x`}</option>)}
                                </select>
                            )}
                        </Campo>
                        <p className="mensagem-erro" role="alert">{erro}</p>
                    </div>
                    <button type="submit" className="btn btn-primario btn-bloco" disabled={enviando}>
                        {enviando ? "Enviando..." : "Finalizar pedido"}
                    </button>
                </aside>
            </form>
        </PaginaInterna>
    );
}
