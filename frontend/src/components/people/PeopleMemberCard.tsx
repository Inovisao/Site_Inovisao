import { motion } from 'motion/react';
import type { KeyboardEvent } from 'react';
import type { FormerPeopleMember, PeopleMember } from '../../types/content';
import { useImagem } from '../../lib/useImagem';
import { memberAnchorId } from './memberAnchor';

export type PeopleCardMember = PeopleMember | FormerPeopleMember;

// Partes do card que podem receber o contorno de revisão (o que mudou numa edição).
export type PeopleCardPart = 'photo' | 'name' | 'primary' | 'secondary';
export const CARD_HIGHLIGHT = 'rounded-md ring-2 ring-[#FEB13F] ring-offset-2 ring-offset-white';

type MemberBadgeKind = 'volunteer' | 'graduateResearcher' | 'pibicResearcher' | 'coordinator';

function normalizeRole(role: string) {
  return role
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function memberBadgeKind(role: string): MemberBadgeKind {
  const normalizedRole = normalizeRole(role);

  if (normalizedRole.includes('voluntar') || normalizedRole.includes('volunteer')) {
    return 'volunteer';
  }

  if (normalizedRole.includes('pibic')) {
    return 'pibicResearcher';
  }

  if (normalizedRole.includes('coordenador') || normalizedRole.includes('coordinator')) {
    return 'coordinator';
  }

  return 'graduateResearcher';
}

function MemberBadgeGlyph({ kind }: { kind: MemberBadgeKind }) {
  if (kind === 'graduateResearcher') {
    return (
      <>
        <path strokeLinecap="round" strokeLinejoin="round" d="m3 9 9-5 9 5-9 5-9-5Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 12v4.5c2.85 1.9 7.15 1.9 10 0V12" />
      </>
    );
  }

  if (kind === 'pibicResearcher') {
    return (
      <>
        <circle cx="8" cy="6" r="3.1" />
        <path strokeLinecap="round" d="M3 17.2v-2a5 5 0 0 1 9-3" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12.5 11.6h7.2a.8.8 0 0 1 .8.8v6H9.4z" />
        <path strokeLinecap="round" d="M8.2 19.5h13.6" />
        <path
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="m13.9 14-1.3 1.2 1.3 1.2M16.2 13.8l-1.3 2.9M17.4 14l1.3 1.2-1.3 1.2"
        />
      </>
    );
  }

  if (kind === 'coordinator') {
    return (
      <>
        <circle cx="12" cy="4.2" r="1.9" />
        <path strokeLinecap="round" d="M9.5 8.9a2.5 2.5 0 0 1 5 0" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9.2v1.4M6.3 11.5v-.9h11.4v.9" />
        <circle cx="6.3" cy="14.9" r="1.75" />
        <path strokeLinecap="round" d="M3.9 19.4a2.4 2.4 0 0 1 4.8 0" />
        <circle cx="17.7" cy="14.9" r="1.75" />
        <path strokeLinecap="round" d="M15.3 19.4a2.4 2.4 0 0 1 4.8 0" />
      </>
    );
  }

  return (
    <>
      <circle cx="12" cy="8" r="3.25" />
      <path strokeLinecap="round" d="M5.5 20v-1.25a6.5 6.5 0 0 1 13 0V20" />
    </>
  );
}

const badgeStrokeWidth: Record<MemberBadgeKind, string> = {
  volunteer: '1.8',
  graduateResearcher: '1.8',
  pibicResearcher: '1.6',
  coordinator: '1.4',
};

function MemberBadge({ role }: { role: string }) {
  const kind = memberBadgeKind(role);

  return (
    <span
      className="absolute -right-3 -top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-[#2f6be6] text-white shadow-[0_8px_18px_rgba(47,107,230,0.28)] motion-safe:transition motion-safe:duration-300 motion-safe:ease-out motion-safe:group-hover/current-member:-translate-y-1 motion-safe:group-hover/current-member:scale-105 sm:-right-4 sm:-top-4 sm:h-10 sm:w-10"
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={badgeStrokeWidth[kind]}>
        <MemberBadgeGlyph kind={kind} />
      </svg>
    </span>
  );
}

function MemberPhoto({ member, portraitLabel, highlighted = false }: { member: PeopleCardMember; portraitLabel: string; highlighted?: boolean }) {
  const foto = useImagem(member.image);
  const initials = member.name
    .replace(/^(Prof\.|Dr\.|Dra\.)\s+/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <div className={`relative aspect-[1.04/1] w-full shrink-0 overflow-hidden rounded-lg bg-[#eef3ff] ${highlighted ? CARD_HIGHLIGHT : ''}`}>
      {foto.src ? (
        <img
          {...foto}
          alt={portraitLabel.replace('{name}', member.name)}
          className="h-full w-full object-cover motion-safe:transition motion-safe:duration-500 motion-safe:ease-out motion-safe:group-hover/current-member:scale-[1.04]"
          style={{ objectPosition: member.imagePosition ?? 'center' }}
          loading="lazy"
          decoding="async"
        />
      ) : (
        <div
          role="img"
          aria-label={portraitLabel.replace('{name}', member.name)}
          className="grid h-full w-full place-items-center bg-[linear-gradient(145deg,rgba(32,40,99,0.06),rgba(47,107,230,0.16))] motion-safe:transition motion-safe:duration-500 motion-safe:ease-out motion-safe:group-hover/current-member:contrast-[1.04]"
        >
          <span
            className="logo-icon absolute inset-x-8 top-8 h-16 text-[#202863] opacity-[0.12] motion-safe:transition motion-safe:duration-500 motion-safe:ease-out motion-safe:group-hover/current-member:opacity-[0.18]"
            aria-hidden="true"
          />
          <span className="relative grid h-20 w-20 place-items-center rounded-full border border-white/80 bg-white/70 text-xl font-bold text-[#202863] shadow-sm motion-safe:transition motion-safe:duration-500 motion-safe:ease-out motion-safe:group-hover/current-member:scale-[1.04] motion-safe:group-hover/current-member:bg-white/85">
            {initials}
          </span>
        </div>
      )}
    </div>
  );
}

/*
 * Período de quem já passou pelo laboratório.
 *
 * O cadastro guarda a data inteira e a tela mostrava "2015-03-01 - 2020-12-15",
 * que ninguém lê como data — e em inglês seria lido ao contrário. Mês e ano
 * bastam para a informação que o cartão dá, e saem no idioma da página.
 *
 * O idioma vem do <html lang> em vez de descer por propriedade: este cartão é
 * usado em seis lugares, e todos herdam o mesmo idioma do layout.
 */
export function periodoLegivel(inicio?: string | null, fim?: string | null): string {
  const idioma = typeof document === 'undefined' ? 'pt-BR' : document.documentElement.lang || 'pt-BR';
  // Data sem hora é lida como meia-noite em UTC: no horário do Brasil, o dia 1º
  // ainda era o mês anterior.
  const formato = new Intl.DateTimeFormat(idioma, { month: 'short', year: 'numeric', timeZone: 'UTC' });

  const mostrar = (valor?: string | null) => {
    if (!valor) return '';
    const data = new Date(valor);
    return Number.isNaN(data.getTime()) ? valor : formato.format(data);
  };

  const de = mostrar(inicio);
  const ate = mostrar(fim);
  if (de && ate) return `${de} – ${ate}`;
  return de || ate;
}

interface PeopleMemberCardProps {
  member: PeopleCardMember;
  portraitLabel: string;
  layoutId?: string;
  interactive?: boolean;
  includeAnchorId?: boolean;
  openLabel?: string;
  className?: string;
  onOpen?: () => void;
  // Contorno laranja nas partes alteradas (comparação antes/depois na auditoria).
  highlights?: Partial<Record<PeopleCardPart, boolean>>;
}

export function peopleMemberCardLayoutId(member: PeopleCardMember) {
  const statusPrefix = member.status === 'former' ? 'former-' : '';

  return `people-member-card-${statusPrefix}${memberAnchorId(member.name)}`;
}

export default function PeopleMemberCard({
  member,
  portraitLabel,
  layoutId,
  interactive = false,
  includeAnchorId = true,
  openLabel,
  className = '',
  onOpen,
  highlights = {},
}: PeopleMemberCardProps) {
  const isFormerMember = member.status === 'former';
  const primaryDetail = isFormerMember ? member.academicBackground : member.role;
  const secondaryDetail = isFormerMember ? periodoLegivel(member.startDate, member.endDate) : member.researchArea;

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!interactive || !onOpen) return;

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onOpen();
    }
  };

  return (
    <motion.article
      layoutId={layoutId}
      id={includeAnchorId ? memberAnchorId(member.name) : undefined}
      tabIndex={interactive ? 0 : -1}
      role={interactive ? 'button' : undefined}
      /*
       * Sem aria-label: ele substituía todo o texto do cartão por "Abrir
       * detalhes de Fulano", e quem usa comando de voz dizia o nome que está na
       * tela sem que nada acontecesse. O nome acessível passa a ser o próprio
       * conteúdo, com a ação dita por um texto só para leitores, no fim.
       */
      onClick={interactive ? onOpen : undefined}
      onKeyDown={handleKeyDown}
      className={`group relative flex h-full scroll-mt-28 flex-col overflow-visible rounded-xl border border-[#202863]/[0.08] bg-white p-3 pb-5 shadow-[0_8px_22px_rgba(32,40,99,0.08)] transition duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(32,40,99,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202863] focus-visible:ring-offset-2 ${
        interactive
          ? 'group/current-member cursor-pointer will-change-transform motion-safe:duration-300 motion-safe:hover:-translate-y-2 motion-safe:hover:scale-[1.015] hover:border-[#2f6be6]/30 hover:bg-[#fbfcff] hover:shadow-[0_22px_48px_rgba(32,40,99,0.16),0_0_0_4px_rgba(47,107,230,0.045)] motion-reduce:hover:translate-y-0 motion-reduce:hover:scale-100'
          : ''
      } ${className}`}
    >
      <MemberPhoto member={member} portraitLabel={portraitLabel} highlighted={highlights.photo} />

      <div className="flex min-w-0 flex-1 flex-col px-3 pt-5 sm:px-4">
        <h3 className={`text-[1.08rem] font-bold leading-snug text-[#101d70] sm:text-[1.16rem] ${highlights.name ? `${CARD_HIGHLIGHT} px-1` : ''}`}>{member.name}</h3>
        <p
          className={`${
            isFormerMember
              ? 'mt-2.5 text-[0.92rem] font-normal leading-relaxed text-[#53617c]'
              : 'mt-1.5 text-[0.95rem] font-semibold leading-snug text-[#1256d8]'
          } ${highlights.primary ? `${CARD_HIGHLIGHT} px-1` : ''}`}
        >
          {primaryDetail}
        </p>
        <p
          className={`${
            isFormerMember
              ? 'mt-auto pt-2 text-[0.82rem] leading-snug text-[#5a6a92]'
              : 'mt-2.5 text-[0.9rem] leading-relaxed text-[#53617c]'
          } ${highlights.secondary ? `${CARD_HIGHLIGHT} px-1` : ''}`}
        >
          {secondaryDetail}
        </p>
      </div>

      {!isFormerMember && <MemberBadge role={member.role} />}
      {/* A ação do cartão, para quem não vê que ele é clicável. Vai no fim: o
          leitor anuncia primeiro quem é a pessoa, depois o que dá para fazer. */}
      {interactive && openLabel && <span className="sr-only">{openLabel}</span>}
    </motion.article>
  );
}
