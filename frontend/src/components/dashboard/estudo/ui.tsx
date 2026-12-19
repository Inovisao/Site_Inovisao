import { Fragment, type ReactNode } from 'react';
import { FOCUS_RING } from '../dashboardUi';
import type { AreaDeEstudo } from './tipos';

/*
 * Peças visuais compartilhadas pelas telas de estudo. O tom segue o resto da
 * trilha: branco, filete fino, azul do laboratório e o amarelo como destaque.
 */

export const CARTAO =
  'rounded-[18px] border border-[#e2e6f0] bg-white shadow-[0_1px_2px_rgba(16,29,112,0.03),0_12px_32px_-22px_rgba(16,29,112,0.22)]';
export const BOTAO_PRIMARIO = `inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-[#13206f] px-5 text-[0.95rem] font-semibold text-white shadow-[0_10px_22px_-14px_rgba(19,32,111,0.8)] transition hover:bg-[#1c2c8a] disabled:cursor-not-allowed disabled:bg-[#9aa3c4] disabled:shadow-none ${FOCUS_RING}`;
export const BOTAO_SECUNDARIO = `inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border border-[#cfd6e6] bg-white px-4 text-[0.92rem] font-semibold text-[#101d70] transition hover:border-[#aab4cf] disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING}`;
export const ROTULO = 'text-[0.78rem] font-bold uppercase tracking-[0.16em] text-[#5a6485]';

/*
 * Texto do conteúdo: `código` entre crases vira fonte monoespaçada e
 * **negrito** entre asteriscos duplos. Nada de HTML vindo do conteúdo.
 */
export function Texto({ children }: { children: string }) {
  const partes = children.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return (
    <>
      {partes.map((parte, i) => {
        if (parte.startsWith('`') && parte.endsWith('`') && parte.length > 2)
          return (
            <code key={i} className="rounded-[5px] bg-[#eef1f9] px-1.5 py-0.5 font-mono text-[0.88em] text-[#13206f] [overflow-wrap:anywhere]">
              {parte.slice(1, -1)}
            </code>
          );
        if (parte.startsWith('**') && parte.endsWith('**') && parte.length > 4)
          return (
            <strong key={i} className="font-bold text-[#101d70]">
              {parte.slice(2, -2)}
            </strong>
          );
        return <Fragment key={i}>{parte}</Fragment>;
      })}
    </>
  );
}

export function BlocoDeCodigo({ children, legenda }: { children: string; legenda?: string }) {
  return (
    <figure className="mt-3 overflow-hidden rounded-[12px] border border-[#1d2550] bg-[#0f1533]">
      {legenda && <figcaption className="border-b border-white/10 px-4 py-2 text-[0.78rem] font-semibold text-[#aab4d6]">{legenda}</figcaption>}
      <pre className="overflow-x-auto px-4 py-3 font-mono text-[0.85rem] leading-[1.6] text-[#e6e9f5]">
        <code>{children}</code>
      </pre>
    </figure>
  );
}

export function BarraDeProgresso({ valor, cor = '#13206f', rotulo }: { valor: number; cor?: string; rotulo: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(valor)));
  return (
    <div role="progressbar" aria-label={rotulo} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="h-2 w-full overflow-hidden rounded-full bg-[#e8ecf6]">
      <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, backgroundColor: cor }} />
    </div>
  );
}

const CAMINHOS: Record<AreaDeEstudo['icone'], ReactNode> = {
  terminal: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="m7 9 3 3-3 3M12.5 15H17" />
    </>
  ),
  git: (
    <>
      <circle cx="6" cy="6" r="2.2" />
      <circle cx="6" cy="18" r="2.2" />
      <circle cx="18" cy="9" r="2.2" />
      <path d="M6 8.2v7.6M18 11.2c0 3.5-4 3.3-10.2 5.4" />
    </>
  ),
  python: (
    <>
      <path d="M12 3c-4 0-4 1.6-4 3v2h4.5v1H6c-2 0-3 1.4-3 4s1 4 3 4h1.5v-2.4c0-1.6 1.3-2.6 3-2.6h4c1.4 0 2.5-1 2.5-2.4V6c0-1.6-1.6-3-6-3Z" />
      <path d="M12 21c4 0 4-1.6 4-3v-2h-4.5v-1H18c2 0 3-1.4 3-4s-1-4-3-4h-1.5" />
    </>
  ),
  visao: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  ia: (
    <>
      <circle cx="5" cy="7" r="1.8" />
      <circle cx="5" cy="17" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="19" cy="7" r="1.8" />
      <circle cx="19" cy="17" r="1.8" />
      <path d="M6.6 7.9 10.4 11M6.6 16.1l3.8-3.1M13.6 11l3.8-3.1M13.6 13l3.8 3.1" />
    </>
  ),
  latex: (
    <>
      <path d="M6 3.5h8l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20V3.5Z" />
      <path d="M14 3.5V8h4M9 12h6M9 15.5h6" />
    </>
  ),
};

