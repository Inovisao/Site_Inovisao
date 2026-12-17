import type { ReactNode } from 'react';
import type { Locale } from '../../i18n/config';
import type { Member } from '../../types/content';
import PeopleMemberCard, { CARD_HIGHLIGHT, type PeopleCardPart } from '../people/PeopleMemberCard';
import { AnimatedPublicLink, BirthdayTooltip, firstNameFor } from '../people/PeopleMemberDetailsOverlay';
import { calculateAge, getPeoplePublicDetails, isBirthdayToday, peopleDetailsLabels } from '../people/peopleDetailsData';

/**
 * O perfil de uma pessoa como o site público mostra — o card de Integrantes e
 * o painel de informações — só que fixo na página, sem o modal. Serve à aba
 * Perfil do integrante e à comparação antes/depois na auditoria, onde as
 * partes alteradas ganham o contorno laranja de revisão.
 */

// Partes do painel de informações que podem ser destacadas.
export type ProfileDetailPart = 'age' | 'bio' | 'links';
export interface ProfileHighlights {
  card: Partial<Record<PeopleCardPart, boolean>>;
  details: Partial<Record<ProfileDetailPart, boolean>>;
}

// De campo do cadastro para a parte do card/painel que ele altera.
const CARD_PART_BY_FIELD: Record<string, PeopleCardPart> = {
  photo: 'photo',
  photoPosition: 'photo',
  name: 'name',
  sex: 'name',
  role: 'primary',
  roleEn: 'primary',
  category: 'primary',
  researcherStage: 'primary',
  academicBackground: 'primary',
  academicBackgroundEn: 'primary',
  researchArea: 'secondary',
  researchAreaEn: 'secondary',
  startDate: 'secondary',
  endDate: 'secondary',
};
const DETAIL_PART_BY_FIELD: Record<string, ProfileDetailPart> = {
  birthDate: 'age',
  birthDateHidden: 'age',
  bio: 'bio',
  bioEn: 'bio',
  bioOptOut: 'bio',
  links: 'links',
};

export function profileHighlights(changedFields: string[]): ProfileHighlights {
  const highlights: ProfileHighlights = { card: {}, details: {} };
  for (const field of changedFields) {
    if (CARD_PART_BY_FIELD[field]) highlights.card[CARD_PART_BY_FIELD[field]] = true;
    if (DETAIL_PART_BY_FIELD[field]) highlights.details[DETAIL_PART_BY_FIELD[field]] = true;
    // Situação (ativo/egresso) troca função e área por formação e período: o card inteiro muda.
    if (field === 'status') Object.assign(highlights.card, { primary: true, secondary: true });
  }
  return highlights;
}

interface MemberProfileViewProps {
  member: Member;
  locale: Locale;
  portraitLabel: string;
  shouldReduceMotion: boolean | null;
  highlights?: ProfileHighlights;
  // Canto superior direito do painel (o lápis de edição, por exemplo).
  action?: ReactNode;
  // Sem painel lateral quando não há nada além do card.
  compact?: boolean;
}

export default function MemberProfileView({
  member,
  locale,
  portraitLabel,
  shouldReduceMotion,
  highlights = { card: {}, details: {} },
  action,
  compact = false,
}: MemberProfileViewProps) {
  const labels = peopleDetailsLabels[locale];
  const details = getPeoplePublicDetails(member);
  const hasBio = Boolean(details.bio.trim());
  const visibleLinks = details.links.filter((link) => link.label.trim());
  const age = calculateAge(details.birthDate);
  const hasAge = typeof age === 'number';
  const birthdayToday = hasAge && isBirthdayToday(details.birthDate);
  const isFormer = member.status === 'former';
  const hl = (on?: boolean) => (on ? `${CARD_HIGHLIGHT} px-1.5 py-0.5` : '');

  return (
    // As colunas seguem a largura do lugar, não a da janela: na auditoria o perfil divide a tela com outro.
    <div className="@container">
    <div className={`grid grid-cols-1 items-start gap-5 ${compact ? 'max-w-[335px]' : '@2xl:grid-cols-[minmax(240px,335px)_minmax(0,1fr)]'}`}>
      <PeopleMemberCard member={member} portraitLabel={portraitLabel} includeAnchorId={false} highlights={highlights.card} />

      {!compact && (
        <article className="@container relative flex w-full min-w-0 flex-col rounded-xl border border-[#202863]/[0.08] bg-white p-5 shadow-[0_8px_22px_rgba(32,40,99,0.08)] sm:p-6">
          {action && <div className="absolute right-4 top-4 z-10">{action}</div>}

          <div className={`shrink-0 ${action ? 'pr-12' : ''}`}>
            {!isFormer && <p className={`text-[0.84rem] font-semibold leading-snug text-[#6f7d98] ${hl(highlights.card.primary)}`}>{member.role}</p>}
            <h3 className={`${isFormer ? '' : 'mt-1'} text-2xl font-bold leading-snug text-[#101d70] ${hl(highlights.card.name)}`}>{member.name}</h3>
            {hasAge ? (
              <p className={`mt-1.5 flex items-center gap-1.5 text-[0.82rem] font-medium leading-snug text-[#8b96ad] ${hl(highlights.details.age)}`}>
                {birthdayToday ? (
                  <BirthdayTooltip label={labels.birthdayTooltip(firstNameFor(member.name))} shouldReduceMotion={shouldReduceMotion}>
                    <span>{labels.age(age)}</span>
                    <span aria-hidden="true">🎂</span>
                  </BirthdayTooltip>
                ) : (
                  <span>{labels.age(age)}</span>
                )}
              </p>
            ) : (
              highlights.details.age && <p className={`mt-1.5 inline-block text-[0.82rem] text-[#8b96ad] ${hl(true)}`}>—</p>
            )}
          </div>

          <dl className="mt-6 space-y-5 text-[0.94rem]">
            {(hasBio || highlights.details.bio) && (
              <div className={hl(highlights.details.bio)}>
                <dt className="text-[0.84rem] font-semibold leading-snug text-[#6f7d98]">{labels.about}</dt>
                <dd className="mt-2 leading-relaxed text-[#40527a]">{hasBio ? details.bio : '—'}</dd>
              </div>
            )}

            {(visibleLinks.length > 0 || highlights.details.links) && (
              <div className={hl(highlights.details.links)}>
                <dd className="grid grid-cols-1 gap-2 @sm:grid-cols-2">
                  {visibleLinks.slice(0, 6).map((link) => (
                    <AnimatedPublicLink key={`${link.kind}-${link.label}-${link.href ?? ''}`} link={link} shouldReduceMotion={shouldReduceMotion} />
                  ))}
                  {visibleLinks.length === 0 && <span className="text-sm text-[#8b96ad]">—</span>}
                </dd>
              </div>
            )}
          </dl>
        </article>
      )}
    </div>
    </div>
  );
}
