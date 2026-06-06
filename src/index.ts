import chalk from "chalk";
import figlet from "figlet";
import inquirer from "inquirer";

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTES VISUAIS
// ─────────────────────────────────────────────────────────────────────────────

const LARGURA = 72;
const LINHA_DUPLA = chalk.cyan("═".repeat(LARGURA));
const LINHA_SIMPLES = chalk.gray("─".repeat(LARGURA));
const LINHA_TRACEJADA = chalk.gray("·".repeat(LARGURA));

// ─────────────────────────────────────────────────────────────────────────────
// UTILITÁRIOS DE EXIBIÇÃO
// ─────────────────────────────────────────────────────────────────────────────

function limparTela(): void {
  process.stdout.write("\x1Bc");
}

function centralizarTexto(texto: string, largura: number = LARGURA): string {
  const espacos = Math.max(0, Math.floor((largura - texto.length) / 2));
  return " ".repeat(espacos) + texto;
}

function pausar(ms: number = 800): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function pressionarEnterParaContinuar(): Promise<void> {
  await inquirer.prompt([
    {
      type: "input",
      name: "continuar",
      message: chalk.gray("  Pressione ENTER para voltar ao menu..."),
    },
  ]);
}

// ─────────────────────────────────────────────────────────────────────────────
// BANNER PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────

async function exibirBanner(): Promise<void> {
  limparTela();

  const banner = figlet.textSync("OPERARIOS", {
    font: "Big",
    horizontalLayout: "default",
    verticalLayout: "default",
  });

  console.log("\n");
  console.log(chalk.cyan(banner));
  console.log(LINHA_DUPLA);

  console.log(
    chalk.bold.white(
      centralizarTexto("Refinador de Instruções - Engenharia de Prompt")
    )
  );
  console.log(
    chalk.gray(centralizarTexto("Projeto Acadêmico de Lógica Aplicada"))
  );

  console.log(LINHA_DUPLA);
  console.log();
}

// ─────────────────────────────────────────────────────────────────────────────
// MENU PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────

async function exibirMenu(): Promise<string> {
  console.log(chalk.bold.cyan(centralizarTexto("✦  MENU PRINCIPAL  ✦")));
  console.log(LINHA_SIMPLES);
  console.log();
  console.log(
    chalk.white("  ") +
      chalk.bgCyan.black(" 1 ") +
      chalk.white("  Gerar Prompt")
  );
  console.log(
    chalk.white("  ") +
      chalk.bgBlue.white(" 2 ") +
      chalk.white("  Ver Explicação do Projeto")
  );
  console.log(
    chalk.white("  ") +
      chalk.bgGray.white(" 3 ") +
      chalk.white("  Limpar Tela")
  );
  console.log(
    chalk.white("  ") +
      chalk.bgRed.white(" 0 ") +
      chalk.white("  Sair")
  );
  console.log();
  console.log(LINHA_SIMPLES);

  const resposta = await inquirer.prompt([
    {
      type: "list",
      name: "opcao",
      message: chalk.bold.white("Selecione uma opção:"),
      choices: [
        { name: chalk.cyan("[1] Gerar Prompt"), value: "1" },
        { name: chalk.blue("[2] Ver Explicação do Projeto"), value: "2" },
        { name: chalk.gray("[3] Limpar Tela"), value: "3" },
        { name: chalk.red("[0] Sair"), value: "0" },
      ],
    },
  ]);

  return resposta.opcao;
}

// ─────────────────────────────────────────────────────────────────────────────
// VALIDAÇÃO DE ENTRADA (ESTRUTURA WHILE / ENQUANTO)
// ─────────────────────────────────────────────────────────────────────────────

