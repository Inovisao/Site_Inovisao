# Pendências — o que falta, e por quê

Lista viva do que está em aberto no projeto, para quem (ou qual agente) pegar o
trabalho em outra sessão. Última revisão: 16 de dezembro de 2026.

Ver também o [plano de melhorias por área](plano-melhorias-por-area.md) e como
preparar o [ambiente de desenvolvimento](desenvolvimento.md).

O site está no ar: Neon (banco) → Render (API, `inovisao-api.onrender.com`) →
Vercel (site, `inovisao.vercel.app`). O portal funciona, com conta de Host
criada e auditoria operando.

## Bloqueia cadastrar gente de verdade

| Pendência | O que acontece sem isso | Onde resolver |
| --- | --- | --- |
| **Balde R2** | As fotos enviadas pelo portal vão para o disco do Render, **apagado a cada publicação**. O banco segue apontando para arquivos que não existem mais — não basta reenviar, é preciso limpar registro quebrado. | [deploy.md](deploy.md) §2 |

## Importante, mas não bloqueia

| Pendência | O que acontece sem isso | Onde resolver |
| --- | --- | --- |
| **Segunda conta de Host** | Perder a senha do único Host obriga a recuperar o portal pelo admin do Strapi. | Portal → Contas |
| **SMTP** | "Esqueci a senha" não funciona para ninguém, e o cadastro não confirma e-mail. | [deploy.md](deploy.md) §5 |
| **Login pelo Google** | O botão existe e falha: faltam as credenciais nos dois consoles. | [deploy.md](deploy.md) §5 |
| **Plano do Render** | No gratuito o serviço dorme após 15 min; a primeira visita do dia espera ele acordar. | Painel do Render |
| **Origens de pré-visualização** | As publicações de teste da Vercel (`inovisao-git-*.vercel.app`) carregam sem dados, porque não estão em `INOVISAO_SITE_ORIGINS`. | Variável no Render |

## Depende de decisão de alguém do laboratório

| Pendência | O que falta |
| --- | --- |
| **Diretório CNPQ e Datasets** | Bloqueados a pedido: os itens do menu aparecem como "em breve" até alguém informar os endereços. Preencher em `frontend/src/config/moreMenu.ts`. |
| **Canal para interessados** | A tela de interessados prometia avisar por e-mail e não guardava nada. Hoje ela leva à página de Integrantes; com um endereço em `frontend/src/config/contact.ts`, passa a levar direto a ele. |
| **Seção "Sobre" da Home e contato** | Texto provisório; o endereço e o telefone do laboratório ainda não foram informados (`frontend/src/config/contact.ts`). |
| **Exercícios em C++** | A API pública do Piston virou lista de permissão em 15/02/2026 e devolve 401. Ver [trilha.md](trilha.md) para as alternativas; hoje o portal avisa honestamente que o compilador não está configurado. |
| **`logotipo_inovisao.png`** | 2,1 MB publicados e nenhum código usa. Some sem efeito se alguém confirmar que é sobra. |

## Fechado, não reabrir sem motivo

- **Conta de desenvolvimento em produção**: não existe e não deve existir. A
  subida a barra quando `NODE_ENV=production`, mesmo com a variável ligada — é
  uma conta de Host com nome fixo e senha em variável de ambiente.
- **Permissões por papel**: são reaplicadas a cada subida pelo código
  (`backend/src/index.ts`). Ajuste feito à mão no admin pode ser desfeito em
  silêncio; mude no código.
- **Estrutura dos dados**: os content types moram no repositório, e o
  Content-Type Builder fica desabilitado em produção. Campo novo = código.
