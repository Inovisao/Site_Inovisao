# Publicar para testar — passo a passo

Guia curto, para fazer agora, com o site já em `https://inovisao.vercel.app`.
São três contas: Neon (banco), Render (API) e Vercel (site, já feito).

Siga na ordem. Cada passo termina com algo para conferir — se não bater, pare
ali, porque o passo seguinte depende dele.

> Em algum momento o Render vai pedir o endereço do site, e a Vercel vai pedir o
> endereço da API. Um depende do outro, e é por isso que o passo 4 existe: ele
> volta ao Render para completar o que faltava.

---

## 1. Neon — criar o banco

1. Entre em [neon.tech](https://neon.tech), crie a conta e um projeto. Região:
   `aws-us-east-1` (a mais perto de Campo Grande).
2. Na tela inicial do projeto, copie a **connection string**. Ela se parece com:

   ```text
   postgresql://usuario:senha@ep-algo.us-east-1.aws.neon.tech/neondb?sslmode=require
   ```

3. Guarde num bloco de notas. É a única coisa que o Neon precisa dar.

**Confira:** a linha termina em `?sslmode=require`. Se não terminar, pegue a
opção "Pooled connection" que o painel oferece.

---

## 2. Render — subir a API

O repositório já traz a receita (`render.yaml`), então não é preciso preencher
campo por campo.

1. Entre em [render.com](https://render.com) e conecte sua conta do GitHub.
2. **New → Blueprint** e escolha este repositório.
3. O Render lê o `render.yaml` e mostra o serviço `inovisao-api` já configurado.
   Ele vai pedir **três valores**, que ficam em branco de propósito:

   | Campo | O que colar |
   | --- | --- |
   | `DATABASE_URL` | a linha do passo 1 |
   | `INOVISAO_SITE_ORIGINS` | `https://inovisao.vercel.app` |
   | `INOVISAO_SITE_URL` | `https://inovisao.vercel.app` |

   Os seis segredos do Strapi o próprio Render gera; você não precisa vê-los.
4. Confirme e espere o primeiro deploy (uns 5 minutos). Acompanhe em **Logs**
   até aparecer `Strapi started successfully`.
5. Copie o endereço do serviço, no alto da página. Algo como
   `https://inovisao-api.onrender.com`.

**Confira:** abra `https://SEU-ENDERECO.onrender.com/api/members` no navegador.
Deve responder `{"data":[],...}` — lista vazia, e não erro. Vazia está certo: o
banco é novo e o conteúdo de demonstração não vai para produção.

---

## 3. Vercel — ligar o site à API

1. No projeto da Vercel, vá em **Settings → Environment Variables**.
2. Acrescente as duas, marcando **Production** e **Preview** nas duas:

   | Nome | Valor |
   | --- | --- |
   | `PUBLIC_STRAPI_URL` | o endereço do passo 2 (ex.: `https://inovisao-api.onrender.com`) |
   | `PUBLIC_SITE_URL` | `https://inovisao.vercel.app` |

3. Vá em **Deployments**, abra o mais recente e clique em **Redeploy**.

   Isto não é opcional: essas variáveis entram no site **no momento em que ele é
   construído**. Sem publicar de novo, nada muda.

**Confira:** abra `https://inovisao.vercel.app/pt-br/integrantes`. A página deve
carregar sem erro vermelho no console do navegador (F12 → Console). Vai aparecer
vazia — ainda não há ninguém cadastrado, e isso é o esperado.

---

## 4. Render — o endereço do site (se você pulou no passo 2)

Se preencheu `INOVISAO_SITE_ORIGINS` e `INOVISAO_SITE_URL` no passo 2, pule.

Senão: **Environment** no serviço do Render, acrescente as duas com
`https://inovisao.vercel.app` e salve. O Render reinicia sozinho.

Sem isso, o navegador recusa toda chamada à API e o site aparece vazio **sem
dizer o motivo** — é o erro mais comum deste caminho.

---

## 5. Criar as contas

1. Abra `https://SEU-ENDERECO.onrender.com/admin`.
2. Crie a conta de administrador. **Senha forte, guardada no gerenciador**: essa
   conta manda em tudo e não há "esqueci a senha" fácil aqui.
3. Dentro do painel: **Content Manager → User → Create entry**. Crie sua conta
   do portal e, no campo *Role*, escolha **Host**.

**Confira:** em **Settings → Users & Permissions → Roles** existem `Candidato`,
`Coordenador` e `Host`. Eles são criados sozinhos na primeira subida.

---

## 5.1 Quem é quem, e quem cria quem

O Strapi tem **dois sistemas de conta separados**, e confundi-los é o engano mais
comum aqui:

| Sistema | Endereço | Para quem |
| --- | --- | --- |
| Admin do Strapi | `SEU-ENDERECO.onrender.com/admin` | Quem mexe na máquina: os desenvolvedores |
| Contas do portal | `inovisao.vercel.app/pt-br/painel` | Integrantes, coordenação, Host |

**A conta de dev é a do admin**, aquela criada no primeiro acesso. Para outro
desenvolvedor, convide pelo admin, em *Settings → Administration Panel → Users*,
com papel **Editor**; guarde `Super Admin` para quem administra de fato, porque
ele mexe em permissões e tokens, e com isso desfaz as regras que a subida
configura. Uma conta por pessoa, nunca um login compartilhado: o admin registra
quem fez o quê, e isso só vale se cada login for de alguém.

A conta `AdministradorProgramador`, que existe no ambiente de desenvolvimento,
**não é criada em produção** — a subida desiste quando `NODE_ENV=production`,
mesmo com a variável ligada. É uma conta de Host com nome fixo e senha em
variável de ambiente: em desenvolvimento, conveniência; em produção, porta dos
fundos.

**No portal, só a primeira conta nasce pelo admin.** Depois dela, o caminho é um
só: a pessoa se cadastra pelo site e entra como Candidato; quem audita aprova, e
ela vira Integrante. Para nomear quem audita a própria equipe, a aba **Contas**
tem o seletor de papel.

| Papel | Pode |
| --- | --- |
| Candidato | Só o próprio cadastro, enquanto espera análise |
| Integrante | Perfil, projetos, publicações e trilha; editar algo publicado gera pedido de revisão |
| Coordenador | O do integrante, mais auditar a própria equipe e cadastrar conteúdo da trilha |
| Host | Tudo, e é o único que administra contas |

Duas regras que o sistema impõe: ninguém muda o próprio papel (evita ficar sem
Host), e rebaixar alguém retira o acesso ao perfil junto, senão a decisão seria
desfeita no próximo reinício.

Crie **duas contas de Host**. Com uma só, perder a senha significa voltar ao
admin do Strapi para recuperar o portal.

## 6. Ver funcionando

1. Em `https://inovisao.vercel.app/pt-br/painel`, entre com a conta de Host.
2. Cadastre um integrante pela aba de cadastros e aprove pela Auditoria.
3. Volte a `https://inovisao.vercel.app/pt-br/integrantes`: a pessoa aparece.

Pronto — o ciclo inteiro está de pé.

---

## O que ainda não funciona (e tudo bem, para testar)

| O quê | Por quê | Quando resolver |
| --- | --- | --- |
| Fotos enviadas somem | Sem o balde R2, elas ficam no disco do Render, que é apagado a cada publicação | Antes de cadastrar gente de verdade |
| E-mail não sai | Sem SMTP, nada é enviado: cadastro por convite funciona, "esqueci a senha" não | Quando a TI liberar o domínio |
| Entrar com o Google | Falta cadastrar as credenciais nos dois consoles | Quando quiser |
| Exercícios de C++ | Dizem que falta o compilador; os de Python rodam no navegador | Quando quiser |

O caminho de cada um está em [deploy.md](deploy.md), nas seções 2, 3, 5 e 8.

---

## Se der errado

| O que você vê | O que é | O que fazer |
| --- | --- | --- |
| Site carrega, mas vazio; console acusa CORS | Falta `INOVISAO_SITE_ORIGINS` com o endereço exato | Passo 4 — sem barra no fim |
| A API devolve erro de banco | `DATABASE_URL` incompleta ou sem `?sslmode=require` | Passo 1 |
| O site aponta para a API errada | `PUBLIC_STRAPI_URL` entra no build | Corrija e **publique de novo** |
| Primeira visita do dia demora muito | Plano gratuito do Render dormindo | Plano pago |
| Pré-visualização da Vercel aparece vazia | O endereço `...-git-....vercel.app` não está no `INOVISAO_SITE_ORIGINS` | Acrescente-o, separado por vírgula |
