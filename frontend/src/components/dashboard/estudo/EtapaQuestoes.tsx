import { useEffect, useRef, useState } from 'react';
import { FOCUS_RING } from '../dashboardUi';
import type { AreaDeEstudo, Letra } from './tipos';
import { BlocoDeCodigo, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CARTAO, Check, Navegador, ROTULO, Texto, Xis, type SituacaoDoItem } from './ui';

const LETRAS: Letra[] = ['a', 'b', 'c', 'd', 'e'];
const NIVEL = { basico: 'Básico', intermediario: 'Intermediário', avancado: 'Avançado' } as const;

/*
 * Etapa 2: questões de múltipla escolha, uma por página, como numa prova.
 *
 * A resposta confirmada fica travada — o gabarito comentado aparece na hora, e
 * trocar depois de ver o gabarito transformaria a nota em nada. Quem quiser
 * tentar de novo refaz o bloco inteiro, no fim.
 */
export default function EtapaQuestoes({
  area,
  respostas,
  onResponder,
  onRefazer,
  onAvancar,
}: {
  area: AreaDeEstudo;
  respostas: Partial<Record<string, Letra>>;
  onResponder: (questaoId: string, letra: Letra) => void;
  onRefazer: () => void;
  onAvancar: () => void;
}) {
  const { questoes } = area;
  const primeiraEmAberto = questoes.findIndex((q) => !respostas[q.id]);
  const [indice, setIndice] = useState(primeiraEmAberto === -1 ? 0 : primeiraEmAberto);
  // A escolha pertence a uma questão: trocar de página não precisa apagá-la depois.
  const [marcada, setMarcada] = useState<{ questao: string; letra: Letra } | null>(null);
  const [vendoResumo, setVendoResumo] = useState(primeiraEmAberto === -1);
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const primeiraVez = useRef(true);

  // Página nova: o foco vai ao enunciado, para quem usa teclado ou leitor de tela.
  useEffect(() => {
    if (primeiraVez.current) {
      primeiraVez.current = false;
      return;
    }
    tituloRef.current?.focus({ preventScroll: false });
  }, [indice, vendoResumo]);

  const situacoes: SituacaoDoItem[] = questoes.map((q) => (!respostas[q.id] ? 'pendente' : respostas[q.id] === q.correta ? 'certo' : 'errado'));
  const respondidas = situacoes.filter((s) => s !== 'pendente').length;
  const acertos = situacoes.filter((s) => s === 'certo').length;

  if (vendoResumo) {
    const pct = Math.round((100 * acertos) / questoes.length);
    return (
      <section className={`${CARTAO} px-6 py-7 sm:px-8`} aria-labelledby="questoes-resumo">
        <h3 id="questoes-resumo" ref={tituloRef} tabIndex={-1} className="text-[1.25rem] font-extrabold text-[#101d70] outline-none">
          {respondidas === questoes.length ? 'Bloco de questões concluído' : 'Seu cartão-resposta'}
        </h3>
        <p className="mt-2 text-[1rem] text-[#3b4566]">
          {respondidas === questoes.length ? (
            <>
              Você acertou <strong className="text-[#101d70]">{acertos} de {questoes.length}</strong> ({pct}%).{' '}
              {pct >= 70 ? 'Bom resultado: siga para a prática no terminal.' : 'Releia os comentários das que errou antes de seguir; o relatório vai apontar os assuntos.'}
            </>
          ) : (
            <>
              Faltam {questoes.length - respondidas} questões. Clique num número para ir até ela.
            </>
          )}
        </p>
        <div className="mt-5">
          <Navegador
            rotulo="Questões"
            itens={situacoes}
            atual={-1}
            onIr={(i) => {
              setIndice(i);
              setVendoResumo(false);
            }}
          />
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          {respondidas === questoes.length ? (
            <button type="button" onClick={onAvancar} className={BOTAO_PRIMARIO}>
              Ir para o terminal
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setIndice(primeiraEmAberto === -1 ? 0 : primeiraEmAberto);
                setVendoResumo(false);
              }}
              className={BOTAO_PRIMARIO}
            >
              Continuar respondendo
            </button>
          )}
          {respondidas > 0 && (
            <button
              type="button"
              onClick={() => {
                if (!window.confirm('Apagar as respostas desta área e refazer as questões do zero?')) return;
                onRefazer();
                setIndice(0);
                setVendoResumo(false);
              }}
              className={BOTAO_SECUNDARIO}
            >
              Refazer as questões
            </button>
          )}
        </div>
      </section>
    );
  }

  const questao = questoes[indice];
  const respondida = respostas[questao.id];
  const escolha = marcada?.questao === questao.id ? marcada.letra : null;
  const setEscolha = (letra: Letra) => setMarcada({ questao: questao.id, letra });
  const ultima = indice === questoes.length - 1;

  return (
    <section className={`${CARTAO} px-5 py-6 sm:px-8`} aria-labelledby={`q-${questao.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Navegador rotulo="Questões" itens={situacoes} atual={indice} onIr={setIndice} />
        <p className="text-[0.88rem] font-semibold tabular-nums text-[#4a5578]">
          {respondidas}/{questoes.length} respondidas · {acertos} acertos
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-[#13206f] px-3 py-1 text-[0.78rem] font-bold text-white">
          Questão {indice + 1} de {questoes.length}
        </span>
        <span className="rounded-full bg-[#eef1f9] px-3 py-1 text-[0.78rem] font-semibold text-[#2c3557]">{questao.assunto}</span>
        <span className="rounded-full border border-[#dde2ee] px-3 py-1 text-[0.78rem] font-semibold text-[#4a5578]">{NIVEL[questao.nivel]}</span>
      </div>

      <h3 id={`q-${questao.id}`} ref={tituloRef} tabIndex={-1} className="mt-4 text-[1.08rem] font-semibold leading-[1.65] text-[#101d70] outline-none">
        <Texto>{questao.enunciado}</Texto>
      </h3>
      {questao.codigo && <BlocoDeCodigo>{questao.codigo}</BlocoDeCodigo>}

      <fieldset className="mt-5" disabled={Boolean(respondida)}>
        <legend className="sr-only">Alternativas</legend>
        <ul className="space-y-2.5">
          {LETRAS.map((letra) => {
            const selecionada = respondida ? respondida === letra : escolha === letra;
            const correta = Boolean(respondida) && letra === questao.correta;
            const errada = Boolean(respondida) && respondida === letra && letra !== questao.correta;
            const estilo = correta
              ? 'border-[#1f8a5b] bg-[#e7f6ee]'
              : errada
                ? 'border-[#c2412d] bg-[#fdecea]'
                : selecionada
                  ? 'border-[#13206f] bg-[#eef1fb]'
                  : 'border-[#dfe4ef] bg-white hover:border-[#aab4cf]';
            return (
              <li key={letra}>
                <label
                  className={`relative flex cursor-pointer gap-3 rounded-[12px] border px-4 py-3 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#13206f] ${estilo} ${respondida ? 'cursor-default' : ''}`}
                >
                  <input
                    type="radio"
                    name={`questao-${questao.id}`}
                    value={letra}
                    checked={selecionada}
                    onChange={() => setEscolha(letra)}
                    // Transparente e do tamanho do cartão: o clique em qualquer ponto cai no rádio.
                    className="absolute inset-0 m-0 h-full w-full cursor-pointer appearance-none opacity-0 disabled:cursor-default"
                  />
                  <span
                    aria-hidden="true"
                    className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border text-[0.82rem] font-bold uppercase ${
                      correta ? 'border-[#1f8a5b] bg-[#1f8a5b] text-white' : errada ? 'border-[#c2412d] bg-[#c2412d] text-white' : selecionada ? 'border-[#13206f] bg-[#13206f] text-white' : 'border-[#c9d0e2] text-[#3b4566]'
                    }`}
                  >
                    {correta ? <Check /> : errada ? <Xis /> : letra}
                  </span>
                  <span className="min-w-0 pt-0.5 text-[0.97rem] leading-[1.55] text-[#1b2559]">
                    <span className="sr-only">Alternativa {letra.toUpperCase()}: </span>
                    <Texto>{questao.alternativas[letra]}</Texto>
                    {correta && <span className="sr-only"> (gabarito)</span>}
                    {errada && <span className="sr-only"> (sua resposta, incorreta)</span>}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>

      {respondida && (
        <div
          role="status"
          className={`mt-5 rounded-[14px] border px-5 py-4 ${respondida === questao.correta ? 'border-[#9fd8bc] bg-[#f1fbf5]' : 'border-[#f1b5ab] bg-[#fff5f3]'}`}
        >
          <p className={`flex items-center gap-2 text-[0.98rem] font-extrabold ${respondida === questao.correta ? 'text-[#14653f]' : 'text-[#9b2c1d]'}`}>
            {respondida === questao.correta ? <Check /> : <Xis />}
            {respondida === questao.correta ? 'Resposta correta' : `Resposta incorreta — gabarito: ${questao.correta.toUpperCase()}`}
          </p>
          <p className={`${ROTULO} mt-3`}>Comentário</p>
          <p className="mt-1 text-[0.95rem] leading-[1.7] text-[#2c3557]">
            <Texto>{questao.comentario}</Texto>
          </p>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => setIndice((i) => Math.max(0, i - 1))} disabled={indice === 0} className={BOTAO_SECUNDARIO}>
          ← Anterior
        </button>
        <div className="flex flex-wrap gap-3">
          {!respondida && (
            <button type="button" disabled={!escolha} onClick={() => escolha && onResponder(questao.id, escolha)} className={BOTAO_PRIMARIO}>
              Confirmar resposta
            </button>
          )}
          {respondida && (
            <button
              type="button"
              onClick={() => (ultima ? setVendoResumo(true) : setIndice(indice + 1))}
              className={BOTAO_PRIMARIO}
            >
              {ultima ? 'Ver resultado' : 'Próxima questão →'}
            </button>
          )}
          {!respondida && !ultima && (
            <button type="button" onClick={() => setIndice(indice + 1)} className={`${FOCUS_RING} min-h-11 px-2 text-[0.9rem] font-semibold text-[#4a5578] underline underline-offset-4`}>
              Pular
            </button>
          )}
          {!respondida && ultima && respondidas > 0 && (
            <button type="button" onClick={() => setVendoResumo(true)} className={`${FOCUS_RING} min-h-11 px-2 text-[0.9rem] font-semibold text-[#4a5578] underline underline-offset-4`}>
              Ver cartão-resposta
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
