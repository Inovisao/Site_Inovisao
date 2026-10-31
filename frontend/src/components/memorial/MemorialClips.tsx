import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  duracaoDoCorte,
  formatarDuracao,
  miniaturaDoClipe,
  urlDoClipe,
  urlDoPlayer,
  type MemorialClip,
} from './clips';
import { motionTokens, duracaoEntrada, deslocamentoEntrada, viewportPadrao } from '../../lib/motion';

export interface MemorialClipsTexts {
  /** Rótulo pequeno acima do título. */
  eyebrow: string;
  heading: string;
  intro: string;
  /** Título de cada corte, por "id" declarado em clips.ts. */
  titulos: Record<string, string>;
  /** Mostrado só na versão em inglês: os vídeos são falados em português. */
  avisoIdioma?: string;
  ativarSom: string;
  desativarSom: string;
  pausarPrevias: string;
  retomarPrevias: string;
  novaAba: string;
  /** Prefixo lido antes do nome do canal, nas participações externas. */
  participacaoEm: string;
  /** Anunciado por leitor de tela quando um corte entra em foco. */
  emFoco: string;
}

interface Props {
  clips: MemorialClip[];
  textos: MemorialClipsTexts;
}

/*
 * Cortes do canal, com prévia que começa sozinha ao rolar.
 *
 * Três regras guiam o componente:
 *
 * 1. Só um player existe por vez. Os demais cartões são a miniatura do
 *    YouTube (poucos KB) — montar seis iframes passaria de 6 MB no celular.
 * 2. A prévia é muda, porque navegador nenhum autoriza som sem um toque. O
 *    botão de som recarrega aquele player sem o mudo e com os controles.
 * 3. Quem pede menos movimento não recebe prévia automática: o cartão fica na
 *    miniatura até a pessoa tocar (WCAG 2.2.2 e 2.3.3).
 */
