#!/usr/bin/env bash
#
# Passagem do banco de desenvolvimento (SQLite) para o banco de produção
# (Postgres gerenciado), com conferência.
#
# Faz três coisas, nessa ordem: conta os registros da origem, usa
# "strapi export" e "strapi import" para levar conteúdo, mídia e configuração, e
# conta os registros do destino. Se a contagem não bater — ou se os índices de
# docs/banco.md não estiverem no destino — o script falha dizendo o que faltou,
# em vez de deixar um banco pela metade passando por pronto.
#
# As credenciais vêm de fora; nada de banco é escrito aqui dentro.
#
#   Origem  (opcional): as mesmas variáveis que o backend já usa. Sem nenhuma,
#                       é o SQLite de desenvolvimento (backend/.tmp/data.db).
#   Destino (obrigatório):
#     DESTINO_DATABASE_CLIENT  postgres
#     DESTINO_DATABASE_URL     postgres://usuario:senha@host:5432/banco
#     DESTINO_DATABASE_SSL     true   (Neon e afins exigem; padrão true)
#
# Uso:
#   DESTINO_DATABASE_CLIENT=postgres \
#   DESTINO_DATABASE_URL='postgres://...' \
#   scripts/migrar-banco.sh
#
# O arquivo de export NÃO é apagado no fim: ele é o retrato do banco de origem
# antes da migração, e é por onde se repete a importação sem exportar de novo.

set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND="$RAIZ/backend"

# Tabelas conferidas no fim. São o conteúdo do site e do portal mais as contas e
# a biblioteca de mídia: se alguma delas chegar vazia, a migração não serviu.
TABELAS=(members projects publications events trail_steps up_users files)

erro() {
  echo "ERRO: $*" >&2
  exit 1
}

# --- 1. O que foi pedido -----------------------------------------------------

: "${DESTINO_DATABASE_CLIENT:=}"
: "${DESTINO_DATABASE_URL:=}"
: "${DESTINO_DATABASE_SSL:=true}"

[ -n "$DESTINO_DATABASE_CLIENT" ] || erro "falta DESTINO_DATABASE_CLIENT (ex.: postgres)."
[ -n "$DESTINO_DATABASE_URL" ] || erro "falta DESTINO_DATABASE_URL (a string de conexão do banco de destino)."

[ -f "$BACKEND/package.json" ] || erro "não encontrei o backend em $BACKEND."

# O export e o import pedem as chaves da aplicação; sem elas o Strapi nem sobe.
# Ficam no .env do backend, que é lido pelas duas subidas.
[ -f "$BACKEND/.env" ] || erro "não encontrei $BACKEND/.env — o Strapi precisa das chaves da aplicação para subir."

# Fora do repositório de propósito: um export carrega o banco inteiro, contas
# incluídas, e não pode acabar dentro de um diretório versionado por descuido.
DESTINO_ARQUIVOS="${DESTINO_ARQUIVOS:-${TMPDIR:-/tmp}/migracao-inovisao}"
mkdir -p "$DESTINO_ARQUIVOS"
EXPORT_BASE="$DESTINO_ARQUIVOS/export-$(date +%Y%m%d-%H%M%S)"

# --- 2. Contagem de registros ------------------------------------------------
#
# Conta pelo Knex (o mesmo que o Strapi usa por baixo), e não pelo cliente de
# linha de comando de cada banco: assim a consulta é a mesma nos dois lados e o
# script não depende de ter sqlite3 e psql instalados.

