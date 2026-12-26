# Colocar o Ouro Verde (React) no ar, de graça

Antes eram 3 serviços: Netlify (site), Render (API em Java) e Neon (banco).
Agora são 2, os dois grátis: **Cloudflare Workers** (site + API juntos) e **Neon** (o mesmo banco que você já usa).

- **Não dorme.** Só o banco descansa depois de 5 minutos parado, e acorda em cerca de um segundo.
- **Uso comercial:** não há proibição nos [termos da plataforma](https://www.cloudflare.com/service-specific-terms-developer-platform/)
  (a Vercel grátis, por exemplo, proíbe).
- **Endereço:** o grátis termina em `.workers.dev`. Para um só seu, veja o passo 8 (única parte paga).

**Limites do grátis:** [100 mil acessos à API por dia e 10 ms de processamento em cada um](https://developers.cloudflare.com/workers/platform/pricing/);
no Neon, [1 GB e 100 horas de processamento por mês](https://neon.com/pricing).
Passando do limite, o serviço para até renovar. Não vira cobrança.

## 1. Testar no computador (sem Docker)

Abra um terminal **dentro da pasta `app`** e rode:

```powershell
npm install
```

```powershell
npm run dev
```

Abra <http://localhost:5173> (site) e <http://localhost:5173/admin> (painel).
O banco local é criado sozinho na pasta `dados-locais`, separado do Neon. Para zerar, pare o site e apague essa pasta.

Contas do banco local: `admin@ouroverde.com` / `123456` e `larissa@email.com` / `senha123`.

## 2. Preparar o Neon

No **SQL Editor** do Neon, rode só esta linha. Ela liga a função que protege as senhas e não mexe nos seus dados:

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;
```

Rode também esta. Ela cria o lugar onde fica salvo o endereço de cada evento (está em `banco/atualizar-banco.sql`):

```sql
ALTER TABLE reserva ADD COLUMN IF NOT EXISTS endereco_entrega VARCHAR(300);
```

**Não rode** o `banco/criar-banco.sql`: ele é só para banco vazio, e as suas tabelas já existem.

## 3. Colocar os dados reais do buffet

Já preenchidos em 25/12/2026. Se mudarem, os lugares são estes:

- **Chave Pix:** `src/paginas/PedidoRecebido.jsx`. **Com a chave errada, o cliente paga para outra pessoa.**
- **Telefone e e-mail:** `src/paginas/Inicio.jsx`, no rodapé. O telefone aparece duas vezes na mesma linha.

## 4. Enviar para o GitHub

1. Rode o comando abaixo. Ele cria na Área de Trabalho a pasta `Enviar para o GitHub`, só com o que precisa ir
   (sem `node_modules` e outros arquivos pesados). O projeto original não muda.

   ```powershell
   robocopy "$HOME\Desktop\Ouro Verde\app" "$HOME\Desktop\Enviar para o GitHub\app" /MIR /XD node_modules dados-locais dist .wrangler /XF .env .dev.vars
   ```

2. No GitHub, abra o repositório **do Ouro Verde** e clique em **Add file → Upload files**.
3. Abra a pasta `Enviar para o GitHub`, arraste a pasta `app` inteira para a página e clique em **Commit changes**.
4. Confira: o repositório deve mostrar uma pasta `app`, com `package.json` e `wrangler.jsonc` dentro.

## 5. Criar o projeto na Cloudflare

1. Crie uma conta em <https://dash.cloudflare.com>.
2. Vá em **Workers & Pages → Create application → GitHub** e entre na sua conta do GitHub.
   Quando ele perguntar, libere **só o repositório do Ouro Verde**.
3. Escolha o repositório e preencha:

| Campo | Valor |
|---|---|
| Nome do projeto | `ouro-verde` (igual ao `name` do `wrangler.jsonc`, senão a publicação falha) |
| Git branch | o nome que aparece no alto do repositório no GitHub (`main` ou `master`) |
| Root directory | `app` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |

4. Clique em **Save and Deploy**. O site abre, mas ainda sem produtos: falta o passo 6.

## 6. Ligar no banco

No projeto: **Settings → Variables and Secrets → Add**. Crie as duas com o tipo **Secret** e clique em **Deploy**:

| Nome | Valor |
|---|---|
| `DATABASE_URL` | O endereço do Neon (botão **Connect**), no formato `postgresql://usuario:senha@.../neondb?sslmode=require`. **Sem** `jdbc:` na frente. |
| `SESSAO_SEGREDO` | Um texto longo e aleatório. Gere com o comando abaixo. |

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Confira se as duas ficaram como **Secret**. As de tipo Text podem ser apagadas quando o site é publicado de novo.

Cuidado: existe outra tela parecida, **Build variables**. Não é essa.

Agora confira, no endereço `https://ouro-verde.SEU-NOME.workers.dev`:

- `/api/materiais` mostra os produtos → API e banco funcionando.
- `/` → site. `/admin` → painel. Teste o login também.

Deu erro? Abra **Logs** no projeto. "Falta a variavel..." é o passo 6; "function crypt" é o passo 2.

## 7. Antes de divulgar para os clientes

1. **Troque a senha do admin.** A `123456` está escrita no GitHub. No **SQL Editor** do Neon:

   ```sql
   UPDATE administrador SET senha = 'SUA-SENHA-NOVA' WHERE email = 'admin@ouroverde.com';
   ```

   Em seguida **entre no painel uma vez**: no primeiro login o sistema troca a senha por um código (hash).
2. **Confira produtos, preços e estoque** no painel e faça um pedido de teste (depois cancele no painel).
3. **Desligue o sistema antigo.** Depois que alguém entra no novo, a senha dessa conta não funciona mais no antigo.
   Suspenda o `ouro-verde-api` no Render e apague o site no Netlify.
4. **Troque a senha do banco.** No Neon, redefina a senha do usuário do banco, copie o endereço novo e atualize
   `DATABASE_URL` na Cloudflare (passo 6). Faça depois de desligar o antigo, porque ele usa a senha atual.

## 8. Endereço próprio (opcional, cerca de R$ 40 por ano)

1. Registre o domínio em <https://registro.br>.
2. Na Cloudflare, adicione o domínio (plano **Free**). Ela mostra dois **servidores DNS**.
3. No registro.br, troque os servidores DNS do domínio por esses dois. Pode levar algumas horas.
4. No projeto: **Settings → Domains & Routes → Add → Custom Domain** e digite o domínio.

O HTTPS é automático.

## Atualizar o site

Repita o passo 4. Assim que os arquivos mudam no GitHub, a Cloudflare publica de novo sozinha.
