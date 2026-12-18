/*
 * Terminal simulado das áreas Linux e Git.
 *
 * Um sistema de arquivos de mentira, em memória, com os comandos do dia a dia
 * (ls, cd, mkdir, cp, mv, rm, cat, head, tail, wc, grep, sort, uniq, cut,
 * echo com > e >>, pipes, && e ;) e um Git reduzido ao ciclo que se ensina
 * (init, status, add, commit, log, branch, switch/checkout, merge, diff).
 *
 * Nada sai do navegador. O estado é refeito a partir da lista de comandos
 * digitados (executarTudo), que é o que fica gravado no cadastro: pouca coisa,
 * e sempre o mesmo resultado.
 *
 * As tarefas não conferem o texto digitado, e sim o resultado: a pasta existe,
 * o commit está no ramo, a saída do comando foi a esperada (ver verificacoes).
 * Qualquer caminho que chegue lá vale.
 */

export interface Arquivo {
  tipo: 'arq';
  conteudo: string;
}
export interface Pasta {
  tipo: 'dir';
  filhos: Record<string, No>;
}
export type No = Arquivo | Pasta;

export interface Commit {
  id: string;
  mensagem: string;
  pais: string[];
  arvore: Record<string, string>;
}

export interface Repositorio {
  commits: Record<string, Commit>;
  ramos: Record<string, string | null>;
  head: string;
  indice: Record<string, string>;
}

export interface Execucao {
  comando: string;
  saida: string;
  ok: boolean;
}

export interface EstadoShell {
  raiz: Pasta;
  cwd: string;
  anterior: string;
  repos: Record<string, Repositorio>;
  historico: Execucao[];
  sequencia: number;
}

export const HOME = '/home/aluno';

/* ---------------------------------------------------------------- ambientes */

const arq = (conteudo = ''): Arquivo => ({ tipo: 'arq', conteudo });
const dir = (filhos: Record<string, No> = {}): Pasta => ({ tipo: 'dir', filhos });

export function criarAmbiente(area: string): EstadoShell {
  const pessoal: Record<string, No> =
    area === 'git'
      ? {
          '.bashrc': arq('# configuração do shell\n'),
          artigo: dir({
            'main.tex': arq('\\documentclass{article}\n\\begin{document}\n\\section{Introdução}\nDetecção de pragas em armadilhas.\n\\end{document}\n'),
            'dados.csv': arq('imagem,insetos\na1.jpg,12\na2.jpg,7\n'),
            'compilacao.log': arq('This is pdfTeX, Version 3.141592653\nOutput written on main.pdf (1 page).\n'),
          }),
        }
      : {
          '.bashrc': arq('# configuração do shell\nalias ll="ls -l"\n'),
          'leia-me.txt': arq('Bem-vindo ao servidor do Inovisão.\nOs dados ficam em dataset/ e os rótulos em rotulos.csv.\n'),
          'rotulos.csv': arq('arquivo,classe\ngato1.jpg,gato\ngato2.jpg,gato\ncachorro1.jpg,cachorro\npassaro1.jpg,passaro\ngato3.jpg,gato\n'),
          'treino.log': arq(
            Array.from({ length: 12 }, (_, i) => `época ${i + 1}: perda=${(1.2 / (i + 1)).toFixed(3)} acurácia=${Math.min(0.97, 0.5 + i * 0.04).toFixed(2)}`).join('\n') + '\n',
          ),
          dataset: dir({
            'gato1.jpg': arq(),
            'gato2.jpg': arq(),
            'gato3.jpg': arq(),
            'cachorro1.jpg': arq(),
            'passaro1.jpg': arq(),
          }),
          temp: dir({ 'lixo.txt': arq('rascunho\n'), cache: dir({ 'x.tmp': arq() }) }),
        };
  return {
    raiz: dir({ home: dir({ aluno: dir(pessoal) }), tmp: dir(), etc: dir({ hostname: arq('inovisao-gpu01\n') }) }),
    cwd: HOME,
    anterior: HOME,
    repos: {},
    historico: [],
    sequencia: 0,
  };
}

// Refaz o terminal a partir dos comandos gravados.
export function executarTudo(area: string, comandos: string[]): EstadoShell {
  const estado = criarAmbiente(area);
  for (const comando of comandos) executarLinha(estado, comando);
  return estado;
}

/* ---------------------------------------------------------------- caminhos */

export function resolver(cwd: string, caminho: string): string {
  let alvo = caminho;
  if (alvo === '~' || alvo.startsWith('~/')) alvo = HOME + alvo.slice(1);
  const pilha: string[] = [];
  for (const parte of (alvo.startsWith('/') ? alvo : `${cwd}/${alvo}`).split('/')) {
    if (!parte || parte === '.') continue;
    if (parte === '..') pilha.pop();
    else pilha.push(parte);
  }
  return '/' + pilha.join('/');
}

const pai = (caminho: string) => caminho.slice(0, caminho.lastIndexOf('/')) || '/';
const nomeDe = (caminho: string) => caminho.slice(caminho.lastIndexOf('/') + 1);

export function obter(estado: EstadoShell, caminho: string): No | undefined {
  let atual: No = estado.raiz;
  for (const parte of caminho.split('/').filter(Boolean)) {
    if (atual.tipo !== 'dir') return undefined;
    const proximo: No | undefined = atual.filhos[parte];
    if (!proximo) return undefined;
    atual = proximo;
  }
  return atual;
}

const pastaDe = (estado: EstadoShell, caminho: string): Pasta | undefined => {
  const no = obter(estado, caminho);
  return no?.tipo === 'dir' ? no : undefined;
};

const copiar = <T>(valor: T): T => JSON.parse(JSON.stringify(valor)) as T;

export function prompt(estado: EstadoShell): string {
  const c = estado.cwd;
  const curto = c === HOME ? '~' : c.startsWith(HOME + '/') ? '~' + c.slice(HOME.length) : c;
  const achado = repoDe(estado, c);
  return `aluno@inovisao:${curto}${achado ? ` (${achado.repo.head})` : ''}$`;
}

/* ---------------------------------------------------------------- análise da linha */

type Token = { texto: string; operador?: boolean; literal?: boolean };

