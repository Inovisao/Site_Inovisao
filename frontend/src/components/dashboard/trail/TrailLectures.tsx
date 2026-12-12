import { useState } from 'react';
import type { Locale } from '../../../i18n/config';
import { memorialTranslations, YOUTUBE_URL } from '../../../i18n/memorial';
import { MEMORIAL_CLIPS, miniaturaDoClipe, urlDoPlayer, type MemorialClip } from '../../memorial/clips';
import { Reveal } from '../dashboardUi';

/**
 * Aulas do professor Hemerson Pistori dentro da trilha.
 *
 * Os vídeos são os mesmos que o memorial já reúne: estão conferidos na fonte,
 * com título e crédito corretos, e cada um aparece uma vez só no projeto. Em
 * vez de duplicar a lista — que envelheceria em dobro —, esta seção lê dali.
 *
 * O iframe só é montado no clique. Nove players de uma vez passam de 6 MB e
 * carregariam o YouTube em toda visita ao painel; a miniatura pesa poucos KB, e
 * o domínio sem cookie não rastreia quem não deu play.
 */

interface TrailLecturesProps {
  locale: Locale;
  heading: string;
  paragraph: string;
  playLabel: string;
  channelLabel: string;
  externalChannelLabel: string;
}

export default function TrailLectures({
  locale,
  heading,
  paragraph,
  playLabel,
  channelLabel,
  externalChannelLabel,
}: TrailLecturesProps) {
  const [tocando, setTocando] = useState<string | null>(null);
  const titulos = memorialTranslations[locale].clips.titulos;

  // O clipe sem tema é o do destaque do memorial, que não entra em lista.
  const aulas: MemorialClip[] = MEMORIAL_CLIPS.filter((clip) => clip.tema);

  return (
    <section aria-labelledby="trail-lectures-heading">
      <h3 id="trail-lectures-heading" className="text-[1.35rem] font-extrabold leading-tight text-[#101d70]">
        {heading}
      </h3>
      <p className="mt-1.5 max-w-[60ch] text-[0.95rem] leading-relaxed text-[#3b4566]">{paragraph}</p>

      <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {aulas.map((clip, index) => {
          const titulo = titulos[clip.id] ?? clip.id;
          const ativo = tocando === clip.videoId;

          return (
            <Reveal
              as="li"
              key={clip.id}
              delay={(index % 3) * 0.05}
              className="overflow-hidden rounded-[14px] border border-[#e2e6f0] bg-white"
            >
              <div className="relative aspect-video bg-[#101d70]">
                {ativo ? (
                  <iframe
                    src={urlDoPlayer(clip, { mudo: false })}
                    title={titulo}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="absolute inset-0 h-full w-full"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setTocando(clip.videoId)}
                    className="group absolute inset-0 h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
                  >
                    {/* Decorativa: quem nomeia o botão é o texto abaixo. */}
                    <img
                      src={miniaturaDoClipe(clip.videoId)}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover opacity-90 transition group-hover:opacity-100"
                    />
                    <span className="absolute inset-0 grid place-items-center">
                      <span className="grid h-14 w-14 place-items-center rounded-full bg-black/55 text-white transition group-hover:bg-black/70">
                        <svg viewBox="0 0 24 24" className="ml-1 h-6 w-6" fill="currentColor" aria-hidden="true">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </span>
                    </span>
                    <span className="sr-only">
                      {playLabel} {titulo}
                    </span>
                  </button>
                )}
              </div>

              <div className="p-3.5">
                <p className="text-[0.95rem] font-bold leading-snug text-[#101d70]">{titulo}</p>
                <p className="mt-1 text-[0.8rem] text-[#5a6a92]">
                  {clip.canal ? externalChannelLabel.replace('{canal}', clip.canal) : channelLabel}
                </p>
              </div>
            </Reveal>
          );
        })}
      </ul>

      <a
        href={YOUTUBE_URL}
        target="_blank"
        rel="noreferrer"
        // min-h-11: o link fecha a seção e fica solto; sem altura mínima, o
        // alvo tem a altura da letra (22px) e erra no toque.
        className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-[0.9rem] font-bold text-[#2f6be6] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f6be6] focus-visible:ring-offset-2"
      >
        {channelLabel}
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h13m0 0-5-5m5 5-5 5" />
        </svg>
      </a>
    </section>
  );
}
