import { Link } from "react-router";
import PaginaInterna from "../componentes/PaginaInterna.jsx";

export default function NaoEncontrada() {
    return (
        <PaginaInterna aba="Página não encontrada" sobretitulo="Erro 404" titulo="Página não encontrada"
            subtitulo="O endereço pode ter mudado ou sido digitado errado.">
            <Link to="/" className="btn btn-primario">Ir para o início</Link>
        </PaginaInterna>
    );
}
