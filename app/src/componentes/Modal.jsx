/* Janela por cima da tela. Fecha com Esc ou clicando fora. */

import { useEffect, useRef } from "react";

export default function Modal({ aoFechar, className = "", children }) {
    // Guarda sempre a versao mais nova de aoFechar, sem religar o teclado a cada desenho.
    const fechar = useRef(aoFechar);
    useEffect(() => { fechar.current = aoFechar; });

    useEffect(() => {
        const aoTeclar = (e) => e.key === "Escape" && fechar.current();
        document.addEventListener("keydown", aoTeclar);
        return () => document.removeEventListener("keydown", aoTeclar);
    }, []);

    return (
        <div className="modal show" role="dialog" aria-modal="true"
            onClick={(e) => e.target === e.currentTarget && aoFechar()}>
            <div className={`modal-content ${className}`}>{children}</div>
        </div>
    );
}
