import { useEffect, useRef, useState } from 'react';
import { FOCUS_RING } from '../dashboardUi';
import { AREAS } from './areas';
import { desempenho } from './conferir';
import EtapaContexto, { paginasDoContexto, type MaterialDaCoordenacao } from './EtapaContexto';
import EtapaQuestoes from './EtapaQuestoes';
import EtapaRelatorio from './EtapaRelatorio';
import EtapaTerminal from './EtapaTerminal';
import { ETAPAS, type AreaDeEstudo, type Etapa, type EstudoDaArea, type EstudoDaTrilha } from './tipos';
import { acertosMinimos, areasDaTrilha, etapaAtual, etapasDaArea } from './regras';
import { BarraDeProgresso, BaseDaEtapa, BOTAO_PRIMARIO, Cadeado, CARTAO, Check, IconeDaArea } from './ui';

/*
 * Estudo da trilha: a visão geral (o método, o resumo rápido e um cartão por
 * área) e a tela de cada área, com as quatro etapas.
 *
 * O conteúdo é só em português, como o material do laboratório.
 */

const NOMES_DAS_ETAPAS: Record<Etapa, string> = {
  contexto: 'Contexto',
  questoes: 'Questões',
  terminal: 'Terminal',
  relatorio: 'Relatório',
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

export function VisaoGeralDoEstudo({ estudo, onAbrir, livre = false }: { estudo: EstudoDaTrilha; onAbrir: (areaId: string) => void; livre?: boolean }) {
  const trancas = areasDaTrilha(estudo, livre);
  const linhas = AREAS.map((area) => ({ area, ...situacaoDaArea(area, estudo[area.id]), ...trancas[area.id] }));
  const concluidas = linhas.filter((l) => l.situacao === 'concluida').length;
  const proxima = linhas.find((l) => l.liberada && l.situacao !== 'concluida');

  return (
    <section id="trail-study" className="mt-7 scroll-mt-28 space-y-6" aria-labelledby="trail-study-heading">
      {/* O essencial: onde a pessoa está e o próximo passo. */}
      <div className={`${CARTAO} flex flex-wrap items-center gap-5 px-6 py-6 sm:px-8`}>
        <div className="min-w-[16rem] flex-1">
          <h3 id="trail-study-heading" className="text-[clamp(1.3rem,1.7vw,1.6rem)] font-extrabold leading-tight text-[#101d70]">
            Estude cada área como se fosse para uma prova
          </h3>
          <p className="mt-1.5 text-[0.95rem] text-[#4a5578]">Uma área por vez, em quatro passos. Cada passo abre quando o anterior é cumprido.</p>
          <ol aria-label="Os quatro passos" className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.85rem] font-semibold text-[#3b4566]">
            {ETAPAS.map((etapa, i) => (
              <li key={etapa} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden="true" className="text-[#aab4cf]">→</span>}
                {i + 1}. {NOMES_DAS_ETAPAS[etapa]}
              </li>
            ))}
          </ol>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <p className="text-[0.9rem] font-semibold text-[#3b4566]">
            <span className="text-[1.4rem] font-extrabold tabular-nums text-[#101d70]">{concluidas}</span> de {AREAS.length} áreas concluídas
          </p>
          {proxima && (
            <button type="button" onClick={() => onAbrir(proxima.area.id)} className={BOTAO_PRIMARIO}>
              {proxima.situacao === 'andamento' ? `Continuar: ${proxima.area.rotulo}` : `Começar: ${proxima.area.rotulo}`}
            </button>
          )}
        </div>
      </div>

      {/* Um cartão por área, na ordem em que abrem. */}
      <div>
        <h3 className="px-1 text-[1.2rem] font-extrabold text-[#101d70] sm:px-3">Áreas de estudo</h3>
        <ul className="mt-3 grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          {linhas.map(({ area, situacao, progresso, liberada, anterior }, i) => {
            const relatorio = estudo[area.id]?.relatorio;
            const passo = ETAPAS.indexOf(etapaAtual(area, estudo[area.id], livre));
            const estado = !liberada
              ? `Bloqueada · conclua ${anterior?.rotulo}`
              : situacao === 'concluida'
                ? `Concluída · nota ${relatorio?.nota}`
                : situacao === 'andamento'
                  ? `Passo ${passo + 1} de 4 · ${NOMES_DAS_ETAPAS[ETAPAS[passo]]}`
                  : `Área ${i + 1}`;
            return (
              <li
                key={area.id}
                className={`${CARTAO} group relative flex h-full flex-col px-5 py-5 transition duration-200 ${
                  liberada
                    ? 'hover:-translate-y-0.5 hover:border-[#c3cbe0] hover:shadow-[0_18px_40px_-26px_rgba(16,29,112,0.45)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#13206f] has-[:focus-visible]:ring-offset-2'
                    : 'bg-[#f8f9fc]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`grid h-11 w-11 shrink-0 place-items-center rounded-[12px] text-white ${liberada ? '' : 'opacity-40 grayscale'}`}
                    style={{ backgroundColor: area.cor }}
                  >
                    <IconeDaArea icone={area.icone} />
                  </span>
                  <h4 className={`min-w-0 flex-1 text-[1.05rem] font-extrabold leading-tight ${liberada ? 'text-[#101d70]' : 'text-[#6b7393]'}`}>
                    {/* O título é o botão; o ::after estica o clique para o cartão inteiro. */}
                    <button
                      type="button"
                      onClick={() => onAbrir(area.id)}
                      disabled={!liberada}
                      aria-describedby={`situacao-${area.id}`}
                      className="text-left outline-none after:absolute after:inset-0 after:rounded-[18px] after:content-[''] disabled:cursor-not-allowed"
                    >
                      {area.titulo}
                    </button>
                  </h4>
                  {!liberada && <Cadeado className="h-5 w-5 shrink-0 text-[#7a84a6]" />}
                </div>
                <p
                  id={`situacao-${area.id}`}
                  className={`mt-4 text-[0.84rem] font-bold ${
                    !liberada ? 'text-[#6b7393]' : situacao === 'concluida' ? 'text-[#14653f]' : situacao === 'andamento' ? 'text-[#8a5a00]' : 'text-[#3b4566]'
                  }`}
                >
                  {estado}
                </p>
                {liberada && (
                  <div className="mt-2 flex items-center gap-3">
                    <BarraDeProgresso valor={progresso} cor={area.cor} rotulo={`Progresso em ${area.titulo}`} />
                    <span className="shrink-0 text-[0.8rem] font-bold tabular-nums text-[#3b4566]">{Math.round(progresso)}%</span>
                  </div>
                )}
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
  estudoDaTrilha,
  salvar,
  podeGravar,
  materiais,
  livre = false,
  onVoltar,
  onAbrirArea,
}: {
  area: AreaDeEstudo;
  estudo: EstudoDaArea | undefined;
  estudoDaTrilha: EstudoDaTrilha;
  salvar: (mudar: (atual: EstudoDaArea) => EstudoDaArea) => void;
  podeGravar: boolean;
  materiais: MaterialDaCoordenacao[];
  livre?: boolean;
  onVoltar: () => void;
  onAbrirArea: (areaId: string) => void;
}) {
  const etapas = etapasDaArea(area, estudo, livre);
  // Volta onde parou, se ainda estiver liberado; senão, no primeiro passo por fazer.
  const [etapa, setEtapa] = useState<Etapa>(() => (estudo?.etapa && etapas[estudo.etapa].liberada ? estudo.etapa : etapaAtual(area, estudo, livre)));
  const [pagina, setPagina] = useState(0);
  const topoRef = useRef<HTMLDivElement>(null);
  const montou = useRef(false);
  useEffect(() => {
    if (!montou.current) {
      montou.current = true;
      return;
    }
    topoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [etapa, pagina]);

  const tranca = areasDaTrilha(estudoDaTrilha, livre)[area.id];
  const s = situacaoDaArea(area, estudo);
  const indice = ETAPAS.indexOf(etapa);
  const seguinte = ETAPAS[indice + 1];
  const anterior = ETAPAS[indice - 1];

  const irPara = (proxima: Etapa) => {
    if (!etapas[proxima].liberada) return;
    setEtapa(proxima);
    if (estudo?.etapa !== proxima) salvar((atual) => ({ ...atual, etapa: proxima }));
  };

  if (!tranca.liberada) {
    return (
      <section id={`area-${area.id}`} className="mt-6 scroll-mt-28" aria-labelledby={`area-${area.id}-titulo`}>
        <div className={`${CARTAO} mx-auto max-w-[560px] px-6 py-10 text-center`}>
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#eef1f9] text-[#4a5578]">
            <Cadeado className="h-6 w-6" />
          </span>
          <h3 id={`area-${area.id}-titulo`} className="mt-4 text-[1.3rem] font-extrabold text-[#101d70]">
            {area.titulo} ainda está bloqueada
          </h3>
          <p className="mt-2 text-[0.98rem] text-[#4a5578]">Entregue o relatório de {tranca.anterior?.titulo} para liberar esta área.</p>
          {tranca.anterior && (
            <button type="button" onClick={() => onAbrirArea(tranca.anterior!.id)} className={`${BOTAO_PRIMARIO} mt-6`}>
              Ir para {tranca.anterior.rotulo}
            </button>
          )}
        </div>
      </section>
    );
  }

  // A base da página: na leitura do contexto ela vira as páginas; nos outros passos, o passo seguinte.
  const total = paginasDoContexto(area);
  const lendo = etapa === 'contexto';
  const base = lendo
    ? {
        voltar: pagina > 0 ? { rotulo: 'Página anterior', onClick: () => setPagina(pagina - 1) } : undefined,
        avancar:
          pagina < total - 1
            ? { rotulo: 'Próxima página →', onClick: () => setPagina(pagina + 1), liberado: true }
            : {
                rotulo: 'Concluir leitura: ir para as questões →',
                liberado: true,
                onClick: () => {
                  salvar((atual) => ({ ...atual, contextoLido: true, etapa: 'questoes' }));
                  setEtapa('questoes');
                },
              },
        requisito: etapas.contexto.feita ? null : `Leia as ${total} páginas para liberar as questões.`,
        progresso: etapas.contexto.feita ? undefined : { atual: pagina + 1, total },
      }
    : {
        voltar: anterior ? { rotulo: NOMES_DAS_ETAPAS[anterior], onClick: () => irPara(anterior) } : undefined,
        avancar: seguinte ? { rotulo: `${NOMES_DAS_ETAPAS[seguinte]} →`, onClick: () => irPara(seguinte), liberado: etapas[seguinte].liberada } : undefined,
        requisito: etapas[etapa].falta,
        progresso: etapas[etapa].falta ? etapas[etapa].progresso : undefined,
      };

  return (
    <section id={`area-${area.id}`} className="mt-6 scroll-mt-28" aria-labelledby={`area-${area.id}-titulo`}>
      <div ref={topoRef} className="scroll-mt-28">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={onVoltar} className={`${FOCUS_RING} inline-flex min-h-11 items-center gap-1.5 text-[0.92rem] font-semibold text-[#13206f] hover:underline`}>
            ← Todas as áreas
          </button>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[13px] text-white" style={{ backgroundColor: area.cor }}>
            <IconeDaArea icone={area.icone} className="h-6 w-6" />
          </span>
          <h3 id={`area-${area.id}-titulo`} className="min-w-0 flex-1 text-[clamp(1.3rem,1.7vw,1.6rem)] font-extrabold leading-tight text-[#101d70]">
            {area.titulo}
          </h3>
          {/* No celular a barra desce de linha, para o título não ficar espremido. */}
          <div className="w-full sm:w-[200px]">
            <p className="text-[0.8rem] font-semibold text-[#5a6485] sm:text-right">{Math.round(s.progresso)}% feito</p>
            <div className="mt-1">
              <BarraDeProgresso valor={s.progresso} cor={area.cor} rotulo={`Progresso em ${area.titulo}`} />
            </div>
          </div>
        </div>

        {/* Os quatro passos, na ordem. Um passo bloqueado mostra só o cadeado. */}
        <nav aria-label="Etapas da área" className="mt-5">
          <ol className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {ETAPAS.map((nome, i) => {
              const ativa = nome === etapa;
              const { feita, liberada } = etapas[nome];
              return (
                <li key={nome}>
                  <button
                    type="button"
                    onClick={() => irPara(nome)}
                    disabled={!liberada}
                    aria-current={ativa ? 'step' : undefined}
                    className={`flex h-full w-full items-center gap-3 rounded-[14px] border px-3.5 py-2.5 text-left transition ${FOCUS_RING} ${
                      ativa
                        ? 'border-[#13206f] bg-[#13206f] text-white shadow-[0_12px_26px_-16px_rgba(19,32,111,0.9)]'
                        : liberada
                          ? 'border-[#e2e6f0] bg-white text-[#1b2559] hover:border-[#c3cbe0]'
                          : 'cursor-not-allowed border-dashed border-[#d8deec] bg-[#f6f7fb] text-[#7a84a6]'
                    }`}
                  >
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-[0.85rem] font-extrabold ${
                        feita ? (ativa ? 'bg-white text-[#14653f]' : 'bg-[#1f8a5b] text-white') : ativa ? 'bg-white/15 text-white' : 'bg-[#eef1f9] text-[#3b4566]'
                      }`}
                    >
                      {feita ? <Check /> : liberada ? i + 1 : <Cadeado className="h-3.5 w-3.5" />}
                    </span>
                    <span className="min-w-0">
                      <span className={`block text-[0.7rem] font-bold uppercase tracking-[0.12em] ${ativa ? 'text-white/70' : 'text-[#7a84a6]'}`}>Passo {i + 1}</span>
                      <span className="block text-[0.96rem] font-extrabold">{NOMES_DAS_ETAPAS[nome]}</span>
                    </span>
                    {feita && <span className="sr-only">(concluído)</span>}
                    {!liberada && <span className="sr-only">(bloqueado)</span>}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      {livre && (
        <p className="mt-4 rounded-[12px] border border-[#dde2ee] bg-[#f8f9fd] px-4 py-3 text-[0.88rem] text-[#3b4566]">
          Como coordenação, você vê todos os passos abertos para revisar o conteúdo. Os integrantes seguem os bloqueios.
        </p>
      )}
      {!podeGravar && !livre && (
        <p className="mt-4 rounded-[12px] border border-[#dde2ee] bg-[#f8f9fd] px-4 py-3 text-[0.88rem] text-[#3b4566]">
          Você está vendo a trilha sem um cadastro de integrante: dá para estudar, mas o progresso não é gravado.
        </p>
      )}

      <div className="mt-5">
        {etapa === 'contexto' && <EtapaContexto area={area} materiais={materiais} pagina={pagina} />}
        {etapa === 'questoes' && (
          <EtapaQuestoes
            area={area}
            respostas={estudo?.respostas ?? {}}
            minimo={acertosMinimos(area)}
            onResponder={(id, letra) => salvar((atual) => ({ ...atual, respostas: { ...atual.respostas, [id]: letra } }))}
            onRefazer={() => salvar((atual) => ({ ...atual, respostas: {} }))}
          />
        )}
        {etapa === 'terminal' && (
          <EtapaTerminal
            area={area}
            estudo={estudo}
            livre={livre}
            onConcluirTarefa={(id) => salvar((atual) => (atual.tarefas?.includes(id) ? atual : { ...atual, tarefas: [...(atual.tarefas ?? []), id] }))}
            onComandos={(comandos) => salvar((atual) => ({ ...atual, comandos }))}
            onRascunho={(id, codigo) => salvar((atual) => ({ ...atual, rascunhos: { ...atual.rascunhos, [id]: codigo } }))}
          />
        )}
        {etapa === 'relatorio' && (
          <EtapaRelatorio area={area} estudo={estudo} podeGravar={podeGravar} onIr={irPara} onEntregar={(relatorio) => salvar((atual) => ({ ...atual, relatorio }))} />
        )}
      </div>

      <BaseDaEtapa {...base} />
    </section>
  );
}
