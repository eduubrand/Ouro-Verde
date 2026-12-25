/* Carrinho compartilhado entre o catalogo, a gaveta lateral e o fechamento do pedido.
   Cada item: { id, nome, preco, estoque, quantidade } */

import { createContext, useCallback, useContext, useEffect, useState } from "react";

const CarrinhoContexto = createContext(null);
const CHAVE = "ouroverde-carrinho";

function lerSalvo() {
    try {
        const salvo = JSON.parse(localStorage.getItem(CHAVE));
        return Array.isArray(salvo) ? salvo : [];
    } catch {
        return [];
    }
}

export function CarrinhoProvider({ children }) {
    const [itens, setItens] = useState(lerSalvo);

    // Toda vez que "itens" muda, salva no navegador. Assim nao se perde ao recarregar.
    useEffect(() => { localStorage.setItem(CHAVE, JSON.stringify(itens)); }, [itens]);

    /** Quantidade 0 remove. Nunca passa do estoque. */
    function mudarQuantidade(produto, quantidade) {
        const nova = Math.min(quantidade, produto.estoque);
        setItens((atuais) => {
            if (nova <= 0) return atuais.filter((i) => i.id !== produto.id);
            const { id, nome, preco, estoque } = produto;
            const item = { id, nome, preco, estoque, quantidade: nova };
            return atuais.some((i) => i.id === id)
                ? atuais.map((i) => (i.id === id ? item : i))
                : [...atuais, item];
        });
    }

    /** O catalogo chegou: atualiza preco e estoque e tira o que nao existe mais. */
    const conferirComCatalogo = useCallback((produtos) => {
        setItens((atuais) => atuais.flatMap((item) => {
            const p = produtos.find((produto) => produto.id === item.id);
            if (!p || p.estoque <= 0) return [];
            return [{ ...item, nome: p.nome, preco: p.preco, estoque: p.estoque,
                      quantidade: Math.min(item.quantidade, p.estoque) }];
        }));
    }, []);

    const valor = {
        itens,
        total: itens.reduce((soma, i) => soma + i.preco * i.quantidade, 0),
        unidades: itens.reduce((soma, i) => soma + i.quantidade, 0),
        quantidadeDe: (id) => itens.find((i) => i.id === id)?.quantidade ?? 0,
        mudarQuantidade,
        conferirComCatalogo,
        esvaziar: () => setItens([])
    };
    return <CarrinhoContexto value={valor}>{children}</CarrinhoContexto>;
}

export const useCarrinho = () => useContext(CarrinhoContexto);
