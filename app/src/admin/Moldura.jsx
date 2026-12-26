/* Barra lateral do painel. No projeto antigo este HTML era repetido em 3 arquivos. */

import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router";
import BotaoTema from "../componentes/BotaoTema.jsx";
import Modal from "../componentes/Modal.jsx";
import { useSessao } from "../contextos/Sessao.jsx";
import { useTitulo } from "../formatos.js";

function Icone({ children }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
    );
}

export default function Moldura() {
    const { sair } = useSessao();
    const [confirmandoSaida, setConfirmandoSaida] = useState(false);

    return (
        <div className="admin">
            <aside className="sidebar">
                <Link to="/admin" className="sidebar-marca">
                    <img src="/imagens/logo.png" alt="" />
                    <span>Ouro Verde<small>Painel</small></span>
                </Link>
                {/* NavLink coloca a classe "active" sozinho no link da tela atual */}
                <nav className="sidebar-nav">
                    <NavLink to="/admin" end>
                        <Icone><rect x="3.5" y="3.5" width="7" height="7" rx="1" /><rect x="13.5" y="3.5" width="7" height="7" rx="1" /><rect x="3.5" y="13.5" width="7" height="7" rx="1" /><rect x="13.5" y="13.5" width="7" height="7" rx="1" /></Icone>
                        Visão geral
                    </NavLink>
                    <NavLink to="/admin/pedidos">
                        <Icone><rect x="5" y="4" width="14" height="17" rx="1.5" /><path d="M9 4V3h6v1M8.5 10h7M8.5 14h7M8.5 18h4" /></Icone>
                        Pedidos
                    </NavLink>
                    <NavLink to="/admin/produtos">
                        <Icone><path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z" /><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9" /></Icone>
                        Produtos
                    </NavLink>
                </nav>
                <div className="sidebar-rodape">
                    <BotaoTema comTexto />
                    <a href="/admin/entrar" className="sidebar-sair"
                        onClick={(e) => { e.preventDefault(); setConfirmandoSaida(true); }}>
                        <Icone><path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14M10 16l-4-4 4-4M6 12h10" /></Icone>
                        Sair
                    </a>
                </div>
            </aside>

            <main className="content"><Outlet /></main>

            {confirmandoSaida && (
                <Modal aoFechar={() => setConfirmandoSaida(false)}>
                    <h2>Sair do painel?</h2>
                    <div className="modal-buttons">
                        <button type="button" className="btn btn-contorno" onClick={() => setConfirmandoSaida(false)}>Cancelar</button>
                        <button type="button" id="confirmLogout" className="btn" onClick={() => sair("admin", "/admin/entrar")}>Sair</button>
                    </div>
                </Modal>
            )}
        </div>
    );
}

export function TopoAdmin({ titulo, children }) {
    useTitulo(`${titulo} · Painel`);
    return (
        <header className="content-topo">
            <div>
                <span className="eyebrow">Painel administrativo</span>
                <h1>{titulo}</h1>
            </div>
            {children && <div className="acoes-topo">{children}</div>}
        </header>
    );
}

/** cartoes: [["Pendentes", 3], ...] */
export function Indicadores({ cartoes }) {
    return (
        <section className="cards">
            {cartoes.map(([nome, valor]) => (
                <div className="card" key={nome}><h3>{nome}</h3><p>{valor ?? "-"}</p></div>
            ))}
        </section>
    );
}
