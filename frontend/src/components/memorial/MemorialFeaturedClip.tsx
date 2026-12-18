import { useEffect, useRef, useState } from 'react';
import { m, useInView, useReducedMotion } from 'motion/react';
import {
  duracaoDoCorte,
  formatarDuracao,
  miniaturaDoClipe,
  urlDoClipe,
  urlDoPlayer,
  type MemorialClip,
} from './clips';
import { motionTokens, duracaoEntrada, deslocamentoEntrada } from '../../lib/motion';
import { comMovimento } from '../motion/ComMovimento';

export interface MemorialFeaturedClipTexts {
  eyebrow: string;
  titulo: string;
  descricao: string;
  ativarSom: string;
  desativarSom: string;
  pausar: string;
  retomar: string;
  novaAba: string;
  participacaoEm: string;
  emFoco: string;
}

interface Props {
  clip: MemorialClip;
  textos: MemorialFeaturedClipTexts;
}

/*
 * Um corte só, em destaque, para fechar a seção do legado.
 *
 * Segue as mesmas três regras da grade de cortes: o player só existe enquanto
 * o trecho está na tela, a prévia é muda (nenhum navegador autoriza som sem
 * toque) e quem pede menos movimento não recebe reprodução automática.
 *
 * A diferença é ser um só: aqui basta observar o próprio bloco, sem precisar
 * eleger o mais visível entre vários.
 */
function MemorialFeaturedClip({ clip, textos }: Props) {
  const reduzido = useReducedMotion() ?? false;

  // Guarda de hidratação: no servidor nada está em foco, então o primeiro
  // render do cliente precisa começar igual.
  const [montado, setMontado] = useState(false);
  const [comSom, setComSom] = useState(false);
  const [pausado, setPausado] = useState(false);

  const bloco = useRef<HTMLDivElement>(null);
  const naTela = useInView(bloco, { amount: 0.5 });

  useEffect(() => setMontado(true), []);

  // Sair da tela devolve o corte ao estado mudo, para ele não voltar falando.
  useEffect(() => {
    if (!naTela) setComSom(false);
  }, [naTela]);

  const tocando = montado && naTela && !pausado && !reduzido;
  const duracao = formatarDuracao(duracaoDoCorte(clip));

  return (
    <m.div
      ref={bloco}
      className="mx-auto mt-14 max-w-[52rem] text-left"
      initial={{ opacity: 0, y: deslocamentoEntrada(reduzido, motionTokens.distancia.lg) }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{
        duration: duracaoEntrada(reduzido, motionTokens.duration.lenta),
        ease: motionTokens.easing.suave,
      }}
    >
      <p className="text-sm font-medium tracking-wide text-[#6f7d98]">{textos.eyebrow}</p>
      <h3 className="mt-2 text-xl font-bold leading-snug text-[#101d70] sm:text-2xl">{textos.titulo}</h3>
      <p className="mt-3 text-base leading-relaxed text-[#4a5a7d]">{textos.descricao}</p>

      <div className="relative mt-6 aspect-video w-full overflow-hidden rounded-2xl bg-[#101d70]">
        {/* A miniatura segura o espaço e evita o salto de layout quando o
            player entra; o trecho começa pelo segundo escolhido em clips.ts. */}
        <img
          src={miniaturaDoClipe(clip.videoId)}
          alt=""
          width={480}
          height={360}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />

        {tocando && (
          <iframe
            key={comSom ? 'som' : 'mudo'}
            src={urlDoPlayer(clip, { mudo: !comSom })}
            title={textos.titulo}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            loading="lazy"
            className="absolute inset-0 h-full w-full border-0"
          />
        )}

        <span className="pointer-events-none absolute bottom-3 right-3 rounded bg-black/75 px-2 py-0.5 text-xs font-medium tabular-nums text-white">
          {duracao}
        </span>

        {tocando && (
          <button
            type="button"
            onClick={() => setComSom((s) => !s)}
            aria-pressed={comSom}
            className="absolute bottom-3 left-3 inline-flex h-11 min-w-11 items-center justify-center rounded-full bg-black/75 px-3 text-sm font-semibold text-white backdrop-blur transition-colors duration-200 hover:bg-black/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span aria-hidden="true">{comSom ? '🔊' : '🔇'}</span>
            <span className="sr-only">{comSom ? textos.desativarSom : textos.ativarSom}</span>
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        {/* Exigência da WCAG 2.2.2: o que começa sozinho precisa de um jeito
            visível de parar. */}
        {montado && !reduzido && (
          <button
            type="button"
            onClick={() => setPausado((p) => !p)}
            aria-pressed={pausado}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#202863]/15 bg-white px-5 py-2.5 text-sm font-semibold text-[#101d70] transition-colors duration-200 hover:border-[#2f6be6]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f6be6] focus-visible:ring-offset-2"
          >
            <span aria-hidden="true">{pausado ? '▶' : '❚❚'}</span>
            {pausado ? textos.retomar : textos.pausar}
          </button>
        )}

        <p className="text-sm text-[#6f7d98]">
          {clip.canal && (
            <span>
              {textos.participacaoEm} {clip.canal} ·{' '}
            </span>
          )}
          <a
            href={urlDoClipe(clip)}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-sm font-semibold text-[#101d70] underline decoration-[#2f6be6]/30 decoration-1 underline-offset-4 transition-colors duration-200 hover:decoration-[#2f6be6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f6be6] motion-reduce:transition-none"
          >
            YouTube
            <span className="sr-only"> — {textos.novaAba}</span>
          </a>
        </p>
      </div>

      {tocando && (
        <span className="sr-only" role="status">
          {textos.emFoco}
        </span>
      )}
    </m.div>
  );
}

export default comMovimento(MemorialFeaturedClip);
