import type { Locale } from './config';

/*
 * Textos do rodapé geral (components/layout/SiteFooter.astro). Ficam aqui, e
 * não em translations.ts, porque o rodapé é do layout, não de uma página.
 */
export interface FooterTranslations {
  label: string;
  tagline: string;
  columns: { site: string; lab: string; where: string };
  links: {
    home: string;
    people: string;
    projects: string;
    publications: string;
    memorial: string;
    portal: string;
    join: string;
    partner: string;
  };
  address: string[];
  github: string;
  newTab: string;
  rights: string;
  backToTop: string;
}

export const footerTranslations: Record<Locale, FooterTranslations> = {
  en: {
    label: 'Site footer',
    tagline: 'Computer vision and artificial intelligence research laboratory at Universidade Católica Dom Bosco.',
    columns: { site: 'Explore', lab: 'Laboratory', where: 'Where we are' },
    links: {
      home: 'Home',
      people: 'Members',
      projects: 'Projects',
      publications: 'Publications',
      memorial: 'Hemerson Pistori, our founder',
      portal: 'Members portal',
      join: 'Join Inovisão',
      partner: 'Partner with us',
    },
    address: ['Universidade Católica Dom Bosco (UCDB)', 'Campo Grande, Mato Grosso do Sul', 'Brazil'],
    github: 'Inovisão on GitHub',
    newTab: 'opens in a new tab',
    rights: 'Inovisão · UCDB. All rights reserved.',
    backToTop: 'Back to top',
  },
  'pt-BR': {
    label: 'Rodapé do site',
    tagline: 'Laboratório de pesquisa em visão computacional e inteligência artificial da Universidade Católica Dom Bosco.',
    columns: { site: 'Navegue', lab: 'Laboratório', where: 'Onde estamos' },
    links: {
      home: 'Início',
      people: 'Integrantes',
      projects: 'Projetos',
      publications: 'Publicações',
      memorial: 'Hemerson Pistori, nosso fundador',
      portal: 'Área de integrantes',
      join: 'Quero fazer parte',
      partner: 'Seja um parceiro',
    },
    address: ['Universidade Católica Dom Bosco (UCDB)', 'Campo Grande, Mato Grosso do Sul', 'Brasil'],
    github: 'Inovisão no GitHub',
    newTab: 'abre em nova aba',
    rights: 'Inovisão · UCDB. Todos os direitos reservados.',
    backToTop: 'Voltar ao topo',
  },
};
