import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import {
  MEMORIAL_CLIP_TEMAS,
  duracaoDoCorte,
  formatarDuracao,
  miniaturaDoClipe,
  urlDoClipe,
  urlDoPlayer,
  type MemorialClip,
  type MemorialClipTema,
} from './clips';
import { motionTokens, duracaoEntrada, deslocamentoEntrada, springs, viewportPadrao } from '../../lib/motion';
import { comMovimento } from '../motion/ComMovimento';

export interface MemorialClipsTexts {
  /** Rótulo pequeno acima do título. */
  eyebrow: string;
  heading: string;
  intro: string;
  /** Título de cada corte, por "id" declarado em clips.ts. */
  titulos: Record<string, string>;
  /** Mostrado só na versão em inglês: os vídeos são falados em português. */
  avisoIdioma?: string;
  filtroLabel: string;
  temas: Record<'todos' | MemorialClipTema, string>;
  listaLabel: string;
  assistirComSom: string;
  tocandoAgora: string;
  anterior: string;
  proximo: string;
  /** "{atual} de {total}". */
  contador: string;
  abrirNoYoutube: string;
  verCanal: string;
  ativarSom: string;
  pausarPrevias: string;
  retomarPrevias: string;
  novaAba: string;
  /** Prefixo lido antes do nome do canal, nas participações externas. */
  participacaoEm: string;
  /** Anunciado por leitor de tela quando a prévia começa. */
  emFoco: string;
}

interface Props {
  clips: MemorialClip[];
  textos: MemorialClipsTexts;
  /** Endereço do canal dele, para quem quiser ver tudo. */
  canalHref: string;
}

type Filtro = 'todos' | MemorialClipTema;

const ANEL = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f6be6] focus-visible:ring-offset-2';

function Seta({ direcao }: { direcao: 'esquerda' | 'direita' }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={direcao === 'esquerda' ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
    </svg>
  );
}

/*
 * Cortes do canal: um palco grande com o corte escolhido e, ao lado, a lista
 * de todos eles, filtrável por tema.
 *
 * Antes eram nove cartões do mesmo tamanho, cada um tocando a própria prévia
 * ao rolar. Dava para ver que havia vídeos, mas não para assistir: o player
 * tinha o tamanho de uma miniatura e uma conversa de uma hora pesava o mesmo
 * que uma explicação de três minutos. Agora há um lugar só para assistir e a
 * lista serve para escolher.
 *
 * As três regras de antes continuam valendo:
 *
 * 1. Só um player existe por vez. A lista é feita de miniaturas do YouTube
 *    (poucos KB) — nove iframes passariam de 6 MB no celular.
 * 2. Nada começa com som sozinho, porque navegador nenhum autoriza. A prévia
 *    do palco é muda; o som vem de um toque (no palco ou num item da lista).
 * 3. Quem pede menos movimento não recebe prévia automática: o palco fica na
 *    miniatura até a pessoa tocar (WCAG 2.2.2 e 2.3.3).
 */
