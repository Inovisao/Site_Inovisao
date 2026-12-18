# Plano de melhorias e otimizações — rodada 2

Levantamento de 18/12/2026, depois do lançamento do portal (PRs 23 e 24). A
rodada anterior está em [plano-melhorias-por-area.md](plano-melhorias-por-area.md),
toda concluída. Cada item foi medido em produção ou lido no código.

## Medições de partida

| O quê | Resultado |
| --- | --- |
| API acordando (`/api/members`, plano gratuito do Render) | **142 s** |
| API acordada | 0,3–0,5 s |
| Páginas do site (Vercel) | 0,1–0,4 s, 30–70 KB |
| Maior pacote de JavaScript (formulário de perfil, só no portal) | 61 KB comprimido |
| Respostas da API | comprimidas (br), sem cache (`private, no-store`) |
| Imagens públicas | todas em webp; os PNG grandes são só originais |

## 1. Feito nesta rodada

- [x] **A primeira visita depois do repouso via erro.** Cada chamada esperava
      30 s, e a API leva até 142 s para acordar. Agora as leituras públicas
      insistem sozinhas por até 2,5 min quando o tempo esgota; uma falha de rede
      imediata tenta só mais duas vezes, para o aviso não demorar à toa. O texto
      de espera diz "até dois minutos". Teste: `e2e/melhorias.spec.ts`.
- [x] **A API não dorme mais.** O workflow `manter-api-acordada.yml` chama
      `/_health` a cada 10 min. Repositório público: não gasta minutos do
      Actions. Se a API cair, o GitHub avisa a falha por e-mail, e isso já
      funciona como alerta de queda.

## 2. Antes de convidar as pessoas (depende de alguém do laboratório)

| Item | Por quê |
| --- | --- |
| Segundo Host | Senha única é ponto único de falha. |
| `INOVISAO_SEED_TRILHA=true` uma vez | A trilha não existe no banco de produção. |
| Reenviar fotos antigas | Sumiram antes de as fotos irem para o banco. |
| Decidir o plano do Render | O workflow resolve o sono no gratuito; o plano `starter` (pago) dispensa o workflow e dá mais memória. |

## 3. Próximas otimizações, por ordem de valor

1. **Testes em Postgres no CI.** Hoje o CI roda os testes de navegador só em
   SQLite; produção é Postgres. A rodada passada rodou os dois à mão e passou,
   mas nada impede uma regressão só do Postgres. Um serviço `postgres:17` no
   `ci.yml` resolve.
2. **Cache curto nas leituras públicas da API.** Tudo sai `no-store`. Um
   `Cache-Control: public, max-age=60` em `members`, `projects` e
   `publications` (só para visitante sem login) deixa a Cloudflare do Render
   responder sem tocar o banco. Cuidado: nunca em resposta com sessão.
3. **Painel carregado por aba.** O portal baixa o código de todas as abas de
   uma vez (formulário de perfil 61 KB, painel 54 KB comprimidos). Carregar
   cada aba sob demanda com `React.lazy` reduz a primeira abertura no celular.
4. **Backup verificado do Neon.** O plano gratuito guarda só um dia de
   histórico. Um `pg_dump` semanal por workflow, guardado como artefato
   privado, garante uma cópia fora do Neon. Requer um segredo `DATABASE_URL`
   só de leitura.
5. **E-mail (SMTP).** Sem ele, cada aprovação exige avisar a pessoa à mão e a
   senha esquecida passa sempre pelo Host. Ver [deploy.md](deploy.md) §5.
6. **Limpeza.** `logotipo_inovisao.png` (2 MB) não é usado por nenhum código;
   apagar depende de alguém confirmar que é sobra.

## 4. Fora do escopo por enquanto

- Exercícios em C++ (o Piston público fechou; ver [trilha.md](trilha.md)).
- Login pelo Google (opcional; ver [deploy.md](deploy.md) §7).
