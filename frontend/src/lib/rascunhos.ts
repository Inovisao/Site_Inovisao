/*
 * O código que a pessoa está escrevendo em cada exercício.
 *
 * A trilha só mantém montada a aba aberta: ir até "Cursos e aulas" rever uma
 * explicação e voltar apagava o programa pela metade. O rascunho mora no
 * sessionStorage — vale para esta aba do navegador e some com ela, porque o
 * computador do laboratório é compartilhado. Sair da conta também o apaga.
 */
const PREFIXO = 'inovisao.rascunho.';

// O navegador pode negar o armazenamento (modo restrito, cota cheia). Perder o
// rascunho é ruim; derrubar o exercício por causa dele seria pior.
const tentar = <T>(acao: () => T, senao: T): T => {
  try {
    return acao();
  } catch {
    return senao;
  }
};

export const lerRascunho = (exercicioId: string): string | null =>
  tentar(() => window.sessionStorage.getItem(PREFIXO + exercicioId), null);

export const guardarRascunho = (exercicioId: string, codigo: string): void =>
  tentar(() => window.sessionStorage.setItem(PREFIXO + exercicioId, codigo), undefined);

export const apagarRascunho = (exercicioId: string): void =>
  tentar(() => window.sessionStorage.removeItem(PREFIXO + exercicioId), undefined);

export const apagarRascunhos = (): void =>
  tentar(() => {
    for (const chave of Object.keys(window.sessionStorage)) {
      if (chave.startsWith(PREFIXO)) window.sessionStorage.removeItem(chave);
    }
  }, undefined);
