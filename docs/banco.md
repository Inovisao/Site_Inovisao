# Banco de dados

Em desenvolvimento o banco é SQLite (`backend/.tmp/data.db`) e não precisa de
configuração. Em produção é um Postgres gerenciado (Neon), apontado por três
variáveis que o `backend/config/database.ts` já entende:

```
DATABASE_CLIENT=postgres
DATABASE_URL=postgres://usuario:senha@host/banco?sslmode=require
DATABASE_SSL=true
```

O Strapi cria as tabelas sozinho na primeira subida. O que ele **não** faz é
indexar as consultas desta aplicação nem levar o conteúdo de um banco para o
outro — é disso que trata este documento.

## Os índices

Estão em `backend/database/migrations/2026.12.08.00.00.01-indices-consultas-publicas.js`.
Cada um copia uma consulta de verdade: o filtro primeiro, depois as colunas de
ordenação na mesma ordem e no mesmo sentido, para o banco atender filtro e
ordenação de uma só leitura.

| Tabela | Índice | Colunas | Consulta que ele serve |
| --- | --- | --- | --- |
| `members` | `members_submission_status_display_order_name_idx` | `submission_status, display_order, name` | lista pública de integrantes (`fetchMembers`) |
| `members` | `members_submitted_by_username_idx` | `submitted_by_username` | portal: as próprias submissões e as da equipe do coordenador |
| `projects` | `projects_submission_status_display_order_title_idx` | `submission_status, display_order, title` | lista pública de projetos (`fetchProjects`) |
| `projects` | `projects_submitted_by_username_idx` | `submitted_by_username` | portal: os projetos de quem está logado |
| `publications` | `publications_submission_status_year_display_order_idx` | `submission_status, year DESC, display_order` | lista pública de publicações (`fetchPublications`) |
| `publications` | `publications_submitted_by_username_idx` | `submitted_by_username` | portal: as publicações próprias e as dos orientandos |
| `events` | `events_starts_at_idx` | `starts_at` | agenda ordenada por data (`fetchEvents`) |
| `events` | `events_submitted_by_username_idx` | `submitted_by_username` | dono do compromisso, para a regra de edição |
| `trail_steps` | `trail_steps_display_order_idx` | `display_order` | etapas da trilha na ordem definida |
| `trail_steps` | `trail_steps_submitted_by_username_idx` | `submitted_by_username` | dono da etapa, para a regra de edição |

Três decisões que valem explicação:

**Por que `submitted_by_username` e não `submitted_by`.** `submittedBy` é
relação, e relação no Strapi 5 não é coluna: mora em tabela de ligação própria
(`members_submitted_by_lnk` e irmãs), que o Strapi já indexa nas duas chaves
estrangeiras. O escopo de leitura do portal filtra pelo **nome de usuário**
(`backend/src/utils/submission.ts`, `restrictReads`) justamente porque a REST
API do Strapi não aceita filtrar por relação com o usuário logado — e é por isso
que a coluna `submitted_by_username` existe. O índice acompanha a consulta real.

**Por que `year DESC` aparece escrito.** A lista de publicações ordena por ano
decrescente e, no empate, por `displayOrder` crescente. Ordenação em sentidos
trocados não é atendida por um índice de sentido único, nem no Postgres nem no
SQLite: o sentido precisa estar no índice.

**Por que `events` e `trail_steps` não têm `submission_status`.** A agenda e a
trilha são internas e não passam por auditoria — a coluna não existe nessas
tabelas.

Não há índice para `pendingChanges`: nenhuma consulta filtra por ele no banco (a
separação das revisões pendentes é feita em JavaScript).

### A pegadinha da ordem de subida

No Strapi 5 o diretório `database/migrations` roda **antes** da criação das
tabelas: em `@strapi/database`, `schema.sync()` chama `migrations.up()` e só
depois `syncSchema()`. Consequência prática, verificada:

- **Banco que já tem as tabelas** (o SQLite de desenvolvimento, ou um Postgres
  que já subiu uma vez): a migration cria os índices normalmente.
- **Banco vazio** (um Postgres novo de produção): a migration roda sem nenhuma
  tabela de conteúdo, não cria nada, e fica marcada como concluída em
  `strapi_migrations` — não roda de novo.

