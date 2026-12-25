import { useEffect } from "react";
import { useNavigate } from "react-router";
import { useCarrinho } from "../contextos/Carrinho.jsx";
import { moeda } from "../formatos.js";

function ItemCarrinho({ item }) {
    const { mudarQuantidade } = useCarrinho();
    return (
        <div className="item-carrinho">
            <div>
                <strong>{item.nome}</strong>
                <p>{moeda(item.preco)} cada · subtotal {moeda(item.preco * item.quantidade)}</p>
                <div className="controle-quantidade">
                    <button type="button" aria-label="Diminuir"
                        onClick={() => mudarQuantidade(item, item.quantidade - 1)}>−</button>
                    <span>{item.quantidade}</span>
                    <button type="button" aria-label="Aumentar" disabled={item.quantidade >= item.estoque}
                        onClick={() => mudarQuantidade(item, item.quantidade + 1)}>+</button>
                </div>
            </div>
            <button type="button" className="btn-remover" onClick={() => mudarQuantidade(item, 0)}>Remover</button>
        </div>
    );
}

export default function CarrinhoLateral({ aberto, aoFechar }) {
    const { itens, total } = useCarrinho();
    const navegar = useNavigate();

    useEffect(() => {
        document.body.classList.toggle("carrinho-aberto", aberto);
        if (!aberto) return;
        const aoTeclar = (e) => e.key === "Escape" && aoFechar();
        document.addEventListener("keydown", aoTeclar);
        return () => {
            document.removeEventListener("keydown", aoTeclar);
            document.body.classList.remove("carrinho-aberto");
        };
    }, [aberto, aoFechar]);

    return (
        <>
            <div className="carrinho-fundo" onClick={aoFechar} />
            {/* inert: fechado, ninguem chega nos botoes pelo teclado */}
            <aside className="carrinho-lateral" aria-label="Carrinho" inert={!aberto}>
                <div className="carrinho-topo">
                    <h2>Seu carrinho</h2>
                    <button type="button" className="btn-fechar" onClick={aoFechar} aria-label="Fechar carrinho">✕</button>
                </div>
                <div className="itens-carrinho">
                    {itens.length === 0
                        ? <p className="vazio">Seu carrinho está vazio.</p>
                        : itens.map((item) => <ItemCarrinho key={item.id} item={item} />)}
                </div>
                <div className="rodape-carrinho">
                    <div className="total-linha"><span>Total</span><strong>{moeda(total)}</strong></div>
                    <button type="button" className="btn btn-primario btn-bloco" disabled={itens.length === 0}
                        onClick={() => navegar("/finalizar")}>Finalizar pedido</button>
                </div>
            </aside>
        </>
    );
}