function tokenizar(linha: string): Token[] {
  const tokens: Token[] = [];
  let atual = '';
  let temAtual = false;
  let literal = false;
  let aspas: '"' | "'" | null = null;
  const fechar = () => {
    if (temAtual) tokens.push({ texto: atual, literal });
    atual = '';
    temAtual = false;
    literal = false;
  };
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i];
    if (aspas) {
      if (c === aspas) aspas = null;
      else if (c === '\\' && aspas === '"' && (linha[i + 1] === '"' || linha[i + 1] === '\\')) atual += linha[++i];
      else atual += c;
      continue;
    }
    if (c === '"' || c === "'") {
      aspas = c;
      temAtual = true;
      literal = true;
      continue;
    }
    if (c === ' ' || c === '\t') {
      fechar();
      continue;
    }
    const dois = linha.slice(i, i + 2);
    if (dois === '&&' || dois === '>>' || dois === '||') {
      fechar();
      tokens.push({ texto: dois, operador: true });
      i++;
      continue;
    }
    if (c === '|' || c === '>' || c === ';' || c === '<') {
      fechar();
      tokens.push({ texto: c, operador: true });
      continue;
    }
    if (c === '\\' && i + 1 < linha.length) {
      atual += linha[++i];
      temAtual = true;
      continue;
    }
    atual += c;
    temAtual = true;
  }
  if (aspas) throw new Error('aspas não fechadas');
  fechar();
  return tokens;
}

const casaGlob = (padrao: string, nome: string) =>
  new RegExp('^' + padrao.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$').test(nome);

function expandir(estado: EstadoShell, token: Token): string[] {
  let texto = token.texto;
  if (!token.literal && (texto === '~' || texto.startsWith('~/'))) texto = HOME + texto.slice(1);
  if (token.literal || !/[*?]/.test(texto)) return [texto];
  const barra = texto.lastIndexOf('/');
  const base = barra >= 0 ? texto.slice(0, barra + 1) : '';
  const padrao = texto.slice(barra + 1);
  const pasta = pastaDe(estado, resolver(estado.cwd, base || '.'));
  if (!pasta) return [texto];
  const nomes = Object.keys(pasta.filhos)
    .filter((nome) => (padrao.startsWith('.') || !nome.startsWith('.')) && casaGlob(padrao, nome))
    .sort();
  return nomes.length ? nomes.map((nome) => base + nome) : [texto];
}

/* ---------------------------------------------------------------- execução */

interface Saida {
  out: string;
  err: string;
  codigo: number;
  limpar?: boolean;
}

const ok = (out = ''): Saida => ({ out, err: '', codigo: 0 });
const falha = (err: string, codigo = 1): Saida => ({ out: '', err, codigo });

export interface ResultadoLinha {
  saida: string;
  limpar: boolean;
  ok: boolean;
}

export function executarLinha(estado: EstadoShell, linha: string): ResultadoLinha {
  const texto = linha.trim();
  if (!texto) return { saida: '', limpar: false, ok: true };
  let tokens: Token[];
  try {
    tokens = tokenizar(texto);
  } catch {
    return registrar(estado, texto, falha('bash: erro de sintaxe: aspas não fechadas', 2));
  }

  // Comandos ligados por &&, || e ;
  const blocos: { tokens: Token[]; ligacao: string }[] = [];
  let corrente: Token[] = [];
  let ligacao = ';';
  for (const token of tokens) {
    if (token.operador && (token.texto === '&&' || token.texto === ';' || token.texto === '||')) {
      blocos.push({ tokens: corrente, ligacao });
      corrente = [];
      ligacao = token.texto;
    } else corrente.push(token);
  }
  blocos.push({ tokens: corrente, ligacao });

  let saidaTotal = '';
  let ultimo: Saida = ok();
  let limpar = false;
  for (const bloco of blocos) {
    if (bloco.ligacao === '&&' && ultimo.codigo !== 0) continue;
    if (bloco.ligacao === '||' && ultimo.codigo === 0) continue;
    if (!bloco.tokens.length) continue;
    ultimo = executarPipeline(estado, bloco.tokens);
    if (ultimo.limpar) {
      limpar = true;
      saidaTotal = '';
    }
    saidaTotal += ultimo.out + (ultimo.err ? (ultimo.err.endsWith('\n') ? ultimo.err : ultimo.err + '\n') : '');
  }
  return registrar(estado, texto, { out: saidaTotal, err: '', codigo: ultimo.codigo, limpar });
}

function registrar(estado: EstadoShell, comando: string, saida: Saida): ResultadoLinha {
  const texto = saida.out + saida.err;
  estado.historico.push({ comando, saida: texto, ok: saida.codigo === 0 });
  return { saida: texto.replace(/\n$/, ''), limpar: Boolean(saida.limpar), ok: saida.codigo === 0 };
}

function executarPipeline(estado: EstadoShell, tokens: Token[]): Saida {
  const etapas: Token[][] = [[]];
  for (const token of tokens) {
    if (token.operador && token.texto === '|') etapas.push([]);
    else etapas[etapas.length - 1].push(token);
  }
  let entrada: string | null = null;
  let resultado: Saida = ok();
  let errosDoMeio = '';
  for (const etapa of etapas) {
    let destino: { caminho: string; acrescentar: boolean } | null = null;
    const args: string[] = [];
    for (let j = 0; j < etapa.length; j++) {
      const token = etapa[j];
      if (token.operador && (token.texto === '>' || token.texto === '>>' || token.texto === '<')) {
        const alvo = etapa[j + 1];
        if (!alvo || alvo.operador) return falha("bash: erro de sintaxe perto de token inesperado `newline'", 2);
        j++;
        if (token.texto === '<') {
          const no = obter(estado, resolver(estado.cwd, alvo.texto));
          if (!no || no.tipo !== 'arq') return falha(`bash: ${alvo.texto}: Arquivo ou diretório inexistente`);
          entrada = no.conteudo;
        } else destino = { caminho: expandir(estado, alvo)[0], acrescentar: token.texto === '>>' };
        continue;
      }
      args.push(...expandir(estado, token));
    }
    if (!args.length) return falha('bash: erro de sintaxe', 2);
    resultado = executarComando(estado, args, entrada);
    if (destino) {
      const erro = escrever(estado, destino.caminho, resultado.out, destino.acrescentar);
      if (erro) return falha(erro);
      resultado = { ...resultado, out: '' };
    }
    // O erro de uma etapa do meio vai para a tela, não para a próxima etapa.
    if (resultado.err && etapa !== etapas[etapas.length - 1]) errosDoMeio += resultado.err + '\n';
    entrada = resultado.out;
  }
  return errosDoMeio ? { ...resultado, err: errosDoMeio + resultado.err } : resultado;
}

function escrever(estado: EstadoShell, caminhoBruto: string, conteudo: string, acrescentar: boolean): string | null {
  const caminho = resolver(estado.cwd, caminhoBruto);
  const pasta = pastaDe(estado, pai(caminho));
  if (!pasta) return `bash: ${caminhoBruto}: Arquivo ou diretório inexistente`;
  const existente = pasta.filhos[nomeDe(caminho)];
  if (existente?.tipo === 'dir') return `bash: ${caminhoBruto}: É um diretório`;
  pasta.filhos[nomeDe(caminho)] = arq(acrescentar && existente ? existente.conteudo + conteudo : conteudo);
  return null;
}

/* ---------------------------------------------------------------- opções */

function separarOpcoes(args: string[]): { opcoes: Set<string>; resto: string[] } {
  const opcoes = new Set<string>();
  const resto: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') {
      resto.push(...args.slice(i + 1));
      break;
    }
    if (a.startsWith('--') && a.length > 2) opcoes.add(a.slice(2));
    else if (a.startsWith('-') && a.length > 1 && !/^-\d/.test(a)) for (const letra of a.slice(1)) opcoes.add(letra);
    else resto.push(a);
  }
  return { opcoes, resto };
}

