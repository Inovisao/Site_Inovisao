# Trilha de conhecimento

## O que é

O caminho de quem chega ao laboratório: módulos → competências → itens, com
cursos e exercícios de código. O conteúdo **mora no banco** e é cadastrável pelo
portal por quem tem alçada (Coordenador ou Host). O catálogo em
`frontend/src/components/dashboard/trail/trailCatalog.ts` é só reserva: ele
aparece enquanto não houver nenhum módulo cadastrado, para a trilha não nascer
vazia.

## Plataforma de estudos (as seis áreas)

A visão geral da trilha abre com seis áreas de estudo: Linux, Git, Python,
Visão computacional, PyTorch e LaTeX. Cada uma tem uma aba própria e o mesmo
método, em quatro passos:

1. **Contexto**: texto-base, o que mais cai e os links da documentação oficial.
   Os materiais que a coordenação cadastrou nas competências entram aqui quando
   o assunto bate.
2. **Questões**: dez de múltipla escolha (A a E), uma por página. Confirmar
   trava a resposta e mostra o gabarito comentado.
3. **Terminal**: tarefas práticas conferidas pelo portal. Linux e Git usam um
   bash simulado no navegador (`estudo/shell.ts`, com sistema de arquivos e git
   próprios); Python roda de verdade (Pyodide); LaTeX é conferido pela
   estrutura do documento.
4. **Relatório**: nota (60% questões, 40% tarefas), desempenho por assunto, as
   questões erradas com o comentário e uma síntese escrita pela pessoa. Só é
   entregue com todas as questões respondidas. Veredito: apto a partir de 70,
   revisar a partir de 50, refazer abaixo disso.

**Bloqueios** (`estudo/regras.ts`, com teste em `backend/tests/trilhaConteudo.test.ts`):

| Passo | Abre quando |
| --- | --- |
| Contexto | sempre; é lido em páginas, uma por tópico |
| Questões | todas as páginas do contexto foram lidas |
| Terminal | as 10 questões foram respondidas, com pelo menos 6 acertos (senão, refazer o bloco) |
| Relatório | todas as tarefas práticas foram concluídas; elas abrem uma por vez |
| Próxima área | o relatório da área anterior foi entregue |

A resolução de referência de uma tarefa aparece depois de abrir a dica, para
ninguém ficar preso. Quem coordena (Coordenador ou Host) vê tudo aberto, para
revisar o conteúdo. Área em que a pessoa já tinha começado antes dos bloqueios
continua aberta. O bloqueio é de método, feito na tela: o servidor não o confere.

**O conteúdo mora no código**, em `frontend/src/components/dashboard/estudo/areas/`,
só em português. Para mudar uma questão ou tarefa, edite o arquivo da área: o
teste `backend/tests/trilhaConteudo.test.ts` confere que o gabarito não se
concentra numa letra, que toda resolução de referência passa (o Python é
executado de verdade) e que o código inicial não passa sozinho.

O andamento fica no cadastro da pessoa, no campo privado `trailStudy`
(respostas, tarefas, comandos do terminal, rascunhos, relatório e etapa), limitado
a 128 KB. Os módulos cadastrados pela coordenação continuam na aba
**Módulos da coordenação**.

## O que destranca o portal

Perfil, Visão Geral e Projetos só abrem depois da **trilha de entrada**, que são
as *etapas* (`trail-steps`) — o combinado de chegada, não o estudo inteiro.
Exigir os 36 itens e os 7 exercícios deixaria alguém semanas sem ver o próprio
perfil.

Sem etapa cadastrada não há o que cumprir, e o portal abre. Isso não é detalhe:
o currículo inicial entra como módulos, competências e exercícios, **sem etapa
nenhuma**, e a regra antiga trancava todo integrante para sempre justamente
nesse caso (ver `trilhaDeEntradaConcluida`, com teste em
`backend/tests/trilhaEntrada.test.ts`).

O número do topo (“Progresso: x%”) conta **itens estudados**, não módulos
terminados: contando módulos ele ficava em 0% por semanas e discordava do
cartão do módulo na mesma tela.

## Currículo inicial

`backend/src/utils/trilhaSeed.ts` traz o currículo do laboratório — tirado da
sala de aula virtual "Imersão nas Ferramentas do Inovisão", do professor
Hemerson Pistori, que já organiza a ordem: terminal e Git antes de Python,
Python antes de visão computacional, IA por último.

