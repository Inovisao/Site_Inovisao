import type { FormerPeopleMember } from '../../i18n/translations';

interface FormerMembersSectionProps {
  heading: string;
  members: FormerPeopleMember[];
  portraitLabel: string;
}

function initialsFor(name: string) {
  return name
    .replace(/^(Prof\.|Dr\.|Dra\.)\s+/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

function FormerMemberPhoto({ member, portraitLabel }: { member: FormerPeopleMember; portraitLabel: string }) {
  return (
    <div className="relative aspect-[1.04/1] w-full shrink-0 overflow-hidden rounded-lg bg-[#eef3ff]">
      {member.image ? (
        <img
          src={member.image}
          alt={portraitLabel.replace('{name}', member.name)}
          className="h-full w-full object-cover"
          style={{ objectPosition: member.imagePosition ?? 'center' }}
          loading="lazy"
          decoding="async"
        />
      ) : (
        <div
          role="img"
          aria-label={portraitLabel.replace('{name}', member.name)}
          className="grid h-full w-full place-items-center bg-[linear-gradient(145deg,rgba(32,40,99,0.05),rgba(47,107,230,0.13))]"
        >
          <span className="logo-icon absolute inset-x-8 top-8 h-16 text-[#202863] opacity-[0.10]" aria-hidden="true" />
          <span className="relative grid h-20 w-20 place-items-center rounded-full border border-white/80 bg-white/70 text-xl font-bold text-[#202863] shadow-sm">
            {initialsFor(member.name)}
          </span>
        </div>
      )}
    </div>
  );
}

function FormerMemberCard({ member, portraitLabel }: { member: FormerPeopleMember; portraitLabel: string }) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-[#202863]/[0.08] bg-white p-3 pb-5 shadow-[0_8px_22px_rgba(32,40,99,0.08)] transition duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(32,40,99,0.12)]">
      <FormerMemberPhoto member={member} portraitLabel={portraitLabel} />

      <div className="flex min-w-0 flex-1 flex-col px-3 pt-5 sm:px-4">
        <h3 className="text-[1.08rem] font-bold leading-snug text-[#101d70] sm:text-[1.16rem]">{member.name}</h3>
        <p className="mt-2.5 text-[0.92rem] leading-relaxed text-[#53617c]">{member.academicBackground}</p>
        <p className="mt-auto pt-2 text-[0.82rem] leading-snug text-[#8390ab]">
          {member.startDate} - {member.endDate}
        </p>
      </div>
    </article>
  );
}

export default function FormerMembersSection({ heading, members, portraitLabel }: FormerMembersSectionProps) {
  return (
    <section className="mt-14 border-t border-[#202863]/10 pt-10 sm:mt-16 sm:pt-12" aria-labelledby="former-members-heading">
      <h2
        id="former-members-heading"
        className="text-left text-2xl font-bold tracking-normal text-[#101d70] sm:text-3xl"
      >
        {heading}
      </h2>

      {members.length > 0 && (
        <div className="mx-auto mt-8 grid max-w-[1480px] grid-cols-[minmax(0,335px)] justify-center gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {members.map((member) => (
            <FormerMemberCard key={member.name} member={member} portraitLabel={portraitLabel} />
          ))}
        </div>
      )}
    </section>
  );
}
