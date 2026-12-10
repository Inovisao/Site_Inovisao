# A API em imagem Docker

A API (Strapi, pasta `backend/`) é publicada como imagem Docker no GHCR (GitHub
Container Registry) pelo workflow [`.github/workflows/publicar-imagem.yml`](../.github/workflows/publicar-imagem.yml).
O host de produção não constrói nada: ele apenas puxa a imagem e a sobe com as
variáveis de ambiente.

Por que por imagem e não por um serviço conectado ao repositório (Render,
Vercel): instalar um GitHub App de terceiro exige a aprovação de um dono da
organização, e a organização deste repositório não tem mais quem aprove. O
workflow roda dentro do próprio repositório e usa o `GITHUB_TOKEN` que o GitHub
já fornece, então não depende de aprovação nenhuma.

## 1. Rodar a pilha local com o compose

Na raiz do repositório:

```bash
docker compose up --build
```

Sobem dois contêineres:

- `postgres` — Postgres 16 com volume nomeado `dados-postgres`, então o banco
  sobrevive a `docker compose down`. Para apagar o banco: `docker compose down -v`.
- `api` — a imagem construída a partir de `backend/Dockerfile`.

O `postgres` tem `healthcheck` (`pg_isready`) e a `api` espera por ele com
`depends_on: condition: service_healthy`. Sem isso a API sobe antes do banco
aceitar conexões e morre na primeira consulta.

Conferindo que subiu:

```bash
curl -i http://localhost:1337/api/members
```

Deve responder `200` com `{"data":[],"meta":{...}}` num banco novo (o
`bootstrap` do Strapi já concede a leitura pública de integrantes, projetos,
eventos e publicações). O painel admin fica em <http://localhost:1337/admin> —
no primeiro acesso ele pede para criar a conta de administrador.

Os segredos do compose (`APP_KEYS`, `JWT_SECRET`, …) são valores de
desenvolvimento escritos no próprio arquivo. Em produção nenhum deles vem de
arquivo versionado — veja o passo 3.

## 2. Publicar a imagem

O workflow roda sozinho:

- a cada push na `main` que mexa em `backend/**` — publica `ghcr.io/<org>/inovisao-api:main`,
  `:latest` e `:sha-<commit>`;
- a cada tag `v*` — publica também `:1.2.3` e `:1.2` para a tag `v1.2.3`;
- à mão, pelo botão **Run workflow** na aba Actions (`workflow_dispatch`).

Ele usa `permissions: packages: write` com o `GITHUB_TOKEN`, cache de camadas
(`type=gha`) e a `docker/metadata-action` para as etiquetas.

Depois da primeira publicação, abra **Packages** na organização e deixe o
pacote `inovisao-api` como **público** se o host for puxar a imagem sem
credencial; mantendo-o privado, o host precisa de um token de leitura de
pacotes (`docker login ghcr.io`).

### O painel admin e o `STRAPI_ADMIN_BACKEND_URL`

O painel admin é construído **dentro da imagem** (`npm run build` na etapa de
build) e o endereço da API é embutido no JavaScript do painel. Ou seja, é uma
variável de **build**, não de execução.

Se o painel for servido do mesmo endereço da API (o caso normal:
`https://api.inovisao.ucdb.br/admin` falando com `https://api.inovisao.ucdb.br`),
não há nada a fazer. Se o painel for aberto por outro endereço, defina a
variável de repositório `STRAPI_ADMIN_BACKEND_URL` (Settings → Actions →
Variables) com o endereço público da API antes de publicar; o workflow a passa
como `build-arg`. Localmente:

```bash
docker build --build-arg STRAPI_ADMIN_BACKEND_URL=https://api.inovisao.ucdb.br -t inovisao-api backend
```

Mudar esse endereço exige **reconstruir a imagem** — não basta reiniciar o
contêiner com outra variável.

### O `.env` nunca entra na imagem

`backend/.dockerignore` exclui `.env` e `.env.*` (mantendo só o `.env.example`).
Os segredos chegam ao contêiner como variáveis de ambiente passadas pelo host.
Para conferir:

```bash
docker run --rm --entrypoint sh inovisao-api:teste -c 'ls -a /opt/app | grep -c "^\.env$" || echo "sem .env na imagem"'
```

## 3. Como o host puxa e roda a imagem

```bash
docker login ghcr.io          # só se o pacote estiver privado
docker pull ghcr.io/inovisao/inovisao-api:latest

docker run -d --name inovisao-api --restart unless-stopped \
  -p 1337:1337 \
  -e DATABASE_CLIENT=postgres \
  -e DATABASE_URL='postgres://usuario:senha@host.neon.tech/banco?sslmode=require' \
  -e DATABASE_SSL=true \
  -e APP_KEYS='...' \
  -e API_TOKEN_SALT='...' \
  -e ADMIN_JWT_SECRET='...' \
  -e TRANSFER_TOKEN_SALT='...' \
  -e JWT_SECRET='...' \
  -e ENCRYPTION_KEY='...' \
  -e INOVISAO_SITE_ORIGINS='https://inovisao.ucdb.br,https://www.inovisao.ucdb.br' \
  -e INOVISAO_SITE_URL='https://inovisao.ucdb.br' \
  -e R2_BUCKET='...' -e R2_ACCOUNT_ID='...' \
  -e R2_ACCESS_KEY_ID='...' -e R2_SECRET_ACCESS_KEY='...' \
  -e R2_PUBLIC_URL='https://fotos.inovisao.ucdb.br' \
  ghcr.io/inovisao/inovisao-api:latest
```

