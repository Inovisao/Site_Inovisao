# Colocar o site no ar, do zero

Siga na ordem. Cada passo termina com uma conferência — se ela falhar, pare ali:
o passo seguinte depende dele, e consertar fora de ordem é o que dá confusão.

Separe cerca de duas horas na primeira vez.

## O desenho: o que vai onde, e por quê

São quatro peças, em quatro lugares diferentes:

| Peça | Onde | Por quê |
| --- | --- | --- |
| **Site** (Astro, páginas prontas) | Vercel | São arquivos estáticos: publica a cada push, com pré-visualização por PR |
| **API** (Strapi + painel) | Render (ou Railway/Fly.io/VPS) | Precisa de um Node rodando o tempo todo — **não cabe na Vercel nem no Cloudflare Pages** |
| **Banco** | Neon | Postgres gerenciado, com backup e plano gratuito |
| **Fotos enviadas** | Cloudflare R2 | O disco da API é apagado a cada publicação |

As duas armadilhas clássicas estão nessa tabela: tentar hospedar o Strapi junto
do site (a Vercel e o Cloudflare Pages servem arquivos prontos, não rodam o
Strapi) e deixar as fotos no disco da API (somem na primeira atualização). As peças conversam por endereço, e a ordem abaixo existe para que
cada uma já exista quando a seguinte precisar dela.

---

## Passo 1 — Banco no Neon

1. Crie a conta em [neon.tech](https://neon.tech) e um projeto (região mais perto
   de Campo Grande: `aws-us-east-1`).
2. Copie a *connection string* — algo como
   `postgresql://usuario:senha@ep-algo.us-east-1.aws.neon.tech/neondb?sslmode=require`.
3. Guarde num bloco de notas. Ela é colada no passo 3.

**Confira:** a string termina em `?sslmode=require`. Sem isso, a API não conecta.

---

## Passo 2 — Balde das fotos no Cloudflare R2

1. No painel da Cloudflare: **R2 → Create bucket**, nome `inovisao-midia`.
2. Abra o balde → **Settings → Public access → R2.dev subdomain → Allow**. Copie
   o endereço público (`https://pub-….r2.dev`). É esse endereço que vai parar no
   banco e aparecer no site, então **não mude depois**: as fotos já enviadas
   apontariam para o lugar errado.
3. **R2 → Manage API tokens → Create API token**, permissão *Object Read & Write*,
   só para esse balde. Copie *Access Key ID* e *Secret Access Key* — o segredo
   aparece uma vez só.
4. Anote também o **Account ID** (na barra lateral do R2).

**Confira:** você tem quatro valores — endereço público, Access Key ID, Secret e
Account ID.

---

## Passo 3 — API no Render