async function coletarCampoObrigatorio(
  nomeCampo: string,
  mensagem: string,
  dica: string
): Promise<string> {
  let valor = "";

  /*
   * ESTRUTURA DE REPETIÇÃO: ENQUANTO (while)
   * Conceito demonstrado: O laço continua ENQUANTO o campo estiver vazio.
   * O usuário só avança quando fornece uma entrada válida (não vazia).
   */
  while (valor.trim() === "") {
    const resposta = await inquirer.prompt([
      {
        type: "input",
        name: "campo",
        message: chalk.bold.white(mensagem),
        suffix: chalk.gray(` (ex: ${dica})`),
      },
    ]);

    valor = resposta.campo;

    // Validação: campo não pode ser vazio
    if (valor.trim() === "") {
      console.log(
        chalk.bold.red(
          `  ✗  O campo "${nomeCampo}" é obrigatório. Tente novamente.`
        )
      );
      console.log();
    }
  }

  return valor.trim();
}

// .::GERAÇÃO DO PROMPT REFINADO::.

function gerarPromptRefinado(
  tema: string,
  publico: string,
  objetivo: string
): string[] {
  return [
    `Você é um especialista altamente qualificado no tema: "${tema}".`,
    ``,
    `Seu público-alvo é composto por: ${publico}.`,
    `Adapte toda a linguagem, os exemplos e o nível de`,
    `complexidade para atender especificamente a este grupo.`,
    ``,
    `O principal objetivo deste conteúdo é: ${objetivo}.`,
    `Mantenha esse foco central em toda a sua resposta,`,
    `garantindo que cada parte contribua para alcançá-lo.`,
    ``,
    `Diretrizes obrigatórias para sua resposta:`,
    `  1. Utilize linguagem clara, direta e adequada ao público-alvo.`,
    `  2. Inclua pelo menos 3 exemplos práticos e contextualizados.`,
    `  3. Estruture o conteúdo com introdução, desenvolvimento e conclusão.`,
    `  4. Destaque os pontos mais importantes de forma visual (listas, etc).`,
    `  5. Ao final, apresente um resumo com os principais aprendizados.`,
    `  6. Se aplicável, sugira referências ou próximos passos para o leitor.`,
    ``,
    `Apresente o resultado de forma organizada, detalhada e didática.`,
  ];
}

async function opcaoGerarPrompt(): Promise<void> {
  limparTela();
  console.log("\n");
  console.log(LINHA_DUPLA);
  console.log(chalk.bold.cyan(centralizarTexto("⚡  GERADOR DE PROMPT  ⚡")));
  console.log(LINHA_DUPLA);
  console.log();
  console.log(
    chalk.gray(
      "  Preencha os campos abaixo. Nenhum campo pode ficar vazio.\n"
    )
  );
  console.log(LINHA_TRACEJADA);
  console.log();

  // COLETA DE DADOS COM VALIDAÇÃO WHILE(ENQUANTO) 

  console.log(chalk.bold.yellow("  📌  CAMPO 1 — TEMA"));
  const tema = await coletarCampoObrigatorio(
    "Tema",
    "  Sobre qual tema o prompt irá tratar?",
    "Inteligência Artificial, Sustentabilidade..."
  );

  console.log();
  console.log(LINHA_TRACEJADA);
  console.log();
  console.log(chalk.bold.yellow("  👥  CAMPO 2 — PÚBLICO"));
  const publico = await coletarCampoObrigatorio(
    "Público",
    "  Para qual público este conteúdo é destinado?",
    "estudantes universitários, professores..."
  );

  console.log();
  console.log(LINHA_TRACEJADA);
  console.log();
  console.log(chalk.bold.yellow("  🎯  CAMPO 3 — OBJETIVO"));
  const objetivo = await coletarCampoObrigatorio(
    "Objetivo",
    "  Qual é o principal objetivo deste conteúdo?",
    "ensinar, conscientizar, motivar..."
  );

  // .::PROCESSAMENTO::.

  console.log();
  console.log(LINHA_SIMPLES);
  console.log();
  process.stdout.write(chalk.cyan("  ⟳  Refinando seu prompt"));

  for (let i = 0; i < 5; i++) {
    await pausar(300);
    process.stdout.write(chalk.cyan("."));
  }

  await pausar(400);
  console.log(chalk.green("  ✓  Pronto!\n"));

  // EXIBIÇÃO DO RESULTADO // 

  const linhasPrompt = gerarPromptRefinado(tema, publico, objetivo);

  console.log(LINHA_DUPLA);
  console.log(chalk.bold.white(centralizarTexto("✦  PROMPT REFINADO  ✦")));
  console.log(LINHA_DUPLA);
  console.log();

  for (const linha of linhasPrompt) {
    if (linha === "") {
      console.log();
    } else {
      console.log(chalk.white("  " + linha));
    }
  }

  console.log();
  console.log(LINHA_DUPLA);
  console.log();
  console.log(
    chalk.green(
      centralizarTexto("✔  Prompt gerado com sucesso! Copie e utilize à vontade.")
    )
  );
  console.log();

  await pressionarEnterParaContinuar();
}

