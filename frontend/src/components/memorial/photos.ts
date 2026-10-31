/*
 * Fotografias da página de homenagem.
 *
 * Só o que não muda com o idioma mora aqui: caminho e dimensões. O texto
 * alternativo e a legenda ficam em i18n/memorial.ts, junto do fato que cada
 * foto ilustra.
 *
 * As dimensões são as reais do arquivo e vão para os atributos width/height
 * da imagem: sem elas o navegador não reserva o espaço e a página salta
 * enquanto a foto carrega.
 */

export interface MemorialPhoto {
  src: string;
  width: number;
  height: number;
}

export const MEMORIAL_PHOTOS = {
  // Prêmio Fundect Pesquisador Sul-Mato-Grossense, 2023.
  premioFundect: {
    src: '/imagens/memorial/premio-fundect-2023.webp',
    width: 1600,
    height: 1177,
  },
  // Entrega da Medalha Darcy Ribeiro, 2023.
  medalhaDarcyRibeiro: {
    src: '/imagens/memorial/medalha-darcy-ribeiro-2023.webp',
    width: 2000,
    height: 1333,
  },
  // SBGames, SVR, SIBGRAPI e ICEC de 2024, realizados juntos na UEA, em Manaus.
  congresso2024: {
    src: '/imagens/memorial/congresso-sbgames-2024.webp',
    width: 1440,
    height: 1440,
  },
  // Visita de estudantes do ensino médio ao laboratório.
  visitaEstudantes: {
    src: '/imagens/memorial/visita-estudantes-inovisao.webp',
    width: 1176,
    height: 626,
  },
} as const satisfies Record<string, MemorialPhoto>;

export type MemorialPhotoId = keyof typeof MEMORIAL_PHOTOS;
