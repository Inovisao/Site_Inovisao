import { useEffect, useRef, type PointerEvent } from 'react';
import { createWelcomeArtMotion, LOGO_HIDDEN_SCALE, type WelcomeArtMotion } from './welcomeArtMotion';

/*
 * Ilustração do card "Boas-vindas ao Inovisão": notebook, livros, planta e
 * formas de fundo, desenhados em SVG e fiéis à referência.
 *
 * Cada parte que se mexe é uma camada própria, marcada com `data-art`, e o
 * estado de repouso é o que está desenhado aqui — sem a tela com logo, sem
 * reflexo, com os três risquinhos à mostra. A sequência de passar o mouse está
 * em welcomeArtMotion.ts; este arquivo só desenha e liga o ponteiro a ela.
 */

const NAVY = '#13206f';
const YELLOW = '#f6c22a';
const LEAF = '#1f2d80';

const SCREEN_PATH =
  'M64.1 43.2H141.2Q143.2 43.2 143 45.2L137.2 94.3Q137 96.3 135 96.3H57.9Q55.9 96.3 56.1 94.3L61.9 45.2Q62.1 43.2 64.1 43.2Z';

/*
 * A logo precisa estar "dentro" da tela, não colada reta por cima. A tela do
 * desenho é um paralelogramo exato: topo e base têm a mesma largura e as duas
 * laterais caem com a mesma inclinação (5,8 para a esquerda a cada 49,1 de
 * altura). Um cisalhamento horizontal de mesma inclinação põe a logo no plano da
 * tela. O desenho mostra o notebook girado, com a tela mais estreita do que seria
 * de frente, então a logo também é levemente espremida na horizontal.
 */
const SCREEN_CENTER = { x: 99.55, y: 69.75 }; // centro do paralelogramo (média dos cantos)
const SCREEN_SHEAR_DEG = -6.74; // atan(-5.8 / 49.1)
const LOGO_SQUEEZE = 0.93;

// Logo menor, ocupando cerca de metade da largura da tela. O desenho (720:344) tem o
// centro de massa 0,95% da largura e 1,98% da altura além do centro da caixa; a
// compensação põe o "olho" no centro óptico da tela.
const LOGO_WIDTH = 40;
const LOGO_HEIGHT = (LOGO_WIDTH * 1483) / 3107;

// O arquivo oficial (desenho_inovisao.png, 3654×2505) tem margem transparente em volta
// do símbolo, que ocupa a região (294, 500) de 3107×1483 px. O SVG posiciona o arquivo
// inteiro de modo que só essa região caia sobre a tela, no tamanho de LOGO_WIDTH.
const LOGO_ART = { width: 3654, height: 2505, cropX: 294, cropY: 500, unit: LOGO_WIDTH / 3107 };
const LOGO_X = SCREEN_CENTER.x - LOGO_WIDTH / 2 - 0.0095 * LOGO_WIDTH;
const LOGO_Y = SCREEN_CENTER.y - LOGO_HEIGHT / 2 - 0.0198 * LOGO_HEIGHT;
const LOGO_PLANE = `translate(${SCREEN_CENTER.x} ${SCREEN_CENTER.y}) skewX(${SCREEN_SHEAR_DEG}) scale(${LOGO_SQUEEZE} 1) translate(${-SCREEN_CENTER.x} ${-SCREEN_CENTER.y})`;

