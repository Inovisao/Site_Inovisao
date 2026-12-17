# Ambiente de desenvolvimento

## Não deixe o projeto numa pasta do iCloud

`~/Documents` e `~/Desktop` costumam estar sincronizados com o iCloud. Quando o
iCloud acha que um arquivo mudou em dois lugares, ele cria uma cópia com número no
nome: `paginacao.test 2.ts`, `rascunhos 2.ts`. Essas cópias entravam na compilação
do backend, que deixava de subir, e apareciam no Git como arquivos novos.

O projeto hoje se defende: o `.gitignore` ignora as cópias, a compilação do backend
não inclui `tests/` e a suíte pula arquivos com espaço no nome. Mas a sincronização
continua deixando lenta a instalação, o build e a busca, porque `node_modules` tem
dezenas de milhares de arquivos. O lugar certo é uma pasta fora do iCloud, como
`~/Developer/Site_Inovisao`.

Se houver duas cópias do repositório na máquina, trabalhe em uma só e rode
`git pull` antes de começar.

Para listar cópias que já existem (nada é apagado):

```bash
find . -name "* [2-9].*" -not -path "*/node_modules/*"
```

## Conferir antes de enviar

| O quê | Onde | Comando |
| --- | --- | --- |
| Testes de unidade | `backend/` | `npm test` |
| Tipos do site | `frontend/` | `npx astro check` |
| Navegador, do login à auditoria | raiz | `scripts/e2e.sh` |

O `scripts/e2e.sh` sobe uma pilha própria (portas 1340 e 4330, banco descartável) e
não encosta no banco de desenvolvimento nem no de produção.

## Ao buscar dados na API

- Peça só os campos que a tela usa (`campos(...)` em `frontend/src/lib/strapi.ts`).
- Numa relação com integrante, projeto ou publicação, inclua **sempre**
  `submissionStatus`. Sem ele o servidor trata o registro como não aprovado e o
  retira da resposta do visitante.
