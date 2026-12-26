/* Moldura das telas internas do cliente: cabecalho simples + titulo. O conteudo vem em "children". */

import { Link } from "react-router";
import { useTitulo } from "../formatos.js";
import BotaoTema from "./BotaoTema.jsx";
import Marca from "./Marca.jsx";

export default function PaginaInterna({ aba, sobretitulo, titulo, subtitulo, children }) {
    useTitulo(aba ?? titulo);
    return (
        <>
            <header className="site-header">
                <div className="wrap">
                    <Marca />
                    <Link to="/#catalogo" className="voltar">← Voltar ao catálogo</Link>
                    <BotaoTema />
                </div>
            </header>
            <main className="pagina">
                <div className="wrap">
                    {titulo && (
                        <div className="pagina-titulo">
                            <span className="eyebrow">{sobretitulo}</span>
                            <h1>{titulo}</h1>
                            {subtitulo && <p>{subtitulo}</p>}
                        </div>
                    )}
                    {children}
                </div>
            </main>
        </>
    );
}
