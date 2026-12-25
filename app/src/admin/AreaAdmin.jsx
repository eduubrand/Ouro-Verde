/* Todas as telas que comecam com /admin. */

import { Route, Routes } from "react-router";
import ExigeLogin from "../componentes/ExigeLogin.jsx";
import NaoEncontrada from "../paginas/NaoEncontrada.jsx";
import EntrarAdmin from "./EntrarAdmin.jsx";
import Moldura from "./Moldura.jsx";
import Pedidos from "./Pedidos.jsx";
import Produtos from "./Produtos.jsx";
import VisaoGeral from "./VisaoGeral.jsx";

export default function AreaAdmin() {
    return (
        <Routes>
            <Route path="entrar" element={<EntrarAdmin />} />
            <Route element={<ExigeLogin tipo="admin" />}>
                <Route element={<Moldura />}>
                    <Route index element={<VisaoGeral />} />
                    <Route path="pedidos" element={<Pedidos />} />
                    <Route path="produtos" element={<Produtos />} />
                </Route>
            </Route>
            <Route path="*" element={<NaoEncontrada />} />
        </Routes>
    );
}
