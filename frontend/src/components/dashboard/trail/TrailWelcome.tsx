import type { MouseEvent } from 'react';
import type { DashboardTranslations } from '../../../i18n/translations';
import { FOCUS_RING, Reveal } from '../dashboardUi';
import type { TrailWelcome } from './trailCatalog';
import { Icon } from './TrailVisuals';
import WelcomeArt from './WelcomeArt';

/*
 * "Boas-vindas ao Inovisão": card de entrada da leitura institucional, logo
 * abaixo dos indicadores da trilha. A ilustração (notebook, livros e planta)
 * vive em WelcomeArt.tsx: ao passar o mouse sobre ela, o notebook acorda.
 */

// Medidas fluidas: o valor máximo é o da referência em 1600px (1vw = 16px).
const fluid = {
  art: 'md:w-[clamp(240px,21vw,330px)]',
  title: 'text-[clamp(1.35rem,1.95vw,1.95rem)]',
  body: 'text-[clamp(0.9rem,1.06vw,1.06rem)]',
  chip: 'h-[clamp(32px,2.25vw,36px)] text-[clamp(0.8rem,0.9vw,0.9rem)]',
  chipIcon: 'h-[clamp(16px,1.2vw,19px)] w-[clamp(16px,1.2vw,19px)]',
};

export default function TrailWelcomeCard({
  content,
  welcome,
  comingSoon,
}: {
  content: DashboardTranslations['trail']['welcome'];
  welcome: TrailWelcome;
  comingSoon: string;
}) {
  const chipClass = `inline-flex items-center gap-2 whitespace-nowrap rounded-[10px] border border-[#e3e6f2] bg-white/75 px-[clamp(0.65rem,0.9vw,0.9rem)] font-semibold text-[#1b2559] ${fluid.chip}`;
  const ctaClass = `inline-flex h-[clamp(42px,2.75vw,44px)] shrink-0 items-center justify-center gap-3 whitespace-nowrap rounded-[8px] bg-[#13206f] px-[clamp(1.1rem,1.4vw,1.4rem)] text-[clamp(0.92rem,1.06vw,1.06rem)] font-semibold text-white shadow-[0_10px_22px_-12px_rgba(19,32,111,0.7)] transition duration-200 hover:bg-[#1c2c8a] ${FOCUS_RING}`;
  const ctaInner = (
    <>
      {content.cta}
      <Icon.arrowRight className="h-[clamp(16px,1.25vw,20px)] w-[clamp(16px,1.25vw,20px)]" strokeWidth={2.2} />
    </>
  );

  return (
    <Reveal
      delay={0.12}
      className="mt-[clamp(1.25rem,1.6vw,1.6rem)] overflow-hidden rounded-[16px] border border-[#e3e5f3] bg-[linear-gradient(100deg,#fbfbff_0%,#f6f6fe_45%,#f0f0fc_100%)] shadow-[0_1px_2px_rgba(16,29,112,0.03),0_14px_34px_-24px_rgba(16,29,112,0.28)]"
    >
      <section aria-labelledby="trail-welcome-heading" className="flex flex-col md:flex-row md:items-center">
        {/* A ilustração encosta na borda esquerda do card, como na referência. */}
        <div className={`mx-auto w-full max-w-[330px] shrink-0 md:mx-0 md:max-w-none ${fluid.art}`}>
          <WelcomeArt />
        </div>
        <span aria-hidden="true" className="hidden w-px shrink-0 self-stretch bg-[#dfe2ee] md:my-[clamp(1rem,1.6vw,1.6rem)] md:ml-[clamp(0.75rem,2.1vw,2.1rem)] md:block" />

        <div className="flex min-w-0 flex-1 flex-col gap-5 px-5 pb-6 pt-1 md:py-[clamp(0.85rem,1vw,1rem)] md:pl-[clamp(1.25rem,2.25vw,2.25rem)] md:pr-[clamp(1.25rem,1.5vw,1.5rem)] xl:flex-row xl:items-center xl:gap-[clamp(1.5rem,3vw,3rem)]">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-3 text-[clamp(0.72rem,0.8vw,0.8rem)] font-bold uppercase tracking-[0.2em] text-[#2c3557]">
              <span aria-hidden="true" className="h-[clamp(18px,1.4vw,22px)] w-1 rounded-full bg-[#f5c21b]" />
              {content.eyebrow}
            </p>
            <h3 id="trail-welcome-heading" className={`mt-[clamp(0.5rem,0.7vw,0.7rem)] font-extrabold leading-tight text-[#101d70] ${fluid.title}`}>
              {content.heading}
            </h3>
            <p className={`mt-[clamp(0.35rem,0.5vw,0.5rem)] max-w-[40rem] leading-[1.5] text-[#3b4566] ${fluid.body}`}>{content.paragraph}</p>
            <ul className="mt-[clamp(0.75rem,1.1vw,1.1rem)] flex flex-wrap gap-[clamp(0.5rem,1.25vw,1.25rem)]">
              <li className={chipClass}>
                <Icon.openBook className={fluid.chipIcon} />
                {content.reading}
              </li>
              <li className={chipClass}>
                <Icon.clock className={fluid.chipIcon} />
                {content.minutes.replace('{count}', String(welcome.estimatedMinutes))}
              </li>
              <li className={chipClass}>
                <Icon.document className={fluid.chipIcon} />
                {content.material}
              </li>
            </ul>
          </div>

          {/* Entrada da apresentação institucional: enquanto ela não existe, avisa "Em breve". */}
          {welcome.url ? (
            <a href={welcome.url} className={`${ctaClass} self-start xl:self-center`}>
              {ctaInner}
            </a>
          ) : (
            <button
              type="button"
              aria-disabled
              title={comingSoon}
              onClick={(event: MouseEvent) => event.preventDefault()}
              className={`${ctaClass} self-start xl:self-center`}
            >
              {ctaInner}
            </button>
          )}
        </div>
      </section>
    </Reveal>
  );
}
