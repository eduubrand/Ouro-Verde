import { Link, Navigate, useSearchParams } from "react-router";
import { chamarApi } from "../api.js";
import BotaoTema from "../componentes/BotaoTema.jsx";
import Campo from "../componentes/Campo.jsx";
import { destinoAposLogin } from "../componentes/ExigeLogin.jsx";
import { useEnvio } from "../componentes/useEnvio.js";
import { useSessao } from "../contextos/Sessao.jsx";
import { useTitulo } from "../formatos.js";

export default function EntrarAdmin() {
    useTitulo("Entrar · Painel");
    const { admin, guardarConta } = useSessao();
    const { enviar, enviando, erro } = useEnvio();
    const [parametros] = useSearchParams();

    if (admin) return <Navigate to={destinoAposLogin(parametros, "/admin")} replace />;

    return (
        <div className="login-admin">
            <section className="login-arte">
                <img src="/imagens/placa.jpg" alt="Ouro Verde Buffet" />
                <p>Pedidos, pagamentos e estoque do Ouro Verde em um só lugar.</p>
            </section>
            <section className="login-form">
                <BotaoTema />
                <span className="eyebrow">Painel administrativo</span>
                <h1>Entrar</h1>
                <p>Acesso restrito à equipe Ouro Verde.</p>
                <form className="form-pilha" onSubmit={(e) => enviar(e, async (dados) =>
                    guardarConta("admin", await chamarApi("/admin/entrar", "POST", dados)))}>
                    <Campo rotulo="E-mail" name="email" type="email" autoComplete="username" required />
                    <Campo rotulo="Senha" name="senha" type="password" autoComplete="current-password" required />
                    <p className="mensagem-erro" role="alert">{erro}</p>
                    <button type="submit" className="btn btn-primario btn-bloco" disabled={enviando}>
                        {enviando ? "Entrando..." : "Entrar"}
                    </button>
                </form>
                <p className="login-rodape"><Link to="/">← Ir para o site</Link></p>
            </section>
        </div>
    );
}