const linhasDe = (texto: string) => (texto === '' ? [] : texto.replace(/\n$/, '').split('\n'));
const comFimDeLinha = (linhas: string[]) => (linhas.length ? linhas.join('\n') + '\n' : '');

/* ---------------------------------------------------------------- comandos */

export const AJUDA = `Comandos disponíveis neste terminal de estudo:
  pwd  cd  ls [-a -l]  mkdir [-p]  touch  echo  cat  cp [-r]  mv  rm [-r -f]  rmdir
  head [-n N]  tail [-n N]  wc [-l -w -c]  grep [-i -v -c -n]  sort [-r -n]  uniq [-c]
  cut -d, -fN  history  clear  whoami  hostname
  git init | status | add | commit | log | branch | switch | checkout | merge | diff
Operadores: > (grava)  >> (acrescenta)  | (pipe)  && (se der certo, continua)  ;`;

function executarComando(estado: EstadoShell, args: string[], entrada: string | null): Saida {
  const [nome, ...resto] = args;
  switch (nome) {
    case 'pwd':
      return ok(estado.cwd + '\n');
    case 'cd':
      return cd(estado, resto);
    case 'ls':
    case 'll':
      return ls(estado, nome === 'll' ? ['-l', ...resto] : resto);
    case 'mkdir':
      return mkdir(estado, resto);
    case 'touch':
      return touch(estado, resto);
    case 'echo': {
      const semQuebra = resto[0] === '-n';
      const texto = (semQuebra ? resto.slice(1) : resto).join(' ');
      return ok(semQuebra ? texto : texto + '\n');
    }
    case 'cat':
      return lerVarios(estado, 'cat', resto, entrada, (conteudo) => conteudo);
    case 'head':
    case 'tail':
      return headTail(estado, nome, resto, entrada);
    case 'wc':
      return wc(estado, resto, entrada);
    case 'grep':
      return grep(estado, resto, entrada);
    case 'sort':
      return sortCmd(estado, resto, entrada);
    case 'uniq':
      return uniq(estado, resto, entrada);
    case 'cut':
      return cut(estado, resto, entrada);
    case 'cp':
    case 'mv':
      return cpMv(estado, nome, resto);
    case 'rm':
      return rm(estado, resto);
    case 'rmdir':
      return rmdir(estado, resto);
    case 'clear':
      return { out: '', err: '', codigo: 0, limpar: true };
    case 'history':
      return ok(comFimDeLinha(estado.historico.map((h, i) => `${String(i + 1).padStart(5)}  ${h.comando}`)));
    case 'help':
    case 'man':
      return ok(AJUDA + '\n');
    case 'whoami':
      return ok('aluno\n');
    case 'hostname':
      return ok('inovisao-gpu01\n');
    case 'git':
      return gitCmd(estado, resto);
    case 'nano':
    case 'vim':
    case 'vi':
    case 'code':
      return falha(`${nome}: editores não abrem neste terminal de estudo. Use echo "texto" > arquivo para criar e >> para acrescentar.`);
    case 'sudo':
      return falha('sudo: aqui você já pode tudo na sua pasta; não é preciso sudo.');
    case 'python':
    case 'python3':
      return falha(`${nome}: Python roda nas tarefas da área Python, com o interpretador de verdade.`);
    default:
      return falha(`${nome}: comando não encontrado. Digite help para ver os comandos disponíveis.`, 127);
  }
}

function cd(estado: EstadoShell, args: string[]): Saida {
  const alvo = args[0] ?? '~';
  const caminho = alvo === '-' ? estado.anterior : resolver(estado.cwd, alvo);
  const no = obter(estado, caminho);
  if (!no) return falha(`bash: cd: ${alvo}: Arquivo ou diretório inexistente`);
  if (no.tipo !== 'dir') return falha(`bash: cd: ${alvo}: Não é um diretório`);
  estado.anterior = estado.cwd;
  estado.cwd = caminho;
  return ok(alvo === '-' ? caminho + '\n' : '');
}

const tamanho = (no: No) => (no.tipo === 'dir' ? 4096 : new TextEncoder().encode(no.conteudo).length);
const linhaLonga = (nome: string, no: No) =>
  `${no.tipo === 'dir' ? 'drwxr-xr-x' : '-rw-r--r--'} 1 aluno aluno ${String(tamanho(no)).padStart(5)} dez 18 10:00 ${nome}`;

function ls(estado: EstadoShell, args: string[]): Saida {
  const { opcoes, resto } = separarOpcoes(args);
  const todos = opcoes.has('a');
  const longo = opcoes.has('l');
  const alvos = resto.length ? resto : ['.'];
  const blocos: string[] = [];
  const erros: string[] = [];
  for (const alvo of alvos) {
    const no = obter(estado, resolver(estado.cwd, alvo));
    if (!no) {
      erros.push(`ls: não foi possível acessar '${alvo}': Arquivo ou diretório inexistente`);
      continue;
    }
    if (no.tipo === 'arq') {
      blocos.push(longo ? linhaLonga(alvo, no) : alvo);
      continue;
    }
    const nomes = Object.keys(no.filhos)
      .filter((nome) => todos || !nome.startsWith('.'))
      .sort((a, b) => a.replace(/^\./, '').localeCompare(b.replace(/^\./, '')));
    const entradas: [string, No][] = [...(todos ? ([['.', no], ['..', no]] as [string, No][]) : []), ...nomes.map((nome): [string, No] => [nome, no.filhos[nome]])];
    const corpo = longo ? entradas.map(([nome, filho]) => linhaLonga(nome, filho)).join('\n') : entradas.map(([nome]) => nome).join('  ');
    blocos.push(alvos.length > 1 ? `${alvo}:\n${corpo}` : corpo);
  }
  const out = blocos.filter(Boolean).join(alvos.length > 1 ? '\n\n' : '\n');
  return { out: out ? out + '\n' : '', err: erros.join('\n'), codigo: erros.length ? 2 : 0 };
}

