import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { executar, saidaConfere } from '../../../lib/execucao';
import { FOCUS_RING } from '../dashboardUi';
import { conferirLatex } from './conferir';
import { criarAmbiente, executarLinha, prompt, verificacoes, type EstadoShell } from './shell';
import type { AreaDeEstudo, EstudoDaArea, Tarefa, TarefaLatex, TarefaPython } from './tipos';
import { BlocoDeCodigo, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, Cadeado, CARTAO, Check, Navegador, ROTULO, Texto, type SituacaoDoItem } from './ui';

// Teto do que vai para o cadastro: o terminal é refeito a partir daqui.
const MAX_COMANDOS = 400;
const MAX_RASCUNHO = 8000;

interface Props {
  area: AreaDeEstudo;
  estudo: EstudoDaArea | undefined;
  onConcluirTarefa: (tarefaId: string) => void;
  onComandos: (comandos: string[]) => void;
  onRascunho: (tarefaId: string, codigo: string) => void;
  // Coordenação: todas as tarefas abertas, para revisar o conteúdo.
  livre?: boolean;
}

/*
 * Etapa 3: prática. Uma tarefa por página; o portal confere o resultado.
 *   - Linux e Git: um terminal simulado, o mesmo para todas as tarefas da
 *     área (como numa sessão de verdade, o que se faz numa fica para a outra).
 *   - Python: o código roda de verdade no navegador e a saída decide.
 *   - LaTeX: o documento é conferido peça por peça.
 */