Por isso a migration não é a única porta. Ela avisa no log o que ficou
pendente:

```
[indices] 10 índice(s) não criado(s) porque as tabelas ainda não existem
(primeira subida deste banco): members_submission_status_display_order_name_idx, ...
Aplique com scripts/migrar-banco.sh ou veja docs/banco.md.
```

E `scripts/migrar-banco.sh` aplica a mesma lista **depois** do import, que é o
caminho de ida para produção. Se um dia a produção subir sem passar pelo script,
basta rodar a aplicação dos índices à mão (ver "Se uma migration falhar no
meio").

> Pendência conhecida: o lugar definitivo dessa chamada é o `bootstrap` de
> `backend/src/index.ts`, que roda depois do `syncSchema()`. Uma linha chamando
> `criarIndices(strapi.db.connection)` ali resolveria o caso do banco novo sem
> depender do script.

## Levar o banco de desenvolvimento para produção

```bash
DESTINO_DATABASE_CLIENT=postgres DESTINO_DATABASE_URL='postgres://usuario:senha@host/banco?sslmode=require' scripts/migrar-banco.sh
```

O script faz, nessa ordem:

1. **conta os registros da origem** (`members`, `projects`, `publications`,
   `events`, `trail_steps`, `up_users`, `files`);
2. **exporta** a origem com `strapi export --no-encrypt`;
3. **importa** no destino com `strapi import --force`;
4. **conta os registros do destino** e compara com a origem;
5. **cria e confere os índices** no destino.

Se a contagem não bater, ou se algum índice não estiver lá no fim, o script
falha dizendo qual tabela e qual índice. Nenhuma credencial mora no script.

Variáveis:

| Variável | Obrigatória | O que é |
| --- | --- | --- |
| `DESTINO_DATABASE_CLIENT` | sim | `postgres` |
| `DESTINO_DATABASE_URL` | sim | string de conexão do destino |
| `DESTINO_DATABASE_SSL` | não (padrão `true`) | Neon e afins exigem |
| `DESTINO_ARQUIVOS` | não | onde guardar o export (padrão: `$TMPDIR/migracao-inovisao`) |
| `DATABASE_CLIENT`, `DATABASE_URL`, `DATABASE_FILENAME` | não | a origem; sem nada, o SQLite de desenvolvimento |
| `DATABASE_SSL_CA` | não | caminho de um CA próprio, se o destino não usa cadeia pública |
| `DATABASE_SSL_REJECT_UNAUTHORIZED` | não (padrão `true`) | `false` desliga a conferência do certificado |

**Sobre o TLS.** A conexão do script confere o certificado do servidor, porque
ela carrega as credenciais e o conteúdo inteiro do banco — aceitar certificado
qualquer abriria a migração a um intermediário. Neon e os demais gerenciados têm
cadeia pública, então isso funciona sem configuração nenhuma. Se o destino usa
um CA próprio, aponte-o em `DATABASE_SSL_CA` (o certificado precisa ter
`subjectAltName` com o host ou o IP, senão o Node recusa). Desligar a conferência
com `DATABASE_SSL_REJECT_UNAUTHORIZED=false` é último recurso, e o nome é longo
de propósito. São os mesmos nomes que `backend/config/database.ts` usa.

Duas coisas a saber antes de rodar:

- **o import substitui o conteúdo que já estiver no destino.** Rodar contra uma
  produção com dados apaga o que está lá.
- **o export sai fora do repositório de propósito** (`$TMPDIR` por padrão). Ele
  carrega o banco inteiro, contas incluídas, e não pode acabar dentro de um
  diretório versionado por descuido. Ele não é apagado no fim: é o retrato da
  origem antes da migração, e é por onde se repete a importação sem exportar de
  novo (`npx strapi import --file <arquivo> --force`, com as variáveis do
  destino).

O backend precisa de `backend/.env` com as chaves da aplicação (`APP_KEYS`,
`API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `TRANSFER_TOKEN_SALT`, `JWT_SECRET`,
`ENCRYPTION_KEY`) — sem elas o Strapi não sobe, e o export e o import sobem o
Strapi. O script confere que o arquivo existe antes de começar.

## Conferir os índices no Postgres

Pelo catálogo:

```bash
psql "$DATABASE_URL" -c "SELECT tablename, indexname, indexdef FROM pg_indexes WHERE schemaname='public' AND tablename IN ('members','projects','publications','events','trail_steps') ORDER BY tablename, indexname;"
```

Ou tabela por tabela, no `psql`:

```
\d+ members
```

Devem aparecer os dez nomes da tabela acima, além do que o Strapi cria por conta
dele (`*_documents_idx`, `*_created_by_id_fk`, `*_updated_by_id_fk`, `*_pkey`).

Para ver se o índice está sendo usado de fato, e não apenas existindo:

```bash
psql "$DATABASE_URL" -c "EXPLAIN ANALYZE SELECT * FROM members WHERE submission_status='approved' ORDER BY display_order ASC, name ASC LIMIT 200;"
```

O plano certo é `Index Scan using members_submission_status_display_order_name_idx`
**sem** nenhum passo de `Sort`. Se aparecer `Seq Scan` seguido de `Sort`, o
índice não está lá (ou a tabela ainda é pequena demais para o planejador se
interessar — em tabela quase vazia o `Seq Scan` é legítimo e mais rápido).

No SQLite o equivalente é:

```bash
sqlite3 backend/.tmp/data.db "EXPLAIN QUERY PLAN SELECT * FROM members WHERE submission_status='approved' ORDER BY display_order ASC, name ASC LIMIT 200;"
```

e a resposta esperada é `SEARCH members USING INDEX members_submission_status_display_order_name_idx`.

## Se uma migration falhar no meio

Uma migration de índice não muda dado nenhum: ela só cria ou apaga índice, e
todo comando é `IF NOT EXISTS` / `IF EXISTS`. Então não existe "meio caminho"
que corrompa conteúdo — o pior caso é parte dos índices criada e o resto não.

**1. Veja o que já está lá.** Use a consulta a `pg_indexes` da seção anterior e
compare com a tabela de índices deste documento.

**2. Crie os que faltam.** A própria migration gera o SQL; é idempotente, e
rodar sobre índice que já existe só imprime `already exists, skipping`:

```bash
cd backend && node -e "const m=require('./database/migrations/2026.12.08.00.00.01-indices-consultas-publicas.js'); m.INDICES.forEach((i)=>console.log(m.sqlCria(i)+';'))" | psql "$DATABASE_URL"
```

**3. Se a migration ficou marcada como concluída sem ter feito o trabalho** (é o
caso do banco vazio descrito acima), o Strapi não a executa de novo. Para forçar
uma nova execução na próxima subida, apague o registro dela:

```bash
psql "$DATABASE_URL" -c "DELETE FROM strapi_migrations WHERE name LIKE '%indices-consultas-publicas%';"
```

Na subida seguinte, com as tabelas já criadas, ela roda e cria tudo. Apagar essa
linha é seguro justamente porque a migration é idempotente.

**4. Para desfazer.** O `down` da migration apaga os dez índices, e apagar
índice não perde dado:

```bash
cd backend && node -e "const m=require('./database/migrations/2026.12.08.00.00.01-indices-consultas-publicas.js'); m.INDICES.forEach((i)=>console.log(m.sqlApaga(i)+';'))" | psql "$DATABASE_URL"
```

**5. Se o problema foi no import, e não nos índices**, o conteúdo do destino
pode estar pela metade. Aí não se remenda: o export continua no disco (o script
diz o caminho), e o `strapi import --force` pode ser repetido do zero, porque
ele substitui tudo.

## O que os testes cobrem

`backend/tests/migrations.test.ts` confere a lista de índices sem tocar em banco
nenhum: que toda coluna indexada existe nos schemas do Strapi, que nenhum nome
se repete nem passa dos 63 caracteres que o Postgres aceita, que o SQL continua
idempotente nos dois sentidos, e que o filtro de aprovação é sempre o primeiro
degrau dos índices de lista pública. O resto — o índice existir e o planejador
usá-lo — é conferido à mão nos dois bancos, com os comandos acima.
