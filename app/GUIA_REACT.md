# Do HTML + Java para o React: o que mudou

A pasta antiga (`Frontend` + `backend`) continua no projeto. Abra os dois lados e compare.

## A ideia principal

**Antes:** você buscava os dados e *mandava* a página mudar, elemento por elemento.
**No React:** você descreve como a tela é *para cada valor dos dados*. Mudou o dado, o React redesenha.

Contador do carrinho, antes (`Frontend/Js/main.js`):

```js
carrinho.push(item);
salvarCarrinho(carrinho);
document.getElementById("contador").textContent = quantidadeItensCarrinho(carrinho);
// esqueceu de chamar atualizarCarrinho()? a tela fica errada
```

Agora (`src/componentes/Cabecalho.jsx`):

```jsx
const { unidades } = useCarrinho();
<span className="contador">{unidades}</span>
```

Ninguém "atualiza" o contador. Ele *é* o número de unidades.

## Tabela de tradução

| Antes | Agora | Exemplo |
|---|---|---|
| Uma página `.html` | Um componente (função que devolve a tela) | `src/paginas/MeusPedidos.jsx` |
| HTML repetido em cada página | Componente reutilizado | `src/admin/Moldura.jsx` (menu que se repetia em 3 arquivos) |
| `let carrinho = []` | `useState` | `src/contextos/Carrinho.jsx` |
| `getElementById(...).innerHTML = ...` | `{valor}` dentro do JSX | em todo lugar |
| `lista.map(...).join("")` | `lista.map(p => <Cartao key={p.id} />)` | `src/paginas/Inicio.jsx` |
| `escapeHtml(texto)` | Não precisa: o React já protege | |
| `onclick="excluir(5)"` | `onClick={() => excluir(produto)}` | `src/admin/Produtos.jsx` |
| Código solto no fim do arquivo | `useEffect` (roda quando a tela abre) | `src/api.js` |
| `class="btn"` | `className="btn"` | |
| `window.location.href = "x.html"` | `<Link to="/x">` ou `navegar("/x")` | não recarrega a página |
| `localStorage.clienteLogado` | Cookie assinado + contexto `Sessao` | `src/contextos/Sessao.jsx` |
| Controller em Java | Rota do Hono | `servidor/rotas/catalogo.js` |
| `ReservaService.java` | `servidor/reservas.js` | mesmas regras |
| Repository / JPA | SQL escrito à mão | `servidor/banco.js` |

O CSS é praticamente o mesmo, em `src/estilos`.

## As 5 peças do React usadas aqui

1. **Componente:** função com nome em maiúscula que devolve JSX. Usa-se como tag: `<Status valor="PAGO" />`.
2. **Props:** o que se passa para o componente. Em `<Status valor="PAGO" />`, `valor` é uma prop.
3. **`useState`:** memória do componente. `const [filtro, setFiltro] = useState("")`. Chamar `setFiltro` redesenha a tela.
   Nunca mude direto (`filtro = "x"`): o React não percebe.
4. **`useEffect`:** "depois de desenhar, faça isto". Serve para buscar dados ou ligar o teclado.
   A lista no final diz *quando* repetir: `[]` = só ao abrir.
5. **Contexto:** dado que várias telas usam sem passar de mão em mão (carrinho e login).

## Onde fica cada coisa

```
app/
├─ src/              o que roda no navegador (React)
│  ├─ main.jsx       ponto de partida
│  ├─ App.jsx        mapa: qual endereço abre qual tela
│  ├─ api.js         conversa com o servidor
│  ├─ paginas/       telas do cliente
│  ├─ admin/         telas do painel
│  ├─ componentes/   peças reutilizadas
│  ├─ contextos/     carrinho e login
│  └─ estilos/       CSS
├─ servidor/         a API (antes era o Java)
├─ banco/            script para criar um banco vazio
└─ testes/           npm test
```

**Ordem boa para ler:** `Status.jsx` → `CartaoProduto.jsx` → `Inicio.jsx` → `Carrinho.jsx` → `FecharPedido.jsx`.

## Primeiros exercícios

Com `npm run dev` ligado, salve o arquivo e veja a tela mudar na hora.

1. **Fácil:** mude o texto de um dos passos em `PASSOS`, no começo de `Inicio.jsx`.
2. **Médio:** crie uma busca por nome no catálogo. Em `Catalogo` (`Inicio.jsx`):
   ```jsx
   const [busca, setBusca] = useState("");
   // no filtro de "visiveis", acrescente:
   //   && p.nome.toLowerCase().includes(busca.toLowerCase())
   <input type="text" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar" />
   ```
3. **Completo:** adicione uma descrição ao produto. O caminho é: coluna no banco → `servidor/rotas/catalogo.js`
   (consultar, criar e editar) → campo em `admin/Produtos.jsx` → texto em `CartaoProduto.jsx`.

## O que ficou mais seguro

- **Senhas** guardadas como hash. As antigas são convertidas no primeiro login.
- **Painel protegido na API:** antes, quem soubesse o endereço podia mudar pedidos e produtos sem login.
- **Cada cliente só vê os próprios pedidos**, e o preço é sempre calculado no servidor.

## O que ainda não tem

- "Esqueci minha senha" e limite de tentativas de login.
- Envio de foto pelo painel (continua sendo por link).
- Disponibilidade por período: um item usado no dia 20 aparece livre no dia 21.
- Tela para cadastrar espaços/serviços (use o SQL Editor do Neon).
- A chave Pix, o telefone e o e-mail são de exemplo: troque em `PedidoRecebido.jsx` e `Inicio.jsx`.
