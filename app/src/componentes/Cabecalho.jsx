/* Cabecalho da pagina inicial: menu, conta e carrinho. */

import { useCallback, useState } from "react";
import { Link } from "react-router";
import { useCarrinho } from "../contextos/Carrinho.jsx";
import { useSessao } from "../contextos/Sessao.jsx";
import BotaoTema from "./BotaoTema.jsx";
import CarrinhoLateral from "./CarrinhoLateral.jsx";
import Marca from "./Marca.jsx";

function AreaCliente({ className }) {
    const { cliente, carregando, sair } = useSessao();
    if (carregando) return <div className={className} />;
    return (
        <div className={className}>
            {cliente ? (
                <>Olá, {cliente.nome.split(" ")[0]} · <a href="/" onClick={(e) => {
                    e.preventDefault();
                    sair("cliente", "/");
                }}>Sair</a></>
            ) : <Link to="/entrar">Entrar</Link>}
        </div>
    );
}

export default function Cabecalho() {
    const [menuAberto, setMenuAberto] = useState(false);
    const [carrinhoAberto, setCarrinhoAberto] = useState(false);
    const { unidades } = useCarrinho();

    const fecharMenu = () => setMenuAberto(false);
    const fecharCarrinho = useCallback(() => setCarrinhoAberto(false), []);

    return (
        <>
            <header className="site-header">
                <div className="wrap">
                    <Marca />
                    <nav className={`menu ${menuAberto ? "aberto" : ""}`} id="menu">
                        <Link to="/#catalogo" onClick={fecharMenu}>Catálogo</Link>
                        <Link to="/#como-funciona" onClick={fecharMenu}>Como funciona</Link>
                        <Link to="/#contato" onClick={fecharMenu}>Contato</Link>
                        <Link to="/meus-pedidos">Meus pedidos</Link>
                        <BotaoTema comTexto />
                        <AreaCliente className="area-cliente-menu" />
                    </nav>
                    <div className="header-acoes">
                        <AreaCliente className="area-cliente" />
                        <BotaoTema />
                        <button type="button" className="btn-carrinho" aria-label="Abrir carrinho"
                            onClick={() => { fecharMenu(); setCarrinhoAberto(true); }}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
                                strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.3a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.2" />
                                <circle cx="9.5" cy="20" r="1.2" />
                                <circle cx="17" cy="20" r="1.2" />
                            </svg>
                            <span className="texto">Carrinho</span>
                            {/* key diferente = elemento novo = a animacao "pulou" roda de novo */}
                            <span key={unidades} className={`contador ${unidades ? "pulou" : ""}`}>{unidades}</span>
                        </button>
                    </div>
                    <button type="button" className="btn-menu" aria-label="Abrir menu" aria-expanded={menuAberto}
                        aria-controls="menu" onClick={() => setMenuAberto(!menuAberto)}><span /></button>
                </div>
            </header>
            <CarrinhoLateral aberto={carrinhoAberto} aoFechar={fecharCarrinho} />
        </>
    );
}
