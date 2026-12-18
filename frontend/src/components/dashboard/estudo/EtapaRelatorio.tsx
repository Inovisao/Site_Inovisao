import { useState, type FormEvent } from 'react';
import { FOCUS_RING } from '../dashboardUi';
import { desempenho, veredito, type Veredito } from './conferir';
import type { AreaDeEstudo, Etapa, EstudoDaArea, RelatorioDaArea } from './tipos';
import { BarraDeProgresso, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CARTAO, Check, ROTULO, Texto, Xis } from './ui';

const VEREDITOS: Record<Veredito, { titulo: string; texto: string; cor: string; fundo: string }> = {
  apto: {
    titulo: 'Apto',
    texto: 'Você domina o essencial desta área. Revise só os assuntos marcados abaixo, se houver, e siga para a próxima.',
    cor: '#14653f',
    fundo: '#e7f6ee',
  },
  revisar: {
    titulo: 'Revisar',
    texto: 'A base está lá, mas há lacunas. Releia o contexto dos assuntos com menos acertos e refaça as questões antes de seguir.',
    cor: '#8a5a00',
    fundo: '#fff4d6',
  },
  refazer: {
    titulo: 'Refazer',
    texto: 'Ainda não deu. Volte ao contexto e à documentação oficial, com calma, e refaça as questões e as tarefas.',
    cor: '#9b2c1d',
    fundo: '#fdecea',
  },
};

const NOTAS = ['Não aprendi', 'Aprendi pouco', 'Aprendi o básico', 'Aprendi bem', 'Domino'];
const MINIMO = 40;

/*
 * Etapa 4: o fechamento. O portal calcula o desempenho (60% questões, 40%
 * tarefas) e aponta por assunto onde revisar; a pessoa escreve a síntese do
 * que aprendeu, do que ficou em dúvida e de onde vai usar. A entrega fica no
 * cadastro e pode ser lida pela coordenação.
 */
