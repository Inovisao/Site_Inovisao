import { useId, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Locale } from '../../i18n/config';
import { memberFormTranslations } from '../../i18n/memberForm';
import { FOCUS_RING } from './dashboardUi';
import './memberProfileForm.css';

// Arquivo próprio para o cadastro usar a dica sem baixar a ficha inteira do
// painel (MemberProfileForm, o maior pacote do portal).
export default function AreaExamples({ locale, className = 'member-help' }: { locale: Locale; className?: string }) {
  const labels = memberFormTranslations[locale];
  const id = useId();
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);
  const positionAt = (x: number, y: number) =>
    setPosition({
      left: Math.max(12, Math.min(x + 16, window.innerWidth - 332)),
      top: Math.max(12, Math.min(y + 12, window.innerHeight - Math.min(560, window.innerHeight - 24) - 12)),
    });
  return (
    <>
      <button
        type="button"
        className={`${className} ${FOCUS_RING}`}
        aria-label={labels.examples}
        aria-describedby={position ? id : undefined}
        onMouseEnter={(event) => positionAt(event.clientX, event.clientY)}
        onMouseMove={(event) => positionAt(event.clientX, event.clientY)}
        onMouseLeave={() => setPosition(null)}
        onFocus={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          positionAt(rect.right, rect.top);
        }}
        onBlur={() => setPosition(null)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setPosition(null);
        }}
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          positionAt(rect.right, rect.top);
        }}
      >
        ?
      </button>
      {position &&
        createPortal(
          <div id={id} role="tooltip" className="member-examples" style={position}>
            <strong>{labels.examples}</strong>
            <ul>
              {labels.areaExamples.map((example) => (
                <li key={example}>{example}</li>
              ))}
            </ul>
          </div>,
          document.body,
        )}
    </>
  );
}
