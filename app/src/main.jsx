/* Primeiro arquivo que roda no navegador: coloca o <App> dentro da div "raiz" do index.html. */

import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App.jsx";
import { CarrinhoProvider } from "./contextos/Carrinho.jsx";
import { SessaoProvider } from "./contextos/Sessao.jsx";
import "./estilos/base.css";
import "./estilos/site.css";
import "./estilos/admin.css";

createRoot(document.getElementById("raiz")).render(
    <BrowserRouter>
        <SessaoProvider>
            <CarrinhoProvider>
                <App />
            </CarrinhoProvider>
        </SessaoProvider>
    </BrowserRouter>
);
