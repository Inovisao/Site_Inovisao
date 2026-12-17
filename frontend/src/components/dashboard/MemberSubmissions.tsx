import type { ReactNode } from 'react';
import type { Locale } from '../../i18n/config';
import type { DashboardTranslations } from '../../i18n/translations';
import { comRevisao } from '../../lib/revisao';
import type { StrapiMemberEntity, StrapiProjectEntity, StrapiPublicationEntity } from '../../lib/strapi';
import ManagePanel, { type FieldDef } from './DashboardManage';
import { StatusBadge } from './DashboardReview';

/**
 * Envios de quem não é Host: projetos e publicações que a própria pessoa
 * cadastrou. Tudo nasce pendente; editar o que já está no ar vira um pedido de
 * revisão, e a publicação continua como está até a auditoria decidir (ver
 * backend/src/utils/revision.ts).
 */
interface Props {
  content: DashboardTranslations;
  locale: Locale;
  projects: StrapiProjectEntity[];
  publications: StrapiPublicationEntity[];
  members: StrapiMemberEntity[];
  projectFields: FieldDef[];
  publicationFields: FieldDef[];
  jwt: string;
  onChanged: () => void;
}

export default function MemberSubmissions({
  content,
  locale,
  projects,
  publications,
  members,
  projectFields,
  publicationFields,
  jwt,
  onChanged,
}: Props) {
  const { manage, review } = content;

  const linha = (registro: StrapiProjectEntity | StrapiPublicationEntity) => {
    const situacao = registro.submissionStatus ?? 'pending';
    const revisao = registro.pendingChanges;
    const selo: ReactNode = (
      <>
        <StatusBadge status={situacao} label={review.statusLabels[situacao]} />
        {revisao && (
          <StatusBadge
            status={revisao.status}
            label={revisao.status === 'pending' ? manage.editPendingLabel : manage.editRejectedLabel}
          />
        )}
      </>
    );
    return {
      documentId: registro.documentId,
      label: registro.title,
      badge: selo,
      note: (revisao?.status === 'rejected' ? revisao.reviewNote : registro.reviewNote) ?? undefined,
    };
  };

  const paraEditar = (registros: Array<StrapiProjectEntity | StrapiPublicationEntity>) =>
    new Map(
      registros.map((registro) => [registro.documentId, comRevisao(registro, members) as unknown as Record<string, unknown>]),
    );

  const comum = { locale, labels: manage, stateLabels: content.states, scopeHint: manage.onlyMineHint, jwt, onChanged };

  return (
    <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-5">
      <h3 className="text-lg font-bold text-[#101d70]">{manage.mineHeading}</h3>
      <ManagePanel
        {...comum}
        collection="projects"
        formLabels={manage.projects}
        fields={projectFields}
        rows={projects.map(linha)}
        entityById={paraEditar(projects)}
      />
      <ManagePanel
        {...comum}
        collection="publications"
        formLabels={manage.publications}
        fields={publicationFields}
        rows={publications.map(linha)}
        entityById={paraEditar(publications)}
      />
    </div>
  );
}
