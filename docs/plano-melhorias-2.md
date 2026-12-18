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
| JavaScript baixado ao abrir (comprimido) | portal 284 KB; Home 168 KB; Projetos 160 KB |
| Respostas da API | comprimidas (br); leituras públicas com cache de 60 s |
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

## 3. Otimizações feitas (segunda leva)

- [x] **Testes em Postgres no CI.** O CI roda os testes de navegador em SQLite
      e em Postgres 17, o banco de produção. Localmente:
      `E2E_DATABASE_URL=postgresql://…@localhost/… ./scripts/e2e.sh` (o banco
      apontado é zerado; o script recusa endereço que não seja local).
- [x] **Cache das leituras públicas.** Já existia (`cachePublico.ts`: 60 s no
      navegador). A medição de partida estava errada por usar `HEAD`.
- [x] **Animações carregadas à parte.** `motion.div` virou `m.div` dentro de
      `LazyMotion` (`components/motion/ComMovimento.tsx`). Cada ilha do Astro é
      envolvida por `comMovimento`; use `m.` e não `motion.` em código novo.
- [x] **Portal mais leve.** A ficha de perfil e o calendário só baixam quando
      um formulário abre.
- [x] **Cópia semanal do banco**, criptografada, guardada 90 dias
      (`copia-do-banco.yml`). Fica parada até alguém cadastrar os segredos
      `BACKUP_DATABASE_URL` e `BACKUP_PASSPHRASE`.

| Página | Antes | Depois |
| --- | --- | --- |
| Portal | 284 KB | 241 KB |
| Home | 168 KB | 154 KB |
| Integrantes | 165 KB | 144 KB |
| Projetos | 160 KB | 140 KB |

O que sobra é o React (56 KB) e o núcleo das animações (~50 KB), necessários
para as páginas reagirem.

## 4. Ainda em aberto

1. **E-mail (SMTP).** Sem ele, cada aprovação exige avisar a pessoa à mão e a
   senha esquecida passa sempre pelo Host. Ver [deploy.md](deploy.md) §5.
2. **Segredos da cópia do banco.** Ver acima.
3. **Limpeza.** `logotipo_inovisao.png` (2 MB) não é usado por nenhum código;
   apagar depende de alguém confirmar que é sobra.

## 5. Fora do escopo por enquanto

- Exercícios em C++ (o Piston público fechou; ver [trilha.md](trilha.md)).
- Login pelo Google (opcional; ver [deploy.md](deploy.md) §7).
