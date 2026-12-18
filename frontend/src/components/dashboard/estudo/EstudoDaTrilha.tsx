import { useEffect, useRef, useState } from 'react';
import { FOCUS_RING } from '../dashboardUi';
import { AREAS } from './areas';
import { desempenho, veredito } from './conferir';
import EtapaContexto, { type MaterialDaCoordenacao } from './EtapaContexto';
import EtapaQuestoes from './EtapaQuestoes';
import EtapaRelatorio from './EtapaRelatorio';
import EtapaTerminal from './EtapaTerminal';
import { ETAPAS, type AreaDeEstudo, type Etapa, type EstudoDaArea, type EstudoDaTrilha } from './tipos';
import { BarraDeProgresso, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CARTAO, Check, IconeDaArea } from './ui';

/*
 * Estudo da trilha: a visão geral (o método, o resumo rápido e um cartão por
 * área) e a tela de cada área, com as quatro etapas.
 *
 * O conteúdo é só em português, como o material do laboratório.
 */

const NOMES_DAS_ETAPAS: Record<Etapa, { titulo: string; descricao: string }> = {
  contexto: { titulo: 'Contexto', descricao: 'Texto-base, o que mais cai e a documentação oficial.' },
  questoes: { titulo: 'Questões', descricao: 'Múltipla escolha, uma por página, com gabarito comentado.' },
  terminal: { titulo: 'Terminal', descricao: 'Prática de verdade, conferida pelo portal.' },
  relatorio: { titulo: 'Relatório', descricao: 'Sua nota, onde revisar e a sua síntese.' },
};

type Situacao = 'nova' | 'andamento' | 'concluida';

export function situacaoDaArea(area: AreaDeEstudo, estudo: EstudoDaArea | undefined) {
  const d = desempenho(area, estudo);
  const feito = d.respondidas + d.tarefas;
  const total = d.questoes + d.totalTarefas;
  // Só abrir a área não é estar em andamento: conta quem já respondeu ou praticou.
  const situacao: Situacao = estudo?.relatorio ? 'concluida' : feito > 0 ? 'andamento' : 'nova';
  return { ...d, progresso: (100 * feito) / total, situacao };
}

/* ---------------------------------------------------------------- visão geral */