export default function EtapaRelatorio({
  area,
  estudo,
  onEntregar,
  onIr,
  podeGravar,
}: {
  area: AreaDeEstudo;
  estudo: EstudoDaArea | undefined;
  onEntregar: (relatorio: RelatorioDaArea) => void;
  onIr: (etapa: Etapa) => void;
  podeGravar: boolean;
}) {
  const d = desempenho(area, estudo);
  // Veredito só com o bloco de questões completo: antes disso a nota é parcial.
  const completo = d.respondidas === d.questoes;
  const v = completo
    ? VEREDITOS[veredito(d.nota)]
    : { titulo: 'Parcial', texto: 'Responda todas as questões para receber o veredito. Até lá, a nota mostra só o que já foi feito.', cor: '#3b4566', fundo: '#eef1f9' };
  const entregue = estudo?.relatorio;
  const [editando, setEditando] = useState(!entregue);
  const [aprendi, setAprendi] = useState(entregue?.aprendi ?? '');
  const [duvidas, setDuvidas] = useState(entregue?.duvidas ?? '');
  const [aplicacao, setAplicacao] = useState(entregue?.aplicacao ?? '');
  const [auto, setAuto] = useState(entregue?.autoavaliacao ?? 0);
  const [tentou, setTentou] = useState(false);

  const respostas = estudo?.respostas ?? {};
  const erradas = area.questoes.filter((q) => respostas[q.id] && respostas[q.id] !== q.correta);
  const feitas = new Set(estudo?.tarefas ?? []);
  const pendentes = area.tarefas.filter((t) => !feitas.has(t.id));
  const faltamQuestoes = d.questoes - d.respondidas;
  const valido = aprendi.trim().length >= MINIMO && auto > 0 && faltamQuestoes === 0;

  const entregar = (evento: FormEvent) => {
    evento.preventDefault();
    setTentou(true);
    if (!valido) return;
    onEntregar({
      acertos: d.acertos,
      questoes: d.questoes,
      tarefas: d.tarefas,
      totalTarefas: d.totalTarefas,
      nota: d.nota,
      aprendi: aprendi.trim(),
      duvidas: duvidas.trim(),
      aplicacao: aplicacao.trim(),
      autoavaliacao: auto,
      entregueEm: new Date().toISOString(),
    });
    setEditando(false);
  };

  return (
    <div className="space-y-6">
      <section className={`${CARTAO} px-6 py-7 sm:px-8`} aria-labelledby={`relatorio-${area.id}`}>
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className={ROTULO}>Relatório da área</p>
            <h3 id={`relatorio-${area.id}`} className="mt-1 text-[1.35rem] font-extrabold text-[#101d70]">
              {area.titulo}
            </h3>
            <p className="mt-2 max-w-[38rem] text-[0.95rem] leading-[1.6] text-[#3b4566]">
              Nota calculada com 60% das questões e 40% das tarefas práticas. {faltamQuestoes > 0 && `Ainda faltam ${faltamQuestoes} questões: a nota abaixo considera as não respondidas como erradas.`}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-[2.6rem] font-extrabold leading-none tabular-nums text-[#101d70]">{d.nota}</p>
              <p className="text-[0.82rem] font-semibold text-[#5a6485]">de 100</p>
            </div>
            <span className="rounded-[12px] px-4 py-2 text-[1rem] font-extrabold" style={{ color: v.cor, backgroundColor: v.fundo }}>
              {v.titulo}
            </span>
          </div>
        </div>
        <p className="mt-4 rounded-[12px] px-4 py-3 text-[0.95rem] leading-[1.6]" style={{ color: v.cor, backgroundColor: v.fundo }}>
          {v.texto}
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-[14px] border border-[#e4e8f1] px-4 py-4">
            <p className="text-[0.9rem] font-semibold text-[#3b4566]">Questões</p>
            <p className="mt-1 text-[1.4rem] font-extrabold tabular-nums text-[#101d70]">
              {d.acertos}/{d.questoes} <span className="text-[0.9rem] font-semibold text-[#5a6485]">acertos</span>
            </p>
            <div className="mt-2">
              <BarraDeProgresso valor={(100 * d.acertos) / d.questoes} cor="#13206f" rotulo="Acertos nas questões" />
            </div>
          </div>
          <div className="rounded-[14px] border border-[#e4e8f1] px-4 py-4">
            <p className="text-[0.9rem] font-semibold text-[#3b4566]">Tarefas no terminal</p>
            <p className="mt-1 text-[1.4rem] font-extrabold tabular-nums text-[#101d70]">
              {d.tarefas}/{d.totalTarefas} <span className="text-[0.9rem] font-semibold text-[#5a6485]">concluídas</span>
            </p>
            <div className="mt-2">
              <BarraDeProgresso valor={(100 * d.tarefas) / d.totalTarefas} cor="#1f8a5b" rotulo="Tarefas concluídas" />
            </div>
          </div>
        </div>

        <h4 className={`${ROTULO} mt-7`}>Desempenho por assunto</h4>
        <table className="mt-3 w-full text-left text-[0.92rem]">
          <thead className="sr-only">
            <tr>
              <th>Assunto</th>
              <th>Acertos</th>
              <th>Situação</th>
            </tr>
          </thead>
          <tbody>
            {d.porAssunto.map((linha) => {
              const pct = Math.round((100 * linha.acertos) / linha.total);
              return (
                <tr key={linha.assunto} className="border-t border-[#eef1f7]">
                  <td className="py-2.5 pr-3 font-semibold text-[#1b2559]">{linha.assunto}</td>
                  <td className="w-[40%] py-2.5 pr-3">
                    <div className="flex items-center gap-3">
                      <BarraDeProgresso valor={pct} cor={pct >= 70 ? '#1f8a5b' : pct >= 50 ? '#d49a00' : '#c2412d'} rotulo={`Acertos em ${linha.assunto}`} />
                      <span className="shrink-0 tabular-nums text-[#3b4566]">
                        {linha.acertos}/{linha.total}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 text-right text-[0.85rem] font-semibold" style={{ color: pct >= 70 ? '#14653f' : pct >= 50 ? '#8a5a00' : '#9b2c1d' }}>
                    {pct >= 70 ? 'Domina' : pct >= 50 ? 'Revisar' : 'Estudar de novo'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="mt-6 flex flex-wrap gap-3 print:hidden">
          {faltamQuestoes > 0 && (
            <button type="button" onClick={() => onIr('questoes')} className={BOTAO_SECUNDARIO}>
              Responder as {faltamQuestoes} questões que faltam
            </button>
          )}
          {pendentes.length > 0 && (
            <button type="button" onClick={() => onIr('terminal')} className={BOTAO_SECUNDARIO}>
              Fazer as {pendentes.length} tarefas pendentes
            </button>
          )}
          <button type="button" onClick={() => onIr('contexto')} className={BOTAO_SECUNDARIO}>
            Reler o contexto
          </button>
        </div>
      </section>

      {erradas.length > 0 && (
        <section className={`${CARTAO} px-6 py-6 sm:px-8`} aria-labelledby={`erradas-${area.id}`}>
          <h3 id={`erradas-${area.id}`} className="text-[1.1rem] font-extrabold text-[#101d70]">
            Questões para revisar ({erradas.length})
          </h3>
          <ul className="mt-3 space-y-3">
            {erradas.map((q) => (
              <li key={q.id} className="rounded-[14px] border border-[#eef0f6] bg-[#fbfcfe] px-4 py-3">
                <details>
                  <summary className={`${FOCUS_RING} cursor-pointer text-[0.95rem] leading-[1.55] text-[#1b2559]`}>
                    <span className="mr-2 inline-flex items-center gap-1 rounded-full bg-[#fdecea] px-2 py-0.5 text-[0.75rem] font-bold text-[#9b2c1d]">
                      <Xis className="h-3 w-3" /> {q.assunto}
                    </span>
                    <Texto>{q.enunciado}</Texto>
                  </summary>
                  <p className="mt-3 text-[0.9rem] text-[#9b2c1d]">
                    Sua resposta: <strong>{respostas[q.id]?.toUpperCase()}</strong> — <Texto>{q.alternativas[respostas[q.id]!]}</Texto>
                  </p>
                  <p className="mt-1 text-[0.9rem] text-[#14653f]">
                    Gabarito: <strong>{q.correta.toUpperCase()}</strong> — <Texto>{q.alternativas[q.correta]}</Texto>
                  </p>
                  <p className="mt-2 text-[0.9rem] leading-[1.65] text-[#2c3557]">
                    <Texto>{q.comentario}</Texto>
                  </p>
                </details>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={`${CARTAO} px-6 py-6 sm:px-8`} aria-labelledby={`sintese-${area.id}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 id={`sintese-${area.id}`} className="text-[1.1rem] font-extrabold text-[#101d70]">
            Sua síntese
          </h3>
          {entregue && !editando && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e7f6ee] px-3 py-1 text-[0.8rem] font-bold text-[#14653f]">
              <Check className="h-3.5 w-3.5" /> Entregue em {new Date(entregue.entregueEm).toLocaleDateString('pt-BR')} · nota {entregue.nota}
            </span>
          )}
        </div>

        {entregue && !editando ? (
          <div className="mt-4 space-y-4">
            {[
              { rotulo: 'O que aprendi', texto: entregue.aprendi },
              { rotulo: 'O que ficou em dúvida', texto: entregue.duvidas },
              { rotulo: 'Onde vou aplicar', texto: entregue.aplicacao },
            ]
              .filter((bloco) => bloco.texto)
              .map((bloco) => (
                <div key={bloco.rotulo}>
                  <p className={ROTULO}>{bloco.rotulo}</p>
                  <p className="mt-1 whitespace-pre-wrap text-[0.95rem] leading-[1.65] text-[#2c3557]">{bloco.texto}</p>
                </div>
              ))}
            <p className="text-[0.92rem] text-[#3b4566]">
              Autoavaliação: <strong className="text-[#101d70]">{NOTAS[entregue.autoavaliacao - 1]}</strong> ({entregue.autoavaliacao}/5)
            </p>
            <div className="flex flex-wrap gap-3 print:hidden">
              <button type="button" onClick={() => setEditando(true)} className={BOTAO_SECUNDARIO}>
                Atualizar o relatório
              </button>
              <button type="button" onClick={() => window.print()} className={BOTAO_SECUNDARIO}>
                Imprimir ou salvar em PDF
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={entregar} noValidate className="mt-4 space-y-5">
            <p className="text-[0.92rem] leading-[1.6] text-[#3b4566]">
              Escreva com suas palavras, sem copiar o contexto: explicar o que aprendeu é a melhor prova de que aprendeu. A coordenação pode ler este relatório.
            </p>
            <Campo id={`aprendi-${area.id}`} rotulo="O que você aprendeu nesta área?" obrigatorio valor={aprendi} onChange={setAprendi} ajuda={`Pelo menos ${MINIMO} caracteres (${aprendi.trim().length} até agora).`} erro={tentou && aprendi.trim().length < MINIMO ? `Escreva pelo menos ${MINIMO} caracteres.` : ''} />
            <Campo id={`duvidas-${area.id}`} rotulo="O que ficou em dúvida?" valor={duvidas} onChange={setDuvidas} ajuda="Opcional. Ajuda a coordenação a saber o que reforçar." />
            <Campo id={`aplicacao-${area.id}`} rotulo="Onde você vai usar isso no laboratório?" valor={aplicacao} onChange={setAplicacao} ajuda="Opcional. Um projeto, uma tarefa, um experimento." />
            <fieldset>
              <legend className="text-[0.95rem] font-semibold text-[#1b2559]">
                Autoavaliação <span className="text-[#9b2c1d]">*</span>
              </legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {NOTAS.map((nome, i) => (
                  <label
                    key={nome}
                    className={`relative cursor-pointer rounded-[10px] border px-3 py-2 text-[0.88rem] font-semibold transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#13206f] ${
                      auto === i + 1 ? 'border-[#13206f] bg-[#13206f] text-white' : 'border-[#dfe4ef] bg-white text-[#2c3557] hover:border-[#aab4cf]'
                    }`}
                  >
                    <input type="radio" name={`auto-${area.id}`} value={i + 1} checked={auto === i + 1} onChange={() => setAuto(i + 1)} className="absolute inset-0 m-0 h-full w-full cursor-pointer appearance-none opacity-0" />
                    {i + 1} · {nome}
                  </label>
                ))}
              </div>
              {tentou && auto === 0 && <p className="mt-1.5 text-[0.85rem] font-semibold text-[#9b2c1d]">Escolha uma opção.</p>}
            </fieldset>
            {tentou && faltamQuestoes > 0 && (
              <p role="alert" className="rounded-[12px] border border-[#f1b5ab] bg-[#fff5f3] px-4 py-3 text-[0.9rem] font-semibold text-[#9b2c1d]">
                Responda as {faltamQuestoes} questões que faltam antes de entregar.
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" className={BOTAO_PRIMARIO}>
                {entregue ? 'Atualizar relatório' : 'Entregar relatório'}
              </button>
              {entregue && (
                <button type="button" onClick={() => setEditando(false)} className={BOTAO_SECUNDARIO}>
                  Cancelar
                </button>
              )}
              {!podeGravar && <span className="text-[0.84rem] text-[#5a6485]">Sem cadastro, o relatório fica só nesta tela.</span>}
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

function Campo({
  id,
  rotulo,
  valor,
  onChange,
  ajuda,
  erro,
  obrigatorio,
}: {
  id: string;
  rotulo: string;
  valor: string;
  onChange: (valor: string) => void;
  ajuda: string;
  erro?: string;
  obrigatorio?: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className="text-[0.95rem] font-semibold text-[#1b2559]">
        {rotulo} {obrigatorio && <span className="text-[#9b2c1d]">*</span>}
      </label>
      <textarea
        id={id}
        value={valor}
        onChange={(e) => onChange(e.target.value.slice(0, 2000))}
        rows={4}
        aria-invalid={Boolean(erro)}
        aria-describedby={`${id}-ajuda`}
        className={`mt-1.5 w-full rounded-[12px] border bg-white px-4 py-3 text-[0.95rem] leading-[1.6] text-[#1b2559] outline-none transition focus:border-[#13206f] focus:ring-2 focus:ring-[#13206f]/20 ${erro ? 'border-[#c2412d]' : 'border-[#d8deec]'}`}
      />
      <p id={`${id}-ajuda`} className={`mt-1 text-[0.82rem] ${erro ? 'font-semibold text-[#9b2c1d]' : 'text-[#5a6485]'}`}>
        {erro || ajuda}
      </p>
    </div>
  );
}