export function IconeDaArea({ icone, className = 'h-6 w-6' }: { icone: AreaDeEstudo['icone']; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {CAMINHOS[icone]}
    </svg>
  );
}

export function Check({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

export function Xis({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" className={className} aria-hidden="true">
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
    </svg>
  );
}

export type SituacaoDoItem = 'certo' | 'errado' | 'pendente' | 'bloqueado';

/*
 * Navegador de uma questão (ou tarefa) por página: um quadradinho por item,
 * com a situação de cada um, como o cartão-resposta de uma prova.
 */
export function Navegador({
  rotulo,
  itens,
  atual,
  onIr,
}: {
  rotulo: string;
  itens: SituacaoDoItem[];
  atual: number;
  onIr: (indice: number) => void;
}) {
  return (
    <nav aria-label={rotulo}>
      <ol className="flex flex-wrap gap-1.5">
        {itens.map((situacao, i) => {
          const bloqueado = situacao === 'bloqueado';
          const cor = bloqueado
            ? 'border-dashed border-[#d8deec] bg-[#f6f7fb] text-[#9aa3c4]'
            : situacao === 'certo'
              ? 'border-[#1f8a5b] bg-[#e7f6ee] text-[#14653f]'
              : situacao === 'errado'
                ? 'border-[#c2412d] bg-[#fdecea] text-[#9b2c1d]'
                : 'border-[#d8deec] bg-white text-[#3b4566]';
          const nome = situacao === 'certo' ? 'concluída' : situacao === 'errado' ? 'errada' : bloqueado ? 'bloqueada' : 'pendente';
          return (
            <li key={i}>
              <button
                type="button"
                onClick={() => onIr(i)}
                disabled={bloqueado}
                aria-current={i === atual ? 'step' : undefined}
                aria-label={`${i + 1}, ${nome}`}
                className={`grid h-9 w-9 place-items-center rounded-[9px] border text-[0.85rem] font-bold tabular-nums transition ${cor} ${
                  i === atual ? 'ring-2 ring-[#13206f] ring-offset-2' : bloqueado ? 'cursor-not-allowed' : 'hover:border-[#9aa6c8]'
                } ${FOCUS_RING}`}
              >
                {bloqueado ? <Cadeado className="h-3.5 w-3.5" /> : i + 1}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function Cadeado({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

/*
 * A base de cada página de estudo: sempre no mesmo lugar, colada no pé da
 * tela, com três coisas só: voltar, o requisito do próximo passo (com quanto
 * falta) e o botão de avançar, que só acende quando o requisito está cumprido.
 */
export function BaseDaEtapa({
  voltar,
  avancar,
  requisito,
  progresso,
}: {
  voltar?: { rotulo: string; onClick: () => void };
  avancar?: { rotulo: string; onClick: () => void; liberado: boolean };
  requisito: string | null;
  progresso?: { atual: number; total: number };
}) {
  const pct = progresso && progresso.total ? (100 * Math.min(progresso.atual, progresso.total)) / progresso.total : 0;
  return (
    <div className="sticky bottom-0 z-10 mt-6 -mx-1 rounded-t-[16px] border border-b-0 border-[#e2e6f0] bg-white/95 px-4 py-3 shadow-[0_-12px_28px_-22px_rgba(16,29,112,0.45)] backdrop-blur sm:px-5">
      <div className="flex flex-wrap items-center gap-3">
        {voltar && (
          <button type="button" onClick={voltar.onClick} className={BOTAO_SECUNDARIO}>
            ← {voltar.rotulo}
          </button>
        )}
        <div className="min-w-[12rem] flex-1" aria-live="polite">
          {requisito ? (
            <>
              <p className="flex items-center gap-1.5 text-[0.86rem] font-semibold text-[#3b4566]">
                <Cadeado className="h-3.5 w-3.5 shrink-0 text-[#7a84a6]" />
                <span>{requisito}</span>
              </p>
              {progresso && (
                <div className="mt-1.5 max-w-[320px]">
                  <BarraDeProgresso valor={pct} rotulo="Requisito do próximo passo" />
                </div>
              )}
            </>
          ) : (
            <p className="flex items-center gap-1.5 text-[0.86rem] font-semibold text-[#14653f]">
              <Check className="h-4 w-4" /> Requisito cumprido
            </p>
          )}
        </div>
        {avancar && (
          <button type="button" onClick={avancar.onClick} disabled={!avancar.liberado} className={`${BOTAO_PRIMARIO} ml-auto`}>
            {!avancar.liberado && <Cadeado className="h-4 w-4" />}
            {avancar.rotulo}
          </button>
        )}
      </div>
    </div>
  );
}
