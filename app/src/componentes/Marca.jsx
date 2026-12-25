import { Link } from "react-router";

export default function Marca() {
    return (
        <Link to="/" className="marca">
            <img src="/imagens/logo.png" alt="Ouro Verde Buffet" />
            <span>Ouro Verde<small>Buffet &amp; Locação</small></span>
        </Link>
    );
}