export default function MemorialClips({ clips, textos }: Props) {
  const reduzido = useReducedMotion() ?? false;

  // Guarda de hidratação: no servidor nenhum cartão está em foco, então o
  // primeiro render do cliente precisa começar igual.
  const [montado, setMontado] = useState(false);
  const [emFoco, setEmFoco] = useState<string | null>(null);
  const [comSom, setComSom] = useState<string | null>(null);
  const [pausado, setPausado] = useState(false);

  const listaRef = useRef<HTMLUListElement>(null);

  useEffect(() => setMontado(true), []);

  /*
   * Elege o cartão mais visível. Um único observer para a lista inteira: no
   * celular ele acompanha o carrossel encaixado, no desktop o cartão mais
   * próximo do centro da tela.
   */
  useEffect(() => {
    const lista = listaRef.current;
    if (!lista || !montado) return;

    const cartoes = Array.from(lista.querySelectorAll<HTMLElement>('[data-clip-id]'));
    if (cartoes.length === 0) return;

    const visibilidade = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          const id = (entrada.target as HTMLElement).dataset.clipId;
          if (id) visibilidade.set(id, entrada.intersectionRatio);
        }

        let melhorId: string | null = null;
        let melhorRatio = 0;
        for (const [id, ratio] of visibilidade) {
          if (ratio > melhorRatio) {
            melhorRatio = ratio;
            melhorId = id;
          }
        }

        // Abaixo de 60% visível ninguém assume o foco: evita o player pular de
        // cartão em cartão no meio de uma rolagem rápida.
        setEmFoco(melhorRatio >= 0.6 ? melhorId : null);
      },
      { threshold: [0, 0.25, 0.5, 0.6, 0.75, 1] },
    );

    cartoes.forEach((cartao) => observer.observe(cartao));
    return () => observer.disconnect();
  }, [montado, clips]);

  // Sair de foco desliga o som: o próximo corte não herda o volume do anterior.
  useEffect(() => {
    if (comSom && comSom !== emFoco) setComSom(null);
  }, [emFoco, comSom]);

  const tocando = montado && !pausado && !reduzido ? emFoco : null;

  const alternarSom = useCallback((id: string) => {
    setComSom((atual) => (atual === id ? null : id));
  }, []);

  return (
    <section
      id="cortes"
      className="scroll-mt-24 border-y border-[#202863]/8 bg-[#f7f9fd] px-5 py-16 sm:px-8 lg:py-28"
      aria-labelledby="memorial-clips-heading"
    >
      <div className="mx-auto max-w-[1180px]">
        <motion.div
          initial={{ opacity: 0, y: deslocamentoEntrada(reduzido, motionTokens.distancia.lg) }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={viewportPadrao}
          transition={{
            duration: duracaoEntrada(reduzido, motionTokens.duration.lenta),
            ease: motionTokens.easing.suave,
          }}
        >
          <p className="text-sm font-medium tracking-wide text-[#6f7d98]">{textos.eyebrow}</p>
          <h2 id="memorial-clips-heading" className="mt-2 text-3xl font-bold text-[#101d70] sm:text-4xl">
            {textos.heading}
          </h2>
          <p className="mt-4 max-w-[46rem] text-base leading-relaxed text-[#4a5a7d] sm:text-lg">{textos.intro}</p>
          {textos.avisoIdioma && (
            <p className="mt-3 max-w-[46rem] text-sm italic leading-relaxed text-[#6f7d98]">{textos.avisoIdioma}</p>
          )}
        </motion.div>

        {/* Controle exigido pela WCAG 2.2.2: a prévia que começa sozinha
            precisa de um jeito visível de parar. Só aparece quando há prévia. */}
        {montado && !reduzido && (
          <button
            type="button"
            onClick={() => setPausado((p) => !p)}
            aria-pressed={pausado}
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-[#202863]/15 bg-white px-5 py-2.5 text-sm font-semibold text-[#101d70] transition-colors duration-200 hover:border-[#2f6be6]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f6be6] focus-visible:ring-offset-2"
          >
            <span aria-hidden="true">{pausado ? '▶' : '❚❚'}</span>
            {pausado ? textos.retomarPrevias : textos.pausarPrevias}
          </button>
        )}

        {/* Celular: carrossel encaixado, para a seção ocupar uma tela em vez de
            seis. Desktop: grade, sem rolagem horizontal. */}
        <ul
          ref={listaRef}
          className="-mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:-mx-8 sm:px-8 md:mx-0 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3"
        >
          {clips.map((clip, index) => {
            const ativo = tocando === clip.id;
            const somLigado = comSom === clip.id;
            const titulo = textos.titulos[clip.id] ?? clip.id;
            const duracao = formatarDuracao(duracaoDoCorte(clip));

            return (
              <motion.li
                key={clip.id}
                data-clip-id={clip.id}
                className="w-[82vw] shrink-0 snap-center sm:w-[60vw] md:w-auto"
                initial={{ opacity: 0, y: deslocamentoEntrada(reduzido, motionTokens.distancia.lg) }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={viewportPadrao}
                transition={{
                  duration: duracaoEntrada(reduzido, motionTokens.duration.lenta),
                  ease: motionTokens.easing.suave,
                  delay: reduzido ? 0 : index * motionTokens.stagger,
                }}
              >
                {/* O cartão inteiro é o alvo de toque: o link do título se
                    estica por cima dele (ver "after:" mais abaixo). O player e
                    o botão de som ficam acima dessa camada para continuarem
                    clicáveis. O anel de foco é do cartão, não do texto. */}
                <motion.article
                  className="group/card relative flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#202863]/10 bg-white transition-colors duration-300 hover:border-[#2f6be6]/40 focus-within:ring-2 focus-within:ring-[#2f6be6] focus-within:ring-offset-2 motion-reduce:transition-none"
                  animate={{
                    // O cartão em foco ganha um leve avanço, para ficar claro
                    // qual deles está tocando.
                    scale: ativo && !reduzido ? 1 : motionTokens.escala.sutil,
                  }}
                  transition={{
                    duration: duracaoEntrada(reduzido, motionTokens.duration.normal),
                    ease: motionTokens.easing.suave,
                  }}
                >
                  <div
                    className={`relative aspect-video w-full overflow-hidden bg-[#101d70] ${
                      // Com o player montado, a área do vídeo sobe acima da
                      // camada do link: senão os controles do YouTube ficariam
                      // inalcançáveis depois de ligar o som.
                      ativo ? 'z-10' : ''
                    }`}
                  >
                    {/* A miniatura fica sempre montada: é ela que segura o
                        espaço e evita o salto de layout quando o player entra. */}
                    <img
                      src={miniaturaDoClipe(clip.videoId)}
                      alt=""
                      width={480}
                      height={360}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />

                    {ativo && (
                      <iframe
                        key={somLigado ? 'som' : 'mudo'}
                        src={urlDoPlayer(clip, { mudo: !somLigado })}
                        title={titulo}
                        allow="autoplay; encrypted-media; picture-in-picture"
                        allowFullScreen
                        loading="lazy"
                        className="absolute inset-0 h-full w-full border-0"
                      />
                    )}

                    <span className="pointer-events-none absolute bottom-2 right-2 rounded bg-black/75 px-1.5 py-0.5 text-xs font-medium tabular-nums text-white">
                      {duracao}
                    </span>

                    {ativo && (
                      <button
                        type="button"
                        onClick={() => alternarSom(clip.id)}
                        aria-pressed={somLigado}
                        className="absolute bottom-2 left-2 z-20 inline-flex h-11 min-w-11 items-center justify-center rounded-full bg-black/75 px-3 text-sm font-semibold text-white backdrop-blur transition-colors duration-200 hover:bg-black/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        <span aria-hidden="true">{somLigado ? '🔊' : '🔇'}</span>
                        <span className="sr-only">{somLigado ? textos.desativarSom : textos.ativarSom}</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col gap-2 p-5">
                    {/* Crédito de canal: só nas participações fora do canal
                        dele, para não dar a entender que tudo é material
                        próprio. */}
                    {clip.canal && (
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#2f6be6]">
                        <span className="sr-only">{textos.participacaoEm} </span>
                        {clip.canal}
                      </p>
                    )}
                    <h3 className="text-base font-bold leading-snug text-[#101d70]">
                      <a
                        href={urlDoClipe(clip)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline decoration-[#2f6be6]/30 decoration-2 underline-offset-4 transition-colors duration-200 after:absolute after:inset-0 after:content-[''] group-hover/card:decoration-[#2f6be6] focus-visible:outline-none motion-reduce:transition-none"
                      >
                        {titulo}
                        <span className="sr-only"> — {textos.novaAba}</span>
                      </a>
                    </h3>
                    {ativo && (
                      <span className="sr-only" role="status">
                        {textos.emFoco}
                      </span>
                    )}
                  </div>
                </motion.article>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
