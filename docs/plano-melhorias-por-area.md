# Plano de melhorias por área

Auditoria de 16/12/2026: todas as páginas públicas (pt e en), todas as abas do
portal nos três papéis (integrante, coordenador e Host), em computador e celular.
Cada item abaixo foi reproduzido na pilha local ou lido no código antes de entrar
na lista. A ordem é a de execução: primeiro o que expõe dados ou derruba a tela.

## 1. Privacidade da API

- [x] Visitante recebe projeto e cadastro **não aprovados** dentro de outro
      registro (`/api/members?populate=*` traz o projeto pendente; `/api/projects`
      traz a pessoa pendente), com parecer e nome de usuário.
- [x] A agenda interna é lida por qualquer visitante em `/api/events`.
- [x] Visitante podia deduzir um parecer filtrando por ele na API.
- [x] A proteção era contornada por `/API` em maiúsculas, por filtro dentro de
      relação e por quem tinha conta.
- [x] Quem entrava em seguida no mesmo computador via por instantes o painel da
      pessoa anterior.
- [x] Rebaixar alguém aprovado para Candidato não tira o acesso ao portal.

## 2. Auditoria e cadastros

- [x] Escrever um parecer derruba o painel inteiro.
- [x] Botões de decisão voltam antes de a lista recarregar (decisão dupla).
- [x] Equipe do projeto: um clique desmarca todo mundo.
- [x] Erro ao excluir some quando o formulário está fechado.
- [x] Campo obrigatório só é avisado pelo servidor, e em inglês.

## 3. Portal

- [x] Coordenador não tem onde editar o próprio perfil; os avisos o mandam para
      a fila da equipe.
- [x] Uma recarga que falha troca o painel inteiro pela tela de erro, e qualquer
      403 desconecta a pessoa.
- [x] Integrante não vê a agenda do laboratório, só o que ele mesmo criou.
- [x] Contas mostra "nenhuma conta" enquanto carrega.

## 4. Entrada e cadastro

- [x] Sem conexão, o login diz "usuário ou senha inválidos", o código diz
      "incorreto" e o "esqueci a senha" diz que enviou.
- [x] A área de interessados confirma um e-mail que não é guardado em lugar nenhum.

## 5. Páginas públicas

- [x] O link para uma pessoa (`/integrantes#nome`) para no topo da página.
- [x] Período de ex-integrante aparece um mês antes (fuso horário).
- [x] Destaques do projeto somem em inglês quando a tradução está vazia.
- [x] Números da Home aparecem como zero enquanto carregam ou em erro.
- [x] "Dra." aparece na versão em inglês.

## 6. Atrasos de carregamento

- [x] Listas públicas baixam registros inteiros de projetos, equipe e publicações
      para mostrar só o título.
- [x] Sem teto de espera nas leituras públicas: servidor mudo deixa a página
      "carregando" para sempre, e "tentar de novo" reaproveita a mesma espera.
- [x] O símbolo e a foto do topo somavam 1,2 MB na Home do celular (hoje, 190 KB),
      e as imagens eram conferidas no servidor a cada visita.

## 7. Ambiente de desenvolvimento

- [x] O iCloud duplica arquivos (`x.test 2.ts`) e o backend deixa de subir.
      Ver [desenvolvimento.md](desenvolvimento.md).
