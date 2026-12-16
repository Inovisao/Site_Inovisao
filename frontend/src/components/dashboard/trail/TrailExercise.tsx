import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { Locale } from '../../../i18n/config';
import type { DashboardTranslations } from '../../../i18n/translations';
import { executar, saidaConfere, type LinguagemExercicio } from '../../../lib/execucao';
import { apagarRascunho, guardarRascunho, lerRascunho } from '../../../lib/rascunhos';
import { FOCUS_RING } from '../dashboardUi';

/**
 * Um exercício da trilha: enunciado, editor e terminal.
 *
 * O código roda na máquina de quem estuda quando é Python, e num executor
 * remoto quando é C++ (ver src/lib/execucao.ts). O acerto é decidido pela
 * saída, e não por "parece certo": o exercício diz qual texto o programa deve
 * imprimir, e o portal compara.
 *
 * Não há nota nem tentativa contada. A trilha é de aprendizado: errar aqui
 * precisa custar o mesmo que errar no terminal de casa.
 */

export interface ExercicioDaTrilha {
  id: string;
  titulo: string;
  enunciado: string;
  linguagem: LinguagemExercicio;
  codigoInicial: string;
  saidaEsperada: string;
  entrada: string;
  dica: string;
}

interface TrailExerciseProps {
  exercicio: ExercicioDaTrilha;
  locale: Locale;
  textos: DashboardTranslations['trail']['exercises'];
  // Marca o exercício como concluído no cadastro de quem está estudando.
  onConcluir?: (exercicioId: string) => Promise<void>;
  concluido?: boolean;
}


