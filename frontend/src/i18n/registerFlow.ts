import type { Locale } from './config';

/*
 * Textos das etapas 3 e 4 da página de cadastro e do modo de visualização do
 * card Demo. Ficam fora de translations.ts por serem de um fluxo só, como
 * memberForm.ts.
 */
export interface RegisterFlowTranslations {
  // Etapa 3: o questionário de integrante (o mesmo "Meu cadastro" do painel).
  registration: {
    heading: string;
    paragraph: string;
    editHeading: string;
    editParagraph: string;
  };
  // Etapa 4: aguardando a análise.
  review: {
    pending: { heading: string; paragraph: string; badge: string };
    // "rejected" no cadastro de pessoa: ajustes solicitados (corrigir e reenviar).
    rejected: { heading: string; paragraph: string; badge: string };
    emailNote: string;
    // Servidor sem provedor de e-mail: ninguém será avisado.
    noEmailNote: string;
    checkNow: string;
    checking: string;
    stillPending: string;
    reviewNoteLabel: string;
    edit: string;
    signOut: string;
    goToPortal: string;
  };
  loading: string;
  loadError: string;
  retry: string;
  // Card Demo (só no servidor local, só para o AdministradorProgramador).
  demo: {
    label: string;
    previewBanner: string;
    previous: string;
    next: string;
    stepOf: string;
    previewEmail: string;
    stages: { trail: string; complete: string };
  };
}

export const registerFlowTranslations: Record<Locale, RegisterFlowTranslations> = {
  en: {
    registration: {
      heading: 'Fill in your registration',
      paragraph: 'Your profile information will be reviewed by the Inovisão coordination and, once approved, shown publicly in the People section of the site, in a card with your details and professional background.',
      editHeading: 'Edit your registration',
      editParagraph: 'Adjust what you need and send it again. It goes back to the review queue.',
    },
    review: {
      pending: {
        heading: 'Registration under review',
        paragraph: 'Your data was submitted and is waiting for review by a coordinator or the Host. You can keep editing it in the meantime.',
        badge: 'Pending',
      },
      rejected: {
        heading: 'Your registration needs changes',
        paragraph: 'The review team asked for some changes. Read the note below, edit your registration and send it again for review.',
        badge: 'Changes requested',
      },
      emailNote: 'You will get an e-mail as soon as your registration is approved. Then the portal opens up.',
      noEmailNote: 'Come back to this page to follow your registration. As soon as it is approved, the portal opens by itself.',
      checkNow: 'Check now',
      checking: 'Checking…',
      stillPending: 'Still under review. Checked just now.',
      reviewNoteLabel: 'Reviewer note',
      edit: 'Edit registration',
      signOut: 'Sign out',
      goToPortal: 'Go to the portal',
    },
    loading: 'Loading your registration…',
    loadError: 'Could not load your registration. Check your connection and try again.',
    retry: 'Try again',
    demo: {
      label: 'Demo',
      previewBanner: 'Preview mode: nothing is saved. Use the arrows to move between the steps.',
      previous: 'Previous step',
      next: 'Next step',
      stepOf: 'Step {step} of 4',
      previewEmail: 'member@example.com',
      stages: { trail: 'Post-registration', complete: 'Complete' },
    },
  },
  'pt-BR': {
    registration: {
      heading: 'Preencha seu cadastro',
      paragraph: 'As informações do seu perfil serão analisadas pela coordenação do Inovisão e, após a aprovação, exibidas publicamente na seção Integrantes do site, em um card com seus dados e detalhes profissionais.',
      editHeading: 'Edite seu cadastro',
      editParagraph: 'Ajuste o que precisar e envie de novo. Ele volta para a fila de análise.',
    },
    review: {
      pending: {
        heading: 'Cadastro em análise',
        paragraph: 'Seus dados foram enviados e aguardam a análise de um coordenador ou do Host. Você pode continuar editando enquanto isso.',
        badge: 'Pendente',
      },
      rejected: {
        heading: 'Seu cadastro precisa de ajustes',
        paragraph: 'A equipe de análise pediu algumas alterações. Veja o parecer abaixo, edite o cadastro e envie de novo para análise.',
        badge: 'Ajustes solicitados',
      },
      emailNote: 'Você receberá um e-mail assim que o cadastro for aprovado. Aí o portal inteiro se abre.',
      noEmailNote: 'Volte a esta página para acompanhar. Assim que o cadastro for aprovado, o portal se abre sozinho.',
      checkNow: 'Verificar agora',
      checking: 'Verificando…',
      stillPending: 'Ainda em análise. Verificado agora mesmo.',
      reviewNoteLabel: 'Parecer da auditoria',
      edit: 'Editar cadastro',
      signOut: 'Sair',
      goToPortal: 'Ir para o portal',
    },
    loading: 'Carregando seu cadastro…',
    loadError: 'Não foi possível carregar seu cadastro. Confira sua conexão e tente de novo.',
    retry: 'Tentar de novo',
    demo: {
      label: 'Demo',
      previewBanner: 'Modo de visualização: nada é salvo. Use as setas para passar pelas etapas.',
      previous: 'Etapa anterior',
      next: 'Próxima etapa',
      stepOf: 'Etapa {step} de 4',
      previewEmail: 'integrante@exemplo.com',
      stages: { trail: 'Pós-cadastro', complete: 'Completo' },
    },
  },
};
