# Imagem da API (Strapi) publicada no GHCR. Duas etapas porque o painel admin é
# construído com as devDependencies (TypeScript, tipos do React) que a imagem
# final não precisa carregar.

# bookworm-slim e não alpine: better-sqlite3 e o sharp (usado no envio de
# imagens) têm binários prontos para glibc; no alpine eles seriam recompilados,
# o que exigiria compilador dentro da imagem.
FROM node:22-bookworm-slim AS build

WORKDIR /opt/app

# Só os manifestos primeiro: enquanto as dependências não mudam, o Docker
# reaproveita esta camada e não baixa tudo de novo a cada alteração do código.
COPY package.json package-lock.json ./

# --include=dev porque `strapi build` compila o TypeScript e o painel admin.
RUN npm ci --include=dev

COPY . .

# NODE_ENV=production deixa o painel admin otimizado (sem avisos de dev).
# STRAPI_ADMIN_BACKEND_URL entra aqui, no build, e não em tempo de execução:
# o endereço da API é embutido no JavaScript do painel. Veja docs/docker.md.
ARG STRAPI_ADMIN_BACKEND_URL
ENV NODE_ENV=production \
    STRAPI_ADMIN_BACKEND_URL=${STRAPI_ADMIN_BACKEND_URL}
RUN npm run build

# ---------------------------------------------------------------------------

FROM node:22-bookworm-slim AS runtime

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=1337 \
    # O painel abriria um navegador na subida; dentro do contêiner não há nenhum.
    STRAPI_ADMIN_AUTO_OPEN=false \
    # O Strapi não deve escrever em node_modules nem procurar atualização na subida.
    STRAPI_DISABLE_UPDATE_NOTIFIER=true \
    STRAPI_TELEMETRY_DISABLED=true

WORKDIR /opt/app

# O tsconfig.json vem junto porque é por ele que o `strapi start` reconhece o
# projeto como TypeScript e busca a configuração em dist/config; sem ele o
# servidor sobe sem configuração de banco e morre em
# "Cannot destructure property 'client' of 'db.config.connection'".
COPY package.json package-lock.json tsconfig.json ./

# --omit=dev: a imagem final fica só com o que o servidor usa em produção.
RUN npm ci --omit=dev && npm cache clean --force

# Apenas o que `strapi start` lê: o build (servidor compilado + painel), os
# arquivos servidos, as migrações do banco e os manifestos já copiados acima.
COPY --from=build /opt/app/dist ./dist
COPY --from=build /opt/app/public ./public
COPY --from=build /opt/app/database ./database
COPY --from=build /opt/app/favicon.png ./favicon.png

# O servidor roda o código já compilado em dist/, mas o tsconfig.json acima
# precisa encontrar pelo menos um arquivo de entrada — sem src/ e config/ o
# `strapi start` para em "TS18003: No inputs were found in config file".
COPY --from=build /opt/app/src ./src
COPY --from=build /opt/app/config ./config

# O Strapi escreve em .tmp (SQLite de desenvolvimento, arquivos temporários);
# criado aqui já com dono certo porque o processo não roda como root.
RUN mkdir -p .tmp && chown -R node:node /opt/app

USER node

EXPOSE 1337

CMD ["npm", "run", "start"]
