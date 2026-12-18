# Colocar o site no ar

> **Quer só subir para testar, agora?** Vá para [publicar-agora.md](publicar-agora.md):
> é o mesmo caminho, encurtado, com os valores já preenchidos e sem o que não
> faz falta num teste. Este documento aqui é a referência completa.

Roteiro de ponta a ponta, do repositório ao site publicado. Siga na ordem: cada
serviço precisa de um endereço ou de uma chave do anterior.

Separe cerca de duas horas na primeira vez. Depois disso, publicar uma mudança é
só dar `git push`.

## As quatro hospedagens

| Serviço | O que guarda | Por que não dá para juntar |
| --- | --- | --- |
| **Neon** | O banco (Postgres) | O Strapi precisa de um banco que não seja apagado |
| **Cloudflare R2** | As fotos enviadas pelo portal | O disco da API é descartado a cada publicação |
| **Render** | A API e o painel do Strapi | Precisa de um Node rodando o tempo todo |
| **Vercel** (ou Cloudflare Pages) | O site (páginas prontas) | Serve arquivos estáticos, e é tudo o que o site é |

A ordem abaixo é Neon → R2 → Render → Pages porque é assim que as chaves e os
endereços nascem: o Render precisa do banco e do balde; o site precisa da API; e
a API, no fim, precisa saber o endereço do site.

R2 e Pages são o mesmo serviço (Cloudflare): são três contas no total, com um
painel a menos para quem mantiver o site depois.

Duas armadilhas conhecidas, já evitadas por este roteiro: **o Strapi não roda no
Cloudflare Pages** (ele publica arquivos prontos, não um servidor Node — por isso
a API fica no Render) e **as fotos não podem ficar no disco da API** (somem na
primeira atualização, com o banco ainda apontando para elas).

### Antes de começar

- Acesso de administrador ao repositório no GitHub.
- Um gerenciador de senhas aberto: você vai gerar segredos que não aparecem de novo.
- Decidido qual domínio o site vai usar (`inovisao.ucdb.br` ou o endereço
  provisório `.pages.dev`). Dá para começar no provisório e trocar depois.

---

## Antes de tudo: o repositório está numa organização sem dono

O único dono da organização no GitHub faleceu, e **ninguém pode aprovar a
instalação de apps de terceiros** — é isso que Render, Vercel e Cloudflare Pages
pedem para ler o repositório. Enquanto a titularidade não for resolvida com o
suporte do GitHub, os passos abaixo que dizem "conecte o repositório" não vão
funcionar.

O caminho que funciona hoje passa por dentro do próprio repositório, onde o
GitHub Actions roda sem precisar de aprovação de ninguém:

- **A API** é publicada como imagem no GHCR e o host só puxa a imagem — ver
  [docker.md](docker.md), que também traz o `docker compose` para subir tudo na
  sua máquina antes.
- **O site** é publicado por token pelo Actions (`wrangler pages deploy`), sem
  conectar o Pages ao Git.

O resto deste roteiro (banco, fotos, e-mail, Google, variáveis) vale igual nos
dois caminhos. Os índices do banco e a passagem do SQLite para o Postgres estão
em [banco.md](banco.md).

## 1. Neon — o banco

