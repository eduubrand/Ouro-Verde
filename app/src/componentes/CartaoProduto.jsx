import { useState } from "react";
import { useCarrinho } from "../contextos/Carrinho.jsx";
import { moeda } from "../formatos.js";

export default function CartaoProduto({ produto }) {
    const [fotoQuebrou, setFotoQuebrou] = useState(false);
    const { quantidadeDe, mudarQuantidade } = useCarrinho();

    const noCarrinho = quantidadeDe(produto.id);
    const esgotado = produto.estoque <= 0;
    const noLimite = noCarrinho >= produto.estoque;

    let textoBotao = "Adicionar ao carrinho";
    if (esgotado) textoBotao = "Indisponível";
    else if (noLimite) textoBotao = "Todas no carrinho";
    else if (noCarrinho) textoBotao = `Adicionar mais (${noCarrinho})`;

    return (
        <article className="produto">
            {produto.imagem && !fotoQuebrou
                ? <img className="produto-foto" src={produto.imagem} alt={produto.nome} loading="lazy"
                    onError={() => setFotoQuebrou(true)} />
                : <div className="produto-foto sem-foto" />}
            <div className="produto-info">
                <span className="eyebrow">{produto.categoria}</span>
                <h3>{produto.nome}</h3>
                <p className="produto-preco">{moeda(produto.preco)} <small>/ unidade</small></p>
                <p className={`produto-estoque ${esgotado ? "esgotado" : ""}`}>
                    {esgotado ? "Indisponível no momento" : `${produto.estoque} unidades no estoque`}
                </p>
                <button type="button" className="btn btn-contorno" disabled={noLimite}
                    onClick={() => mudarQuantidade(produto, noCarrinho + 1)}>{textoBotao}</button>
            </div>
        </article>
    );
}
