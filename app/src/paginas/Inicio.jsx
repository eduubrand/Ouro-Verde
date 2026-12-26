import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useDados } from "../api.js";
import Cabecalho from "../componentes/Cabecalho.jsx";
import CartaoProduto from "../componentes/CartaoProduto.jsx";
import { useCarrinho } from "../contextos/Carrinho.jsx";
import { useTitulo } from "../formatos.js";

const PASSOS = [
    ["Escolha os itens", "Navegue pelo catálogo e coloque no carrinho o que precisa, na quantidade certa."],
    ["Marque a data", "No fechamento do pedido você vê na hora se os itens estão livres para o dia do evento."],
    ["Entrega ou retirada", "Levamos até o endereço do evento ou você busca com a gente, como preferir."],
    ["Pague como quiser", "Pix ou pagamento presencial, em até 3 parcelas até o dia do evento."]
];

function Catalogo() {
    const { dados: produtos, erro } = useDados("/materiais");
    const { dados: categorias } = useDados("/categorias");
    const [categoriaAtiva, setCategoriaAtiva] = useState(null); // null = "Todos"
    const { conferirComCatalogo } = useCarrinho();

    useEffect(() => { if (produtos) conferirComCatalogo(produtos); }, [produtos, conferirComCatalogo]);

    const visiveis = produtos?.filter((p) => categoriaAtiva === null || p.idCategoria === categoriaAtiva);

    return (
        <section id="catalogo" className="secao">
            <div className="wrap">
                <div className="secao-topo">
                    <div>
                        <span className="eyebrow">Para alugar</span>
                        <h2>Nosso catálogo</h2>
                    </div>
                    <div className="filtros">
                        {categorias && [{ id: null, nome: "Todos" }, ...categorias].map((c) => (
                            <button type="button" key={c.id ?? "todos"} aria-pressed={c.id === categoriaAtiva}
                                className={c.id === categoriaAtiva ? "ativo" : ""}
                                onClick={() => setCategoriaAtiva(c.id)}>{c.nome}</button>
                        ))}
                    </div>
                </div>
                <div className="produtos">
                    {erro && <p className="mensagem-lista erro">{erro}</p>}
                    {!erro && !produtos && <p className="mensagem-lista">Carregando produtos...</p>}
                    {visiveis?.length === 0 && <p className="mensagem-lista">Nenhum produto nesta categoria.</p>}
                    {visiveis?.map((p) => <CartaoProduto key={p.id} produto={p} />)}
                </div>
            </div>
        </section>
    );
}

export default function Inicio() {
    useTitulo("Locação para eventos");
    return (
        <>
            <Cabecalho />
            <main>
                <section className="hero">
                    <div className="hero-texto">
                        <span className="eyebrow">Locação para eventos</span>
                        <h1>Sua festa montada <em>do jeito certo.</em></h1>
                        <p>
                            Mesas, cadeiras, louças, toalhas e decoração para aniversários, casamentos e
                            confraternizações. Escolha os itens, marque a data e a gente cuida do resto.
                        </p>
                        <div className="hero-acoes">
                            <Link to="/#catalogo" className="btn btn-ouro">Ver catálogo</Link>
                            <Link to="/#como-funciona" className="btn btn-contorno">Como funciona</Link>
                        </div>
                    </div>
                    <div className="hero-foto" role="img" aria-label="Mesa de bolo decorada com arranjos de flores brancas" />
                </section>

                <section id="como-funciona" className="secao como-funciona">
                    <div className="wrap">
                        <div className="secao-topo">
                            <div>
                                <span className="eyebrow">Passo a passo</span>
                                <h2>Como funciona</h2>
                            </div>
                        </div>
                        <ol className="passos">
                            {PASSOS.map(([titulo, texto]) => (
                                <li className="passo" key={titulo}><h3>{titulo}</h3><p>{texto}</p></li>
                            ))}
                        </ol>
                    </div>
                </section>

                <Catalogo />
            </main>

            <footer id="contato" className="footer">
                <div className="wrap">
                    <div className="footer-grade">
                        <div>
                            <h2>Ouro Verde Buffet</h2>
                            <p>Locação de móveis, louças, tecidos e decoração para eventos de todos os tamanhos.</p>
                        </div>
                        <div>
                            <h3>Contato</h3>
                            <ul>
                                <li><a href="tel:+5588988616090">(88) 98861-6090</a></li>
                                <li><a href="mailto:eduardobran1710@gmail.com">eduardobran1710@gmail.com</a></li>
                            </ul>
                        </div>
                        <div>
                            <h3>Sua conta</h3>
                            <ul>
                                <li><Link to="/entrar">Entrar ou criar conta</Link></li>
                                <li><Link to="/meus-pedidos">Meus pedidos</Link></li>
                            </ul>
                        </div>
                    </div>
                    <p className="footer-base">© {new Date().getFullYear()} Ouro Verde Buffet</p>
                </div>
            </footer>
        </>
    );
}
