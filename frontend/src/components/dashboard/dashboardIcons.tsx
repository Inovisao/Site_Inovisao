export type DashboardIcon = 'projects' | 'members' | 'formerMembers' | 'events';

export type DashboardEntityKind = 'project' | 'member' | 'event' | 'publication';

/**
 * Ícones do painel em traço, no mesmo desenho dos que já existem em
 * PeopleDirectory/PeopleMemberCard (viewBox 24, fill none, stroke currentColor).
 */
export function DashboardGlyph({ icon }: { icon: DashboardIcon }) {
  if (icon === 'projects') {
    return (
      <>
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4 7.5A1.5 1.5 0 0 1 5.5 6h3.2l1.6 2h8.2A1.5 1.5 0 0 1 20 9.5v8A1.5 1.5 0 0 1 18.5 19h-13A1.5 1.5 0 0 1 4 17.5z"
        />
        <path strokeLinecap="round" d="M8 13h8" />
      </>
    );
  }

  if (icon === 'members') {
    return (
      <>
        <circle cx="8" cy="9" r="3" />
        <circle cx="16" cy="9" r="3" />
        <path strokeLinecap="round" d="M3.5 19a4.5 4.5 0 0 1 9 0" />
        <path strokeLinecap="round" d="M11.5 19a4.5 4.5 0 0 1 9 0" />
      </>
    );
  }

  if (icon === 'formerMembers') {
    return (
      <>
        <circle cx="12" cy="8" r="3.2" />
        <path strokeLinecap="round" d="M5.5 20v-1.25a6.5 6.5 0 0 1 13 0V20" />
        <path strokeLinecap="round" d="M3 4.5 21 19.5" />
      </>
    );
  }

  return (
    <>
      <rect x="4" y="5.5" width="16" height="14" rx="2" />
      <path strokeLinecap="round" d="M4 10h16M9 3.5v4M15 3.5v4" />
    </>
  );
}

export function EntityGlyph({ kind }: { kind: DashboardEntityKind }) {
  if (kind === 'member') return <DashboardGlyph icon="members" />;
  if (kind === 'event') return <DashboardGlyph icon="events" />;
  if (kind === 'publication') {
    return (
      <>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5H7.2A1.7 1.7 0 0 0 5.5 6.2v11.6a1.7 1.7 0 0 0 1.7 1.7h9.6a1.7 1.7 0 0 0 1.7-1.7V9.5z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5v5h5" />
        <path strokeLinecap="round" d="M9 13h6M9 16h4" />
      </>
    );
  }
  return <DashboardGlyph icon="projects" />;
}
