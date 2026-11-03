import { motion, useReducedMotion } from 'motion/react';
import { FOCUS_RING } from './dashboardUi';

/**
 * Setas do card Demo para passar pelas fases do integrante sem preencher nada:
 * etapas 1 a 4 do cadastro → Integrante Pós-Cadastro → Integrante Completo, e
 * de volta. Só aparece no servidor local, para o AdministradorProgramador (quem
 * decide isso é quem usa o componente).
 */

interface DemoStageNavProps {
  current: string;
  previousLabel: string;
  nextLabel: string;
  // Sem a função, a seta fica desabilitada (início ou fim do caminho).
  onPrevious?: () => void;
  onNext?: () => void;
}

function Arrow({ direction }: { direction: 'previous' | 'next' }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={direction === 'previous' ? 'M19 12H5M11 6l-6 6 6 6' : 'M5 12h14M13 6l6 6-6 6'} />
    </svg>
  );
}

export default function DemoStageNav({ current, previousLabel, nextLabel, onPrevious, onNext }: DemoStageNavProps) {
  const shouldReduceMotion = useReducedMotion();
  const button = `grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[#2f6be6] transition-colors hover:bg-[#eaf0fb] hover:text-[#202863] disabled:cursor-not-allowed disabled:text-[#c3cadb] disabled:hover:bg-transparent ${FOCUS_RING}`;

  return (
    <motion.div
      className="flex items-center gap-1"
      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: shouldReduceMotion ? 0.1 : 0.3, ease: [0.22, 1, 0.36, 1] }}
    >
      <button type="button" onClick={onPrevious} disabled={!onPrevious} aria-label={previousLabel} title={previousLabel} className={button}>
        <Arrow direction="previous" />
      </button>
      <span className="min-w-[7.5rem] whitespace-nowrap px-1 text-center text-[0.72rem] font-bold text-[#101d70]" aria-live="polite">
        {current}
      </span>
      <button type="button" onClick={onNext} disabled={!onNext} aria-label={nextLabel} title={nextLabel} className={button}>
        <Arrow direction="next" />
      </button>
    </motion.div>
  );
}
