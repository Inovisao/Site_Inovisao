# Colocar no ar

O projeto são duas peças: o **site** (Astro, arquivos estáticos) e a **API**
(Strapi + banco). O site pode ir para qualquer hospedagem de estáticos
(Cloudflare Pages, Vercel, Netlify); a API precisa de um lugar que rode Node e de
um Postgres.

Cada seção abaixo é independente: dá para trocar só o banco, ou só o e-mail, sem
mexer no resto.

## 1. Banco: Postgres (Neon, Cloudflare ou outro)

O padrão de desenvolvimento é SQLite, um arquivo em `backend/.tmp/data.db`. Ele
não serve para produção: some a cada reimplantação e não aguenta dois processos.

No provedor (Neon, por exemplo), crie o banco e copie a string de conexão. Na
API, defina:

```ini
DATABASE_CLIENT=postgres
DATABASE_URL=postgres://usuario:senha@host/banco?sslmode=require
DATABASE_SSL=true
```

O driver (`pg`) já está instalado. O Strapi cria as tabelas sozinho na primeira
subida; não há migração para rodar à mão.

Para levar o conteúdo que já existe no SQLite, use a exportação do próprio
Strapi, com a API apontando para cada banco:

```bash
npm --prefix backend exec strapi export -- --no-encrypt --file ../backup
npm --prefix backend exec strapi import -- --file ../backup.tar.gz
```

## 2. Quem pode falar com a API

A API só aceita chamadas do navegador vindas das origens declaradas — sem isso,
qualquer site poderia usar a API em nome de quem está logado. Defina o endereço
público do site (sem barra no fim), separando por vírgula se houver mais de um:

```ini
INOVISAO_SITE_ORIGINS=https://inovisao.ucdb.br,https://www.inovisao.ucdb.br
```

Se o site não carregar dado nenhum depois de publicar, é quase sempre isto: o
navegador mostra erro de CORS no console. Em desenvolvimento as portas locais já
são aceitas e não é preciso configurar nada (`backend/config/middlewares.ts`).

No site, aponte para a API no momento do build:

```ini
PUBLIC_STRAPI_URL=https://api.inovisao.ucdb.br
```

## 3. E-mail (SMTP)

Sem isto, o Strapi tenta entregar pela própria máquina e as mensagens viram spam
— ou desaparecem. Contrate um provedor (Resend, Brevo, Mailgun, Amazon SES, a
conta de e-mail da universidade…) e preencha:

```ini
SMTP_HOST=smtp.provedor.com
SMTP_PORT=587
SMTP_USERNAME=...
SMTP_PASSWORD=...
SMTP_FROM=nao-responda@inovisao.ucdb.br
```

O remetente precisa ser um endereço que o provedor autorize, senão a mensagem
sai daqui e é recusada do outro lado. Enquanto `SMTP_HOST` estiver vazio, nada
muda em relação a hoje.

## 4. Confirmação de e-mail no cadastro

Só ligue **depois** que o SMTP estiver funcionando: sem envio, a conta nova nasce
sem conseguir entrar.

```ini
INOVISAO_EMAIL_CONFIRMATION=true
INOVISAO_SITE_URL=https://inovisao.ucdb.br
```

A opção é aplicada na subida da API (`backend/src/utils/authSettings.ts`), então
basta reiniciar. A pessoa recebe o link, clica e volta para `/pt-br/painel`; até
lá, a tela de cadastro mostra "Confira seu e-mail" em vez de entrar direto.

## 4b. Esqueci a senha

Não precisa de configuração própria: com `INOVISAO_SITE_URL` definido, a subida
já aponta o link do e-mail para `/pt-br/redefinir-senha` no site (a página existe
nos dois idiomas). Sem SMTP, o pedido é aceito mas nenhum e-mail sai — por isso
esta função só funciona de verdade depois da seção 3.

## 5. Entrar com o Google

O botão já existe no painel de login. Faltam duas configurações, uma em cada
console:

**No Google Cloud Console** — APIs e serviços → Credenciais → Criar credencial →
ID do cliente OAuth → Aplicativo da Web:

- Origem JavaScript autorizada: `https://api.inovisao.ucdb.br`
- URI de redirecionamento autorizado:
  `https://api.inovisao.ucdb.br/api/connect/google/callback`

Guarde o *Client ID* e o *Client secret*.

**No admin do Strapi** — Settings → Users & Permissions → Providers → Google:

- Enable: ON
- Client ID e Client Secret: os do passo anterior
- The redirect URL to your front-end app: `https://inovisao.ucdb.br/pt-br/painel`

É esse último endereço que fecha o ciclo: o site recebe o token na URL, troca por
uma sessão e limpa o endereço (`frontend/src/lib/auth.ts`).

Quem entra pelo Google cai no papel padrão (Candidato), igual a quem se cadastra
pelo formulário — ou seja, continua passando pela auditoria antes de aparecer no
site.

## 6. Variáveis, em uma lista

Da API (`backend/.env`, a partir de `backend/.env.example`):

| Variável | Para quê |
| --- | --- |
| `APP_KEYS`, `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `TRANSFER_TOKEN_SALT`, `JWT_SECRET`, `ENCRYPTION_KEY` | Segredos do Strapi; gere valores novos por ambiente |
| `DATABASE_CLIENT`, `DATABASE_URL`, `DATABASE_SSL` | Banco (seção 1) |
| `INOVISAO_SITE_ORIGINS` | Quem pode chamar a API (seção 2) |
| `SMTP_*` | Envio de e-mail (seção 3) |
| `INOVISAO_EMAIL_CONFIRMATION`, `INOVISAO_SITE_URL` | Confirmação no cadastro (seção 4) |
| `INOVISAO_DEV_ADMIN_ENABLED`, `INOVISAO_DEV_SEED_ENABLED` | **Só desenvolvimento.** Em produção, deixe `false`: criam conta e dados de demonstração |

Do site (ambiente de build):

| Variável | Para quê |
| --- | --- |
| `PUBLIC_STRAPI_URL` | Endereço da API |

## 7. Antes de anunciar

- `npm --prefix backend test` e `./scripts/e2e.sh` passam (o GitHub Actions roda
  os dois a cada PR).
- A conta de Host de produção existe e tem senha forte — e
  `INOVISAO_DEV_ADMIN_ENABLED` está `false`.
- Abrir o site em uma janela anônima: as páginas públicas carregam, o menu abre,
  o login aparece.
- Criar uma conta de teste e aprová-la pela auditoria, para ver o ciclo inteiro
  funcionando com o banco e o e-mail de verdade.
