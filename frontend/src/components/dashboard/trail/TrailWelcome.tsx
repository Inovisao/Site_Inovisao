import type { MouseEvent } from 'react';
import type { DashboardTranslations } from '../../../i18n/translations';
import { FOCUS_RING, Reveal } from '../dashboardUi';
import type { TrailWelcome } from './trailCatalog';
import { Icon } from './TrailVisuals';

/*
 * "Boas-vindas ao Inovisão": card de entrada da leitura institucional, logo
 * abaixo dos indicadores da trilha. A ilustração é desenhada em SVG (notebook,
 * livros, planta e formas de fundo), fiel à referência — sem símbolo na tela.
 */

const NAVY = '#13206f';
const YELLOW = '#f6c22a';
const LEAF = '#1f2d80';

// Medidas fluidas: o valor máximo é o da referência em 1600px (1vw = 16px).
const fluid = {
  art: 'md:w-[clamp(240px,21vw,330px)]',
  title: 'text-[clamp(1.35rem,1.95vw,1.95rem)]',
  body: 'text-[clamp(0.9rem,1.06vw,1.06rem)]',
  chip: 'h-[clamp(32px,2.25vw,36px)] text-[clamp(0.8rem,0.9vw,0.9rem)]',
  chipIcon: 'h-[clamp(16px,1.2vw,19px)] w-[clamp(16px,1.2vw,19px)]',
};