Atualizar é puxar a etiqueta nova e recriar o contêiner:

```bash
docker pull ghcr.io/inovisao/inovisao-api:latest && docker rm -f inovisao-api
```

(e repetir o `docker run` acima). Prefira a etiqueta `:sha-<commit>` ou a de
versão quando quiser poder voltar atrás com precisão.

### Variáveis de ambiente

Obrigatórias:

| Variável | Para que serve |
| --- | --- |
| `DATABASE_CLIENT=postgres` | Escolhe o Postgres em vez do SQLite de desenvolvimento |
| `DATABASE_URL` | String de conexão do Neon (ou outro Postgres gerenciado) |
| `DATABASE_SSL=true` | O Neon só aceita conexão com TLS |
| `APP_KEYS` | Assina os cookies de sessão (duas ou mais chaves separadas por vírgula) |
| `API_TOKEN_SALT`, `TRANSFER_TOKEN_SALT` | Derivam os tokens de API e de transferência |
| `ADMIN_JWT_SECRET`, `JWT_SECRET` | Assinam o login do painel e o do portal |
| `ENCRYPTION_KEY` | Criptografa segredos guardados pelo Strapi |
| `INOVISAO_SITE_ORIGINS` | Origens do site liberadas no CORS; sem ela, nenhuma origem é aceita em produção |

Fortemente recomendadas: `INOVISAO_SITE_URL` (link de volta na confirmação de
e-mail), `R2_*` (fotos, veja abaixo) e `SMTP_*` (envio de e-mail). A lista
completa, com comentários, está em [`backend/.env.example`](../backend/.env.example).

Já embutidas na imagem, não precisa passar: `NODE_ENV=production`, `HOST=0.0.0.0`,
`PORT=1337`, `STRAPI_ADMIN_AUTO_OPEN=false`.

Gerando segredos novos:

```bash
node -e "for (const n of ['APP_KEYS','API_TOKEN_SALT','ADMIN_JWT_SECRET','TRANSFER_TOKEN_SALT','JWT_SECRET','ENCRYPTION_KEY']) console.log(n + '=' + require('crypto').randomBytes(32).toString('base64'))"
```

### Fotos: sem volume, porque vão para o R2

A imagem **não precisa** de volume para `public/uploads`. Com `R2_BUCKET`
configurado, o Strapi usa o provider aws-s3 apontado para o Cloudflare R2
(`backend/config/plugins.ts`) e as fotos nunca tocam o disco do contêiner.

Se o R2 **não** estiver configurado, o Strapi volta ao provider de disco e
grava em `public/uploads` **dentro do contêiner**: as fotos funcionam enquanto
aquele contêiner existir e desaparecem na próxima atualização da imagem (o
`docker rm` leva a camada de escrita embora), deixando o banco com referências
para arquivos que não existem mais. Então: ou o R2 está configurado, ou é
preciso montar um volume em `/opt/app/public/uploads` — e a primeira opção é a
que o projeto adota.

## 4. Detalhes da imagem

- Duas etapas: a de build instala as devDependencies (`npm ci --include=dev`,
  necessárias para compilar o TypeScript e o painel admin); a de runtime
  instala só as de produção (`npm ci --omit=dev`) e copia da etapa anterior
  apenas `dist/` (servidor compilado + painel), `public/`, `database/`,
  `tsconfig.json`, `src/` e `config/`.
- Por que `tsconfig.json`, `src/` e `config/` continuam na imagem se o servidor
  roda o código compilado: é pelo `tsconfig.json` que o `strapi start`
  reconhece o projeto como TypeScript e vai buscar a configuração em
  `dist/config` em vez de `config/` — sem ele o servidor sobe sem configuração
  de banco e morre em *Cannot destructure property 'client' of
  'db.config.connection'*. E o `tsconfig.json` precisa encontrar pelo menos um
  arquivo de entrada, senão o start para em *TS18003: No inputs were found*;
  daí `src/` e `config/` (336 KB somados).
- A imagem fica em torno de 2,9 GB: é o tamanho das dependências de produção do
  Strapi (sharp, better-sqlite3, o próprio painel). Não há gordura a cortar sem
  mexer nas dependências do projeto.
- Base `node:22-bookworm-slim`. Não alpine: `better-sqlite3` e o `sharp` (usado
  no processamento das imagens enviadas) têm binários prontos para glibc; no
  alpine precisariam ser recompilados dentro da imagem.
- Roda como o usuário `node`, não como root.
- Expõe a porta 1337 e sobe com `npm run start` (`strapi start`).