export default function EtapaTerminal({ area, estudo, onConcluirTarefa, onComandos, onRascunho, livre = false }: Props) {
  const feitas = useMemo(() => new Set(estudo?.tarefas ?? []), [estudo?.tarefas]);
  const primeiraEmAberto = area.tarefas.findIndex((t) => !feitas.has(t.id));
  const [indice, setIndice] = useState(primeiraEmAberto === -1 ? 0 : primeiraEmAberto);
  const tarefa = area.tarefas[indice];
  const usaShell = area.tarefas.some((t) => t.tipo === 'shell');
  // Uma tarefa por vez: a seguinte só abre com a atual concluída.
  const aberta = primeiraEmAberto === -1 ? area.tarefas.length - 1 : primeiraEmAberto;
  const situacoes: SituacaoDoItem[] = area.tarefas.map((t, i) => (feitas.has(t.id) ? 'certo' : livre || i <= aberta ? 'pendente' : 'bloqueado'));
  const proximaLiberada = indice < area.tarefas.length - 1 && situacoes[indice + 1] !== 'bloqueado';

  return (
    // Linux e Git: no computador, a tarefa e o terminal lado a lado, para não rolar entre os dois.
    <div className={usaShell ? 'grid gap-5 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] xl:items-start' : 'space-y-5'}>
      <section className={`${CARTAO} px-5 py-6 sm:px-8`} aria-labelledby={`tarefa-${tarefa.id}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Navegador rotulo="Tarefas" itens={situacoes} atual={indice} onIr={setIndice} />
          <p className="text-[0.88rem] font-semibold tabular-nums text-[#4a5578]">
            {area.tarefas.filter((t) => feitas.has(t.id)).length}/{area.tarefas.length} concluídas
          </p>
        </div>
        <CabecalhoDaTarefa tarefa={tarefa} numero={indice + 1} total={area.tarefas.length} feita={feitas.has(tarefa.id)} />
        {tarefa.tipo === 'python' && (
          <EditorPython key={tarefa.id} tarefa={tarefa} rascunho={estudo?.rascunhos?.[tarefa.id]} feita={feitas.has(tarefa.id)} onConcluir={() => onConcluirTarefa(tarefa.id)} onRascunho={(c) => onRascunho(tarefa.id, c)} />
        )}
        {tarefa.tipo === 'latex' && (
          <EditorLatex key={tarefa.id} tarefa={tarefa} rascunho={estudo?.rascunhos?.[tarefa.id]} feita={feitas.has(tarefa.id)} onConcluir={() => onConcluirTarefa(tarefa.id)} onRascunho={(c) => onRascunho(tarefa.id, c)} />
        )}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={() => setIndice((i) => Math.max(0, i - 1))} disabled={indice === 0} className={BOTAO_SECUNDARIO}>
            ← Anterior
          </button>
          {indice < area.tarefas.length - 1 && (
            <button type="button" onClick={() => setIndice(indice + 1)} disabled={!proximaLiberada} className={BOTAO_PRIMARIO}>
              {!proximaLiberada && <Cadeado />}
              Próxima tarefa →
            </button>
          )}
        </div>
      </section>

      {usaShell && <Terminal area={area} comandosGravados={estudo?.comandos ?? []} feitas={feitas} onConcluirTarefa={onConcluirTarefa} onComandos={onComandos} />}
    </div>
  );
}

function CabecalhoDaTarefa({ tarefa, numero, total, feita }: { tarefa: Tarefa; numero: number; total: number; feita: boolean }) {
  const [dica, setDica] = useState(false);
  useEffect(() => setDica(false), [tarefa.id]);
  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-[#13206f] px-3 py-1 text-[0.78rem] font-bold text-white">
          Tarefa {numero} de {total}
        </span>
        {feita ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e7f6ee] px-3 py-1 text-[0.78rem] font-bold text-[#14653f]">
            <Check className="h-3.5 w-3.5" /> Concluída
          </span>
        ) : (
          <span className="rounded-full border border-[#dde2ee] px-3 py-1 text-[0.78rem] font-semibold text-[#4a5578]">Pendente</span>
        )}
      </div>
      <h3 id={`tarefa-${tarefa.id}`} className="mt-3 text-[1.2rem] font-extrabold text-[#101d70]">
        {tarefa.titulo}
      </h3>
      <p className="mt-2 text-[1rem] leading-[1.7] text-[#2c3557]">
        <Texto>{tarefa.enunciado}</Texto>
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <button type="button" onClick={() => setDica((d) => !d)} aria-expanded={dica} className={`${FOCUS_RING} text-[0.9rem] font-semibold text-[#13206f] underline underline-offset-4`}>
          {dica ? 'Esconder dica' : 'Ver dica'}
        </button>
      </div>
      {dica && (
        <p className="mt-2 rounded-[12px] border border-[#f5c21b]/60 bg-[#fffaea] px-4 py-3 text-[0.94rem] leading-[1.6] text-[#2c3557]">
          <Texto>{tarefa.dica}</Texto>
        </p>
      )}
      {/* A resolução abre depois da dica: ninguém fica preso numa tarefa sem saída. */}
      {(feita || dica) && (
        <details className="mt-3 rounded-[12px] border border-[#e4e8f1] bg-[#f8f9fd] px-4 py-3">
          <summary className={`${FOCUS_RING} cursor-pointer text-[0.9rem] font-semibold text-[#13206f]`}>Ver resolução de referência</summary>
          <BlocoDeCodigo>{tarefa.resolucao.trimEnd()}</BlocoDeCodigo>
          <p className="mt-2 text-[0.84rem] text-[#4a5578]">Não é a única forma: o portal confere o resultado, e qualquer caminho que chegue lá vale.</p>
        </details>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- terminal */

interface Linha {
  prompt: string;
  comando: string;
  saida: string;
  ok: boolean;
}

function refazer(areaId: string, comandos: string[]): { estado: EstadoShell; linhas: Linha[] } {
  const estado = criarAmbiente(areaId);
  let linhas: Linha[] = [];
  for (const comando of comandos) {
    const antes = prompt(estado);
    const r = executarLinha(estado, comando);
    if (r.limpar) linhas = [];
    else linhas.push({ prompt: antes, comando, saida: r.saida, ok: r.ok });
  }
  return { estado, linhas };
}

function Terminal({
  area,
  comandosGravados,
  feitas,
  onConcluirTarefa,
  onComandos,
}: {
  area: AreaDeEstudo;
  comandosGravados: string[];
  feitas: Set<string>;
  onConcluirTarefa: (id: string) => void;
  onComandos: (comandos: string[]) => void;
}) {
  // O terminal é refeito uma vez, a partir do que estava gravado; depois anda sozinho.
  const inicial = useMemo(() => refazer(area.id, comandosGravados), [area.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const estadoRef = useRef(inicial.estado);
  const comandosRef = useRef<string[]>(comandosGravados);
  const [linhas, setLinhas] = useState<Linha[]>(inicial.linhas);
  const [entrada, setEntrada] = useState('');
  const [posHistorico, setPosHistorico] = useState<number | null>(null);
  const [rotuloPrompt, setRotuloPrompt] = useState(() => prompt(inicial.estado));
  const [aviso, setAviso] = useState('');
  const campoRef = useRef<HTMLInputElement>(null);
  const telaRef = useRef<HTMLDivElement>(null);
  const gravar = useRef<number | undefined>(undefined);

  useEffect(() => {
    telaRef.current?.scrollTo({ top: telaRef.current.scrollHeight });
  }, [linhas]);
  useEffect(() => () => window.clearTimeout(gravar.current), []);

  const conferir = () => {
    for (const t of area.tarefas) {
      if (t.tipo !== 'shell' || feitas.has(t.id)) continue;
      if (verificacoes[t.verificacao]?.(estadoRef.current)) {
        onConcluirTarefa(t.id);
        setAviso(`Tarefa concluída: ${t.titulo}`);
      }
    }
  };

  const agendarGravacao = () => {
    window.clearTimeout(gravar.current);
    gravar.current = window.setTimeout(() => onComandos(comandosRef.current.slice(-MAX_COMANDOS)), 1200);
  };

  const rodar = (linha: string) => {
    const estado = estadoRef.current;
    const antes = prompt(estado);
    setAviso('');
    if (linha.trim()) comandosRef.current = [...comandosRef.current, linha].slice(-MAX_COMANDOS);
    const r = executarLinha(estado, linha);
    if (r.limpar) setLinhas([]);
    else setLinhas((atual) => [...atual, { prompt: antes, comando: linha, saida: r.saida, ok: r.ok }].slice(-300));
    setRotuloPrompt(prompt(estado));
    conferir();
    if (linha.trim()) agendarGravacao();
  };

  const historico = comandosRef.current;
  const aoTeclar = (evento: KeyboardEvent<HTMLInputElement>) => {
    if (evento.key === 'Enter') {
      evento.preventDefault();
      rodar(entrada);
      setEntrada('');
      setPosHistorico(null);
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault();
      if (!historico.length) return;
      const pos = posHistorico === null ? historico.length - 1 : Math.max(0, posHistorico - 1);
      setPosHistorico(pos);
      setEntrada(historico[pos]);
    } else if (evento.key === 'ArrowDown') {
      evento.preventDefault();
      if (posHistorico === null) return;
      const pos = posHistorico + 1;
      if (pos >= historico.length) {
        setPosHistorico(null);
        setEntrada('');
      } else {
        setPosHistorico(pos);
        setEntrada(historico[pos]);
      }
    } else if (evento.key === 'l' && evento.ctrlKey) {
      evento.preventDefault();
      setLinhas([]);
    }
  };

  const reiniciar = () => {
    if (!window.confirm('Reiniciar o terminal? Os arquivos voltam ao estado inicial; as tarefas já concluídas continuam valendo.')) return;
    const novo = refazer(area.id, []);
    estadoRef.current = novo.estado;
    comandosRef.current = [];
    setLinhas([]);
    setRotuloPrompt(prompt(novo.estado));
    window.clearTimeout(gravar.current);
    onComandos([]);
  };

  return (
    <section aria-labelledby={`terminal-${area.id}`} className="overflow-hidden rounded-[18px] xl:sticky xl:top-28 border border-[#1d2550] bg-[#0c1230] shadow-[0_20px_40px_-28px_rgba(12,18,48,0.9)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#121a3f] px-4 py-2.5">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="flex gap-1.5">
            <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
            <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
            <span className="h-3 w-3 rounded-full bg-[#28c840]" />
          </span>
          <h3 id={`terminal-${area.id}`} className="font-mono text-[0.85rem] font-semibold text-[#c8cfe8]">
            aluno@inovisao — terminal de estudo
          </h3>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => rodar('help')} className={`${FOCUS_RING} rounded-[8px] px-2.5 py-1 text-[0.8rem] font-semibold text-[#c8cfe8] hover:bg-white/10`}>
            Comandos
          </button>
          <button type="button" onClick={reiniciar} className={`${FOCUS_RING} rounded-[8px] px-2.5 py-1 text-[0.8rem] font-semibold text-[#c8cfe8] hover:bg-white/10`}>
            Reiniciar
          </button>
        </div>
      </div>
      {/* Clicar em qualquer ponto da tela devolve o foco ao campo, como num terminal. */}
      <div
        ref={telaRef}
        onClick={() => {
          if (!window.getSelection()?.toString()) campoRef.current?.focus();
        }}
        className="h-[min(440px,60vh)] overflow-y-auto px-4 py-3 font-mono text-[0.86rem] leading-[1.55] text-[#e6e9f5]"
      >
        {linhas.length === 0 && (
          <p className="text-[#8f9ac2]">
            Terminal simulado: nada sai do seu navegador e nada quebra de verdade. Digite <span className="text-[#ffd866]">help</span> para ver os comandos.
          </p>
        )}
        <div role="log" aria-live="polite" aria-label="Saída do terminal">
          {linhas.map((linha, i) => (
            <div key={i} className="mt-1 first:mt-0">
              <p className="break-all">
                <span className="text-[#7ee787]">{linha.prompt}</span> <span>{linha.comando}</span>
              </p>
              {linha.saida && <pre className={`whitespace-pre-wrap break-all ${linha.ok ? 'text-[#d7dcf0]' : 'text-[#ff9b8f]'}`}>{linha.saida}</pre>}
            </div>
          ))}
        </div>
        {/* No celular o prompt do Git é longo: ele quebra a linha e o campo nunca fica sem largura. */}
        <div className="mt-1 flex flex-wrap items-center gap-x-2">
          <label htmlFor={`entrada-${area.id}`} className="break-all text-[#7ee787]">
            {rotuloPrompt}
          </label>
          <input
            id={`entrada-${area.id}`}
            ref={campoRef}
            value={entrada}
            onChange={(e) => setEntrada(e.target.value)}
            onKeyDown={aoTeclar}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            aria-describedby={`ajuda-${area.id}`}
            className="min-w-[10ch] flex-1 bg-transparent text-[#e6e9f5] caret-[#ffd866] outline-none"
          />
        </div>
      </div>
      <p id={`ajuda-${area.id}`} className="border-t border-white/10 px-4 py-2 text-[0.78rem] text-[#8f9ac2]">
        Enter executa · ↑ ↓ percorrem o histórico · Ctrl+L limpa a tela
      </p>
      {aviso && (
        <p role="status" className="flex items-center gap-2 border-t border-[#28c840]/40 bg-[#123826] px-4 py-2.5 text-[0.88rem] font-semibold text-[#b7f5cf]">
          <Check /> {aviso}
        </p>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- editores */

function useRascunho(inicial: string, onRascunho: (codigo: string) => void) {
  const [codigo, setCodigo] = useState(inicial);
  const relogio = useRef<number | undefined>(undefined);
  const ultimo = useRef(onRascunho);
  ultimo.current = onRascunho;
  useEffect(() => () => window.clearTimeout(relogio.current), []);
  const escrever = (novo: string) => {
    setCodigo(novo);
    window.clearTimeout(relogio.current);
    relogio.current = window.setTimeout(() => ultimo.current(novo.slice(0, MAX_RASCUNHO)), 1500);
  };
  return [codigo, escrever] as const;
}

function CampoDeCodigo({
  id,
  rotulo,
  codigo,
  onChange,
  onExecutar,
}: {
  id: string;
  rotulo: string;
  codigo: string;
  onChange: (codigo: string) => void;
  onExecutar: () => void;
}) {
  const aoTeclar = (evento: KeyboardEvent<HTMLTextAreaElement>) => {
    if (evento.key === 'Enter' && (evento.ctrlKey || evento.metaKey)) {
      evento.preventDefault();
      onExecutar();
      return;
    }
    if (evento.key !== 'Tab' || evento.shiftKey) return;
    evento.preventDefault();
    const campo = evento.currentTarget;
    const { selectionStart, selectionEnd, value } = campo;
    onChange(`${value.slice(0, selectionStart)}    ${value.slice(selectionEnd)}`);
    requestAnimationFrame(() => campo.setSelectionRange(selectionStart + 4, selectionStart + 4));
  };
  const linhas = Math.max(codigo.split('\n').length, 10);
  return (
    <div className="mt-5 overflow-hidden rounded-[14px] border border-[#1d2550] bg-[#0f1533]">
      <label htmlFor={id} className="block border-b border-white/10 px-4 py-2 text-[0.8rem] font-semibold text-[#aab4d6]">
        {rotulo}
      </label>
      <div className="flex max-h-[460px] overflow-auto">
        <pre aria-hidden="true" className="select-none px-3 py-3 text-right font-mono text-[0.86rem] leading-[1.6] text-[#5d6894]">
          {Array.from({ length: linhas }, (_, i) => i + 1).join('\n')}
        </pre>
        <textarea
          id={id}
          value={codigo}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={aoTeclar}
          rows={linhas}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          className="min-w-0 flex-1 resize-none bg-transparent py-3 pr-4 font-mono text-[0.86rem] leading-[1.6] text-[#e6e9f5] caret-[#ffd866] outline-none [tab-size:4]"
        />
      </div>
    </div>
  );
}

function EditorPython({
  tarefa,
  rascunho,
  feita,
  onConcluir,
  onRascunho,
}: {
  tarefa: TarefaPython;
  rascunho?: string;
  feita: boolean;
  onConcluir: () => void;
  onRascunho: (codigo: string) => void;
}) {
  const [codigo, escrever] = useRascunho(rascunho ?? tarefa.codigoInicial, onRascunho);
  const [rodando, setRodando] = useState(false);
  const [resultado, setResultado] = useState<{ saida: string; erro: string; certo: boolean } | null>(null);

  const rodar = async () => {
    if (rodando) return;
    setRodando(true);
    setResultado(null);
    const r = await executar('python', codigo, tarefa.entrada ?? '');
    if (!r.executou) {
      setResultado({ saida: '', erro: 'Não foi possível carregar o Python. Confira a internet e tente de novo.', certo: false });
    } else {
      const erro = r.erro === 'tempo-esgotado' ? 'O programa passou de 15 segundos e foi encerrado: provavelmente um laço que não termina.' : r.erro;
      const certo = !r.erro && saidaConfere(r.saida, tarefa.saidaEsperada);
      setResultado({ saida: r.saida, erro, certo });
      if (certo && !feita) onConcluir();
    }
    setRodando(false);
  };

  return (
    <>
      <CampoDeCodigo id={`codigo-${tarefa.id}`} rotulo="main.py — Python 3" codigo={codigo} onChange={escrever} onExecutar={rodar} />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={rodar} disabled={rodando} className={BOTAO_PRIMARIO}>
          {rodando ? 'Executando…' : 'Executar'}
        </button>
        <button type="button" onClick={() => window.confirm('Voltar ao código inicial? O que você escreveu será apagado.') && escrever(tarefa.codigoInicial)} className={BOTAO_SECUNDARIO}>
          Recomeçar
        </button>
        <span className="text-[0.82rem] text-[#5a6485]">Ctrl+Enter executa. A primeira execução baixa o Python e pode levar alguns segundos.</span>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <p className={ROTULO}>Saída esperada</p>
          <pre className="mt-2 min-h-[3.5rem] whitespace-pre-wrap rounded-[12px] border border-[#e4e8f1] bg-[#f8f9fd] px-4 py-3 font-mono text-[0.85rem] text-[#1b2559]">{tarefa.saidaEsperada}</pre>
        </div>
        <div aria-live="polite">
          <p className={ROTULO}>Sua saída</p>
          <pre
            className={`mt-2 min-h-[3.5rem] whitespace-pre-wrap rounded-[12px] border px-4 py-3 font-mono text-[0.85rem] ${
              !resultado ? 'border-[#e4e8f1] bg-white text-[#8a93b2]' : resultado.certo ? 'border-[#9fd8bc] bg-[#f1fbf5] text-[#14653f]' : 'border-[#f1b5ab] bg-[#fff5f3] text-[#7a2417]'
            }`}
          >
            {!resultado ? (rodando ? 'Executando…' : 'Execute o código para ver a saída.') : `${resultado.saida}${resultado.erro ? `${resultado.saida ? '\n' : ''}${resultado.erro}` : ''}` || '(nada foi impresso)'}
          </pre>
          {resultado && (
            <p className={`mt-2 flex items-center gap-1.5 text-[0.9rem] font-bold ${resultado.certo ? 'text-[#14653f]' : 'text-[#9b2c1d]'}`}>
              {resultado.certo ? (
                <>
                  <Check /> A saída confere. Tarefa concluída.
                </>
              ) : resultado.erro ? (
                'O programa terminou com erro.'
              ) : (
                'A saída ainda não confere com a esperada (espaços no fim das linhas não contam).'
              )}
            </p>
          )}
        </div>
      </div>
    </>
  );
}

function EditorLatex({
  tarefa,
  rascunho,
  feita,
  onConcluir,
  onRascunho,
}: {
  tarefa: TarefaLatex;
  rascunho?: string;
  feita: boolean;
  onConcluir: () => void;
  onRascunho: (codigo: string) => void;
}) {
  const [codigo, escrever] = useRascunho(rascunho ?? tarefa.codigoInicial, onRascunho);
  const [erros, setErros] = useState<string[] | null>(null);
  const compilar = () => {
    const encontrados = conferirLatex(codigo, tarefa);
    setErros(encontrados);
    if (!encontrados.length && !feita) onConcluir();
  };
  return (
    <>
      <CampoDeCodigo id={`codigo-${tarefa.id}`} rotulo="main.tex" codigo={codigo} onChange={escrever} onExecutar={compilar} />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={compilar} className={BOTAO_PRIMARIO}>
          Conferir documento
        </button>
        <button type="button" onClick={() => window.confirm('Voltar ao documento inicial? O que você escreveu será apagado.') && escrever(tarefa.codigoInicial)} className={BOTAO_SECUNDARIO}>
          Recomeçar
        </button>
        <span className="text-[0.82rem] text-[#5a6485]">O portal confere a estrutura; para ver o PDF, cole o documento no Overleaf.</span>
      </div>
      {erros && (
        <div role="status" className="mt-4">
          <p className={ROTULO}>Log da conferência</p>
          {erros.length === 0 ? (
            <p className="mt-2 flex items-center gap-2 rounded-[12px] border border-[#9fd8bc] bg-[#f1fbf5] px-4 py-3 text-[0.92rem] font-bold text-[#14653f]">
              <Check /> Documento aceito: todas as exigências foram atendidas.
            </p>
          ) : (
            <pre className="mt-2 whitespace-pre-wrap rounded-[12px] border border-[#f1b5ab] bg-[#fff5f3] px-4 py-3 font-mono text-[0.84rem] leading-[1.6] text-[#7a2417]">
              {erros.join('\n')}
            </pre>
          )}
        </div>
      )}
    </>
  );
}
