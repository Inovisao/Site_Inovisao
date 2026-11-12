/*
 * Cortes do canal do professor no YouTube.
 *
 * O canal tem 264 vídeos, quase todos aulas longas, e nenhum "corte" pronto
 * (há um único Short). A seleção abaixo começa pelos vídeos curtos em que ele
 * explica um conceito do início ao fim — eles já funcionam como corte.
 *
 * Para recortar um trecho de um vídeo longo, informe "inicio" e "fim" em
 * segundos: o player passa a tocar só esse intervalo. É o único campo que
 * precisa mudar para refinar a seleção; nenhum componente precisa ser alterado.
 *
 * Os vídeos são falados em português. Na versão em inglês a página diz isso
 * (ver "avisoIdioma" em memorial.ts) em vez de fingir que há legenda.
 */

/*
 * Tema de cada corte, para o filtro da lista. A divisão foi feita pelo título
 * dos vídeos, não por uma classificação dele:
 *  - fundamentos: o que é e como chegou até aqui a inteligência artificial;
 *  - pratica: uma técnica explicada para quem vai usar (RAG, prompt);
 *  - mundo: a IA fora do laboratório — lavoura, emprego, conversa pública.
 */
export type MemorialClipTema = 'fundamentos' | 'pratica' | 'mundo';

export const MEMORIAL_CLIP_TEMAS: MemorialClipTema[] = ['fundamentos', 'pratica', 'mundo'];

export interface MemorialClip {
  /** Chave estável: liga este corte ao texto traduzido em memorial.ts. */
  id: string;
  /** Ausente só no corte em destaque do "Legado", que não entra na lista. */
  tema?: MemorialClipTema;
  /** ID do vídeo no YouTube. */
  videoId: string;
  /** Segundo inicial do corte. Ausente = começa do zero. */
  inicio?: number;
  /** Segundo final do corte. Ausente = vai até o fim do vídeo. */
  fim?: number;
  /**
   * Nome do canal, quando o vídeo NÃO é do canal dele — participações em
   * podcasts e entrevistas de terceiros. O cartão mostra esse crédito.
   */
  canal?: string;
}

export const MEMORIAL_CLIPS: MemorialClip[] = [
  /*
   * Participação em podcast de outro canal: "Papo de Ciência #12", da Mídia
   * Ciência (projeto MS+Ciência, da UEMS com a Fundect), de 21/12/2023.
   * Foi a única participação externa que conseguimos confirmar na fonte —
   * havendo outras, basta acrescentá-las aqui com o campo "canal".
   */
  { id: 'papoDeCiencia', tema: 'mundo', videoId: '6RrNnqMJPro', canal: 'Mídia Ciência' },
  // Abertura: o vídeo mais recente dele, e o de título mais aberto.
  { id: 'despertar', tema: 'fundamentos', videoId: 'yJ0PkyRqYOI' },
  // Abril de 2017: ele já discutia o efeito da IA sobre os empregos.
  { id: 'empregos', tema: 'mundo', videoId: 'Jz4INtUTAw8' },
  // O marco citado na própria descrição do canal: primeiro no mundo, 2017.
  { id: 'daninhas', tema: 'mundo', videoId: '4xN5b6UIT1Q' },
  // O mais assistido do canal.
  { id: 'aprendizagem', tema: 'fundamentos', videoId: '-fm0p1V3eNg' },
  { id: 'estagioIa', tema: 'fundamentos', videoId: 'GyhpMDWAnHE' },
  // Ele escolhendo o que mais importou na história da área: muito a cara de
  // um professor. Também fecha a grade em três linhas de três.
  { id: 'artigos', tema: 'fundamentos', videoId: 'jCn0rmQNQQU' },
  { id: 'rag', tema: 'pratica', videoId: 'C1jI5y1_ZfY' },
  { id: 'prompt', tema: 'pratica', videoId: 'UODWUNrc25U' },
];

/** Duração total de cada vídeo, em segundos, como o YouTube informa. */
const DURACAO_TOTAL: Record<string, number> = {
  '6RrNnqMJPro': 3564,
  Jz4INtUTAw8: 2598,
  yJ0PkyRqYOI: 334,
  '4xN5b6UIT1Q': 207,
  '-fm0p1V3eNg': 603,
  GyhpMDWAnHE: 516,
  jCn0rmQNQQU: 426,
  C1jI5y1_ZfY: 220,
  UODWUNrc25U: 240,
};

/** Duração do corte: o intervalo pedido ou, na falta dele, o vídeo inteiro. */
export const duracaoDoCorte = (clip: MemorialClip): number => {
  const total = DURACAO_TOTAL[clip.videoId] ?? 0;
  const fim = clip.fim ?? total;
  return Math.max(0, fim - (clip.inicio ?? 0));
};

/** Formata segundos como "m:ss", igual ao YouTube. */
export const formatarDuracao = (segundos: number): string => {
  const m = Math.floor(segundos / 60);
  const s = Math.floor(segundos % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
};

/*
 * Miniatura servida pelo YouTube. "hqdefault" existe para todo vídeo (480x360)
 * e pesa poucos KB — ao contrário do iframe, que passa de 1 MB. A página mostra
 * a miniatura e só monta o player do corte que está em foco.
 */
export const miniaturaDoClipe = (videoId: string): string =>
  `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

export const urlDoClipe = (clip: MemorialClip): string => {
  const base = `https://www.youtube.com/watch?v=${clip.videoId}`;
  return clip.inicio ? `${base}&t=${clip.inicio}s` : base;
};

/*
 * URL do player embutido.
 *
 * - "youtube-nocookie.com" não grava cookie de rastreio enquanto ninguém dá play.
 * - "mute" começa em 1: navegador nenhum deixa um vídeo começar com som sem um
 *   toque da pessoa. O botão de som da interface recarrega o player sem o mudo.
 * - "loop" + "playlist" fazem o corte recomeçar sozinho, como uma prévia.
 */
export const urlDoPlayer = (clip: MemorialClip, { mudo = true }: { mudo?: boolean } = {}): string => {
  const params = new URLSearchParams({
    autoplay: '1',
    mute: mudo ? '1' : '0',
    controls: mudo ? '0' : '1',
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
    loop: '1',
    playlist: clip.videoId,
  });
  if (clip.inicio) params.set('start', String(clip.inicio));
  if (clip.fim) params.set('end', String(clip.fim));
  return `https://www.youtube-nocookie.com/embed/${clip.videoId}?${params.toString()}`;
};

/*
 * Corte em destaque na seção "Seu legado".
 *
 * Trecho do Papo de Ciência #12 em que ele fala sobre aprender: que a escola
 * precisa despertar paixão em vez de treinar para o emprego, e que criar é a
 * parte que continua sendo humana. Cita "as crianças, os jovens" com todas as
 * letras. Os limites foram conferidos na legenda do próprio vídeo.
 */
export const CLIPE_LEGADO: MemorialClip = {
  id: 'legado',
  videoId: '6RrNnqMJPro',
  inicio: 3132,
  fim: 3247,
  canal: 'Mídia Ciência',
};