function MemorialClips({ clips, textos, canalHref }: Props) {
  const reduzido = useReducedMotion() ?? false;

  // Guarda de hidratação: no servidor não há prévia, então o primeiro render
  // do cliente precisa começar igual.
  const [montado, setMontado] = useState(false);
  const [atualId, setAtualId] = useState(clips[0]?.id ?? '');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  // O palco toca com som (e com os controles do YouTube) depois de um toque.
  const [comSom, setComSom] = useState(false);
  const [pausado, setPausado] = useState(false);
  // Quanto do palco está na tela: "cheio" libera a prévia, "fora" desliga tudo.
  const [palcoNaTela, setPalcoNaTela] = useState<'fora' | 'parcial' | 'cheio'>('fora');

  const palcoRef = useRef<HTMLDivElement>(null);
  const listaRef = useRef<HTMLUListElement>(null);

  useEffect(() => setMontado(true), []);

  useEffect(() => {
    const palco = palcoRef.current;
    if (!palco) return;
    const observer = new IntersectionObserver(
      ([entrada]) => {
        // Abaixo de 60% visível não há prévia: evita o vídeo começar e parar
        // no meio de uma rolagem rápida.
        setPalcoNaTela(entrada.intersectionRatio >= 0.6 ? 'cheio' : entrada.isIntersecting ? 'parcial' : 'fora');
      },
      { threshold: [0, 0.6] },
    );
    observer.observe(palco);
    return () => observer.disconnect();
  }, []);

  // Saiu da tela por inteiro: o som não continua tocando sem o player à vista.
  useEffect(() => {
    if (palcoNaTela === 'fora') setComSom(false);
  }, [palcoNaTela]);

  const atual = clips.find((clip) => clip.id === atualId) ?? clips[0];
  const visiveis = useMemo(() => (filtro === 'todos' ? clips : clips.filter((clip) => clip.tema === filtro)), [clips, filtro]);
  const temas = useMemo(() => MEMORIAL_CLIP_TEMAS.filter((tema) => clips.some((clip) => clip.tema === tema)), [clips]);

  const escolher = useCallback(
    (id: string) => {
      setAtualId(id);
      // Escolher um corte é um toque: já pode começar com som.
      setComSom(true);
      setPausado(false);
      // No celular a lista fica abaixo do palco: sobe até ele para a pessoa ver o que escolheu.
      palcoRef.current?.scrollIntoView({ behavior: reduzido ? 'auto' : 'smooth', block: 'nearest' });
    },
    [reduzido],
  );

  const vizinho = (passo: 1 | -1) => {
    if (visiveis.length === 0) return;
    const posicao = visiveis.findIndex((clip) => clip.id === atualId);
    // O corte em cartaz pode ter ficado fora do filtro: aí o passo começa do início.
    const proxima = posicao === -1 ? 0 : (posicao + passo + visiveis.length) % visiveis.length;
    escolher(visiveis[proxima].id);
  };

  // O item em cartaz fica à vista dentro da lista (ela rola por conta própria).
  useEffect(() => {
    const lista = listaRef.current;
    const item = lista?.querySelector<HTMLElement>(`[data-clip-id="${atualId}"]`);
    if (!lista || !item) return;
    const fora =
      item.offsetTop < lista.scrollTop ||
      item.offsetTop + item.offsetHeight > lista.scrollTop + lista.clientHeight ||
      item.offsetLeft < lista.scrollLeft ||
      item.offsetLeft + item.offsetWidth > lista.scrollLeft + lista.clientWidth;
    if (fora) {
      lista.scrollTo({
        top: item.offsetTop - (lista.clientHeight - item.offsetHeight) / 2,
        left: item.offsetLeft - (lista.clientWidth - item.offsetWidth) / 2,
        behavior: reduzido ? 'auto' : 'smooth',
      });
    }
  }, [atualId, filtro, reduzido]);

  if (!atual) return null;

  const previa = montado && !comSom && !pausado && !reduzido && palcoNaTela === 'cheio';
  const playerMontado = comSom || previa;
  const titulo = textos.titulos[atual.id] ?? atual.id;
  const posicaoGeral = clips.findIndex((clip) => clip.id === atual.id) + 1;
  const entrada = {
    initial: { opacity: 0, y: deslocamentoEntrada(reduzido, motionTokens.distancia.lg) },
    whileInView: { opacity: 1, y: 0 },
    viewport: viewportPadrao,
    transition: { duration: duracaoEntrada(reduzido, motionTokens.duration.lenta), ease: motionTokens.easing.suave },
  };

  return (
    <section
      id="cortes"
      className="border-y border-[#202863]/8 bg-[#f7f9fd] px-5 py-16 sm:px-8 lg:py-28"
      aria-labelledby="memorial-clips-heading"
    >
      <div className="mx-auto max-w-[1180px]">
        <m.div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5" {...entrada}>
          <div className="max-w-[46rem]">
            <p className="text-sm font-medium tracking-wide text-[#6f7d98]">{textos.eyebrow}</p>
            <h2 id="memorial-clips-heading" className="mt-2 text-3xl font-bold text-[#101d70] sm:text-4xl">
              {textos.heading}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#4a5a7d] sm:text-lg">{textos.intro}</p>
            {textos.avisoIdioma && <p className="mt-3 text-sm italic leading-relaxed text-[#6f7d98]">{textos.avisoIdioma}</p>}
          </div>
          <a
            href={canalHref}
            target="_blank"
            rel="noopener noreferrer"
            className={`group/canal inline-flex min-h-11 items-center gap-2 rounded-full border border-[#202863]/15 bg-white px-5 text-sm font-bold text-[#101d70] transition-colors duration-200 hover:border-[#2f6be6]/50 motion-reduce:transition-none ${ANEL}`}
          >
            {textos.verCanal}
            <span className="sr-only"> — {textos.novaAba}</span>
            <svg viewBox="0 0 24 24" className="h-4 w-4 transition-transform duration-300 group-hover/canal:translate-x-0.5 group-hover/canal:-translate-y-0.5 motion-reduce:transition-none" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 17 17 7M9 7h8v8" />
            </svg>
          </a>
        </m.div>

        <m.div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-7" {...entrada}>
          {/* ================= Palco ================= */}
          <div ref={palcoRef} className="scroll-mt-36 overflow-hidden rounded-3xl border border-[#202863]/10 bg-white shadow-[0_24px_60px_-34px_rgba(16,29,112,0.45)]">
            <div className="relative aspect-video w-full overflow-hidden bg-[#0b1550]">
              {/* A miniatura fica sempre montada: segura o espaço e evita o
                  salto de layout quando o player entra. Troca com um fade. */}
              <AnimatePresence initial={false} mode="popLayout">
                <m.img
                  key={atual.id}
                  src={miniaturaDoClipe(atual.videoId)}
                  alt=""
                  width={480}
                  height={360}
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover"
                  initial={{ opacity: 0, scale: reduzido ? 1 : 1.04 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: duracaoEntrada(reduzido, motionTokens.duration.lenta), ease: motionTokens.easing.suave }}
                />
              </AnimatePresence>

              {playerMontado && (
                <iframe
                  key={`${atual.id}-${comSom ? 'som' : 'mudo'}`}
                  src={urlDoPlayer(atual, { mudo: !comSom })}
                  title={titulo}
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                  className="absolute inset-0 h-full w-full border-0"
                />
              )}

              {/* Sem som ainda: o palco inteiro é o botão. Com som, os controles são os do YouTube. */}
              {!comSom && (
                <button
                  type="button"
                  onClick={() => setComSom(true)}
                  aria-label={`${textos.ativarSom}: ${titulo}`}
                  className="group/play absolute inset-0 grid place-items-center bg-gradient-to-t from-[#070d2b]/70 via-[#070d2b]/10 to-transparent focus-visible:outline-none"
                >
                  <span className="ui-press inline-flex items-center gap-3 rounded-full bg-white py-2.5 pl-2.5 pr-6 text-sm font-bold text-[#101d70] shadow-[0_14px_34px_rgba(7,13,43,0.45)] transition-transform duration-300 ease-out group-hover/play:scale-105 group-focus-visible/play:ring-4 group-focus-visible/play:ring-white/70 motion-reduce:transition-none motion-reduce:group-hover/play:scale-100">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-[#101d70] text-white">
                      <svg viewBox="0 0 24 24" className="ml-0.5 h-4 w-4" fill="currentColor" aria-hidden="true">
                        <path d="M8 5.5v13a1 1 0 0 0 1.52.85l10.4-6.5a1 1 0 0 0 0-1.7l-10.4-6.5A1 1 0 0 0 8 5.5Z" />
                      </svg>
                    </span>
                    {textos.assistirComSom}
                  </span>
                </button>
              )}

              {!comSom && (
                <span className="pointer-events-none absolute bottom-3 right-3 rounded-md bg-black/75 px-2 py-0.5 text-xs font-semibold tabular-nums text-white">
                  {formatarDuracao(duracaoDoCorte(atual))}
                </span>
              )}
            </div>

            <div className="p-5 sm:p-7">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                {atual.tema && <span className="rounded-full bg-[#2f6be6]/10 px-3 py-1 text-[#1e3f8f]">{textos.temas[atual.tema]}</span>}
                {/* Crédito de canal: só nas participações fora do canal dele,
                    para não dar a entender que tudo é material próprio. */}
                {atual.canal && (
                  <span className="rounded-full bg-[#fff4e0] px-3 py-1 text-[#8a5300]">
                    <span className="sr-only">{textos.participacaoEm} </span>
                    {atual.canal}
                  </span>
                )}
              </div>

              <AnimatePresence initial={false} mode="wait">
                <m.h3
                  key={atual.id}
                  className="mt-3 text-xl font-bold leading-snug text-[#101d70] sm:text-2xl"
                  initial={{ opacity: 0, y: deslocamentoEntrada(reduzido, motionTokens.distancia.sm) }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: duracaoEntrada(reduzido, motionTokens.duration.rapida), ease: motionTokens.easing.suave }}
                >
                  {titulo}
                </m.h3>
              </AnimatePresence>

              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => vizinho(-1)} aria-label={textos.anterior} className={`ui-press grid h-11 w-11 place-items-center rounded-full border border-[#202863]/15 text-[#101d70] transition-colors duration-200 hover:border-[#2f6be6]/50 hover:bg-[#f5f8ff] motion-reduce:transition-none ${ANEL}`}>
                    <Seta direcao="esquerda" />
                  </button>
                  <button type="button" onClick={() => vizinho(1)} aria-label={textos.proximo} className={`ui-press grid h-11 w-11 place-items-center rounded-full border border-[#202863]/15 text-[#101d70] transition-colors duration-200 hover:border-[#2f6be6]/50 hover:bg-[#f5f8ff] motion-reduce:transition-none ${ANEL}`}>
                    <Seta direcao="direita" />
                  </button>
                  <span className="ml-1 text-sm font-semibold tabular-nums text-[#6f7d98]">
                    {textos.contador.replace('{atual}', String(posicaoGeral)).replace('{total}', String(clips.length))}
                  </span>
                </div>

                <div className="ml-auto flex flex-wrap items-center gap-x-5 gap-y-2">
                  {/* Controle exigido pela WCAG 2.2.2: a prévia que começa sozinha
                      precisa de um jeito visível de parar. Só aparece quando há prévia. */}
                  {montado && !reduzido && !comSom && (
                    <button type="button" onClick={() => setPausado((valor) => !valor)} aria-pressed={pausado} className={`inline-flex min-h-11 items-center gap-2 rounded-full text-sm font-semibold text-[#4a5a7d] transition-colors duration-200 hover:text-[#101d70] motion-reduce:transition-none ${ANEL}`}>
                      <span aria-hidden="true">{pausado ? '▶' : '❚❚'}</span>
                      {pausado ? textos.retomarPrevias : textos.pausarPrevias}
                    </button>
                  )}
                  <a href={urlDoClipe(atual)} target="_blank" rel="noopener noreferrer" className={`ui-underline inline-flex min-h-11 items-center text-sm font-bold text-[#101d70] ${ANEL}`}>
                    {textos.abrirNoYoutube}
                    <span className="sr-only"> — {textos.novaAba}</span>
                  </a>
                </div>
              </div>

              {previa && (
                <span className="sr-only" role="status">
                  {textos.emFoco}
                </span>
              )}
            </div>
          </div>

          {/* ================= Lista ================= */}
          <div className="relative min-w-0">
            {/* No desktop a lista ocupa exatamente a altura do palco e rola por dentro. */}
            <div className="flex flex-col lg:absolute lg:inset-0 lg:overflow-hidden lg:rounded-3xl lg:border lg:border-[#202863]/10 lg:bg-white">
              <div role="group" aria-label={textos.filtroLabel} className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-3 [scrollbar-width:none] sm:-mx-8 sm:px-8 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:border-b lg:border-[#202863]/8 lg:p-4">
                {(['todos', ...temas] as Filtro[]).map((tema) => {
                  const ativo = filtro === tema;
                  const total = tema === 'todos' ? clips.length : clips.filter((clip) => clip.tema === tema).length;
                  return (
                    <button
                      key={tema}
                      type="button"
                      onClick={() => setFiltro(tema)}
                      aria-pressed={ativo}
                      className={`relative inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors duration-200 motion-reduce:transition-none ${ANEL} ${ativo ? 'text-white' : 'text-[#2f426b] hover:text-[#101d70]'}`}
                    >
                      {/* A pastilha azul desliza de um filtro para o outro. */}
                      {ativo ? (
                        <m.span layoutId="memorial-clips-filtro" className="absolute inset-0 rounded-full bg-[#101d70]" transition={reduzido ? { duration: 0 } : springs.firme} />
                      ) : (
                        <span className="absolute inset-0 rounded-full border border-[#202863]/12 bg-white" />
                      )}
                      <span className="relative">{textos.temas[tema]}</span>
                      <span className={`relative text-xs tabular-nums ${ativo ? 'text-white/70' : 'text-[#8894b4]'}`}>{total}</span>
                    </button>
                  );
                })}
              </div>

              <ul
                ref={listaRef}
                aria-label={textos.listaLabel}
                className="relative -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:-mx-8 sm:px-8 lg:mx-0 lg:block lg:flex-1 lg:snap-none lg:space-y-1 lg:overflow-y-auto lg:overflow-x-hidden lg:p-3 lg:[scrollbar-color:rgba(47,107,230,0.35)_transparent] lg:[scrollbar-width:thin]"
              >
                <AnimatePresence initial={false} mode="popLayout">
                  {visiveis.map((clip) => {
                    const emCartaz = clip.id === atual.id;
                    const nome = textos.titulos[clip.id] ?? clip.id;
                    return (
                      <m.li
                        key={clip.id}
                        layout={!reduzido}
                        data-clip-id={clip.id}
                        className="w-[62vw] max-w-[17rem] shrink-0 snap-start lg:w-auto lg:max-w-none"
                        initial={{ opacity: 0, scale: reduzido ? 1 : motionTokens.escala.toque }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: reduzido ? 1 : motionTokens.escala.toque }}
                        transition={{ duration: duracaoEntrada(reduzido, motionTokens.duration.rapida), ease: motionTokens.easing.suave }}
                      >
                        <button
                          type="button"
                          onClick={() => escolher(clip.id)}
                          aria-current={emCartaz ? 'true' : undefined}
                          className={`group/item relative flex h-full w-full flex-col gap-3 rounded-2xl border p-2.5 text-left transition-colors duration-200 motion-reduce:transition-none lg:flex-row lg:items-center lg:border-transparent lg:p-2 ${ANEL} ${
                            emCartaz ? 'border-[#2f6be6]/45 bg-[#eef3ff]' : 'border-[#202863]/10 bg-white hover:border-[#2f6be6]/35 lg:hover:bg-[#f5f8ff]'
                          }`}
                        >
                          <span className="relative block aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-[#101d70] lg:w-32">
                            <img
                              src={miniaturaDoClipe(clip.videoId)}
                              alt=""
                              width={480}
                              height={360}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover/item:scale-105 motion-reduce:transition-none motion-reduce:group-hover/item:scale-100"
                            />
                            <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1.5 py-0.5 text-[0.68rem] font-semibold tabular-nums text-white">
                              {formatarDuracao(duracaoDoCorte(clip))}
                            </span>
                          </span>
                          <span className="min-w-0 flex-1 px-1 pb-1 lg:p-0">
                            {emCartaz ? (
                              <span className="flex items-center gap-2 text-[0.7rem] font-bold uppercase tracking-wide text-[#2f6be6]">
                                <span className="ui-equalizer" aria-hidden="true">
                                  <span />
                                  <span />
                                  <span />
                                </span>
                                {textos.tocandoAgora}
                              </span>
                            ) : (
                              clip.tema && <span className="block text-[0.7rem] font-bold uppercase tracking-wide text-[#8894b4]">{textos.temas[clip.tema]}</span>
                            )}
                            <span className="mt-1 line-clamp-3 block text-sm font-bold leading-snug text-[#101d70]">{nome}</span>
                          </span>
                        </button>
                      </m.li>
                    );
                  })}
                </AnimatePresence>
              </ul>
            </div>
          </div>
        </m.div>
      </div>
    </section>
  );
}

export default comMovimento(MemorialClips);
