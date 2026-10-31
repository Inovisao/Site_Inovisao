/*
 * Valores de animação compartilhados.
 *
 * O projeto já vinha repetindo as mesmas durações e a mesma curva em cada
 * componente ("duration: shouldReduceMotion ? 0.12 : 0.24", ease
 * [0.22, 1, 0.36, 1]). Os tokens abaixo são exatamente esses valores, com
 * nome, para que uma animação nova não precise inventar número próprio.
 *
 * Arquivo novo: nada aqui altera as animações já existentes.
 */

export const motionTokens = {
  // Segundos. "reduzida" é o teto quando alguém pede menos movimento: o
  // elemento ainda aparece, mas sem percurso perceptível.
  duration: {
    reduzida: 0.12,
    instantanea: 0.18,
    rapida: 0.24,
    normal: 0.32,
    lenta: 0.5,
    narrativa: 0.9,
  },
  easing: {
    // Curva padrão do site: sai rápido e assenta devagar.
    suave: [0.22, 1, 0.36, 1],
    saida: 'easeOut',
  },
  // Pixels de deslocamento em entradas.
  distancia: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 48,
  },
  escala: {
    sutil: 0.98,
    toque: 0.95,
    destaque: 1.04,
  },
  // Intervalo entre itens de uma lista que entra em sequência.
  // Abaixo de 0.05 parece mecânico; acima de 0.10, arrastado.
  stagger: 0.08,
} as const;

export const springs = {
  // Padrão de interface: botões, chips, itens de navegação.
  firme: { type: 'spring', stiffness: 300, damping: 30 },
  // Cartões e painéis que precisam assentar com calma.
  suave: { type: 'spring', stiffness: 120, damping: 14 },
  // Tooltips e popovers: praticamente sem percurso.
  imediato: { type: 'spring', stiffness: 600, damping: 35 },
} as const;

/*
 * Margem usada nos "whileInView" da página: o elemento começa a entrar um
 * pouco antes de encostar na borda da tela, para a animação não ser percebida
 * como atraso de carregamento.
 */
export const viewportPadrao = { once: true, margin: '-60px' } as const;

/**
 * Duração de uma entrada, respeitando a preferência por menos movimento.
 * Centraliza o ternário que hoje aparece repetido em cada componente.
 */
export const duracaoEntrada = (reduzido: boolean, cheia: number = motionTokens.duration.rapida) =>
  reduzido ? motionTokens.duration.reduzida : cheia;

/**
 * Deslocamento de uma entrada. Com movimento reduzido o elemento só faz
 * fade, sem percorrer distância — é a única degradação permitida.
 */
export const deslocamentoEntrada = (reduzido: boolean, cheio: number = motionTokens.distancia.md) =>
  reduzido ? 0 : cheio;