export default function WelcomeArt() {
  const rootRef = useRef<HTMLDivElement>(null);
  const motionRef = useRef<WelcomeArtMotion | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const motion = createWelcomeArtMotion(root);
    motionRef.current = motion;
    return () => {
      motion.dispose();
      motionRef.current = null;
    };
  }, []);

  // Só mouse e caneta "passam por cima". No toque a ilustração fica como está,
  // sem sequência que dispare ao rolar a página. O React não repete o enter por
  // movimentos do cursor entre as partes do desenho.
  const onEnter = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') motionRef.current?.enter();
  };
  const onLeave = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') motionRef.current?.leave();
  };

  return (
    <div ref={rootRef} data-welcome-art className="block" onPointerEnter={onEnter} onPointerLeave={onLeave}>
      {/* Desenhada nas coordenadas da referência (card de 132 de altura): o viewBox
          começa na borda esquerda do card e termina antes da divisória. */}
      <svg viewBox="4 0 206 132" className="block aspect-[206/132] w-full" aria-hidden="true">
        <defs>
          <linearGradient id="trail-welcome-book" x1="141.5" x2="160" y1="0" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fcecb3" />
            <stop offset="0.45" stopColor="#fff8e4" />
            <stop offset="1" stopColor="#fffdf6" />
          </linearGradient>
          {/* Reflexo de vidro: miolo branco e flancos lilases translúcidos, para a faixa ser vista sobre a tela clara. */}
          <linearGradient id="trail-welcome-glare" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.3" stopColor="#b0b7f3" stopOpacity="0.2" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.95" />
            <stop offset="0.7" stopColor="#b0b7f3" stopOpacity="0.2" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          {/* A tela recorta o reflexo: nada passa da moldura. */}
          <clipPath id="trail-welcome-screen">
            <path d={SCREEN_PATH} />
          </clipPath>
          {/* Brilho dos risquinhos quando piscam. Região fixa, porque o traço fino não dá caixa para a margem. */}
          <filter id="trail-welcome-glow" filterUnits="userSpaceOnUse" x="20" y="12" width="45" height="45">
            <feGaussianBlur stdDeviation="1.7" />
          </filter>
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

        {/*
          Traços amarelos. Cada um é uma camada com o pivô na ponta mais próxima do
          notebook, para a expansão sair dele. O halo (invisível em repouso) é o brilho.
        */}
        <g stroke={YELLOW} strokeWidth="3.5" strokeLinecap="round">
          {[
            { d: 'M51.2 20.4l2 11.8', pivot: '53.2px 32.2px' },
            { d: 'M35.6 30.2l8.8 7.8', pivot: '44.4px 38px' },
            { d: 'M28.2 47l10.8 1.8', pivot: '39px 48.8px' },
          ].map(({ d, pivot }) => (
            <g key={d} data-art="spark" style={{ transformOrigin: pivot }}>
              <path d={d} data-art="halo" stroke="#ffe08a" strokeWidth="7" filter="url(#trail-welcome-glow)" style={{ opacity: 0 }} />
              <path d={d} />
            </g>
          ))}
        </g>

        {/*
          Notebook. A moldura é uma forma azul-marinho preenchida com a tela
          recortada por cima (não um contorno), para ter a espessura exata da
          referência e encostar na base sem nenhuma fresta.
        */}
        <path d="M61.9 37H144.5Q149 37 148.5 41.5L141.4 102H49.8L56.9 41.5Q57.4 37 61.9 37Z" fill={NAVY} />
        <path d={SCREEN_PATH} fill="#fafaff" />

        {/* Reflexo: uma faixa inclinada que atravessa a tela uma vez; só existe durante o hover. */}
        <g clipPath="url(#trail-welcome-screen)">
          <g data-art="glare" style={{ opacity: 0, translate: '50px 0px' }}>
            <g transform="skewX(-22)">
              <rect x="0" y="20" width="26" height="100" fill="url(#trail-welcome-glare)" />
            </g>
          </g>
        </g>

        {/*
          Símbolo oficial do Inovisão, o mesmo das páginas públicas: desenho_inovisao.webp
          é o PNG original em 1200 px, na mesma proporção. Só a região do símbolo aparece.
        */}
        <g data-art="logo" style={{ opacity: 0, scale: String(LOGO_HIDDEN_SCALE), transformOrigin: `${SCREEN_CENTER.x}px ${SCREEN_CENTER.y}px` }}>
          <g transform={LOGO_PLANE}>
            <image
              href="/imagens/desenho_inovisao.webp"
              x={LOGO_X - LOGO_ART.cropX * LOGO_ART.unit}
              y={LOGO_Y - LOGO_ART.cropY * LOGO_ART.unit}
              width={LOGO_ART.width * LOGO_ART.unit}
              height={LOGO_ART.height * LOGO_ART.unit}
              preserveAspectRatio="none"
            />
          </g>
        </g>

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

        {/*
          Planta: caule fino saindo do livro e três folhas levemente assimétricas.
          O caule gira em torno da base, que fica presa ao livro; cada folha gira
          em torno do ponto onde nasce, por cima do movimento do caule.
        */}
        <g data-art="stem" style={{ transformOrigin: '180.5px 77.2px' }}>
          <g fill="none" stroke={LEAF} strokeLinecap="round">
            <path d="M180.5 77.2C180.6 71 179.9 64 180 58.8" strokeWidth="1.4" />
            <path d="M180.5 71 181.5 69.5" strokeWidth="1.2" />
          </g>
          {[
            { name: 'leaf-a', pivot: '178.9px 65px', at: 'translate(178.9 65) rotate(220)', d: 'M0 0C2.25-5.2 12-5.9 15 0 12 5.5 2.25 4.9 0 0Z', vein: 'M5.3.3Q7.5-.5 9.6-.1' },
            { name: 'leaf-b', pivot: '180.1px 58.8px', at: 'translate(180.1 58.8) rotate(-68)', d: 'M0 0C2.46-4.2 13.1-4.7 16.4 0 13.1 4.5 2.46 4 0 0Z', vein: 'M5.7.2Q8.2-.4 10.5-.1' },
            { name: 'leaf-c', pivot: '181.4px 69.4px', at: 'translate(181.4 69.4) rotate(-35)', d: 'M0 0C2.4-4.6 12.8-5.1 16 0 12.8 4.9 2.4 4.4 0 0Z', vein: 'M5.6.2Q8-.4 10.2-.1' },
          ].map(({ name, pivot, at, d, vein }) => (
            <g key={name} data-art={name} style={{ transformOrigin: pivot }}>
              <path transform={at} d={d} fill={LEAF} />
              {/* Nervura: curta, curva e no meio da folha */}
              <path transform={at} d={vein} fill="none" stroke="#5d6bbd" strokeWidth="0.5" strokeLinecap="round" />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
