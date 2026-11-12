import { useEffect, useMemo, useRef } from 'react';

interface DottedWaveProps {
  className?: string;
  color: string;
  /*
   * valley: desce no centro e sobe nas pontas (a malha dourada do pé do painel).
   * crest: desce do canto para dentro do painel (a malha azul do canto superior).
   */
  shape: 'valley' | 'crest';
  /*
   * Faz a malha ondular devagar, sem parar. Fica parada com "reduzir
   * movimento", com a aba em segundo plano e enquanto estiver fora da tela.
   */
  animated?: boolean;
}

const WIDTH = 1000;
// Mesma proporção do espaço que cada onda ocupa no CSS (aspect-ratio), para os pontos ficarem redondos.
const HEIGHTS = { valley: 170, crest: 300 } as const;
const ROWS = 14;
const COLUMNS = 72;

/*
 * "time" (segundos) desloca as ondulações: com 0 a malha é exatamente a
 * desenhada no primeiro quadro, então ligar a animação não dá salto nenhum.
 */
const curve = (shape: DottedWaveProps['shape'], t: number, depth: number, time = 0) => {
  if (shape === 'valley') {
    // Cosseno: alto nas duas pontas, baixo no meio; as linhas de trás ficam mais rasas.
    // Camadas cada vez mais afastadas (perspectiva), como na malha da referência.
    const valley = -Math.cos(t * Math.PI * 2) * (52 - depth * 26);
    // A ondulação fina corre para a direita; uma marola larga vem no sentido
    // contrário, mais lenta. As duas juntas nunca repetem o mesmo desenho.
    const ripple = Math.sin(t * Math.PI * 4 + depth * 2.6 - time * 0.55) * 9;
    const swell = (Math.sin(t * Math.PI * 2.4 + depth * 4.2 + time * 0.32) - Math.sin(depth * 4.2 + t * Math.PI * 2.4)) * 5;
    return 60 + Math.pow(depth, 1.35) * 105 + valley + ripple + swell;
  }
  // Desce do canto superior direito para a esquerda, com uma ondulação larga.
  const slope = (1 - t) * 120;
  const ripple = Math.sin(t * Math.PI * 3 + depth * 1.8 - time * 0.4) * 22;
  return 20 + depth * 150 + slope * (0.6 + depth * 0.4) + ripple;
};

type Point = [number, number];

const buildGrid = (shape: DottedWaveProps['shape'], time = 0) => {
  const rows: Point[][] = [];
  for (let row = 0; row < ROWS; row += 1) {
    const depth = row / (ROWS - 1);
    const points: Point[] = [];
    for (let column = 0; column <= COLUMNS; column += 1) {
      // Camadas alternadas deslocadas meia casa: os pontos não formam colunas.
      const t = Math.min(1, (column + (row % 2) * 0.5) / COLUMNS);
      points.push([Number((t * WIDTH).toFixed(1)), Number(curve(shape, t, depth, time).toFixed(1))]);
    }
    rows.push(points);
  }
  return rows;
};

const toPoints = (points: Point[]) => points.map(([x, y]) => `${x},${y}`).join(' ');

/*
 * Os pontos de uma camada num único <path>: cada ponto é um traço de
 * comprimento zero com ponta redonda. Um atributo por camada em vez de um
 * <circle> por ponto — é o que deixa a animação leve (14 caminhos, não 500
 * elementos, mudando a cada quadro).
 */
const toDots = (points: Point[]) =>
  points
    .filter((_, column) => column % 2 === 0)
    .map(([x, y]) => `M${x} ${y}h.01`)
    .join('');

const DIAGONAL_STARTS = Array.from({ length: Math.ceil((COLUMNS + ROWS) / 3) }, (_, index) => index * 3 - ROWS);

const diagonal = (grid: Point[][], start: number) =>
  grid.map((row, depth) => row[start + depth]).filter((point): point is Point => Boolean(point));

/**
 * Malha pontilhada em forma de onda, como uma superfície vista de lado: linhas
 * ao longo da onda, linhas cruzando de uma camada à outra e pontos nos
 * cruzamentos. Puramente decorativa, atrás do conteúdo.
 */
export default function DottedWave({ className, color, shape, animated = false }: DottedWaveProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const grid = useMemo(() => buildGrid(shape), [shape]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!animated || !svg) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const lines = Array.from(svg.querySelectorAll<SVGPolylineElement>('[data-wave-line]'));
    const dots = Array.from(svg.querySelectorAll<SVGPathElement>('[data-wave-dots]'));
    const diagonals = Array.from(svg.querySelectorAll<SVGPolylineElement>('[data-wave-diagonal]'));

    let frame = 0;
    let visible = true;
    // O relógio só anda enquanto a malha é desenhada: ao voltar para a tela ela
    // continua de onde parou, em vez de pular para outro ponto da onda.
    let elapsed = 0;
    let last = 0;

    const draw = (now: number) => {
      // Teto de 50 ms por quadro: uma aba que ficou travada não vira um tranco.
      elapsed += Math.min(now - (last || now), 50) / 1000;
      last = now;
      const next = buildGrid(shape, elapsed);
      next.forEach((points, row) => {
        lines[row]?.setAttribute('points', toPoints(points));
        dots[row]?.setAttribute('d', toDots(points));
      });
      diagonals.forEach((line) => line.setAttribute('points', toPoints(diagonal(next, Number(line.dataset.waveDiagonal)))));
      frame = window.requestAnimationFrame(draw);
    };

    const sync = () => {
      window.cancelAnimationFrame(frame);
      last = 0;
      if (visible && !reduceMotion.matches) frame = window.requestAnimationFrame(draw);
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(svg);
    reduceMotion.addEventListener('change', sync);

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      reduceMotion.removeEventListener('change', sync);
    };
  }, [animated, shape]);

  return (
    <svg ref={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHTS[shape]}`} preserveAspectRatio="none" className={className} aria-hidden="true">
      {/* linhas cruzando as camadas na diagonal (a outra direção da malha) */}
      <g stroke={color} strokeWidth="0.5" opacity="0.16" fill="none">
        {DIAGONAL_STARTS.map((start) => {
          const points = diagonal(grid, start);
          return points.length > 1 ? (
            <polyline key={start} data-wave-diagonal={start} points={toPoints(points)} vectorEffect="non-scaling-stroke" />
          ) : null;
        })}
      </g>
      {grid.map((points, row) => {
        // As camadas do fundo da malha somem aos poucos.
        const fade = 0.3 + 0.7 * (1 - row / (ROWS - 1));
        return (
          <g key={row} opacity={fade}>
            <polyline data-wave-line points={toPoints(points)} fill="none" stroke={color} strokeWidth="0.7" opacity="0.5" vectorEffect="non-scaling-stroke" />
            <path data-wave-dots d={toDots(points)} fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          </g>
        );
      })}
    </svg>
  );
}
