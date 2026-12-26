import { useRef, useState } from "react";
import { chamarApi, useDados } from "../api.js";
import Campo from "../componentes/Campo.jsx";
import Tabela from "../componentes/Tabela.jsx";
import { useEnvio } from "../componentes/useEnvio.js";
import { moeda } from "../formatos.js";
import { Indicadores, TopoAdmin } from "./Moldura.jsx";

/** Serve para criar (produto = null) e para editar. */
function FormProduto({ produto, categorias, aoSalvar, aoCancelar }) {
    const { enviar, enviando, erro } = useEnvio();

    const salvar = (evento) => enviar(evento, async (campos, formulario) => {
        // Formulario sempre devolve texto; a API espera numeros.
        const dados = {
            nome: campos.nome, imagem: campos.imagem,
            preco: Number(campos.preco), estoque: Number(campos.estoque), idCategoria: Number(campos.idCategoria)
        };
        if (produto) {
            const salvarProduto = (extra) => chamarApi(`/materiais/${produto.id}`, "PUT", { ...dados, ...extra });
            try {
                await salvarProduto();
            } catch (e) {
                // Estoque menor que o ja reservado: pode ser verdade (peca quebrou), entao so avisa.
                if (e.status !== 409 || !window.confirm(`${e.message}\n\nSalvar mesmo assim?`)) throw e;
                await salvarProduto({ confirmarEstoque: true });
            }
        } else await chamarApi("/materiais", "POST", dados);
        formulario.reset();
        aoSalvar();
    });

    return (
        <form onSubmit={salvar}>
            <div className="form-grid">
                <Campo rotulo="Nome do produto *" name="nome" defaultValue={produto?.nome} maxLength={100} required />
                <Campo rotulo="Categoria *">
                    {(id) => (
                        <select id={id} name="idCategoria" defaultValue={produto?.idCategoria ?? ""} required>
                            <option value="">Selecione...</option>
                            {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                        </select>
                    )}
                </Campo>
                <Campo rotulo="Preço por unidade (R$) *" name="preco" type="number" min="0" step="0.01" inputMode="decimal"
                    defaultValue={produto?.preco} required />
                <Campo rotulo="Estoque total (unidades) *" name="estoque" type="number" min="0" step="1" inputMode="numeric"
                    defaultValue={produto?.estoque} required />
                <Campo className="inteiro" rotulo="Imagem (link)" name="imagem" type="url" placeholder="https://..."
                    defaultValue={produto?.imagem ?? ""} maxLength={255} />
                <p className="mensagem-erro inteiro" role="alert">{erro}</p>
            </div>
            <div className="form-botoes">
                <button type="submit" className="btn btn-primario" disabled={enviando}>
                    {produto ? "Salvar alterações" : "Adicionar produto"}
                </button>
                {produto && <button type="button" className="btn btn-contorno" onClick={aoCancelar}>Cancelar edição</button>}
            </div>
        </form>
    );
}

function Categorias({ categorias, aoMudar, executar }) {
    const { enviar, enviando, erro } = useEnvio();

    function renomear(categoria) {
        const nome = window.prompt("Novo nome da categoria:", categoria.nome)?.trim();
        if (nome) executar(`/categorias/${categoria.id}`, "PUT", { nome });
    }

    return (
        <section className="form-container">
            <div className="painel-topo"><h2>Categorias</h2></div>
            <form className="form-inline" onSubmit={(e) => enviar(e, async (dados, formulario) => {
                await chamarApi("/categorias", "POST", dados);
                formulario.reset();
                aoMudar();
            })}>
                <Campo rotulo="Nova categoria" name="nome" placeholder="Ex.: Louças" maxLength={100} required />
                <button type="submit" className="btn btn-primario" disabled={enviando}>Adicionar</button>
            </form>
            <p className="mensagem-erro" role="alert">{erro}</p>
            <div className="categorias-lista">
                {categorias.map((c) => (
                    <span className="categoria-chip" key={c.id}>
                        {c.nome}
                        <button type="button" title="Renomear" aria-label={`Renomear ${c.nome}`} onClick={() => renomear(c)}>✎</button>
                        <button type="button" title="Excluir" aria-label={`Excluir ${c.nome}`} onClick={() =>
                            window.confirm(`Excluir a categoria "${c.nome}"?`) && executar(`/categorias/${c.id}`, "DELETE")}>✕</button>
                    </span>
                ))}
            </div>
        </section>
    );
}

export default function Produtos() {
    const { dados: produtos, erro, recarregar: recarregarProdutos } = useDados("/materiais");
    const { dados: categorias, recarregar: recarregarCategorias } = useDados("/categorias");
    const [editando, setEditando] = useState(null); // produto em edicao, ou null
    const formulario = useRef(null); // referencia ao elemento da tela, para rolar ate ele

    function recarregar() {
        recarregarProdutos();
        recarregarCategorias();
    }

    /** Acoes de um clique (excluir, renomear): se a API recusar, mostra o motivo. */
    async function executar(caminho, metodo, dados) {
        try {
            await chamarApi(caminho, metodo, dados);
            recarregar();
        } catch (e) {
            window.alert(e.message);
        }
    }

    function editar(produto) {
        setEditando(produto);
        formulario.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    async function excluir(produto) {
        if (!window.confirm(`Excluir "${produto.nome}"?`)) return;
        await executar(`/materiais/${produto.id}`, "DELETE");
        if (editando?.id === produto.id) setEditando(null);
    }

    const colunas = [
        { titulo: "#", celula: (p) => p.id },
        { titulo: "Imagem", celula: (p) => (p.imagem ? <img className="miniatura" src={p.imagem} alt="" loading="lazy" /> : "-") },
        { titulo: "Nome", celula: (p) => p.nome },
        { titulo: "Categoria", celula: (p) => p.categoria },
        { titulo: "Preço", celula: (p) => moeda(p.preco) },
        { titulo: "Estoque", celula: (p) => p.estoque },
        {
            titulo: "Ação", celula: (p) => (
                <div className="acoes-celula">
                    <button type="button" className="btn-action" onClick={() => editar(p)}>Editar</button>
                    <button type="button" className="btn-action excluir" onClick={() => excluir(p)}>Excluir</button>
                </div>
            )
        }
    ];

    return (
        <>
            <TopoAdmin titulo="Produtos e categorias" />
            <Indicadores cartoes={[
                ["Produtos cadastrados", produtos?.length],
                ["Sem estoque", produtos?.filter((p) => p.estoque <= 0).length],
                ["Categorias", categorias?.length]
            ]} />
            <section className="form-container" ref={formulario}>
                <div className="painel-topo"><h2>{editando ? `Editando produto #${editando.id}` : "Novo produto"}</h2></div>
                {/* key: ao trocar de produto, o React monta um formulario novo, ja preenchido */}
                {categorias && <FormProduto key={editando?.id ?? "novo"} produto={editando} categorias={categorias}
                    aoSalvar={() => { setEditando(null); recarregar(); }} aoCancelar={() => setEditando(null)} />}
            </section>
            <section className="table-container">
                <div className="painel-topo"><h2>Produtos cadastrados</h2></div>
                <Tabela colunas={colunas} linhas={produtos} chave="id" erro={erro} vazio="Nenhum produto cadastrado." />
            </section>
            {categorias && <Categorias categorias={categorias} aoMudar={recarregar} executar={executar} />}
        </>
    );
}
