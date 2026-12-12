import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { Locale } from '../../../i18n/config';
import type { DashboardTranslations } from '../../../i18n/translations';
import { executar, saidaConfere, type LinguagemExercicio } from '../../../lib/execucao';
import { FOCUS_RING, Reveal } from '../dashboardUi';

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

const TERMINAL = 'rounded-[10px] bg-[#0b1020] px-3.5 py-3 font-mono text-[0.82rem] leading-relaxed text-[#d7e0ff]';

export default function TrailExercise({ exercicio, textos, onConcluir, concluido = false }: TrailExerciseProps) {
  const [codigo, setCodigo] = useState(exercicio.codigoInicial);
  const [rodando, setRodando] = useState(false);
  const [saida, setSaida] = useState<string | null>(null);
  const [erro, setErro] = useState('');
  const [acertou, setAcertou] = useState<boolean | null>(null);
  const [mostrarDica, setMostrarDica] = useState(false);
  const editorRef = useRef<HTMLTextAreaElement | null>(null);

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
    setCodigo(novo);
    requestAnimationFrame(() => campo.setSelectionRange(selectionStart + 4, selectionStart + 4));
  };

  return (
    <Reveal as="article" className="rounded-[16px] border border-[#e2e6f0] bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        {/* h5 porque o título do grupo (a competência) ocupa o h4: no mesmo
            nível, quem navega por títulos perderia o agrupamento. */}
        <h5 className="text-[1.05rem] font-extrabold leading-tight text-[#101d70]">{exercicio.titulo}</h5>
        <span className="rounded-md bg-[#eceffa] px-2 py-0.5 text-[0.75rem] font-bold uppercase tracking-wide text-[#101d70]">
          {exercicio.linguagem === 'python' ? 'Python' : 'C++'}
        </span>
        {concluido && (
          <span className="rounded-md bg-[#e4f6ec] px-2 py-0.5 text-[0.75rem] font-semibold text-[#1d7a46]">
            {textos.feito}
          </span>
        )}
      </div>

      <p className="mt-2 whitespace-pre-line text-[0.92rem] leading-relaxed text-[#3b4566]">{exercicio.enunciado}</p>

      <label className="mt-4 block">
        <span className="text-[0.75rem] font-bold uppercase tracking-wide text-[#5a6a92]">{textos.codigoLabel}</span>
        <textarea
          ref={editorRef}
          /*
           * O nome acessível carrega o título do exercício porque a página tem
           * um editor por exercício: para quem navega por campos, sete deles
           * chamados "Seu código" são indistinguíveis. O texto visível vem
           * primeiro, senão o comando de voz deixa de encontrar o campo pelo
           * rótulo que está na tela.
           */
          aria-label={`${textos.codigoLabel} — ${exercicio.titulo}`}
          value={codigo}
          onChange={(evento) => setCodigo(evento.currentTarget.value)}
          onKeyDown={aoTeclar}
          spellCheck={false}
          rows={Math.min(18, Math.max(6, codigo.split('\n').length + 1))}
          className={`mt-1.5 w-full resize-y rounded-[10px] border border-[#202863]/15 bg-[#0b1020] p-3.5 font-mono text-[0.82rem] leading-relaxed text-[#eaf0ff] caret-[#7aa2ff] focus:border-[#2f6be6] focus:outline-none focus:ring-2 focus:ring-[#2f6be6]/30`}
        />
      </label>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={rodar}
          disabled={rodando}
          className={`inline-flex h-[42px] items-center gap-2 rounded-[10px] bg-[#1b2560] px-5 text-[0.95rem] font-bold text-white disabled:opacity-60 ${FOCUS_RING}`}
        >
          {rodando ? textos.rodando : textos.rodar}
        </button>
        <button
          type="button"
          onClick={() => {
            setCodigo(exercicio.codigoInicial);
            setSaida(null);
            setErro('');
            setAcertou(null);
          }}
          className={`inline-flex h-[42px] items-center rounded-[10px] border border-[#202863]/15 px-4 text-[0.9rem] font-semibold text-[#1b2560] ${FOCUS_RING}`}
        >
          {textos.reiniciar}
        </button>
        {exercicio.dica && (
          <button
            type="button"
            onClick={() => setMostrarDica((aberta) => !aberta)}
            aria-expanded={mostrarDica}
            // min-h-11: alvo de toque. Ao lado de botões de 42px, um alvo de
            // 22px é o que erra o dedo de quem resolve o exercício no celular.
            className={`inline-flex min-h-11 items-center rounded-sm px-1 text-[0.9rem] font-semibold text-[#2f6be6] hover:underline ${FOCUS_RING}`}
          >
            {textos.dica}
          </button>
        )}
      </div>

      {mostrarDica && exercicio.dica && (
        <p className="mt-3 rounded-[10px] border border-[#FEB13F]/50 bg-[#fff7e8] px-3.5 py-2.5 text-[0.9rem] text-[#8a5a12]">
          {exercicio.dica}
        </p>
      )}

      {/* O terminal aparece depois da primeira execução: antes dela não há o
          que mostrar, e uma caixa preta vazia só ocupa a tela. */}
      {(saida !== null || erro) && (
        <div className="mt-4">
          <p className="text-[0.75rem] font-bold uppercase tracking-wide text-[#5a6a92]">{textos.saidaLabel}</p>
          <pre className={`mt-1.5 overflow-x-auto whitespace-pre-wrap ${TERMINAL}`} aria-live="polite">
            {erro ? <span className="text-[#ff9f9f]">{erro}</span> : saida || textos.semSaida}
          </pre>
        </div>
      )}

      {acertou !== null && !erro && (
        <p
          role="status"
          className={`mt-3 rounded-[10px] px-3.5 py-2.5 text-[0.92rem] font-semibold ${
            acertou ? 'bg-[#e4f6ec] text-[#1d7a46]' : 'bg-[#fdeeed] text-[#a63b32]'
          }`}
        >
          {acertou ? textos.acertou : textos.saidaDiferente}
        </p>
      )}

      {!acertou && saida !== null && !erro && (
        <div className="mt-2">
          <p className="text-[0.75rem] font-bold uppercase tracking-wide text-[#5a6a92]">{textos.esperadoLabel}</p>
          <pre className={`mt-1.5 overflow-x-auto whitespace-pre-wrap ${TERMINAL}`}>{exercicio.saidaEsperada}</pre>
        </div>
      )}
    </Reveal>
  );
}
