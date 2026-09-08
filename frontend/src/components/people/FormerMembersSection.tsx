import { AnimatePresence, motion } from 'motion/react';
import type { FormerPeopleMember } from '../../i18n/translations';
import PeopleMemberCard, { peopleMemberCardLayoutId } from './PeopleMemberCard';

interface FormerMembersSectionProps {
  heading: string;
  members: FormerPeopleMember[];
  portraitLabel: string;
  openLabel: string;
  shouldReduceMotion: boolean | null;
  onOpen: (member: FormerPeopleMember) => void;
}

export default function FormerMembersSection({
  heading,
  members,
  portraitLabel,
  openLabel,
  shouldReduceMotion,
  onOpen,
}: FormerMembersSectionProps) {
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
          <AnimatePresence mode="popLayout" initial={false}>
            {members.map((member) => (
              <motion.div
                layout={!shouldReduceMotion}
                key={member.name}
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.985 }}
                transition={{ duration: shouldReduceMotion ? 0.12 : 0.24, ease: 'easeOut' }}
              >
                <PeopleMemberCard
                  member={member}
                  portraitLabel={portraitLabel}
                  layoutId={shouldReduceMotion ? undefined : peopleMemberCardLayoutId(member)}
                  interactive
                  includeAnchorId={false}
                  openLabel={openLabel.replace('{name}', member.name)}
                  onOpen={() => onOpen(member)}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