São 5 módulos, 12 competências, 36 itens e 7 exercícios.

**Todo item leva ao material de estudo.** O item diz o que aprender e, no botão
"Estudar", onde — documentação oficial, em português quando existe (Pro Git,
tutorial do Python), senão a fonte canônica (Overleaf Learn, OpenCV, PyTorch,
scikit-learn, CVAT). Os endereços foram conferidos um a um; os do OpenCV
respondem 403 a `curl` por bloqueio a robô, mas abrem no navegador.

O módulo **Escrita científica com LaTeX** é a parte teórica pura: cinco
competências (primeiros passos, estrutura do artigo, matemática e figuras,
bibliografia e português, apresentação) e nenhum exercício de terminal — aqui
se aprende lendo e escrevendo o próprio texto, não rodando código.

Para aplicar **uma vez** num ambiente novo: defina `INOVISAO_SEED_TRILHA=true`
e reinicie. Se já houver qualquer módulo cadastrado, ele sai sem tocar em nada —
quem mexeu pela tela manda mais que este arquivo. Depois de aplicado, remova a
variável.

## O terminal dos exercícios

**Python roda no navegador de quem estuda**, via Pyodide (WebAssembly). Nada é
enviado a servidor nenhum, não há infraestrutura para manter, e funciona até com
a API fora do ar. Verificado em produção em 12/12/2026: o worker publicado
carrega o Pyodide e executa.

Duas limitações que mudam como se escreve exercício:

1. **Só biblioteca padrão.** O worker não carrega pacotes — numpy, opencv e
   pandas não existem ali. Um exercício que os importe falharia na mão da
   pessoa, sem ela ter errado nada. Conceitos de visão computacional são
   exercitados com listas e laços (matriz de pixels, caixa delimitadora,
   acurácia), que é o que os exercícios do currículo fazem.
2. **Depende de um CDN de terceiro.** O interpretador (~12 MB) vem do
   `cdn.jsdelivr.net` na primeira execução. Se a rede da universidade bloquear
   esse endereço, ninguém consegue rodar exercício: o portal avisa, mas o
   terminal não funciona. A saída, se isso acontecer, é servir o Pyodide do
   próprio site (copiar o pacote `pyodide` para `public/` no build) — custa
   ~12 MB de banda por pessoa, na conta da hospedagem, em troca de funcionar
   sem depender de ninguém. O teste de ponta a ponta pula o caso quando o CDN
   não responde, em vez de acusar o nosso código.
3. **Tempo limitado a 15 segundos.** Laço infinito é encerrado com explicação,
   em vez de travar a página. O relógio só começa depois que o interpretador
   chegou: o download tem limite próprio (2 minutos) e, se estourar, o aviso é
   de conexão, não de erro no código.

**C++ está sem compilador.** O código fala a API do Piston, por
`PUBLIC_RUNNER_URL`. A instância pública (`emkc.org`) virou **lista de permissão
em 15/02/2026** e responde 401. As saídas:

- **Hospedar o Piston** numa máquina que permita Docker privilegiado — o Render
  não permite. Serviria uma VM comum (Oracle Cloud, Hetzner, um servidor da
  universidade).
- **Pedir a liberação** na lista do projeto, se o laboratório se enquadrar.
- **Deixar como está.** Hoje o exercício de C++ avisa que o compilador não está
  configurado, em vez de falhar com um erro que a pessoa procuraria no próprio
  código. Vale lembrar que o currículo do laboratório é todo em Python — não há
  uma aula de C++ na sala virtual.

## Como a correção funciona

Quem decide o acerto é a **saída do programa**, comparada com `expectedOutput`.
Não há nota nem tentativa contada: errar aqui precisa custar o mesmo que errar
no terminal de casa. A comparação ignora espaços no fim das linhas e linhas em
branco no fim, que são diferença de digitação, não de raciocínio.

Os gabaritos do currículo inicial são conferidos por teste
(`backend/tests/trilhaSeed.test.ts`): cada exercício é resolvido e a saída
comparada com o gabarito cadastrado. Exercício com gabarito errado é pior que
exercício nenhum — a pessoa acerta e o sistema diz que não.
