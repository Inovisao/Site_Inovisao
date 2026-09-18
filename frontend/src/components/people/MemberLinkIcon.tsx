import type { MemberLink } from '../../types/content';
import { getLinkType } from '../../lib/memberLinks';

export function LinkIcon({ link }: { link: Pick<MemberLink, 'href' | 'kind'> }) {
  const kind = getLinkType(link);

  if (kind === 'orcid') {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M7 10v7m0-10v1m4 2v7h2a3.5 3.5 0 0 0 0-7z" />
      </svg>
    );
  }

  if (kind === 'github') {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9 19c-4 1.2-4-2-5.5-2.4M15 22v-3.4c0-1 .2-1.7-.5-2.4 2.7-.3 5.5-1.4 5.5-6A4.7 4.7 0 0 0 18.7 7c.1-.4.5-1.9-.2-3.2 0 0-1.1-.4-3.5 1.3a12 12 0 0 0-6 0C6.6 3.4 5.5 3.8 5.5 3.8 4.8 5.1 5.2 6.6 5.3 7A4.7 4.7 0 0 0 4 10.2c0 4.6 2.8 5.7 5.5 6-.7.7-.7 1.5-.5 2.4V22"
        />
      </svg>
    );
  }

  if (kind === 'linkedin') {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M7 10v8M7 6.5v.1M11 18v-4.4c0-2.1 1.2-3.6 3.2-3.6 1.9 0 2.8 1.2 2.8 3.6V18"
        />
        <rect x="4" y="4" width="16" height="16" rx="3" />
      </svg>
    );
  }

  if (kind === 'instagram') {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-[18px] w-[18px] shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <rect x="4" y="4" width="16" height="16" rx="5" />
        <circle cx="12" cy="12" r="3.2" />
        <path strokeLinecap="round" d="M16.8 7.3h.1" />
      </svg>
    );
  }

  if (kind === 'lattes') {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 4.5h8.5L18 8v11.5H6z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M14.5 4.5V8H18M9 12h6M9 15.5h4.5" />
      </svg>
    );
  }

  if (kind === 'youtube') {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-[18px] w-[18px] shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <rect x="3" y="6" width="18" height="12" rx="3.2" />
        <path strokeLinecap="round" strokeLinejoin="round" d="m10.4 9.4 4.6 2.6-4.6 2.6z" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 13a5 5 0 0 0 7.1 0l1.4-1.4a5 5 0 0 0-7.1-7.1l-.8.8" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M14 11a5 5 0 0 0-7.1 0l-1.4 1.4a5 5 0 0 0 7.1 7.1l.8-.8" />
    </svg>
  );
}
