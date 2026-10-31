import { useMemo } from 'react';

interface DottedWaveProps {
  className?: string;
  color: string;
  /*
   * valley: desce no centro e sobe nas pontas (a malha dourada do pé do painel).
   * crest: desce do canto para dentro do painel (a malha azul do canto superior).
   */
  shape: 'valley' | 'crest';
}

const WIDTH = 1000;
// Mesma proporção do espaço que cada onda ocupa no CSS (aspect-ratio), para os pontos ficarem redondos.
const HEIGHTS = { valley: 170, crest: 300 } as const;
const ROWS = 14;
const COLUMNS = 72;

const curve = (shape: DottedWaveProps['shape'], t: number, depth: number) => {
  if (shape === 'valley') {
    // Cosseno: alto nas duas pontas, baixo no meio; as linhas de trás ficam mais rasas.
    // Camadas cada vez mais afastadas (perspectiva), como na malha da referência.
    const valley = -Math.cos(t * Math.PI * 2) * (52 - depth * 26);
    const ripple = Math.sin(t * Math.PI * 4 + depth * 2.6) * 9;
    return 60 + Math.pow(depth, 1.35) * 105 + valley + ripple;
  }
  // Desce do canto superior direito para a esquerda, com uma ondulação larga.
  const slope = (1 - t) * 120;
  const ripple = Math.sin(t * Math.PI * 3 + depth * 1.8) * 22;
  return 20 + depth * 150 + slope * (0.6 + depth * 0.4) + ripple;
};

/**
 * Malha pontilhada em forma de onda, como uma superfície vista de lado: linhas
 * ao longo da onda, linhas cruzando de uma camada à outra e pontos nos
 * cruzamentos. Puramente decorativa, atrás do conteúdo.
 */
export default function DottedWave({ className, color, shape }: DottedWaveProps) {
  const grid = useMemo(() => {
    const rows: Array<Array<[number, number]>> = [];
    for (let row = 0; row < ROWS; row += 1) {
      const depth = row / (ROWS - 1);
      const points: Array<[number, number]> = [];
      for (let column = 0; column <= COLUMNS; column += 1) {
        // Camadas alternadas deslocadas meia casa: os pontos não formam colunas.
        const t = Math.min(1, (column + (row % 2) * 0.5) / COLUMNS);
        points.push([Number((t * WIDTH).toFixed(1)), Number(curve(shape, t, depth).toFixed(1))]);
      }
      rows.push(points);
    }
    return rows;
  }, [shape]);

  const toPoints = (points: Array<[number, number]>) => points.map(([x, y]) => `${x},${y}`).join(' ');

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHTS[shape]}`} preserveAspectRatio="none" className={className} aria-hidden="true">
      {/* linhas cruzando as camadas na diagonal (a outra direção da malha) */}
      <g stroke={color} strokeWidth="0.5" opacity="0.16" fill="none">
        {Array.from({ length: Math.ceil((COLUMNS + ROWS) / 3) }, (_, index) => index * 3 - ROWS).map((start) => {
          const points = grid
            .map((row, depth) => row[start + depth])
            .filter((point): point is [number, number] => Boolean(point));
          return points.length > 1 ? <polyline key={start} points={toPoints(points)} vectorEffect="non-scaling-stroke" /> : null;
        })}
      </g>
      {grid.map((points, row) => {
        // As camadas do fundo da malha somem aos poucos.
        const fade = 0.3 + 0.7 * (1 - row / (ROWS - 1));
        return (
          <g key={row} opacity={fade}>
            <polyline points={toPoints(points)} fill="none" stroke={color} strokeWidth="0.7" opacity="0.5" vectorEffect="non-scaling-stroke" />
            {points.map(([x, y], column) =>
              column % 2 === 0 ? <circle key={column} cx={x} cy={y} r="1.6" fill={color} /> : null,
            )}
          </g>
        );
      })}
    </svg>
  );
}
