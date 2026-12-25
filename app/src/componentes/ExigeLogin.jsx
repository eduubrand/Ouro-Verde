/* Protege telas: sem login, manda para a tela de entrar.
   (A API tambem confere; isto aqui e so para a navegacao ficar certa.) */

import { Navigate, Outlet, useLocation } from "react-router";
import { useSessao } from "../contextos/Sessao.jsx";

export default function ExigeLogin({ tipo }) {
    const sessao = useSessao();
    const { pathname, search } = useLocation();

    if (sessao.carregando) return null;
    if (!sessao[tipo]) {
        const login = tipo === "admin" ? "/admin/entrar" : "/entrar";
        return <Navigate to={`${login}?voltar=${encodeURIComponent(pathname + search)}`} replace />;
    }
    return <Outlet />; // Outlet = a tela que estava sendo aberta
}

/** Para onde ir depois do login. So aceita enderecos do proprio site. */
export function destinoAposLogin(parametros, padrao) {
    const voltar = parametros.get("voltar") ?? "";
    return /^\/[a-z]/.test(voltar) ? voltar : padrao;
}