// Desenhada nas coordenadas da referência (card de 132 de altura): o viewBox
// começa na borda esquerda do card e termina antes da divisória.
function WelcomeArt() {
  return (
    <svg viewBox="4 0 206 132" className="block aspect-[206/132] w-full" aria-hidden="true">
      <defs>
        <linearGradient id="trail-welcome-book" x1="141.5" x2="160" y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fcecb3" />
          <stop offset="0.45" stopColor="#fff8e4" />
          <stop offset="1" stopColor="#fffdf6" />
        </linearGradient>
      </defs>
      {/*
        Formas lilases de fundo, traçadas do contorno da referência: uma nuvem
        só atrás do notebook e dos livros (lóbulo esquerdo largo, vale, lóbulo
        direito e a saliência mais baixa), o morro à esquerda e a sombra
        rente ao chão.
      */}
      <path
        d="M113 46C112 36 116 25 128 22.5 138 20.5 147 24 152 31 156 33.5 160 33 163 29 167 24.5 173 23 180 23.4 190 24 197 30 197.6 40 198 48 197 54 196.4 59 202 61 207.5 69 207.6 79 207.6 89 201 94 199 99 197.5 104 197 109 196 113H113Z"
        fill="#e3e2fa"
      />
      <path d="M5 112V86C6 78 14 73 24 72.6 36 72.4 46 78 50 88V112Z" fill="#e4e2fa" />
      <ellipse cx="103" cy="113" rx="72" ry="2.6" fill="#e8e8f9" />

      {/* Traços amarelos */}
      <g stroke={YELLOW} strokeWidth="3.5" strokeLinecap="round">
        <path d="M51.2 20.4l2 11.8" />
        <path d="M35.6 30.2l8.8 7.8" />
        <path d="M28.2 47l10.8 1.8" />
      </g>

      {/*
        Notebook. A moldura é uma forma azul-marinho preenchida com a tela
        recortada por cima (não um contorno), para ter a espessura exata da
        referência e encostar na base sem nenhuma fresta.
      */}
      <path d="M61.9 37H144.5Q149 37 148.5 41.5L141.4 102H49.8L56.9 41.5Q57.4 37 61.9 37Z" fill={NAVY} />
      <path
        d="M64.1 43.2H141.2Q143.2 43.2 143 45.2L137.2 94.3Q137 96.3 135 96.3H57.9Q55.9 96.3 56.1 94.3L61.9 45.2Q62.1 43.2 64.1 43.2Z"
        fill="#fafaff"
      />
      <circle cx="100.8" cy="40.1" r="0.9" fill="#8e97e3" />
      {/* Base: fina e longa, em dois tons de azul, com o detalhe central escuro */}
      <path d="M32 101.9H137V110H33.4Q29.2 110 29.2 106.2V104.7Q29.2 101.9 32 101.9Z" fill="#8e97e0" />
      {/* Trecho escuro à direita; o tom claro termina num arredondamento suave, como na referência */}
      <path d="M100 102.5H137V109.4H100Z" fill="#6470cc" />
      <path d="M30 102.5H108.6Q112.2 102.5 112.2 105.95 112.2 109.4 108.6 109.4H30Z" fill="#8e97e0" />
      <path
        d="M32 101.9H137V110H33.4Q29.2 110 29.2 106.2V104.7Q29.2 101.9 32 101.9Z"
        fill="none"
        stroke={NAVY}
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <rect x="67" y="103.4" width="14" height="1.4" rx="0.7" fill={NAVY} />

      {/* Livro de baixo: capa amarela arredondada à esquerda; páginas abrem num "C" */}
      <path d="M140.5 94H168C163.4 94 163.4 109.6 168 109.6H140.5C133.8 109.6 133.8 94 140.5 94Z" fill="#f5bd1f" />
      <path d="M168 94H192V109.6H168C163.4 109.6 163.4 94 168 94Z" fill="#fffaf0" />
      <path d="M170 98.2H192M170 101.6H192M170 105H192" stroke="#f4ebd0" strokeWidth="0.45" />
      <path d="M169 108.3H192" stroke="#e0bf78" strokeWidth="1.4" opacity="0.45" />
      <path d="M140.5 94C133.8 94 133.8 109.6 140.5 109.6M168 94C163.4 94 163.4 109.6 168 109.6" fill="none" stroke={NAVY} strokeWidth="1.6" />

      {/* Livro de cima: quase branco, com o amarelo só junto à curva da esquerda */}
      <path d="M146 77.5H191.5V92.5H146C140 92.5 140 77.5 146 77.5Z" fill="url(#trail-welcome-book)" />
      <path d="M146.6 78.3C141.2 78.3 141.2 91.7 146.6 91.7" fill="none" stroke={YELLOW} strokeWidth="1.8" opacity="0.85" />
      <path d="M168 82.6H191M168 86.4H191" stroke="#f6eed6" strokeWidth="0.45" />
      {/* Risco arredondado amarelo-claro na lateral, no mesmo lugar do "C" do livro de baixo */}
      <path d="M168.6 78.6C165 78.6 165 91.4 168.6 91.4" fill="none" stroke="#f5dc86" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M146 77.5C140 77.5 140 92.5 146 92.5" fill="none" stroke={NAVY} strokeWidth="1.5" />

      {/* Linhas azul-marinho dos livros; entre eles, uma faixa só */}
      <g stroke={NAVY} strokeLinecap="round">
        <path d="M146 77.5H193M140.5 109.6H194" strokeWidth="1.6" />
        <path d="M141 93.3H194" strokeWidth="2.8" />
      </g>

      {/* Planta: caule fino saindo do livro e três folhas levemente assimétricas */}
      <g fill="none" stroke={LEAF} strokeLinecap="round">
        <path d="M180.5 77.2C180.6 71 179.9 64 180 58.8" strokeWidth="1.4" />
        <path d="M180.5 71 181.5 69.5" strokeWidth="1.2" />
      </g>
      <g fill={LEAF}>
        <path transform="translate(178.9 65) rotate(220)" d="M0 0C2.25-5.2 12-5.9 15 0 12 5.5 2.25 4.9 0 0Z" />
        <path transform="translate(180.1 58.8) rotate(-68)" d="M0 0C2.46-4.2 13.1-4.7 16.4 0 13.1 4.5 2.46 4 0 0Z" />
        <path transform="translate(181.4 69.4) rotate(-35)" d="M0 0C2.4-4.6 12.8-5.1 16 0 12.8 4.9 2.4 4.4 0 0Z" />
      </g>
      {/* Nervuras: curtas, curvas e no meio de cada folha */}
      <g fill="none" stroke="#5d6bbd" strokeWidth="0.5" strokeLinecap="round">
        <path transform="translate(178.9 65) rotate(220)" d="M5.3.3Q7.5-.5 9.6-.1" />
        <path transform="translate(180.1 58.8) rotate(-68)" d="M5.7.2Q8.2-.4 10.5-.1" />
        <path transform="translate(181.4 69.4) rotate(-35)" d="M5.6.2Q8-.4 10.2-.1" />
      </g>
    </svg>
  );
}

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
