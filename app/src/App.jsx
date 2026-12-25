/* Mapa do site: qual tela aparece em cada endereco. */

import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useLocation, useNavigationType } from "react-router";
import ExigeLogin from "./componentes/ExigeLogin.jsx";
import Entrar from "./paginas/Entrar.jsx";
import FecharPedido from "./paginas/FecharPedido.jsx";
import Inicio from "./paginas/Inicio.jsx";
import MeusPedidos from "./paginas/MeusPedidos.jsx";
import NaoEncontrada from "./paginas/NaoEncontrada.jsx";
import PedidoRecebido from "./paginas/PedidoRecebido.jsx";

// lazy: o painel so e baixado por quem abre /admin; o cliente nao gasta internet com ele.
const AreaAdmin = lazy(() => import("./admin/AreaAdmin.jsx"));

/** Trocar de tela no React nao recarrega a pagina, entao a rolagem e por nossa conta. */
function Rolagem() {
    const { pathname, hash } = useLocation();
    const tipo = useNavigationType();

    useEffect(() => {
        if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
        else if (tipo !== "POP") window.scrollTo({ top: 0, behavior: "instant" });
    }, [pathname, hash, tipo]);

    return null;
}

export default function App() {
    return (
        <>
            <Rolagem />
            <Suspense fallback={null}>
                <Routes>
                    <Route path="/" element={<Inicio />} />
                    <Route path="/entrar" element={<Entrar />} />
                    <Route element={<ExigeLogin tipo="cliente" />}>
                        <Route path="/finalizar" element={<FecharPedido />} />
                        <Route path="/pedido/:id" element={<PedidoRecebido />} />
                        <Route path="/meus-pedidos" element={<MeusPedidos />} />
                    </Route>
                    <Route path="/admin/*" element={<AreaAdmin />} />
                    <Route path="*" element={<NaoEncontrada />} />
                </Routes>
            </Suspense>
        </>
    );
}
