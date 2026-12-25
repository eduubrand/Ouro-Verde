import { useState } from "react";
import { Link, useNavigate } from "react-router";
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
    const { itens, total: subtotal, esvaziar } = useCarrinho();
    const { dados: servicos, erro: erroServicos } = useDados("/servicos");
    const navegar = useNavigate();

    // Cada useState e um campo do formulario. Mudou um, a tela inteira se recalcula sozinha.
    const [idServico, setIdServico] = useState(null);
    const [dataEvento, setDataEvento] = useState("");
    const [tipoEntrega, setTipoEntrega] = useState("RETIRADA");
    const [formaPagamento, setFormaPagamento] = useState("PIX");
    const [parcelas, setParcelas] = useState(1);
    const [enviando, setEnviando] = useState(false);
    const [erro, setErro] = useState("");

    const servico = servicos?.find((s) => s.id === idServico) ?? servicos?.[0];
    const total = subtotal + (servico?.preco ?? 0);
    const endereco = [cliente.rua, cliente.numero, cliente.bairro, cliente.cidade].filter(Boolean).join(", ");

    async function enviarPedido(evento) {
        evento.preventDefault();
        setErro("");
        setEnviando(true);
        try {
            const pedido = await chamarApi("/pedidos", "POST", {
                idServico: servico.id, dataEvento, tipoEntrega, formaPagamento, quantidadeParcelas: parcelas,
                itens: itens.map((i) => ({ idMaterial: i.id, quantidade: i.quantidade }))
            });
            esvaziar();
            navegar(`/pedido/${pedido.idReserva}`, { replace: true });
        } catch (e) {
            setErro(e.message);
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
                            <Campo rotulo="Espaço ou serviço" dica={<small className="dica">{erroServicos ?? servico?.descricao}</small>}>
                                {(id) => (
                                    <select id={id} value={servico?.id ?? ""} required
                                        onChange={(e) => setIdServico(Number(e.target.value))}>
                                        {!servicos && <option value="">Carregando...</option>}
                                        {servicos?.map((s) => (
                                            <option key={s.id} value={s.id}>
                                                {s.nome} — {s.preco > 0 ? moeda(s.preco) : "sem custo adicional"}
                                            </option>
                                        ))}
                                    </select>
                                )}
                            </Campo>
                            <Campo rotulo="Data do evento *" type="date" min={hoje()} value={dataEvento} required
                                onChange={(e) => setDataEvento(e.target.value)}
                                dica={<AvisoDisponibilidade data={dataEvento} itens={itens} />} />
                        </div>
                    </div>

                    <div className="painel-secao">
                        <h2>Entrega ou retirada</h2>
                        <Opcoes nome="tipoEntrega" valor={tipoEntrega} aoMudar={setTipoEntrega} opcoes={[
                            ["RETIRADA", "Retirar no Ouro Verde", "Você busca os itens com a gente."],
                            ["ENTREGA", "Entrega no endereço", "Levamos até o endereço do seu cadastro."]
                        ]} />
                        {tipoEntrega === "ENTREGA" && (
                            <p className="dica endereco-entrega">
                                {endereco
                                    ? `Entregaremos em: ${endereco}`
                                    : "Seu cadastro não tem endereço. Nossa equipe entrará em contato para combinar a entrega."}
                            </p>
                        )}
                    </div>
                </section>

                <aside className="painel resumo">
                    <h2>Resumo</h2>
                    <div id="itensResumo">
                        {itens.map((i) => <Linha key={i.id} rotulo={`${i.quantidade}x ${i.nome}`} valor={i.preco * i.quantidade} />)}
                    </div>
                    <Linha rotulo="Itens" valor={subtotal} />
                    <Linha rotulo={servico?.nome ?? "Serviço"} valor={servico?.preco} />
                    <Linha className="total" rotulo="Total" valor={total} />

                    <div className="form-pilha">
                        <div className="campo">
                            <span className="rotulo">Forma de pagamento</span>
                            <Opcoes nome="formaPagamento" valor={formaPagamento} aoMudar={setFormaPagamento} opcoes={[
                                ["PIX", "Pix", "Chave enviada após o pedido"],
                                ["PRESENCIAL", "Pessoalmente", "Dinheiro ou cartão"]
                            ]} />
                        </div>
                        <Campo rotulo="Parcelas" dica={parcelas > 1 &&
                            <small className="dica">{parcelas}x de aprox. {moeda(total / parcelas)}</small>}>
                            {(id) => (
                                <select id={id} value={parcelas} onChange={(e) => setParcelas(Number(e.target.value))}>
                                    <option value={1}>1x (à vista)</option>
                                    <option value={2}>2x</option>
                                    <option value={3}>3x</option>
                                </select>
                            )}
                        </Campo>
                        <p className="mensagem-erro" role="alert">{erro}</p>
                    </div>
                    <button type="submit" className="btn btn-primario btn-bloco" disabled={enviando || !servico}>
                        {enviando ? "Enviando..." : "Finalizar pedido"}
                    </button>
                </aside>
            </form>
        </PaginaInterna>
    );
}