function mkdir(estado: EstadoShell, args: string[]): Saida {
  const { opcoes, resto } = separarOpcoes(args);
  if (!resto.length) return falha('mkdir: falta o operando');
  const erros: string[] = [];
  for (const alvo of resto) {
    const caminho = resolver(estado.cwd, alvo);
    if (opcoes.has('p')) {
      let atual = estado.raiz;
      for (const parte of caminho.split('/').filter(Boolean)) {
        const existente: No | undefined = atual.filhos[parte];
        if (!existente) atual.filhos[parte] = dir();
        else if (existente.tipo !== 'dir') {
          erros.push(`mkdir: não foi possível criar o diretório '${alvo}': Não é um diretório`);
          break;
        }
        atual = atual.filhos[parte] as Pasta;
      }
      continue;
    }
    const pasta = pastaDe(estado, pai(caminho));
    if (!pasta) erros.push(`mkdir: não foi possível criar o diretório '${alvo}': Arquivo ou diretório inexistente`);
    else if (pasta.filhos[nomeDe(caminho)]) erros.push(`mkdir: não foi possível criar o diretório '${alvo}': Arquivo existe`);
    else pasta.filhos[nomeDe(caminho)] = dir();
  }
  return erros.length ? falha(erros.join('\n')) : ok();
}

function touch(estado: EstadoShell, args: string[]): Saida {
  if (!args.length) return falha('touch: falta o operando arquivo');
  for (const alvo of args) {
    const caminho = resolver(estado.cwd, alvo);
    const pasta = pastaDe(estado, pai(caminho));
    if (!pasta) return falha(`touch: não foi possível tocar '${alvo}': Arquivo ou diretório inexistente`);
    if (!pasta.filhos[nomeDe(caminho)]) pasta.filhos[nomeDe(caminho)] = arq();
  }
  return ok();
}

function lerVarios(estado: EstadoShell, nome: string, arquivos: string[], entrada: string | null, transformar: (conteudo: string, nome: string) => string): Saida {
  if (!arquivos.length) return ok(transformar(entrada ?? '', ''));
  let out = '';
  const erros: string[] = [];
  for (const alvo of arquivos) {
    const no = obter(estado, resolver(estado.cwd, alvo));
    if (!no) erros.push(`${nome}: ${alvo}: Arquivo ou diretório inexistente`);
    else if (no.tipo === 'dir') erros.push(`${nome}: ${alvo}: É um diretório`);
    else out += transformar(no.conteudo, alvo);
  }
  return { out, err: erros.join('\n'), codigo: erros.length ? 1 : 0 };
}

function headTail(estado: EstadoShell, nome: 'head' | 'tail', args: string[], entrada: string | null): Saida {
  let n = 10;
  // tail -n +N: da linha N em diante.
  let desde = 0;
  const arquivos: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-n') {
      const valor = args[++i] ?? '';
      if (nome === 'tail' && valor.startsWith('+')) desde = Number(valor.slice(1));
      else n = Number(valor);
    } else if (/^-n\d+$/.test(args[i])) n = Number(args[i].slice(2));
    else if (/^-\d+$/.test(args[i])) n = Number(args[i].slice(1));
    else arquivos.push(args[i]);
  }
  if (!Number.isInteger(n) || n < 0 || !Number.isInteger(desde) || desde < 0) return falha(`${nome}: número de linhas inválido`);
  return lerVarios(estado, nome, arquivos, entrada, (conteudo) => {
    const linhas = linhasDe(conteudo);
    if (desde) return comFimDeLinha(linhas.slice(desde - 1));
    return comFimDeLinha(nome === 'head' ? linhas.slice(0, n) : linhas.slice(Math.max(0, linhas.length - n)));
  });
}

function wc(estado: EstadoShell, args: string[], entrada: string | null): Saida {
  const { opcoes, resto } = separarOpcoes(args);
  const algum = opcoes.has('l') || opcoes.has('w') || opcoes.has('c');
  return lerVarios(estado, 'wc', resto, entrada, (conteudo, nomeArq) => {
    const partes: number[] = [];
    if (!algum || opcoes.has('l')) partes.push((conteudo.match(/\n/g) ?? []).length);
    if (!algum || opcoes.has('w')) partes.push(conteudo.split(/\s+/).filter(Boolean).length);
    if (!algum || opcoes.has('c')) partes.push(new TextEncoder().encode(conteudo).length);
    return `${partes.join(' ')}${nomeArq ? ' ' + nomeArq : ''}\n`;
  });
}

function grep(estado: EstadoShell, args: string[], entrada: string | null): Saida {
  const { opcoes, resto } = separarOpcoes(args);
  const [padrao, ...arquivos] = resto;
  if (padrao === undefined) return falha('Uso: grep [OPÇÃO]... PADRÕES [ARQUIVO]...', 2);
  const flags = opcoes.has('i') ? 'i' : '';
  let regex: RegExp;
  try {
    regex = new RegExp(padrao, flags);
  } catch {
    regex = new RegExp(padrao.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags);
  }
  const varios = arquivos.length > 1;
  let achou = false;
  const resultado = lerVarios(estado, 'grep', arquivos, entrada, (conteudo, nomeArq) => {
    const linhas = linhasDe(conteudo)
      .map((linha, i) => ({ linha, numero: i + 1 }))
      .filter(({ linha }) => regex.test(linha) !== opcoes.has('v'));
    if (linhas.length) achou = true;
    const prefixo = varios ? `${nomeArq}:` : '';
    if (opcoes.has('c')) return `${prefixo}${linhas.length}\n`;
    return comFimDeLinha(linhas.map(({ linha, numero }) => `${prefixo}${opcoes.has('n') ? numero + ':' : ''}${linha}`));
  });
  if (resultado.err) return { ...resultado, codigo: 2 };
  return { ...resultado, codigo: achou ? 0 : 1 };
}

function sortCmd(estado: EstadoShell, args: string[], entrada: string | null): Saida {
  const { opcoes, resto } = separarOpcoes(args);
  return lerVarios(estado, 'sort', resto, entrada, (conteudo) => {
    const linhas = linhasDe(conteudo);
    linhas.sort(opcoes.has('n') ? (a, b) => parseFloat(a) - parseFloat(b) : (a, b) => (a < b ? -1 : a > b ? 1 : 0));
    if (opcoes.has('r')) linhas.reverse();
    return comFimDeLinha(linhas);
  });
}

function uniq(estado: EstadoShell, args: string[], entrada: string | null): Saida {
  const { opcoes, resto } = separarOpcoes(args);
  return lerVarios(estado, 'uniq', resto, entrada, (conteudo) => {
    const grupos: { linha: string; vezes: number }[] = [];
    for (const linha of linhasDe(conteudo)) {
      const ultimo = grupos[grupos.length - 1];
      if (ultimo && ultimo.linha === linha) ultimo.vezes++;
      else grupos.push({ linha, vezes: 1 });
    }
    return comFimDeLinha(grupos.map((g) => (opcoes.has('c') ? `${String(g.vezes).padStart(7)} ${g.linha}` : g.linha)));
  });
}