// ─────────────────────────────────────────────────────────────────────────────
// EXPLICAÇÃO DO PROJETO
// ─────────────────────────────────────────────────────────────────────────────

async function opcaoExplicacao(): Promise<void> {
  limparTela();
  console.log("\n");
  console.log(LINHA_DUPLA);
  console.log(
    chalk.bold.cyan(centralizarTexto("📚  EXPLICAÇÃO ACADÊMICA DO PROJETO  📚"))
  );
  console.log(LINHA_DUPLA);
  console.log();

  // ── SEÇÃO 1 ───────────────────────────────────────────────────────────────
  console.log(chalk.bold.yellow("  ▌ O QUE É ENGENHARIA DE PROMPT?"));
  console.log(LINHA_SIMPLES);
  console.log(
    chalk.white(
      "  Engenharia de Prompt é a área da Inteligência Artificial que estuda\n" +
      "  como formular instruções precisas e eficazes para modelos de linguagem\n" +
      "  (LLMs), como o ChatGPT, Gemini e Claude. Um prompt bem construído\n" +
      "  define claramente o papel do modelo, o público-alvo, o objetivo e as\n" +
      "  diretrizes de resposta — maximizando a qualidade do resultado gerado."
    )
  );
  console.log();

  // ── SEÇÃO 2 ───────────────────────────────────────────────────────────────
  console.log(chalk.bold.yellow("  ▌ COMO A APLICAÇÃO VALIDA AS ENTRADAS?"));
  console.log(LINHA_SIMPLES);
  console.log(
    chalk.white(
      "  Cada campo do formulário (Tema, Público e Objetivo) passa por uma\n" +
      "  validação antes de ser aceito. O sistema verifica se o valor digitado\n" +
      "  é uma string não vazia após remoção de espaços (trim). Caso o campo\n" +
      "  esteja vazio, uma mensagem de erro é exibida e o campo é solicitado\n" +
      "  novamente, impedindo o avanço com dados inválidos."
    )
  );
  console.log();

  // ── SEÇÃO 3 ───────────────────────────────────────────────────────────────
  console.log(chalk.bold.yellow("  ▌ ONDE É USADA A ESTRUTURA DE REPETIÇÃO?"));
  console.log(LINHA_SIMPLES);
  console.log(
    chalk.white(
      "  A estrutura ENQUANTO (while) é aplicada na função de coleta de cada\n" +
      "  campo obrigatório. O laço executa assim:\n"
    )
  );
  console.log(chalk.bgGray.black("  ┌─────────────────────────────────────────────────────────────┐"));
  console.log(chalk.bgGray.black("  │  ENQUANTO (campo estiver vazio) FAÇA:                       │"));
  console.log(chalk.bgGray.black("  │    Solicite o valor ao usuário;                              │"));
  console.log(chalk.bgGray.black("  │    SE vazio → exiba erro e repita;                          │"));
  console.log(chalk.bgGray.black("  │    SE preenchido → saia do laço e prossiga;                 │"));
  console.log(chalk.bgGray.black("  └─────────────────────────────────────────────────────────────┘"));
  console.log();
  console.log(
    chalk.white(
      "  Essa estrutura garante que o programa nunca avance com campos vazios,\n" +
      "  demonstrando o uso prático de laços de repetição condicionais."
    )
  );
  console.log();

  // ── SEÇÃO 4 ───────────────────────────────────────────────────────────────
  console.log(chalk.bold.yellow("  ▌ COMO O SISTEMA ATENDE AO ENUNCIADO?"));
  console.log(LINHA_SIMPLES);
  console.log(
    chalk.white(
      "  ✔  Banner ASCII com Figlet exibindo \"OPERARIOS\" ao iniciar;\n" +
      "  ✔  Menu principal com loop até o usuário escolher sair;\n" +
      "  ✔  Validação de campos com estrutura while (ENQUANTO);\n" +
      "  ✔  Prompt gerado com mais de 5 linhas e conteúdo rico;\n" +
      "  ✔  Exibição em caixa visual com separadores (═══);\n" +
      "  ✔  Explicação acadêmica completa (esta tela);\n" +
      "  ✔  Interface colorida com Chalk;\n" +
      "  ✔  Projeto em TypeScript com Node.js e Inquirer."
    )
  );
  console.log();

  // ── SEÇÃO 5 ───────────────────────────────────────────────────────────────
  console.log(chalk.bold.yellow("  ▌ TECNOLOGIAS UTILIZADAS"));
  console.log(LINHA_SIMPLES);
  console.log(
    chalk.white(
      "  • Node.js    — Ambiente de execução JavaScript no servidor;\n" +
      "  • TypeScript — Superset tipado do JavaScript para maior segurança;\n" +
      "  • Inquirer   — Biblioteca para criação de interfaces CLI interativas;\n" +
      "  • Chalk      — Biblioteca para colorir e estilizar o terminal;\n" +
      "  • Figlet     — Gerador de texto ASCII art para o banner inicial."
    )
  );
  console.log();
  console.log(LINHA_DUPLA);
  console.log();

  await pressionarEnterParaContinuar();
}

