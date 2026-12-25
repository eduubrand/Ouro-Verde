import { Navigate, useSearchParams } from "react-router";
import { chamarApi } from "../api.js";
import Campo from "../componentes/Campo.jsx";
import { destinoAposLogin } from "../componentes/ExigeLogin.jsx";
import PaginaInterna from "../componentes/PaginaInterna.jsx";
import { useEnvio } from "../componentes/useEnvio.js";
import { useSessao } from "../contextos/Sessao.jsx";

function FormLogin() {
    const { guardarConta } = useSessao();
    const { enviar, enviando, erro } = useEnvio();

    return (
        <section className="painel">
            <h2>Já sou cliente</h2>
            <p className="subtitulo">Entre com o e-mail e a senha do seu cadastro.</p>
            <form className="form-pilha" onSubmit={(e) => enviar(e, async (dados) =>
                guardarConta("cliente", await chamarApi("/clientes/entrar", "POST", dados)))}>
                <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" required />
                <Campo rotulo="Senha" name="senha" type="password" autoComplete="current-password" required />
                <p className="mensagem-erro" role="alert">{erro}</p>
                <button type="submit" className="btn btn-primario btn-bloco" disabled={enviando}>
                    {enviando ? "Entrando..." : "Entrar"}
                </button>
            </form>
        </section>
    );
}

function FormCadastro() {
    const { guardarConta } = useSessao();
    const { enviar, enviando, erro } = useEnvio();

    return (
        <section className="painel">
            <h2>Primeira vez aqui?</h2>
            <p className="subtitulo">Leva menos de um minuto. Campos com * são obrigatórios.</p>
            <form className="form-grade" onSubmit={(e) => enviar(e, async (dados) =>
                guardarConta("cliente", await chamarApi("/clientes", "POST", dados)))}>
                <Campo className="inteiro" rotulo="Nome completo *" name="nome" autoComplete="name" maxLength={150} required />
                <Campo rotulo="CPF ou CNPJ *" name="cpfCnpj" inputMode="numeric" maxLength={20} required />
                <Campo rotulo="Telefone" name="telefone" inputMode="tel" autoComplete="tel" maxLength={20} />
                <Campo rotulo="E-mail *" name="email" type="email" autoComplete="email" maxLength={150} required />
                <Campo rotulo="Senha * (mín. 6)" name="senha" type="password" minLength={6} autoComplete="new-password" required />

                <p className="subtitulo-form">Endereço · usado quando o pedido é para entrega</p>
                <Campo rotulo="Rua" name="rua" maxLength={150} />
                <Campo rotulo="Número" name="numero" maxLength={20} />
                <Campo rotulo="Bairro" name="bairro" maxLength={100} />
                <Campo rotulo="Cidade" name="cidade" maxLength={100} />
                <Campo rotulo="CEP" name="cep" inputMode="numeric" maxLength={20} />

                <p className="mensagem-erro inteiro" role="alert">{erro}</p>
                <div className="inteiro">
                    <button type="submit" className="btn btn-contorno btn-bloco" disabled={enviando}>
                        {enviando ? "Criando..." : "Criar conta"}
                    </button>
                </div>
            </form>
        </section>
    );
}

export default function Entrar() {
    const { cliente } = useSessao();
    const [parametros] = useSearchParams();

    // Assim que o login da certo, "cliente" muda, esta tela redesenha e cai aqui.
    if (cliente) return <Navigate to={destinoAposLogin(parametros, "/")} replace />;

    return (
        <PaginaInterna aba="Entrar" sobretitulo="Sua conta" titulo="Entre ou crie sua conta"
            subtitulo="Você precisa estar logado para fechar pedidos e acompanhar os que já fez.">
            <div className="login-grade">
                <FormLogin />
                <FormCadastro />
            </div>
        </PaginaInterna>
    );
}