function cut(estado: EstadoShell, args: string[], entrada: string | null): Saida {
  let delimitador = '\t';
  let campos: number[] = [];
  const arquivos: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-d') delimitador = args[++i] ?? '';
    else if (a.startsWith('-d')) delimitador = a.slice(2);
    else if (a === '-f') campos = (args[++i] ?? '').split(',').map(Number);
    else if (a.startsWith('-f')) campos = a.slice(2).split(',').map(Number);
    else arquivos.push(a);
  }
  if (!campos.length || campos.some((c) => !Number.isInteger(c) || c < 1)) return falha('cut: você deve especificar uma lista de campos (-f)');
  return lerVarios(estado, 'cut', arquivos, entrada, (conteudo) =>
    comFimDeLinha(
      linhasDe(conteudo).map((linha) => {
        const partes = linha.split(delimitador);
        return campos.map((c) => partes[c - 1] ?? '').join(delimitador);
      }),
    ),
  );
}

function cpMv(estado: EstadoShell, nome: 'cp' | 'mv', args: string[]): Saida {
  const { opcoes, resto } = separarOpcoes(args);
  if (resto.length < 2) return falha(`${nome}: falta o operando arquivo de destino`);
  const destinoBruto = resto[resto.length - 1];
  const destino = resolver(estado.cwd, destinoBruto);
  const noDestino = obter(estado, destino);
  const origens = resto.slice(0, -1);
  if (origens.length > 1 && noDestino?.tipo !== 'dir') return falha(`${nome}: o destino '${destinoBruto}' não é um diretório`);
  const erros: string[] = [];
  for (const origemBruta of origens) {
    const origem = resolver(estado.cwd, origemBruta);
    const no = obter(estado, origem);
    if (!no) {
      erros.push(`${nome}: não foi possível obter estado de '${origemBruta}': Arquivo ou diretório inexistente`);
      continue;
    }
    if (no.tipo === 'dir' && nome === 'cp' && !opcoes.has('r') && !opcoes.has('R')) {
      erros.push(`cp: -r não especificado; omitindo o diretório '${origemBruta}'`);
      continue;
    }
    const alvo = noDestino?.tipo === 'dir' ? `${destino === '/' ? '' : destino}/${nomeDe(origem)}` : destino;
    if (alvo === origem || alvo.startsWith(origem + '/')) {
      erros.push(`${nome}: não é possível ${nome === 'cp' ? 'copiar' : 'mover'} '${origemBruta}' para dentro de si mesmo`);
      continue;
    }
    const pastaAlvo = pastaDe(estado, pai(alvo));
    if (!pastaAlvo) {
      erros.push(`${nome}: não foi possível criar '${destinoBruto}': Arquivo ou diretório inexistente`);
      continue;
    }
    pastaAlvo.filhos[nomeDe(alvo)] = copiar(no);
    if (nome === 'mv') {
      const pastaOrigem = pastaDe(estado, pai(origem));
      if (pastaOrigem) delete pastaOrigem.filhos[nomeDe(origem)];
    }
  }
  return erros.length ? falha(erros.join('\n')) : ok();
}

function rm(estado: EstadoShell, args: string[]): Saida {
  const { opcoes, resto } = separarOpcoes(args);
  const recursivo = opcoes.has('r') || opcoes.has('R');
  const forcado = opcoes.has('f');
  if (!resto.length) return forcado ? ok() : falha('rm: falta o operando');
  const erros: string[] = [];
  for (const alvo of resto) {
    const caminho = resolver(estado.cwd, alvo);
    if (caminho === '/' || caminho === '/home' || caminho === HOME) {
      erros.push(`rm: recusando-se a remover '${alvo}' (proteção deste terminal de estudo)`);
      continue;
    }
    const no = obter(estado, caminho);
    if (!no) {
      if (!forcado) erros.push(`rm: não foi possível remover '${alvo}': Arquivo ou diretório inexistente`);
      continue;
    }
    if (no.tipo === 'dir' && !recursivo) {
      erros.push(`rm: não foi possível remover '${alvo}': É um diretório`);
      continue;
    }
    if (estado.cwd === caminho || estado.cwd.startsWith(caminho + '/')) estado.cwd = pai(caminho);
    const pasta = pastaDe(estado, pai(caminho));
    if (pasta) delete pasta.filhos[nomeDe(caminho)];
    for (const raizRepo of Object.keys(estado.repos)) if (raizRepo === caminho || raizRepo.startsWith(caminho + '/')) delete estado.repos[raizRepo];
    // Apagar só a pasta .git desfaz o repositório, como no Git de verdade.
    if (nomeDe(caminho) === '.git') delete estado.repos[pai(caminho)];
  }
  return erros.length ? falha(erros.join('\n')) : ok();
}

function rmdir(estado: EstadoShell, args: string[]): Saida {
  for (const alvo of args) {
    const caminho = resolver(estado.cwd, alvo);
    const no = obter(estado, caminho);
    if (!no) return falha(`rmdir: falhou em remover '${alvo}': Arquivo ou diretório inexistente`);
    if (no.tipo !== 'dir') return falha(`rmdir: falhou em remover '${alvo}': Não é um diretório`);
    if (Object.keys(no.filhos).length) return falha(`rmdir: falhou em remover '${alvo}': Diretório não vazio`);
    const pasta = pastaDe(estado, pai(caminho));
    if (pasta) delete pasta.filhos[nomeDe(caminho)];
  }
  return ok();
}

/* ---------------------------------------------------------------- git */

function repoDe(estado: EstadoShell, caminho: string): { raiz: string; repo: Repositorio } | null {
  let atual = caminho;
  for (;;) {
    if (estado.repos[atual]) return { raiz: atual, repo: estado.repos[atual] };
    if (atual === '/') return null;
    atual = pai(atual);
  }
}

// Arquivos de trabalho do repositório, com caminho relativo à raiz dele.
function arquivosDeTrabalho(estado: EstadoShell, raiz: string): Record<string, string> {
  const resultado: Record<string, string> = {};
  const visitar = (pasta: Pasta, prefixo: string) => {
    for (const [nome, no] of Object.entries(pasta.filhos)) {
      if (!prefixo && nome === '.git') continue;
      const relativo = prefixo ? `${prefixo}/${nome}` : nome;
      if (no.tipo === 'dir') visitar(no, relativo);
      else resultado[relativo] = no.conteudo;
    }
  };
  const pasta = pastaDe(estado, raiz);
  if (pasta) visitar(pasta, '');
  return resultado;
}