1. Crie a conta em [neon.tech](https://neon.tech) e um projeto. Região: a mais
   perto de Campo Grande (`aws-us-east-1`).
2. Copie a *connection string*, algo como:
   `postgresql://usuario:senha@ep-algo.us-east-1.aws.neon.tech/neondb?sslmode=require`
3. Guarde. Ela é colada no passo 3 (Render).
4. Confira em **Settings → Backups** que a retenção *point-in-time* está ligada
   (no plano gratuito, 7 dias).

**Confere:** a string termina em `?sslmode=require`. Sem isso a API não conecta.

---

## 2. Cloudflare R2 — as fotos (pode ficar para depois)

Sem o balde, as fotos enviadas pelo portal ficam no próprio banco (até 10 MB
cada, 300 MB no total) e sobrevivem às publicações. O total se ajusta em
`INOVISAO_FOTOS_LIMITE_MB`; o plano gratuito do Neon tem 512 MB. O R2 compensa quando houver muitas: ao
configurá-lo, as fotos novas vão para ele e as antigas continuam saindo do banco.

1. No painel da Cloudflare: **R2 → Create bucket**, nome `inovisao-midia`.
2. Abra o balde → **Settings → Public access → R2.dev subdomain → Allow**, e
   copie o endereço público (`https://pub-….r2.dev`).

   Esse endereço entra no banco junto com cada foto, então **não mude depois**:
   as imagens já enviadas passariam a apontar para o lugar errado.
3. **R2 → Manage API tokens → Create API token**, permissão *Object Read & Write*
   e escopo apenas desse balde. Copie o *Access Key ID* e o *Secret Access Key* —
   o segredo aparece uma vez só.
4. Anote o **Account ID**, na barra lateral do R2.

**Confere:** você tem quatro valores — endereço público, Account ID, Access Key
ID e Secret Access Key.

---

## 3. Render — a API

1. [render.com](https://render.com) → **New → Web Service** → conecte o
   repositório.
2. Configure:

   | Campo | Valor |
   | --- | --- |
   | Root Directory | `backend` |
   | Build Command | `npm ci && npm run build` |
   | Start Command | `npm run start` |
   | Instance Type | o menor plano **pago** |

   O plano gratuito dorme depois de 15 minutos sem acesso: a primeira visita do
   dia ficaria sem dados enquanto o servidor acorda.

3. Em **Environment**, cole as variáveis. Os seis segredos saem de
   `openssl rand -base64 32`, **um valor diferente para cada um**:

   ```ini
   NODE_ENV=production

   APP_KEYS=<dois valores separados por vírgula>
   API_TOKEN_SALT=<valor>
   ADMIN_JWT_SECRET=<valor>
   TRANSFER_TOKEN_SALT=<valor>
   JWT_SECRET=<valor>
   ENCRYPTION_KEY=<valor>

   DATABASE_CLIENT=postgres
   DATABASE_URL=<a string do Neon>
   DATABASE_SSL=true

   R2_BUCKET=inovisao-midia
   R2_ACCOUNT_ID=<do R2>
   R2_ACCESS_KEY_ID=<do R2>
   R2_SECRET_ACCESS_KEY=<do R2>
   R2_PUBLIC_URL=<endereço público do R2>

   INOVISAO_DEV_ADMIN_ENABLED=false
   INOVISAO_DEV_SEED_ENABLED=false
   ```

   `INOVISAO_SITE_ORIGINS` e `INOVISAO_SITE_URL` ficam para o passo 4, quando o
   endereço do site existir. E-mail, para o passo 5.

4. Publique e acompanhe o log até **"Strapi is running"**.

**Confere:** `https://sua-api.onrender.com/api/members` responde
`{"data":[],...}` — lista vazia, não erro.

### 3.1 Primeiro acesso ao painel

1. Abra `https://sua-api.onrender.com/admin` e crie a conta de administrador.
   Senha forte, guardada no gerenciador: **essa conta manda em tudo** e não há
   recuperação fácil aqui.
2. Crie a conta de Host do portal (quem audita os cadastros): **Content Manager →
   User → Create entry**, e em *Role* escolha **Host**.

**Confere:** em **Settings → Users & Permissions → Roles** existem `Candidato`,
`Coordenador` e `Host` — criados sozinhos na primeira subida.

---

## 4. Cloudflare Pages — o site

Mesma conta do R2 (passo 2).

1. No painel da Cloudflare: **Workers & Pages → Create → Pages → Connect to Git**
   → o mesmo repositório.
2. Configure:

   | Campo | Valor |
   | --- | --- |
   | Framework preset | Astro |
   | Root directory | `frontend` |
   | Build command | `npm run build` |
   | Build output directory | `dist` |

   O *Root directory* é o campo que mais se erra: o padrão é a raiz do
   repositório, e o build falha sem dizer claramente o motivo.

3. Em **Settings → Environment variables**, para *Production* e *Preview*:

   ```ini
   PUBLIC_STRAPI_URL=https://sua-api.onrender.com
   PUBLIC_SITE_URL=https://inovisao.ucdb.br
   ```

   E, se quiser os exercícios de C++ funcionando, uma terceira:

   ```ini
   PUBLIC_RUNNER_URL=https://seu-executor/api/v2/piston/execute
   ```

   Os exercícios de Python rodam no navegador de quem estuda, sem servidor
   nenhum. C++ precisa de um compilador de verdade: o portal envia o código
   para um executor compatível com a API do Piston (o projeto é livre e pode
   ser hospedado pelo laboratório). Sem essa variável, o exercício de C++ diz
   que o compilador não está configurado — e os de Python continuam
   funcionando.

   `PUBLIC_SITE_URL` é o endereço público do próprio site. É o que torna
   absolutas a URL canônica, as versões de idioma e a imagem de
   compartilhamento, e o que faz o `sitemap.xml` sair preenchido — sem ela o
   site funciona igual, mas buscador e aplicativo de mensagem não conseguem
   usar esses endereços. Use o domínio final; se ainda não houver, o endereço
   provisório serve e troca-se depois.

   Ela entra no site **no momento do build**: se mudar, publique de novo.

4. Publique e anote o endereço (`https://seu-site.pages.dev`).
5. **Volte ao Render** e acrescente, agora que o endereço do site existe:

   ```ini
   INOVISAO_SITE_ORIGINS=https://seu-site.pages.dev,https://inovisao.ucdb.br
   INOVISAO_SITE_URL=https://inovisao.ucdb.br
   ```

   Sem isso o navegador recusa toda chamada à API e o site aparece vazio, sem
   explicar. Mantenha o `.pages.dev` na lista mesmo depois do domínio próprio:
   ele continua útil para testar.

Os cabeçalhos de segurança e o cache dos arquivos com hash vêm de
`frontend/public/_headers`, que já está no repositório — nada a configurar no
painel.

**Confere:**
- O site abre e a página de Integrantes carrega (vazia, por enquanto) **sem**
  erro vermelho no console do navegador (F12 → Console). Erro de CORS significa
  `INOVISAO_SITE_ORIGINS` diferente do endereço real — compare sem a barra no fim.
- Um endereço inexistente (`/qualquer-coisa`) mostra a página 404 **do site**,
  com a barra de navegação.
- Em **Network → Headers** de qualquer página, aparece `x-content-type-options:
  nosniff`. Se não aparecer, o `_headers` não foi publicado — confira o *Root
  directory*.

### 4.0 Se a hospedagem for a Vercel

O site é o mesmo; muda só onde ele é publicado. Em **Add New → Project**,
importando este repositório:

| Campo | Valor |
| --- | --- |
| Framework Preset | Astro |
| Root Directory | `frontend` (clique em *Edit* ao lado do caminho) |
| Build / Output | o que a Vercel sugerir (`npm run build`, `dist`) |

As variáveis são as mesmas (`PUBLIC_STRAPI_URL`, `PUBLIC_SITE_URL` e, se quiser
os exercícios de C++, `PUBLIC_RUNNER_URL`), marcadas para Production, Preview e
Development. Os cabeçalhos de segurança e o cache vêm de `frontend/vercel.json`,
que já está no repositório — o `public/_headers` é o equivalente para Cloudflare
Pages e Netlify, e a Vercel o ignora.

Uma observação de conta: o plano Hobby é gratuito, com 100 GB de banda por mês,
mas é oficialmente para uso não comercial. Para um site de laboratório costuma
servir; se a UCDB tratar como institucional, o plano correto é o Pro.

### 4.1 Sem conectar o repositório (enquanto a organização estiver sem dono)

O workflow `.github/workflows/publicar-site.yml` faz o mesmo sem GitHub App
nenhum: constrói e envia os arquivos prontos com `wrangler`. Para ligá-lo, crie
o projeto no Pages uma vez (**Create → Pages → Upload assets**, nome `inovisao`)
e cadastre no repositório, em Settings:

- *Secrets → Actions*: `CLOUDFLARE_API_TOKEN` (permissão "Cloudflare Pages:
  Edit") e `CLOUDFLARE_ACCOUNT_ID`.
- *Variables → Actions*: `PUBLIC_STRAPI_URL`, que entra no site no build.

Um projeto criado por envio direto não pode depois ser conectado ao Git; se a
titularidade da organização for resolvida e você preferir a conexão, crie outro
projeto.

### 4.1 Domínio próprio

Quando a UCDB apontar o DNS: **Pages → Custom domains → Set up a domain**, e siga
as instruções de CNAME. Depois, acrescente o domínio em `INOVISAO_SITE_ORIGINS` e
ajuste `INOVISAO_SITE_URL` no Render.

---

## 4b. Cópia semanal do banco

O workflow `copia-do-banco.yml` guarda, toda segunda-feira, uma cópia
criptografada do banco por 90 dias. Para ligar, em Settings → Secrets →
Actions crie:

- `BACKUP_DATABASE_URL`: a string de conexão do Neon. De preferência a de um
  papel só de leitura (Neon → Roles → New role, e `GRANT pg_read_all_data`).
- `BACKUP_PASSPHRASE`: uma senha longa. Guarde-a também fora do GitHub: sem
  ela, a cópia não abre.

Depois, em Actions → Cópia semanal do banco → Run workflow, confira que a
primeira cópia sai. O jeito de restaurar está no topo do próprio workflow.

## 5. E-mail

Enquanto este passo não estiver pronto, **não** ligue a confirmação do passo 6:
as contas novas nasceriam sem conseguir entrar.

1. Contrate um provedor de envio (Resend e Brevo têm plano gratuito suficiente) e
   verifique o domínio `inovisao.ucdb.br` no painel dele — é o que autoriza o
   remetente. Isso costuma depender da equipe de TI da universidade; **peça
   cedo**, é a parte mais demorada de todo o processo.
2. No Render, acrescente:

   ```ini
   SMTP_HOST=smtp.provedor.com
   SMTP_PORT=587
   SMTP_USERNAME=<do provedor>
   SMTP_PASSWORD=<do provedor>
   SMTP_FROM=nao-responda@inovisao.ucdb.br
   ```

   O `SMTP_FROM` precisa pertencer ao domínio verificado. Se não pertencer, o
   provedor recusa a mensagem e o cadastro falha com *"Error sending confirmation
   email"*.

**Confere:** no site, portal → "Esqueceu a senha?" → e-mail da conta de Host. A
mensagem chega em segundos, assinada por **Inovisão**, com link para
`.../pt-br/redefinir-senha`. Se não chegar, o log do Render diz o motivo.

---

## 6. Confirmação de e-mail no cadastro

Só depois do passo 5 funcionando. No Render:

```ini
INOVISAO_EMAIL_CONFIRMATION=true
```

Reinicie o serviço — a opção é aplicada na subida.

**Confere:** crie uma conta de teste pelo site. Aparece "Confira seu e-mail", a
mensagem chega, e o link leva de volta ao portal.

---

## 7. Entrar com o Google (opcional)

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

**Confere:** no portal, "Entrar com o Google" leva ao Google e volta ao painel
logado. A conta nasce como Candidato, igual a quem se cadastra pelo formulário:
continua passando pela auditoria.

---

## 8. Conteúdo e abertura

O passo a passo para chamar as pessoas está em [lancamento.md](lancamento.md).

1. Entre no portal como Host e cadastre os primeiros integrantes, projetos e
   publicações — ou peça que cada um se cadastre e aprove pela aba Auditoria.
2. Envie uma foto e confirme que ela continua no site depois da publicação seguinte.
3. Abra o site numa janela anônima e percorra: as quatro páginas nos dois
   idiomas, o menu no celular, o portal pedindo entrada.

---

## Mapa das variáveis

Onde cada uma mora e de onde vem o valor. É a tabela para conferir quando algo
não funciona.

| Variável | Onde | De onde vem |
| --- | --- | --- |
| `NODE_ENV=production` | Render | fixo |
| `APP_KEYS`, `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `TRANSFER_TOKEN_SALT`, `JWT_SECRET`, `ENCRYPTION_KEY` | Render | `openssl rand -base64 32`, um por variável |
| `DATABASE_CLIENT`, `DATABASE_URL`, `DATABASE_SSL` | Render | Neon (passo 1) |
| `R2_BUCKET`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_URL` | Render | R2 (passo 2) |
| `INOVISAO_SITE_ORIGINS`, `INOVISAO_SITE_URL` | Render | endereço do site (passo 4) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM` | Render | provedor de e-mail (passo 5) |
| `INOVISAO_EMAIL_CONFIRMATION` | Render | `true` após o passo 5 |
| `INOVISAO_DEV_ADMIN_ENABLED`, `INOVISAO_DEV_SEED_ENABLED` | Render | sempre `false` em produção |
| `PUBLIC_STRAPI_URL` | **Cloudflare Pages** | endereço da API (passo 3) |
| `PUBLIC_SITE_URL` | **Cloudflare Pages** | endereço público do site, para canônica, hreflang e sitemap |
| `PUBLIC_RUNNER_URL` | **Cloudflare Pages** | executor de C++ dos exercícios da trilha (opcional; Python roda no navegador) |

Só uma variável mora no Pages. Se você está procurando onde colar algo e não é
`PUBLIC_STRAPI_URL`, é no Render.

**Opcionais**, só se o seu provedor fugir do padrão: `SMTP_SECURE` (a porta 465
já liga o TLS sozinha), `SMTP_REPLY_TO` (por omissão, o mesmo do `SMTP_FROM`) e
`R2_ENDPOINT` (montado a partir do `R2_ACCOUNT_ID`). E `INOVISAO_DEV_ADMIN_PASSWORD`,
que é só de desenvolvimento: **não** defina em produção.

---

## Quando der errado

| O que você vê | O que é | O que fazer |
| --- | --- | --- |
| Site carrega, mas sem dado nenhum; console acusa CORS | O endereço do site não está em `INOVISAO_SITE_ORIGINS` | Acrescente o endereço exato, sem barra no fim, e reinicie a API |
| O build do site falha logo no começo | *Root directory* não é `frontend` | Corrija em Pages → Settings → Builds & deployments |
| Endereço inexistente mostra a tela de erro da hospedagem | O mesmo *Root directory* | Idem; o build precisa gerar `dist/404.html` |
| "Error sending confirmation email" | Remetente não autorizado pelo provedor | Confira se `SMTP_FROM` é do domínio verificado |
| Uma foto antiga não aparece | Foi enviada quando as fotos ainda iam para o disco do Render, que é apagado a cada publicação | Reenvie a foto: agora ela fica no banco, ou no R2 |
| Miniatura quebrada no painel do Strapi | `R2_PUBLIC_URL` ausente ou diferente do endereço real | Corrija a variável e reinicie |
| `redirect_uri_mismatch` no Google | Endereços diferentes entre Google e Strapi | Compare caractere a caractere |
| Primeira visita do dia demora muito | Plano gratuito do Render dormindo | Troque para o plano pago |
| O site aponta para a API antiga | `PUBLIC_STRAPI_URL` entra no build | Corrija e publique o site de novo |

---

## Depois de no ar

- **Publicar mudanças:** `git push` na branch principal. O Pages e o Render
  publicam sozinhos; cada PR ganha uma pré-visualização no Pages.
- **Logs:** Render → *Logs* (API, envio de e-mail, erros); Cloudflare Pages →
  *Deployments* (build do site).
- **Testes:** `npm --prefix backend test` e `./scripts/e2e.sh` rodam no GitHub
  Actions a cada PR — se o CI falhar, não publique.

## Lista de conferência final

- [ ] `INOVISAO_DEV_ADMIN_ENABLED` e `INOVISAO_DEV_SEED_ENABLED` em `false`
- [ ] Segredos diferentes dos de desenvolvimento, nenhum no repositório
- [ ] `NODE_ENV=production` no Render
- [ ] Senha forte na conta de administrador do Strapi
- [ ] Um cadastro de teste percorrido do início ao fim, com e-mail chegando
- [ ] Uma foto enviada, ainda visível no site depois de uma nova publicação
- [ ] Backup do Neon ligado

## Levar o conteúdo que já existe

Se o SQLite de desenvolvimento tiver conteúdo que deve ir ao ar, exporte e
importe com a API apontando para cada banco:

```bash
npm --prefix backend exec strapi export -- --no-encrypt --file ../backup
npm --prefix backend exec strapi import -- --file ../backup.tar.gz
```

As fotos vão no pacote e são regravadas no destino: com o R2 configurado, entram
no balde durante a importação.
