/* Tabela que vira cartoes no celular (o CSS usa o data-label como rotulo).
   colunas: [{ titulo: "Total", celula: (linha) => moeda(linha.total) }] */

export default function Tabela({ colunas, linhas, chave, erro, vazio = "Nada por aqui ainda." }) {
    const aviso = erro ?? (linhas ? (linhas.length === 0 && vazio) : "Carregando...");
    return (
        <table className="tabela responsiva">
            <thead>
                <tr>{colunas.map((c) => <th key={c.titulo}>{c.titulo}</th>)}</tr>
            </thead>
            <tbody>
                {aviso ? (
                    <tr><td colSpan={colunas.length} className={erro ? "celula-erro" : "celula-aviso"}>{aviso}</td></tr>
                ) : linhas.map((linha) => (
                    <tr key={linha[chave]}>
                        {colunas.map((c) => (
                            <td key={c.titulo} data-label={c.titulo}><div>{c.celula(linha)}</div></td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
