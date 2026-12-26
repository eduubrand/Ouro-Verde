/* Troca entre tema claro e escuro. As cores de cada tema ficam em estilos/base.css.
   A escolha fica salva no navegador; o index.html aplica antes de a pagina aparecer. */

import { useState } from "react";

const CHAVE = "ouroverde-tema";
const SOL = <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" /></>;
const LUA = <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />;

export default function BotaoTema({ comTexto, className = "" }) {
    const [escuro, setEscuro] = useState(document.documentElement.dataset.tema === "escuro");

    function trocar() {
        const novo = escuro ? "claro" : "escuro";
        document.documentElement.dataset.tema = novo;
        try { localStorage.setItem(CHAVE, novo); } catch { /* navegador sem armazenamento: vale so nesta visita */ }
        setEscuro(!escuro);
    }

    const texto = escuro ? "Tema claro" : "Tema escuro";
    return (
        <button type="button" className={`btn-tema ${className}`} onClick={trocar} title={texto} aria-label={texto}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
                strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{escuro ? SOL : LUA}</svg>
            {comTexto && <span>{texto}</span>}
        </button>
    );
}