contar() {
  local cliente="$1" conexao="$2" ssl="$3"
  ( cd "$BACKEND" && CLIENTE="$cliente" CONEXAO="$conexao" SSL="$ssl" TABELAS="${TABELAS[*]}" \
    node --input-type=module -e '
      import knexLib from "knex";
      import { readFileSync } from "node:fs";

      const cliente = process.env.CLIENTE;
      const conexao = process.env.CONEXAO;
      const ssl = process.env.SSL === "true";
      const tabelas = process.env.TABELAS.split(" ");

      // Verificação de certificado LIGADA. A conexão carrega as credenciais e o
      // conteúdo inteiro do banco: aceitar certificado qualquer abriria a
      // migração a um intermediário. Neon e os demais gerenciados têm cadeia
      // pública, então isto funciona sem configuração. Para um CA próprio,
      // DATABASE_SSL_CA; desligar a conferência exige dizer
      // DATABASE_SSL_REJECT_UNAUTHORIZED=false, e é último recurso. Os nomes
      // são os mesmos de backend/config/database.ts de propósito.
      const opcoesSsl = () => ({
        rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== "false",
        ...(process.env.DATABASE_SSL_CA ? { ca: readFileSync(process.env.DATABASE_SSL_CA, "utf8") } : {}),
      });

      const knex = knexLib(
        cliente === "sqlite"
          ? { client: "better-sqlite3", connection: { filename: conexao }, useNullAsDefault: true }
          : { client: cliente, connection: { connectionString: conexao, ssl: ssl && opcoesSsl() } },
      );

      try {
        const contagens = {};
        for (const tabela of tabelas) {
          // Tabela ausente é informação, não exceção: no destino vazio ela
          // ainda não existe, e é justo isso que a conferência precisa ver.
          contagens[tabela] = (await knex.schema.hasTable(tabela))
            ? Number((await knex(tabela).count({ total: "*" }))[0].total)
            : null;
        }
        console.log(JSON.stringify(contagens));
      } finally {
        await knex.destroy();
      }
    ' )
}

# Índices: cria o que faltar e devolve o que continuou faltando.
#
# Por que o script cria e não só confere: no Strapi 5 o diretório
# database/migrations roda ANTES da criação das tabelas (schema.sync() chama
# migrations.up() e só depois syncSchema()). Na primeira subida de um banco
# vazio a migration é executada sem nenhuma tabela de conteúdo e fica marcada
# como concluída — num Postgres novo, portanto, os índices nunca sairiam só
# pela migration. A lista vem da própria migration, para não haver duas
# verdades sobre quais índices o banco deve ter.
aplicar_indices() {
  local cliente="$1" conexao="$2" ssl="$3"
  ( cd "$BACKEND" && CLIENTE="$cliente" CONEXAO="$conexao" SSL="$ssl" \
    node --input-type=module -e '
      import knexLib from "knex";
      import { createRequire } from "node:module";
      import { readdirSync, readFileSync } from "node:fs";
      import path from "node:path";

      const require = createRequire(path.join(process.cwd(), "package.json"));
      const dir = path.join(process.cwd(), "database/migrations");
      const migrations = readdirSync(dir)
        .filter((arquivo) => arquivo.endsWith(".js"))
        .map((arquivo) => require(path.join(dir, arquivo)))
        .filter((migration) => typeof migration.criarIndices === "function");

      const cliente = process.env.CLIENTE;
      const ssl = process.env.SSL === "true";

      // Verificação de certificado LIGADA. A conexão carrega as credenciais e o
      // conteúdo inteiro do banco: aceitar certificado qualquer abriria a
      // migração a um intermediário. Neon e os demais gerenciados têm cadeia
      // pública, então isto funciona sem configuração. Para um CA próprio,
      // DATABASE_SSL_CA; desligar a conferência exige dizer
      // DATABASE_SSL_REJECT_UNAUTHORIZED=false, e é último recurso. Os nomes
      // são os mesmos de backend/config/database.ts de propósito.
      const opcoesSsl = () => ({
        rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== "false",
        ...(process.env.DATABASE_SSL_CA ? { ca: readFileSync(process.env.DATABASE_SSL_CA, "utf8") } : {}),
      });

      const knex = knexLib(
        cliente === "sqlite"
          ? { client: "better-sqlite3", connection: { filename: process.env.CONEXAO }, useNullAsDefault: true }
          : { client: cliente, connection: { connectionString: process.env.CONEXAO, ssl: ssl && opcoesSsl() } },
      );

      try {
        for (const migration of migrations) await migration.criarIndices(knex);

        // Confere no catálogo do banco, e não no retorno acima: o que vale é o
        // índice estar lá, não o CREATE ter sido chamado.
        const esperados = migrations.flatMap((migration) => migration.INDICES.map((i) => i.nome));
        const linhas =
          cliente === "sqlite"
            ? await knex("sqlite_master").select("name").where({ type: "index" })
            : await knex("pg_indexes")
                .select({ name: "indexname" })
                .where({ schemaname: process.env.DATABASE_SCHEMA || "public" });
        const presentes = new Set(linhas.map((linha) => linha.name));

        console.log(JSON.stringify(esperados.filter((nome) => !presentes.has(nome))));
      } finally {
        await knex.destroy();
      }
    ' )
}

# Origem: o que as variáveis de ambiente apontarem; sem nada, o SQLite do backend.
ORIGEM_CLIENTE="${DATABASE_CLIENT:-sqlite}"
if [ "$ORIGEM_CLIENTE" = "sqlite" ]; then
  ORIGEM_CONEXAO="$BACKEND/${DATABASE_FILENAME:-.tmp/data.db}"
  [ -f "$ORIGEM_CONEXAO" ] || erro "não encontrei o banco de origem em $ORIGEM_CONEXAO."
else
  ORIGEM_CONEXAO="${DATABASE_URL:-}"
  [ -n "$ORIGEM_CONEXAO" ] || erro "a origem é $ORIGEM_CLIENTE, então DATABASE_URL precisa estar definida."
fi

echo "==> Contando registros na origem ($ORIGEM_CLIENTE)"
CONTAGEM_ORIGEM="$(contar "$ORIGEM_CLIENTE" "$ORIGEM_CONEXAO" "${DATABASE_SSL:-false}")" \
  || erro "não consegui ler o banco de origem."
echo "    $CONTAGEM_ORIGEM"

# --- 3. Export ---------------------------------------------------------------

echo "==> Exportando a origem para $EXPORT_BASE.tar.gz"
( cd "$BACKEND" && npx strapi export --no-encrypt --file "$EXPORT_BASE" ) \
  || erro "o export falhou; nada foi escrito no destino."

ARQUIVO_EXPORT="$EXPORT_BASE.tar.gz"
[ -f "$ARQUIVO_EXPORT" ] || erro "o export terminou sem erro mas não achei $ARQUIVO_EXPORT."

# --- 4. Import ---------------------------------------------------------------
#
# A subida do Strapi contra o destino é também o que cria as tabelas e roda as
# migrations de database/migrations — por isso os índices são conferidos depois,
# e não antes.

echo "==> Importando no destino ($DESTINO_DATABASE_CLIENT)"
echo "    ATENÇÃO: o import substitui o conteúdo que já estiver no destino."
( cd "$BACKEND" \
  && DATABASE_CLIENT="$DESTINO_DATABASE_CLIENT" \
     DATABASE_URL="$DESTINO_DATABASE_URL" \
     DATABASE_SSL="$DESTINO_DATABASE_SSL" \
     npx strapi import --file "$ARQUIVO_EXPORT" --force ) \
  || erro "o import falhou. O export segue em $ARQUIVO_EXPORT; veja docs/banco.md para retomar."

# --- 5. Conferência ----------------------------------------------------------

echo "==> Contando registros no destino"
CONTAGEM_DESTINO="$(contar "$DESTINO_DATABASE_CLIENT" "$DESTINO_DATABASE_URL" "$DESTINO_DATABASE_SSL")" \
  || erro "o import terminou mas não consegui ler o banco de destino."
echo "    $CONTAGEM_DESTINO"

DIVERGENCIAS="$(ORIGEM="$CONTAGEM_ORIGEM" DESTINO="$CONTAGEM_DESTINO" node -e '
  const origem = JSON.parse(process.env.ORIGEM);
  const destino = JSON.parse(process.env.DESTINO);
  const linhas = [];

  for (const [tabela, esperado] of Object.entries(origem)) {
    const chegou = destino[tabela];
    if (chegou === null) linhas.push(`${tabela}: a tabela não existe no destino`);
    else if (chegou !== esperado) linhas.push(`${tabela}: origem ${esperado}, destino ${chegou}`);
  }

  console.log(linhas.join("\n"));
')"

echo "==> Criando e conferindo os índices no destino"
FALTANDO="$(aplicar_indices "$DESTINO_DATABASE_CLIENT" "$DESTINO_DATABASE_URL" "$DESTINO_DATABASE_SSL")" \
  || erro "não consegui criar nem listar os índices do destino."

if [ -n "$DIVERGENCIAS" ]; then
  echo >&2
  echo "A contagem não bateu:" >&2
  echo "$DIVERGENCIAS" >&2
  erro "o destino não é uma cópia da origem. O export segue em $ARQUIVO_EXPORT."
fi

if [ "$FALTANDO" != "[]" ]; then
  echo >&2
  echo "Índices que deveriam existir no destino e não existem: $FALTANDO" >&2
  erro "o conteúdo chegou, mas os índices não. Veja docs/banco.md, seção 'Se uma migration falhar no meio'."
fi

echo
echo "Pronto. Contagem igual nos dois bancos e todos os índices presentes."
echo "Export guardado em $ARQUIVO_EXPORT (é o retrato da origem antes da migração)."