function ignorados(trabalho: Record<string, string>): (caminho: string) => boolean {
  const padroes = linhasDe(trabalho['.gitignore'] ?? '')
    .map((linha) => linha.trim())
    .filter((linha) => linha && !linha.startsWith('#'))
    .map((linha) => linha.replace(/\/$/, ''));
  return (caminho) =>
    padroes.some((padrao) => casaGlob(padrao, nomeDe('/' + caminho)) || casaGlob(padrao, caminho) || caminho.startsWith(padrao + '/'));
}

const arvoreDoHead = (repo: Repositorio): Record<string, string> => {
  const id = repo.ramos[repo.head];
  return id ? repo.commits[id].arvore : {};
};

function novoId(estado: EstadoShell, semente: string): string {
  estado.sequencia++;
  let h = 2166136261;
  for (const c of `${semente}|${estado.sequencia}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return ((h >>> 0).toString(16).padStart(8, '0') + estado.sequencia.toString(16).padStart(4, '0')).slice(0, 12);
}

const curtoId = (id: string) => id.slice(0, 7);

function ancestrais(repo: Repositorio, id: string | null): Set<string> {
  const vistos = new Set<string>();
  const pilha = id ? [id] : [];
  while (pilha.length) {
    const atual = pilha.pop() as string;
    if (vistos.has(atual)) continue;
    vistos.add(atual);
    pilha.push(...(repo.commits[atual]?.pais ?? []));
  }
  return vistos;
}

// Troca os arquivos rastreados da pasta pelos de outra versão.
function escreverArvore(estado: EstadoShell, raiz: string, antes: Record<string, string>, depois: Record<string, string>) {
  for (const caminho of Object.keys(antes)) {
    if (caminho in depois) continue;
    const absoluto = `${raiz}/${caminho}`;
    const pasta = pastaDe(estado, pai(absoluto));
    if (pasta) delete pasta.filhos[nomeDe(absoluto)];
  }
  for (const [caminho, conteudo] of Object.entries(depois)) {
    const absoluto = `${raiz}/${caminho}`;
    let atual = estado.raiz;
    for (const parte of pai(absoluto).split('/').filter(Boolean)) {
      if (atual.filhos[parte]?.tipo !== 'dir') atual.filhos[parte] = dir();
      atual = atual.filhos[parte] as Pasta;
    }
    atual.filhos[nomeDe(absoluto)] = arq(conteudo);
  }
}

function criarRamo(repo: Repositorio, nome: string): Saida {
  if (!/^[A-Za-z0-9._/-]+$/.test(nome) || nome.startsWith('-')) return falha(`fatal: '${nome}' is not a valid branch name`, 128);
  if (nome in repo.ramos) return falha(`fatal: a branch named '${nome}' already exists`, 128);
  const atual = repo.ramos[repo.head];
  if (!atual) return falha(`fatal: Not a valid object name: '${repo.head}'.`, 128);
  repo.ramos[nome] = atual;
  return ok();
}

function gitCmd(estado: EstadoShell, args: string[]): Saida {
  const [sub, ...resto] = args;
  if (!sub) return ok('uso: git <comando> [<args>]\nComandos deste terminal: init status add commit log branch switch checkout merge diff\n');
  if (sub === 'init') {
    if (estado.repos[estado.cwd]) return ok(`Reinitialized existing Git repository in ${estado.cwd}/.git/\n`);
    estado.repos[estado.cwd] = { commits: {}, ramos: { main: null }, head: 'main', indice: {} };
    const pasta = pastaDe(estado, estado.cwd);
    if (pasta) pasta.filhos['.git'] = dir();
    return ok(`Initialized empty Git repository in ${estado.cwd}/.git/\n`);
  }
  if (sub === 'config') return ok();
  if (['push', 'pull', 'clone', 'fetch', 'remote'].includes(sub))
    return falha(`git ${sub}: este terminal é local e não tem servidor remoto. No laboratório, git push envia os commits ao GitHub.`);

  const achado = repoDe(estado, estado.cwd);
  if (!achado) return falha('fatal: not a git repository (or any of the parent directories): .git', 128);
  const { raiz, repo } = achado;
  const trabalho = arquivosDeTrabalho(estado, raiz);
  const ignora = ignorados(trabalho);

  switch (sub) {
    case 'status': {
      const head = arvoreDoHead(repo);
      const preparados: string[] = [];
      const naoPreparados: string[] = [];
      const naoRastreados: string[] = [];
      for (const caminho of new Set([...Object.keys(head), ...Object.keys(repo.indice)])) {
        if (!(caminho in head)) preparados.push(`\tnew file:   ${caminho}`);
        else if (!(caminho in repo.indice)) preparados.push(`\tdeleted:    ${caminho}`);
        else if (head[caminho] !== repo.indice[caminho]) preparados.push(`\tmodified:   ${caminho}`);
      }
      for (const caminho of Object.keys(repo.indice)) {
        if (!(caminho in trabalho)) naoPreparados.push(`\tdeleted:    ${caminho}`);
        else if (trabalho[caminho] !== repo.indice[caminho]) naoPreparados.push(`\tmodified:   ${caminho}`);
      }
      for (const caminho of Object.keys(trabalho)) if (!(caminho in repo.indice) && !ignora(caminho)) naoRastreados.push(`\t${caminho}`);
      const partes = [`On branch ${repo.head}`];
      if (!repo.ramos[repo.head]) partes.push('\nNo commits yet');
      if (preparados.length) partes.push('\nChanges to be committed:\n' + preparados.sort().join('\n'));
      if (naoPreparados.length) partes.push('\nChanges not staged for commit:\n' + naoPreparados.sort().join('\n'));
      if (naoRastreados.length) partes.push('\nUntracked files:\n  (use "git add <file>..." to include in what will be committed)\n' + naoRastreados.sort().join('\n'));
      if (!preparados.length && !naoPreparados.length && !naoRastreados.length)
        partes.push(repo.ramos[repo.head] ? 'nothing to commit, working tree clean' : '\nnothing to commit (create/copy files and use "git add" to track)');
      return ok(partes.join('\n') + '\n');
    }
    case 'add': {
      const { opcoes, resto: alvos } = separarOpcoes(resto);
      const tudo = opcoes.has('A') || opcoes.has('all');
      if (!alvos.length && !tudo) return falha("Nothing specified, nothing added.\nhint: Maybe you wanted to say 'git add .'?");
      const prefixos: string[] = [];
      for (const alvo of tudo ? ['.'] : alvos) {
        const absoluto = resolver(estado.cwd, alvo);
        if (absoluto === raiz) prefixos.push('');
        else if (absoluto.startsWith(raiz + '/')) prefixos.push(absoluto.slice(raiz.length + 1));
        else return falha(`fatal: ${alvo}: '${alvo}' is outside repository at '${raiz}'`, 128);
      }
      for (const prefixo of prefixos) {
        const dentro = (caminho: string) => !prefixo || caminho === prefixo || caminho.startsWith(prefixo + '/');
        const candidatos = Object.keys(trabalho).filter(dentro);
        if (prefixo && !candidatos.length && !Object.keys(repo.indice).some(dentro))
          return falha(`fatal: pathspec '${prefixo}' did not match any files`, 128);
        if (prefixo && candidatos.length === 1 && candidatos[0] === prefixo && ignora(prefixo) && !(prefixo in repo.indice))
          return falha(`The following paths are ignored by one of your .gitignore files:\n${prefixo}\nhint: Use -f if you really want to add them.`);
        for (const caminho of candidatos) if (!ignora(caminho) || caminho in repo.indice) repo.indice[caminho] = trabalho[caminho];
        for (const caminho of Object.keys(repo.indice)) if (dentro(caminho) && !(caminho in trabalho)) delete repo.indice[caminho];
      }
      return ok();
    }
    case 'commit': {
      const indiceM = resto.findIndex((a) => /^-[a-zA-Z]*m$/.test(a) || a === '--message');
      const mensagem = indiceM >= 0 ? resto[indiceM + 1] : undefined;
      if (resto.some((a) => /^-[a-zA-Z]*a[a-zA-Z]*$/.test(a) || a === '--all')) {
        for (const caminho of Object.keys(repo.indice)) {
          if (caminho in trabalho) repo.indice[caminho] = trabalho[caminho];
          else delete repo.indice[caminho];
        }
      }
      if (mensagem === undefined) return falha('Este terminal não abre editor: informe a mensagem com git commit -m "mensagem".');
      if (!mensagem.trim()) return falha('Aborting commit due to empty commit message.');
      const head = arvoreDoHead(repo);
      const mudados = [...new Set([...Object.keys(head), ...Object.keys(repo.indice)])].filter((c) => head[c] !== repo.indice[c]).length;
      if (!mudados) return falha(`On branch ${repo.head}\nnothing to commit, working tree clean`);
      const paiAtual = repo.ramos[repo.head];
      const id = novoId(estado, mensagem + JSON.stringify(repo.indice));
      repo.commits[id] = { id, mensagem, pais: paiAtual ? [paiAtual] : [], arvore: { ...repo.indice } };
      repo.ramos[repo.head] = id;
      return ok(`[${repo.head}${paiAtual ? '' : ' (root-commit)'} ${curtoId(id)}] ${mensagem}\n ${mudados} file${mudados === 1 ? '' : 's'} changed\n`);
    }
    case 'log': {
      let id = repo.ramos[repo.head];
      if (!id) return falha(`fatal: your current branch '${repo.head}' does not have any commits yet`, 128);
      const umaLinha = resto.includes('--oneline');
      const rotulos = (commitId: string) => {
        const nomes = Object.keys(repo.ramos)
          .filter((n) => repo.ramos[n] === commitId)
          .sort((a, b) => (a === repo.head ? -1 : b === repo.head ? 1 : a.localeCompare(b)));
        return nomes.length ? ` (${nomes.map((n) => (n === repo.head ? `HEAD -> ${n}` : n)).join(', ')})` : '';
      };
      const linhas: string[] = [];
      while (id) {
        const commit: Commit = repo.commits[id];
        linhas.push(
          umaLinha
            ? `${curtoId(commit.id)}${rotulos(commit.id)} ${commit.mensagem}`
            : `commit ${commit.id}${rotulos(commit.id)}\nAuthor: Aluno <aluno@inovisao>\n\n    ${commit.mensagem}\n`,
        );
        id = commit.pais[0] ?? null;
      }
      return ok(linhas.join('\n') + '\n');
    }
    case 'branch': {
      const { opcoes, resto: nomes } = separarOpcoes(resto);
      if (opcoes.has('d') || opcoes.has('D')) {
        const nome = nomes[0];
        if (!nome || !(nome in repo.ramos)) return falha(`error: branch '${nome ?? ''}' not found.`);
        if (nome === repo.head) return falha(`error: Cannot delete branch '${nome}' checked out at '${raiz}'`);
        delete repo.ramos[nome];
        return ok(`Deleted branch ${nome}.\n`);
      }
      if (!nomes.length) return ok(comFimDeLinha(Object.keys(repo.ramos).sort().map((n) => (n === repo.head ? `* ${n}` : `  ${n}`))));
      return criarRamo(repo, nomes[0]);
    }
    case 'switch':
    case 'checkout': {
      const criar = resto.some((a) => a === '-c' || a === '-b' || a === '--create');
      const nome = resto.find((a) => !a.startsWith('-'));
      if (!nome) return falha('fatal: falta o nome do ramo', 128);
      if (criar) {
        const criado = criarRamo(repo, nome);
        if (criado.codigo !== 0) return criado;
        repo.head = nome;
        return ok(`Switched to a new branch '${nome}'\n`);
      }
      if (!(nome in repo.ramos)) return falha(`fatal: invalid reference: ${nome}`, 128);
      if (nome === repo.head) return ok(`Already on '${nome}'\n`);
      const atual = arvoreDoHead(repo);
      const alvoId = repo.ramos[nome];
      const alvo = alvoId ? repo.commits[alvoId].arvore : {};
      const sujos = Object.keys(atual).filter((c) => (trabalho[c] !== atual[c] || repo.indice[c] !== atual[c]) && alvo[c] !== atual[c]);
      if (sujos.length)
        return falha(`error: Your local changes to the following files would be overwritten by checkout:\n\t${sujos.join('\n\t')}\nPlease commit your changes or stash them before you switch branches.\nAborting`);
      escreverArvore(estado, raiz, atual, alvo);
      repo.indice = { ...alvo };
      repo.head = nome;
      return ok(`Switched to branch '${nome}'\n`);
    }
    case 'merge': {
      const nome = resto.find((a) => !a.startsWith('-'));
      if (!nome || !(nome in repo.ramos)) return falha(`merge: ${nome ?? ''} - not something we can merge`);
      const nosso = repo.ramos[repo.head];
      const deles = repo.ramos[nome];
      if (!deles || nosso === deles || ancestrais(repo, nosso).has(deles)) return ok('Already up to date.\n');
      const atual = arvoreDoHead(repo);
      if (!nosso || ancestrais(repo, deles).has(nosso)) {
        const alvo = repo.commits[deles].arvore;
        escreverArvore(estado, raiz, atual, alvo);
        repo.indice = { ...alvo };
        repo.ramos[repo.head] = deles;
        return ok(`Updating ${nosso ? curtoId(nosso) : '0000000'}..${curtoId(deles)}\nFast-forward\n`);
      }
      // Três vias: o ancestral comum mais próximo decide quem mudou o quê.
      const nossos = ancestrais(repo, nosso);
      let base: string | null = null;
      const fila = [deles];
      const vistos = new Set<string>();
      while (fila.length && !base) {
        const id = fila.shift() as string;
        if (vistos.has(id)) continue;
        vistos.add(id);
        if (nossos.has(id)) base = id;
        else fila.push(...repo.commits[id].pais);
      }
      const arvoreBase = base ? repo.commits[base].arvore : {};
      const arvoreDeles = repo.commits[deles].arvore;
      const resultado: Record<string, string> = {};
      const conflitos: string[] = [];
      for (const caminho of new Set([...Object.keys(atual), ...Object.keys(arvoreDeles), ...Object.keys(arvoreBase)])) {
        const [b, o, t] = [arvoreBase[caminho], atual[caminho], arvoreDeles[caminho]];
        const escolhido = o === t ? o : o === b ? t : t === b ? o : null;
        if (escolhido === null) conflitos.push(caminho);
        else if (escolhido !== undefined) resultado[caminho] = escolhido;
      }
      if (conflitos.length)
        return falha(`CONFLICT (content): Merge conflict in ${conflitos.join(', ')}\nAutomatic merge failed.\nResolver conflitos fica fora deste terminal de estudo: no laboratório, edite o arquivo, git add e git commit.`);
      escreverArvore(estado, raiz, atual, resultado);
      repo.indice = { ...resultado };
      const id = novoId(estado, `merge ${nome}`);
      repo.commits[id] = { id, mensagem: `Merge branch '${nome}'`, pais: [nosso, deles], arvore: { ...resultado } };
      repo.ramos[repo.head] = id;
      return ok("Merge made by the 'ort' strategy.\n");
    }
    case 'diff': {
      const preparado = resto.includes('--staged') || resto.includes('--cached');
      const de = preparado ? arvoreDoHead(repo) : repo.indice;
      const para = preparado ? repo.indice : trabalho;
      const blocos: string[] = [];
      for (const caminho of [...new Set([...Object.keys(de), ...(preparado ? Object.keys(para) : [])])].sort()) {
        const antes = de[caminho];
        const depois = para[caminho];
        if (antes === depois) continue;
        const linhasAntes = linhasDe(antes ?? '');
        const linhasDepois = linhasDe(depois ?? '');
        const mudancas = [
          ...linhasAntes.filter((l) => !linhasDepois.includes(l)).map((l) => `-${l}`),
          ...linhasDepois.filter((l) => !linhasAntes.includes(l)).map((l) => `+${l}`),
        ];
        blocos.push(`diff --git a/${caminho} b/${caminho}\n--- ${antes === undefined ? '/dev/null' : 'a/' + caminho}\n+++ ${depois === undefined ? '/dev/null' : 'b/' + caminho}\n${mudancas.join('\n')}`);
      }
      return ok(comFimDeLinha(blocos));
    }
    case 'restore':
    case 'reset':
    case 'stash':
    case 'rebase':
    case 'revert':
      return falha(`git ${sub}: fora do que este terminal de estudo cobre. Veja o capítulo 2 do Pro Git.`);
    default:
      return falha(`git: '${sub}' is not a git command. See 'git help'.`);
  }
}

/* ---------------------------------------------------------------- verificações */

const existeDir = (e: EstadoShell, c: string) => obter(e, c)?.tipo === 'dir';
const existeArq = (e: EstadoShell, c: string) => obter(e, c)?.tipo === 'arq';
const conteudo = (e: EstadoShell, c: string) => {
  const no = obter(e, c);
  return no?.tipo === 'arq' ? no.conteudo : undefined;
};
const executou = (e: EstadoShell, teste: (h: Execucao) => boolean) => e.historico.some((h) => h.ok && teste(h));
const repoArtigo = (e: EstadoShell) => e.repos[`${HOME}/artigo`];

export const verificacoes: Record<string, (e: EstadoShell) => boolean> = {
  'linux-onde-estou': (e) =>
    executou(e, (h) => /(^|[;&|]\s*)pwd\b/.test(h.comando)) &&
    executou(e, (h) => /(^|[;&|]\s*)ls\b[^;&|]*\s-[a-zA-Z]*a/.test(h.comando)),
  'linux-estrutura': (e) => existeDir(e, `${HOME}/projetos/deteccao/resultados`),
  'linux-readme': (e) => conteudo(e, `${HOME}/projetos/deteccao/README.md`)?.trim() === 'Detector de gatos',
  'linux-copiar-renomear': (e) =>
    existeArq(e, `${HOME}/projetos/deteccao/gato1.jpg`) &&
    existeArq(e, `${HOME}/dataset/gato1.jpg`) &&
    existeArq(e, `${HOME}/LEIAME.txt`) &&
    !obter(e, `${HOME}/leia-me.txt`),
  'linux-contar-linhas': (e) => executou(e, (h) => /\bwc\b/.test(h.comando) && /^6(\s|$)/.test(h.saida.trim())),
  'linux-contar-gatos': (e) => executou(e, (h) => /\bgrep\b/.test(h.comando) && /gato/.test(h.comando) && h.saida.trim() === '3'),
  'linux-faxina': (e) => !obter(e, `${HOME}/temp`) && existeDir(e, `${HOME}/dataset`) && existeArq(e, `${HOME}/rotulos.csv`),

  'git-init': (e) => Boolean(repoArtigo(e)),
  'git-primeiro-commit': (e) => Object.values(repoArtigo(e)?.commits ?? {}).some((c) => 'main.tex' in c.arvore),
  'git-gitignore': (e) => {
    const commits = Object.values(repoArtigo(e)?.commits ?? {});
    return commits.some((c) => /^\*\.log\s*$/m.test(c.arvore['.gitignore'] ?? '')) && !commits.some((c) => 'compilacao.log' in c.arvore);
  },
  'git-ramo': (e) => {
    const repo = repoArtigo(e);
    return Boolean(repo && 'revisao' in repo.ramos && (repo.head === 'revisao' || executou(e, (h) => /git\s+(switch|checkout)\b.*\brevisao\b/.test(h.comando))));
  },
  'git-commit-no-ramo': (e) => {
    const repo = repoArtigo(e);
    const id = repo?.ramos.revisao;
    if (!repo || !id) return false;
    const commit = repo.commits[id];
    const anterior = commit.pais[0] ? repo.commits[commit.pais[0]] : undefined;
    return Boolean(anterior && commit.arvore['main.tex'] !== anterior.arvore['main.tex']);
  },
  'git-merge': (e) => {
    const repo = repoArtigo(e);
    const revisao = repo?.ramos.revisao;
    const main = repo?.ramos.main;
    if (!repo || !revisao || !main || repo.head !== 'main') return false;
    return repo.commits[revisao].pais.length > 0 && ancestrais(repo, main).has(revisao) && executou(e, (h) => /git\s+log\b/.test(h.comando));
  },
};
