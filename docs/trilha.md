# Trilha de conhecimento

## O que é

O caminho de quem chega ao laboratório: módulos → competências → itens, com
cursos e exercícios de código. O conteúdo **mora no banco** e é cadastrável pelo
portal por quem tem alçada (Coordenador ou Host). O catálogo em
`frontend/src/components/dashboard/trail/trailCatalog.ts` é só reserva: ele
aparece enquanto não houver nenhum módulo cadastrado, para a trilha não nascer
vazia.

## Currículo inicial

`backend/src/utils/trilhaSeed.ts` traz o currículo do laboratório — tirado da
sala de aula virtual "Imersão nas Ferramentas do Inovisão", do professor
Hemerson Pistori, que já organiza a ordem: terminal e Git antes de Python,
Python antes de visão computacional, IA por último.

São 4 módulos, 8 competências, 24 itens e 7 exercícios.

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
2. **Tempo limitado a 15 segundos.** Laço infinito é encerrado com explicação,
   em vez de travar a página.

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