export function VisaoGeralDoEstudo({ estudo, onAbrir }: { estudo: EstudoDaTrilha; onAbrir: (areaId: string) => void }) {
  const linhas = AREAS.map((area) => ({ area, ...situacaoDaArea(area, estudo[area.id]) }));
  const concluidas = linhas.filter((l) => l.situacao === 'concluida');
  const respondidas = linhas.reduce((n, l) => n + l.respondidas, 0);
  const acertos = linhas.reduce((n, l) => n + l.acertos, 0);
  const totalQuestoes = linhas.reduce((n, l) => n + l.questoes, 0);
  const tarefas = linhas.reduce((n, l) => n + l.tarefas, 0);
  const totalTarefas = linhas.reduce((n, l) => n + l.totalTarefas, 0);
  const media = concluidas.length ? Math.round(concluidas.reduce((n, l) => n + (estudo[l.area.id]?.relatorio?.nota ?? 0), 0) / concluidas.length) : null;
  const proxima = linhas.find((l) => l.situacao === 'andamento') ?? linhas.find((l) => l.situacao === 'nova');
  const horas = Math.round(AREAS.reduce((n, a) => n + a.minutos, 0) / 60);

  const resumo = [
    { rotulo: 'Áreas concluídas', valor: `${concluidas.length}/${AREAS.length}`, extra: `${horas} h de estudo no total` },
    { rotulo: 'Questões respondidas', valor: `${respondidas}/${totalQuestoes}`, extra: respondidas ? `${Math.round((100 * acertos) / respondidas)}% de acerto` : 'Nenhuma ainda' },
    { rotulo: 'Tarefas práticas', valor: `${tarefas}/${totalTarefas}`, extra: 'Terminal, Python e LaTeX' },
    { rotulo: 'Nota média', valor: media === null ? '—' : String(media), extra: media === null ? 'Entregue um relatório' : `em ${concluidas.length} relatório${concluidas.length === 1 ? '' : 's'}` },
  ];

  return (
    <section id="trail-study" className="mt-7 scroll-mt-28 space-y-6" aria-labelledby="trail-study-heading">
      {/* Contexto geral: o que é a trilha de estudo e como cada área funciona. */}
      <div className={`${CARTAO} overflow-hidden`}>
        <div className="grid gap-6 px-6 py-7 sm:px-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center">
          <div>
            <p className="flex items-center gap-3 text-[0.95rem] font-semibold text-[#1b2559]">
              <span aria-hidden="true" className="h-5 w-1 rounded-full bg-[#f5c21b]" />
              Plataforma de estudos
            </p>
            <h3 id="trail-study-heading" className="mt-2 text-[clamp(1.35rem,1.8vw,1.75rem)] font-extrabold leading-tight text-[#101d70]">
              Estude cada área como se fosse para uma prova
            </h3>
            <p className="mt-3 text-[0.98rem] leading-[1.7] text-[#3b4566]">
              Seis áreas cobrem o que todo integrante usa no laboratório: do terminal do servidor ao artigo em LaTeX. Em cada uma você lê o contexto, responde
              questões com gabarito comentado, pratica num terminal que confere o resultado e fecha com um relatório que mostra se aprendeu de verdade.
            </p>
            {proxima && (
              <div className="mt-5 flex flex-wrap gap-3">
                <button type="button" onClick={() => onAbrir(proxima.area.id)} className={BOTAO_PRIMARIO}>
                  {proxima.situacao === 'andamento' ? `Continuar: ${proxima.area.titulo}` : `Começar por ${proxima.area.titulo}`}
                </button>
              </div>
            )}
          </div>
          <ol className="grid gap-2.5 sm:grid-cols-2">
            {ETAPAS.map((etapa, i) => (
              <li key={etapa} className="rounded-[14px] border border-[#e4e8f1] bg-[#f8f9fd] px-4 py-3.5">
                <p className="flex items-center gap-2.5 text-[0.98rem] font-extrabold text-[#101d70]">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-[#13206f] text-[0.82rem] text-white">{i + 1}</span>
                  {NOMES_DAS_ETAPAS[etapa].titulo}
                </p>
                <p className="mt-1.5 text-[0.86rem] leading-snug text-[#4a5578]">{NOMES_DAS_ETAPAS[etapa].descricao}</p>
              </li>
            ))}
          </ol>
        </div>
        {/* Resumo rápido */}
        <dl className="grid grid-cols-2 border-t border-[#e8ebf3] bg-[#fbfcff] lg:grid-cols-4">
          {resumo.map((item, i) => (
            <div key={item.rotulo} className={`px-6 py-4 sm:px-8 ${i % 2 ? 'border-l border-[#e8ebf3]' : ''} ${i >= 2 ? 'border-t border-[#e8ebf3] lg:border-t-0' : ''} ${i === 2 ? 'lg:border-l' : ''}`}>
              <dt className="text-[0.82rem] font-semibold text-[#5a6485]">{item.rotulo}</dt>
              <dd className="mt-0.5 text-[1.5rem] font-extrabold tabular-nums text-[#101d70]">{item.valor}</dd>
              <dd className="text-[0.8rem] text-[#5a6485]">{item.extra}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Um cartão por área. */}
      <div>
        <h3 className="px-1 text-[1.2rem] font-extrabold text-[#101d70] sm:px-3">Áreas de estudo</h3>
        <ul className="mt-3 grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          {linhas.map(({ area, situacao, progresso, questoes, totalTarefas }, i) => {
            const relatorio = estudo[area.id]?.relatorio;
            const v = relatorio ? veredito(relatorio.nota) : null;
            return (
              <li
                key={area.id}
                className={`${CARTAO} group relative flex h-full flex-col px-5 py-5 transition duration-200 hover:-translate-y-0.5 hover:border-[#c3cbe0] hover:shadow-[0_18px_40px_-26px_rgba(16,29,112,0.45)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#13206f] has-[:focus-visible]:ring-offset-2`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[13px] text-white" style={{ backgroundColor: area.cor }}>
                    <IconeDaArea icone={area.icone} />
                  </span>
                  <span
                    id={`situacao-${area.id}`}
                    className={`rounded-full px-2.5 py-1 text-[0.75rem] font-bold ${
                      situacao === 'concluida' ? 'bg-[#e7f6ee] text-[#14653f]' : situacao === 'andamento' ? 'bg-[#fff4d6] text-[#8a5a00]' : 'bg-[#eef1f9] text-[#3b4566]'
                    }`}
                  >
                    {situacao === 'concluida' ? `Concluída · nota ${relatorio?.nota}` : situacao === 'andamento' ? `Em andamento · ${Math.round(progresso)}%` : `Área ${i + 1}`}
                  </span>
                </div>
                <h4 className="mt-4 text-[1.1rem] font-extrabold leading-tight text-[#101d70]">
                  {/* O título é o botão; o ::after estica o clique para o cartão inteiro. */}
                  <button
                    type="button"
                    onClick={() => onAbrir(area.id)}
                    aria-describedby={`situacao-${area.id}`}
                    className="text-left outline-none after:absolute after:inset-0 after:rounded-[18px] after:content-['']"
                  >
                    {area.titulo}
                  </button>
                </h4>
                <p className="mt-1.5 flex-1 text-[0.9rem] leading-[1.55] text-[#4a5578]">{area.resumo}</p>
                <p className="mt-3 text-[0.8rem] font-semibold text-[#5a6485]">
                  {questoes} questões · {totalTarefas} tarefas · ~{area.minutos} min
                </p>
                <div className="mt-3 flex items-center gap-3">
                  <BarraDeProgresso valor={progresso} cor={area.cor} rotulo={`Progresso em ${area.titulo}`} />
                  <span className="shrink-0 text-[0.8rem] font-bold tabular-nums text-[#3b4566]">{Math.round(progresso)}%</span>
                </div>
                <span aria-hidden="true" className="mt-4 inline-flex items-center gap-1.5 text-[0.9rem] font-bold text-[#13206f]">
                  {situacao === 'concluida' ? (v === 'apto' ? 'Revisar a área' : 'Melhorar a nota') : situacao === 'andamento' ? 'Continuar' : 'Começar'}
                  <span className="transition group-hover:translate-x-0.5">→</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- tela da área */

export function TelaDaArea({
  area,
  estudo,
  salvar,
  podeGravar,
  materiais,
  onVoltar,
}: {
  area: AreaDeEstudo;
  estudo: EstudoDaArea | undefined;
  salvar: (mudar: (atual: EstudoDaArea) => EstudoDaArea) => void;
  podeGravar: boolean;
  materiais: MaterialDaCoordenacao[];
  onVoltar: () => void;
}) {
  const [etapa, setEtapa] = useState<Etapa>(estudo?.etapa ?? 'contexto');
  const topoRef = useRef<HTMLDivElement>(null);
  const montou = useRef(false);
  useEffect(() => {
    if (!montou.current) {
      montou.current = true;
      return;
    }
    topoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [etapa]);

  const irPara = (proxima: Etapa) => {
    setEtapa(proxima);
    if (estudo?.etapa !== proxima) salvar((atual) => ({ ...atual, etapa: proxima }));
  };

  const s = situacaoDaArea(area, estudo);
  const etapaFeita: Record<Etapa, boolean> = {
    contexto: s.respondidas > 0 || Boolean(estudo?.etapa && estudo.etapa !== 'contexto'),
    questoes: s.respondidas === s.questoes,
    terminal: s.tarefas === s.totalTarefas,
    relatorio: Boolean(estudo?.relatorio),
  };
  const indice = ETAPAS.indexOf(etapa);

  return (
    <section id={`area-${area.id}`} className="mt-6 scroll-mt-28" aria-labelledby={`area-${area.id}-titulo`}>
      <div ref={topoRef} className="scroll-mt-28">
        <button type="button" onClick={onVoltar} className={`${FOCUS_RING} inline-flex min-h-11 items-center gap-1.5 text-[0.92rem] font-semibold text-[#13206f] hover:underline`}>
          ← Todas as áreas
        </button>
        <div className="mt-2 flex flex-wrap items-center gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[15px] text-white" style={{ backgroundColor: area.cor }}>
            <IconeDaArea icone={area.icone} className="h-7 w-7" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 id={`area-${area.id}-titulo`} className="text-[clamp(1.35rem,1.8vw,1.75rem)] font-extrabold leading-tight text-[#101d70]">
              {area.titulo}
            </h3>
            <p className="mt-1 text-[0.95rem] text-[#4a5578]">{area.resumo}</p>
          </div>
          <div className="w-full max-w-[220px]">
            <p className="text-right text-[0.8rem] font-semibold text-[#5a6485]">{Math.round(s.progresso)}% feito</p>
            <div className="mt-1">
              <BarraDeProgresso valor={s.progresso} cor={area.cor} rotulo={`Progresso em ${area.titulo}`} />
            </div>
          </div>
        </div>

        {/* As quatro etapas: livres para navegar, mas numeradas na ordem sugerida. */}
        <nav aria-label="Etapas da área" className="mt-6">
          <ol className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {ETAPAS.map((nome, i) => {
              const ativa = nome === etapa;
              const feita = etapaFeita[nome];
              return (
                <li key={nome}>
                  <button
                    type="button"
                    onClick={() => irPara(nome)}
                    aria-current={ativa ? 'step' : undefined}
                    className={`flex h-full w-full items-center gap-3 rounded-[14px] border px-3.5 py-3 text-left transition ${FOCUS_RING} ${
                      ativa ? 'border-[#13206f] bg-[#13206f] text-white shadow-[0_12px_26px_-16px_rgba(19,32,111,0.9)]' : 'border-[#e2e6f0] bg-white text-[#1b2559] hover:border-[#c3cbe0]'
                    }`}
                  >
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-[0.85rem] font-extrabold ${
                        feita ? (ativa ? 'bg-white text-[#14653f]' : 'bg-[#1f8a5b] text-white') : ativa ? 'bg-white/15 text-white' : 'bg-[#eef1f9] text-[#3b4566]'
                      }`}
                    >
                      {feita ? <Check /> : i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className={`block text-[0.72rem] font-bold uppercase tracking-[0.12em] ${ativa ? 'text-white/70' : 'text-[#7a84a6]'}`}>Passo {i + 1}</span>
                      <span className="block text-[0.98rem] font-extrabold">{NOMES_DAS_ETAPAS[nome].titulo}</span>
                    </span>
                    {feita && <span className="sr-only">(concluído)</span>}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      {!podeGravar && (
        <p className="mt-4 rounded-[12px] border border-[#dde2ee] bg-[#f8f9fd] px-4 py-3 text-[0.88rem] text-[#3b4566]">
          Você está vendo a trilha sem um cadastro de integrante: dá para estudar, mas o progresso não é gravado.
        </p>
      )}

      <div className="mt-6">
        {etapa === 'contexto' && (
          <>
            <EtapaContexto area={area} materiais={materiais} />
            <div className="mt-6 flex justify-end">
              <button type="button" onClick={() => irPara('questoes')} className={BOTAO_PRIMARIO}>
                Li o contexto: ir para as questões →
              </button>
            </div>
          </>
        )}
        {etapa === 'questoes' && (
          <EtapaQuestoes
            area={area}
            respostas={estudo?.respostas ?? {}}
            onResponder={(id, letra) => salvar((atual) => ({ ...atual, respostas: { ...atual.respostas, [id]: letra } }))}
            onRefazer={() => salvar((atual) => ({ ...atual, respostas: {} }))}
            onAvancar={() => irPara('terminal')}
          />
        )}
        {etapa === 'terminal' && (
          <EtapaTerminal
            area={area}
            estudo={estudo}
            onConcluirTarefa={(id) => salvar((atual) => (atual.tarefas?.includes(id) ? atual : { ...atual, tarefas: [...(atual.tarefas ?? []), id] }))}
            onComandos={(comandos) => salvar((atual) => ({ ...atual, comandos }))}
            onRascunho={(id, codigo) => salvar((atual) => ({ ...atual, rascunhos: { ...atual.rascunhos, [id]: codigo } }))}
            onAvancar={() => irPara('relatorio')}
          />
        )}
        {etapa === 'relatorio' && (
          <EtapaRelatorio area={area} estudo={estudo} podeGravar={podeGravar} onIr={irPara} onEntregar={(relatorio) => salvar((atual) => ({ ...atual, relatorio }))} />
        )}
      </div>

      {etapa !== 'contexto' && indice > 0 && etapa !== 'relatorio' && (
        <div className="mt-6 flex justify-start">
          <button type="button" onClick={() => irPara(ETAPAS[indice - 1])} className={BOTAO_SECUNDARIO}>
            ← Voltar para {NOMES_DAS_ETAPAS[ETAPAS[indice - 1]].titulo}
          </button>
        </div>
      )}
    </section>
  );
}