1. [render.com](https://render.com) → **New → Web Service** → conecte o
   repositório do GitHub.
2. Configure:
   - **Root Directory:** `backend`
   - **Build Command:** `npm ci && npm run build`
   - **Start Command:** `npm run start`
   - **Instance Type:** o menor plano **pago**. O gratuito dorme depois de 15
     minutos, e o site ficaria sem dados até alguém acordar o servidor.
3. Em **Environment**, cole as variáveis abaixo. Os seis segredos saem de
   `openssl rand -base64 32` — **um valor diferente para cada um**:

   ```ini
   NODE_ENV=production
   APP_KEYS=<dois valores separados por vírgula>
   API_TOKEN_SALT=<valor>
   ADMIN_JWT_SECRET=<valor>
   TRANSFER_TOKEN_SALT=<valor>
   JWT_SECRET=<valor>
   ENCRYPTION_KEY=<valor>

   DATABASE_CLIENT=postgres
   DATABASE_URL=<a string do passo 1>
   DATABASE_SSL=true

   R2_BUCKET=inovisao-midia
   R2_ACCOUNT_ID=<do passo 2>
   R2_ACCESS_KEY_ID=<do passo 2>
   R2_SECRET_ACCESS_KEY=<do passo 2>
   R2_PUBLIC_URL=<endereço público do passo 2>

   INOVISAO_DEV_ADMIN_ENABLED=false
   INOVISAO_DEV_SEED_ENABLED=false
   ```

   `INOVISAO_SITE_ORIGINS` e `INOVISAO_SITE_URL` ficam para o passo 5, quando o
   endereço do site existir.

4. Publique e acompanhe o log até **"Strapi is running"**.

**Confira:** abra `https://sua-api.onrender.com/api/members`. Deve responder
`{"data":[],...}` — lista vazia, e não erro. O banco está de pé e vazio.

---

## Passo 4 — Primeiro acesso ao painel da API

1. Abra `https://sua-api.onrender.com/admin` e crie a conta de administrador. Use
   senha forte e guarde no gerenciador de senhas: **essa conta manda em tudo** e
   não há "esqueci a senha" fácil aqui.
2. Crie a conta de Host do portal (quem audita os cadastros): **Content Manager →
   User → Create entry** e, em *Role*, escolha **Host**.

**Confira:** em **Settings → Users & Permissions → Roles** existem `Candidato`,
`Coordenador` e `Host`. Eles são criados sozinhos na primeira subida.

---

## Passo 5 — Site na Vercel

1. [vercel.com](https://vercel.com) → **Add New → Project** → importe o mesmo
   repositório do GitHub.
2. Configure:
   - **Framework Preset:** Astro
   - **Root Directory:** `frontend` (clique em *Edit* ao lado do caminho)
   - Build e output: deixe como a Vercel sugere (`npm run build`, `dist`)
3. Em **Environment Variables**, adicione — marcando os três ambientes
   (Production, Preview, Development):

   ```ini
   PUBLIC_STRAPI_URL=https://sua-api.onrender.com
   ```

   Essa variável entra no site **no momento do build**: mudou, publique de novo.
4. Publique e anote o endereço (`https://seu-site.vercel.app`, ou o domínio
   próprio, se já estiver apontado).
5. **Volte ao Render** e acrescente, agora que o endereço existe:

   ```ini
   INOVISAO_SITE_ORIGINS=https://inovisao.ucdb.br,https://seu-site.vercel.app
   INOVISAO_SITE_URL=https://inovisao.ucdb.br
   ```

   Sem isso o navegador recusa toda chamada à API e o site aparece vazio, sem
   dizer o motivo. Vale listar os dois endereços: o `.vercel.app` continua
   servindo para testar.

Os cabeçalhos de segurança e o cache dos arquivos com hash vêm de
`frontend/vercel.json`, que já está no repositório — não precisa configurar nada
no painel. (Esse arquivo é lido pela Vercel; Cloudflare Pages e Netlify usariam
um `public/_headers`, que foi removido para não haver duas fontes de verdade.)

**Atenção à conta:** o plano Hobby da Vercel é gratuito, mas é oficialmente para
uso não comercial e tem 100 GB de banda por mês. Para um site de laboratório
universitário costuma servir; se a UCDB considerar uso institucional, o plano Pro
é a opção correta.

**Confira:** abra o site. A página de Integrantes carrega (vazia, porque ainda
não há conteúdo) **sem** erro vermelho no console do navegador (F12 → Console).
Erro de CORS significa `INOVISAO_SITE_ORIGINS` diferente do endereço real —
compare sem a barra no fim. Depois, digite um endereço que não existe
(`/qualquer-coisa`) e confirme que aparece a página 404 **do site**, com a barra
de navegação.

---

## Passo 6 — E-mail

Enquanto este passo não estiver pronto, **não** ligue a confirmação do passo 7:
as contas novas nasceriam sem conseguir entrar.

1. Contrate um provedor de envio (Resend e Brevo têm plano gratuito suficiente) e
   verifique o domínio `inovisao.ucdb.br` no painel dele — é o que autoriza o
   remetente. Com a UCDB no caminho, isso costuma depender da equipe de TI; peça
   cedo, é a parte mais demorada de todo o processo.
2. No Render, acrescente:

   ```ini
   SMTP_HOST=smtp.provedor.com
   SMTP_PORT=587
   SMTP_USERNAME=<do provedor>
   SMTP_PASSWORD=<do provedor>
   SMTP_FROM=nao-responda@inovisao.ucdb.br
   ```

   O `SMTP_FROM` precisa ser um endereço do domínio verificado. Se não for, o
   provedor recusa a mensagem e o cadastro falha com *"Error sending confirmation
   email"*.

**Confira:** no site, portal → "Esqueceu a senha?" → e-mail da conta de Host. A
mensagem chega em segundos, assinada por **Inovisão**, com link para
`.../pt-br/redefinir-senha`. Se não chegar, o log do Render diz o motivo.

---

## Passo 7 — Confirmação de e-mail no cadastro

Só depois do passo 6 funcionando. No Render:

```ini
INOVISAO_EMAIL_CONFIRMATION=true
```

Reinicie o serviço — a opção é aplicada na subida.

**Confira:** crie uma conta de teste pelo site. Aparece "Confira seu e-mail", a
mensagem chega, e o link leva de volta ao portal.

---

## Passo 8 — Entrar com o Google (opcional)

1. **Google Cloud Console → APIs e serviços → Credenciais → Criar credencial →
   ID do cliente OAuth → Aplicativo da Web:**
   - Origem JavaScript autorizada: `https://sua-api.onrender.com`
   - URI de redirecionamento autorizado:
     `https://sua-api.onrender.com/api/connect/google/callback`
2. **Painel do Strapi → Settings → Users & Permissions → Providers → Google:**
   - Enable: ON
   - Client ID e Client Secret: os do passo anterior
   - *The redirect URL to your front-end app:* `https://inovisao.ucdb.br/pt-br/painel`

Os endereços precisam bater **letra por letra** com os do Google, `https://`
incluído — é a causa de quase todo `redirect_uri_mismatch`.

**Confira:** no portal, "Entrar com o Google" leva ao Google e volta ao painel
logado. A conta nasce como Candidato, igual a quem se cadastra pelo formulário:
continua passando pela auditoria.

---

## Passo 9 — Conteúdo e abertura

1. Entre no portal como Host e cadastre os primeiros integrantes, projetos e
   publicações — ou peça que cada um se cadastre e aprove pela aba Auditoria.
2. Envie uma foto por lá e confirme, no R2, que o arquivo apareceu no balde. Se
   apareceu, as fotos sobrevivem às próximas publicações.
3. Abra o site numa janela anônima e percorra: as quatro páginas, nos dois
   idiomas; o menu no celular; o portal pedindo entrada.

---

## Quando der errado

| O que você vê | O que é | O que fazer |
| --- | --- | --- |
| Site carrega, mas sem dado nenhum; console acusa CORS | O endereço do site não está em `INOVISAO_SITE_ORIGINS` | Acrescente o endereço exato, sem barra no fim, e reinicie a API |
| "Error sending confirmation email" no cadastro | Remetente não autorizado, ou SMTP errado | Confira se `SMTP_FROM` é do domínio verificado no provedor |
| Fotos somem depois de uma publicação | As variáveis `R2_*` não estão configuradas | Faça o passo 2 e reenvie as fotos perdidas |
| Miniatura quebrada no painel do Strapi | `R2_PUBLIC_URL` ausente ou diferente do endereço real do balde | Corrija a variável e reinicie |
| `redirect_uri_mismatch` no Google | Endereços diferentes entre Google e Strapi | Compare os dois, caractere a caractere |
| Primeira visita do dia demora muito | Plano gratuito do Render dormindo | Troque para o plano pago |
| O site publicado aponta para a API antiga | `PUBLIC_STRAPI_URL` entra no build | Corrija a variável e publique o site de novo |
| Endereço inexistente mostra a tela de erro da Vercel, não a do site | O `dist/404.html` não está sendo servido | Confirme que o *Root Directory* é `frontend` e que o build gerou `dist/404.html` |

---

## Lista de conferência final

- [ ] `INOVISAO_DEV_ADMIN_ENABLED` e `INOVISAO_DEV_SEED_ENABLED` em `false`
- [ ] Segredos diferentes dos de desenvolvimento, nenhum deles no repositório
- [ ] `NODE_ENV=production` no Render
- [ ] Senha forte na conta de administrador do Strapi
- [ ] Um cadastro de teste percorrido do começo ao fim, com e-mail chegando
- [ ] Uma foto enviada e visível no site
- [ ] Backup do Neon ligado (no plano gratuito, *point-in-time* de 7 dias)

---

## Levar o conteúdo que já existe

Se o SQLite de desenvolvimento já tiver conteúdo que você quer no ar, exporte e
importe com a API apontando para cada banco:

```bash
npm --prefix backend exec strapi export -- --no-encrypt --file ../backup
npm --prefix backend exec strapi import -- --file ../backup.tar.gz
```

As fotos vão junto no pacote, mas são regravadas no destino: com o R2
configurado, elas entram no balde na importação.