// ─────────────────────────────────────────────────────────────────────────────
// SAÍDA DO PROGRAMA
// ─────────────────────────────────────────────────────────────────────────────

async function sair(): Promise<void> {
  console.log();
  console.log(LINHA_DUPLA);
  console.log(
    chalk.bold.cyan(centralizarTexto("Obrigado por usar o Refinador de Instruções!"))
  );
  console.log(
    chalk.gray(centralizarTexto("Projeto Acadêmico — Lógica Aplicada | Operários"))
  );
  console.log(LINHA_DUPLA);
  console.log();
  process.exit(0);
}

// ─────────────────────────────────────────────────────────────────────────────
// LOOP PRINCIPAL (PONTO DE ENTRADA)
// ─────────────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  await exibirBanner();

  /*
   * LOOP PRINCIPAL DO MENU
   * O programa permanece em execução ENQUANTO o usuário não escolher sair.
   * Esta é outra aplicação do conceito de estrutura de repetição do trabalho.
   */
  let executando = true;

  while (executando) {
    const opcao = await exibirMenu();

    switch (opcao) {
      case "1":
        await opcaoGerarPrompt();
        await exibirBanner();
        break;

      case "2":
        await opcaoExplicacao();
        await exibirBanner();
        break;

      case "3":
        limparTela();
        await exibirBanner();
        break;

      case "0":
        executando = false;
        await sair();
        break;

      default:
        console.log(chalk.red("  ✗  Opção inválida. Tente novamente.\n"));
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// INICIALIZAÇÃO
// ─────────────────────────────────────────────────────────────────────────────

main().catch((erro) => {
  if ((erro as NodeJS.ErrnoException).code === "ERR_USE_AFTER_CLOSE") {
    // Usuário encerrou com Ctrl+C — saída limpa
    process.exit(0);
  }
  console.error(chalk.red("\n  Erro inesperado:"), erro);
  process.exit(1);
});