export default function TrailExercise({ exercicio, textos, onConcluir, concluido = false }: TrailExerciseProps) {
  const [codigo, setCodigo] = useState(() => lerRascunho(exercicio.id) ?? exercicio.codigoInicial);
  const escrever = (novo: string) => {
    setCodigo(novo);
    guardarRascunho(exercicio.id, novo);
  };
  const [rodando, setRodando] = useState(false);
  const [saida, setSaida] = useState<string | null>(null);
  const [erro, setErro] = useState('');
  const [acertou, setAcertou] = useState<boolean | null>(null);
  const [mostrarDica, setMostrarDica] = useState(false);
  const editorRef = useRef<HTMLTextAreaElement | null>(null);
  const numerosRef = useRef<HTMLPreElement | null>(null);

  const rodar = async () => {
    setRodando(true);
    setErro('');
    setSaida(null);

    const resultado = await executar(exercicio.linguagem, codigo, exercicio.entrada);

    if (!resultado.executou) {
      // Compilador ausente e rede fora são coisas diferentes, e a pessoa não
      // deve ficar procurando erro no próprio código por causa delas.
      setErro(resultado.erro === 'sem-compilador' ? textos.semCompilador : textos.semRede);
      setRodando(false);
      return;
    }

    setSaida(resultado.saida);
    // "tempo-esgotado" vem do worker encerrado: é quase sempre um laço sem fim,
    // e dizer isso poupa a pessoa de procurar outro erro no código.
    setErro(resultado.erro === 'tempo-esgotado' ? textos.tempoEsgotado : resultado.erro);

    const passou = !resultado.erro && saidaConfere(resultado.saida, exercicio.saidaEsperada);
    setAcertou(passou);
    setRodando(false);

    if (passou && onConcluir && !concluido) await onConcluir(exercicio.id);
  };

  // Tab dentro do editor indenta, em vez de pular para o próximo campo: é um
  // editor de código. Shift+Tab continua saindo, para quem navega por teclado.
  const aoTeclar = (evento: KeyboardEvent<HTMLTextAreaElement>) => {
    if (evento.key !== 'Tab' || evento.shiftKey) return;
    evento.preventDefault();
    const campo = evento.currentTarget;
    const { selectionStart, selectionEnd, value } = campo;
    const novo = `${value.slice(0, selectionStart)}    ${value.slice(selectionEnd)}`;
    escrever(novo);
    requestAnimationFrame(() => campo.setSelectionRange(selectionStart + 4, selectionStart + 4));
  };

  // Numeração do editor: é ela que faz o campo parecer código, e não um
  // formulário. Fica em aria-hidden porque repetir "1 2 3" a cada linha para
  // quem usa leitor de tela é ruído, não informação.
  const linhas = codigo.split('\n').length;
  const numeros = Array.from({ length: Math.max(linhas, 6) }, (_, i) => i + 1).join('\n');
  // normalize('NFD') separa a letra do acento para que "média" vire "media",
  // e não "m-dia": sem isso o nome do arquivo fica picado de traços.
  const base =
    exercicio.titulo
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/(^_|_$)/g, '') || 'exercicio';
  const arquivo = `${base}.${exercicio.linguagem === 'python' ? 'py' : 'cpp'}`;
  const comando = exercicio.linguagem === 'python' ? `python3 ${arquivo}` : `g++ ${arquivo} -o programa && ./programa`;

  return (
    <article className="overflow-hidden rounded-[12px] border border-[#e2e6f0] bg-white">
      <div className="border-b border-[#eceff5] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          {/* h5 porque o título do grupo (a competência) ocupa o h4: no mesmo
              nível, quem navega por títulos perderia o agrupamento. */}
          <h5 className="text-[0.98rem] font-bold leading-tight text-[#101d70]">{exercicio.titulo}</h5>
          <span className="rounded bg-[#eceffa] px-1.5 py-0.5 font-mono text-[0.7rem] font-semibold text-[#3b4566]">
            {exercicio.linguagem === 'python' ? 'Python' : 'C++'}
          </span>
          {concluido && (
            <span className="rounded bg-[#e4f6ec] px-1.5 py-0.5 text-[0.7rem] font-semibold text-[#1d7a46]">{textos.feito}</span>
          )}
        </div>
        <p className="mt-1.5 whitespace-pre-line text-[0.88rem] leading-relaxed text-[#4a5578]">{exercicio.enunciado}</p>
      </div>

      {/*
        * Daqui para baixo é o console: barra com o nome do arquivo, editor com
        * numeração e a saída logo abaixo, como num terminal de verdade. Separar
        * em caixas claras espalhadas pela página tirava a pessoa do que ela
        * está fazendo — escrever e rodar código.
        */}
      <div className="bg-[#0b1020]">
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2">
          <span aria-hidden="true" className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </span>
          <span className="ml-1 font-mono text-[0.76rem] text-[#9aa7d4]">{arquivo}</span>
        </div>

        <label className="block">
          <span className="sr-only">{`${textos.codigoLabel} — ${exercicio.titulo}`}</span>
          <div className="flex">
            <pre
              ref={numerosRef}
              aria-hidden="true"
              className="select-none overflow-hidden py-3.5 pl-4 pr-3 text-right font-mono text-[0.82rem] leading-[1.6] text-[#4b5887]"
            >
              {numeros}
            </pre>
            <textarea
              ref={editorRef}
              /*
               * O nome acessível carrega o título do exercício porque a página
               * tem um editor por exercício: para quem navega por campos, sete
               * deles chamados "Seu código" são indistinguíveis.
               */
              aria-label={`${textos.codigoLabel} — ${exercicio.titulo}`}
              value={codigo}
              onChange={(evento) => escrever(evento.currentTarget.value)}
              onKeyDown={aoTeclar}
              onScroll={(evento) => {
                // A numeração acompanha a rolagem do editor; sem isto ela
                // descola do código assim que passa das linhas visíveis.
                if (numerosRef.current) numerosRef.current.scrollTop = evento.currentTarget.scrollTop;
              }}
              spellCheck={false}
              rows={Math.min(18, Math.max(6, linhas + 1))}
              className="w-full resize-y border-0 bg-transparent py-3.5 pr-4 font-mono text-[0.82rem] leading-[1.6] text-[#eaf0ff] caret-[#7aa2ff] focus:outline-none focus:ring-0"
            />
          </div>
        </label>

        <div className="flex flex-wrap items-center gap-2 border-t border-white/10 px-4 py-2.5">
          <button
            type="button"
            onClick={rodar}
            disabled={rodando}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-md bg-[#28c840]/90 px-3.5 text-[0.86rem] font-bold text-[#06240d] transition hover:bg-[#28c840] disabled:opacity-60 ${FOCUS_RING}`}
          >
            <span aria-hidden="true">▶</span>
            {rodando ? textos.rodando : textos.rodar}
          </button>
          <button
            type="button"
            onClick={() => {
              setCodigo(exercicio.codigoInicial);
              apagarRascunho(exercicio.id);
              setSaida(null);
              setErro('');
              setAcertou(null);
            }}
            className={`inline-flex min-h-9 items-center rounded-md border border-white/15 px-3 text-[0.86rem] font-semibold text-[#c5cdf0] transition hover:border-white/35 ${FOCUS_RING}`}
          >
            {textos.reiniciar}
          </button>
          {exercicio.dica && (
            <button
              type="button"
              onClick={() => setMostrarDica((aberta) => !aberta)}
              aria-expanded={mostrarDica}
              // min-h-9 com padding: alvo de toque de quem resolve no celular.
              className={`ml-auto inline-flex min-h-9 items-center rounded-md px-2 text-[0.86rem] font-semibold text-[#8fb0ff] hover:underline ${FOCUS_RING}`}
            >
              {textos.dica}
            </button>
          )}
        </div>

        {mostrarDica && exercicio.dica && (
          <p className="border-t border-white/10 bg-[#171f3d] px-4 py-2.5 text-[0.86rem] text-[#f5d9a8]">{exercicio.dica}</p>
        )}

        {/* A saída aparece depois da primeira execução: antes dela não há o que
            mostrar, e um painel vazio só ocupa a tela. */}
        {(saida !== null || erro) && (
          <div className="border-t border-white/10 px-4 py-3 font-mono text-[0.8rem] leading-[1.6]">
            <p className="text-[#6f7cab]">
              <span aria-hidden="true" className="text-[#28c840]">$ </span>
              {comando}
            </p>
            <pre className="mt-1 overflow-x-auto whitespace-pre-wrap text-[#d7e0ff]" aria-live="polite">
              {erro ? <span className="text-[#ff9f9f]">{erro}</span> : saida || textos.semSaida}
            </pre>
            {acertou !== null && !erro && (
              <p role="status" className={`mt-2 font-sans font-semibold ${acertou ? 'text-[#5bd87a]' : 'text-[#ff9f9f]'}`}>
                {acertou ? textos.acertou : textos.saidaDiferente}
              </p>
            )}
            {!acertou && saida !== null && !erro && (
              <div className="mt-2">
                <p className="text-[0.74rem] uppercase tracking-wide text-[#6f7cab]">{textos.esperadoLabel}</p>
                <pre className="mt-0.5 overflow-x-auto whitespace-pre-wrap text-[#9ad7b0]">{exercicio.saidaEsperada}</pre>
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
