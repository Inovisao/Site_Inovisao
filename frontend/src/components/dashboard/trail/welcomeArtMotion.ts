/*
 * Movimento da ilustração de Boas-vindas (notebook, livros e planta).
 *
 * Sem React aqui: o controlador recebe o elemento raiz, procura as camadas
 * pelo atributo `data-art` e as anima com a Web Animations API.
 *
 * Por que não só keyframes de CSS: uma animação de CSS cortada no meio pelo
 * `mouseleave` "salta" para o valor-base. Aqui, a cada mudança de fase, lemos o
 * valor que cada camada tem naquele instante, cancelamos as animações antigas e
 * começamos as novas a partir dele. Assim entrar, sair e entrar de novo em
 * sequência nunca dá salto, não depende de temporizadores e nunca deixa duas
 * sequências brigando.
 *
 *   entrada   risquinhos piscam duas vezes e somem → reflexo cruza a tela →
 *             a logo aparece e fica → a planta balança enquanto durar o hover
 *   saída     a logo some → os risquinhos voltam num sustinho → a planta
 *             desacelera até o ponto exato de repouso
 *
 * O estado visual de repouso é o do próprio SVG (WelcomeArt.tsx). Toda animação
 * de saída termina nele (fill "backwards"), então, acabada a sequência, nada
 * fica pendurado: a ilustração volta a ser a original, pixel a pixel.
 */

type Phase = 'rest' | 'awake' | 'leaving';

export interface WelcomeArtMotion {
  /** O ponteiro entrou na ilustração. Sem efeito se a sequência já está ativa. */
  enter(): void;
  /** O ponteiro saiu da ilustração. Sem efeito se já está em repouso. */
  leave(): void;
  /** Cancela tudo e devolve a ilustração ao repouso (desmontagem do componente). */
  dispose(): void;
}

// ---------- Curvas ----------
const EASE = {
  out: 'cubic-bezier(0.16, 1, 0.3, 1)', // chegadas confiantes
  inOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
  soft: 'cubic-bezier(0.4, 0, 0.2, 1)',
  exit: 'cubic-bezier(0.4, 0, 1, 1)', // saídas aceleram: o que vai embora não demora
  sweep: 'cubic-bezier(0.4, 0.1, 0.3, 1)', // parte sem pressa e desliza até o fim
  fade: 'cubic-bezier(0.4, 0, 0.2, 1)', // surgimento em dois tempos, bem gradual no começo
  linear: 'linear',
} as const;

// ---------- Linha do tempo da entrada (ms) ----------
const SPARK_STAGGER = 50; // defasagem entre um risquinho e o próximo
const SPARK_FADE_END = 1100; // fim do sumiço, para o primeiro risquinho
const GLARE_AT = SPARK_FADE_END + 2 * SPARK_STAGGER - 60; // o reflexo entra quando o último risquinho está saindo
const GLARE_DURATION = 1750; // passagem lenta: dá tempo de perceber o brilho de vidro
const LOGO_AT = GLARE_AT + 900; // a logo começa a surgir quando a faixa já passou do meio da tela
const LOGO_FADE = 1700; // opacidade: entra devagar, sem "acender" de uma vez
const LOGO_SETTLE = 2000; // escala: assenta um pouco depois da opacidade, o que dá o ar de refinamento

// Fim do percurso do reflexo, em unidades do SVG (depois da borda direita da tela). O começo
// é o repouso da faixa, em WelcomeArt.tsx (translate de 50, antes da borda esquerda).
const GLARE_TO = 180;

/** Escala da logo enquanto escondida: o repouso do SVG e o fim da saída precisam ser iguais. */
export const LOGO_HIDDEN_SCALE = 0.92;

// ---------- A planta ----------
// amp: graus de cada lado · half: meio ciclo (ms) · lead: tempo até a primeira inclinação
// delay: atraso de cada peça, para não balançarem juntas · dir: lado para onde a brisa empurra primeiro
const SWAY = {
  stem: { amp: 2.5, half: 2500, lead: 1500, delay: 0, dir: 1, settle: 1800 },
  'leaf-a': { amp: 6.2, half: 1850, lead: 1350, delay: 120, dir: -1, settle: 1600 },
  'leaf-b': { amp: 5.2, half: 2250, lead: 1700, delay: 260, dir: 1, settle: 1700 },
  'leaf-c': { amp: 6.6, half: 1650, lead: 1400, delay: 180, dir: -1, settle: 1500 },
} as const;
type SwayName = keyof typeof SWAY;

// ---------- Utilidades ----------
interface Look {
  opacity?: number;
  scale?: number;
  rotate?: number; // graus
  translate?: number; // unidades do SVG, só no eixo x
}
type FullLook = Required<Look>;
type Step = [at: number, look: Look, easing: string];

const num = (value: string, fallback: number) => {
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** O que a camada mostra agora, já com qualquer animação em curso aplicada. */
function read(el: Element): FullLook {
  const style = getComputedStyle(el);
  return {
    opacity: num(style.opacity, 1),
    scale: num(style.scale, 1),
    rotate: num(style.rotate, 0),
    translate: num(style.translate, 0),
  };
}

function css(prop: keyof Look, value: number) {
  if (prop === 'rotate') return `${value}deg`;
  if (prop === 'translate') return `${value}px 0px`;
  return value;
}

/**
 * Converte passos em keyframes. O primeiro keyframe é sempre o valor atual da
 * camada (`from`): é isso que impede o salto quando uma sequência interrompe a outra.
 * `at` é o instante (ms) em que a camada chega ao passo; a curva do passo é a da chegada.
 */
function keyframes(from: FullLook, steps: Step[]): { frames: Keyframe[]; total: number } {
  const total = steps[steps.length - 1][0];
  const props = Object.keys(steps[0][1]) as (keyof Look)[];

  const frames: Keyframe[] = [{ offset: 0, easing: steps[0][2] }];
  for (const prop of props) frames[0][prop] = css(prop, from[prop]);

  steps.forEach(([at, look], index) => {
    const frame: Keyframe = { offset: at / total };
    for (const prop of props) frame[prop] = css(prop, look[prop] as number);
    if (index < steps.length - 1) frame.easing = steps[index + 1][2];
    frames.push(frame);
  });
  return { frames, total };
}

// ---------- Controlador ----------
export function createWelcomeArtMotion(root: HTMLElement): WelcomeArtMotion {
  const find = (name: string) => root.querySelector<SVGElement>(`[data-art="${name}"]`);
  const findAll = (name: string) => Array.from(root.querySelectorAll<SVGElement>(`[data-art="${name}"]`));

  const sparks = findAll('spark');
  const halos = sparks.map((spark) => spark.querySelector<SVGElement>('[data-art="halo"]'));
  const glare = find('glare');
  const logo = find('logo');
  const sway = (Object.keys(SWAY) as SwayName[]).flatMap((name) => {
    const el = find(name);
    return el ? [{ name, el }] : [];
  });

  const animatable = typeof root.animate === 'function';
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let phase: Phase = 'rest';
  let generation = 0; // identifica a sequência atual: respostas atrasadas de sequências antigas são ignoradas
  const running = new Set<Animation>();

  const setPhase = (next: Phase) => {
    phase = next;
    root.dataset.phase = next;
  };

  const cancelAll = () => {
    running.forEach((animation) => animation.cancel());
    running.clear();
  };

  const play = (
    el: Element | null,
    from: Map<Element, FullLook>,
    steps: Step[],
    timing: { delay?: number; fill: FillMode },
  ) => {
    if (!el) return null;
    const { frames, total } = keyframes(from.get(el) as FullLook, steps);
    const animation = el.animate(frames, { duration: total, delay: timing.delay ?? 0, fill: timing.fill, easing: EASE.linear });
    running.add(animation);
    return animation;
  };

  /** Valores de todas as camadas neste instante — lidos antes de cancelar qualquer animação. */
  const snapshot = () => {
    const layers: (Element | null)[] = [...sparks, ...halos, glare, logo, ...sway.map(({ el }) => el)];
    const map = new Map<Element, FullLook>();
    for (const layer of layers) if (layer) map.set(layer, read(layer));
    return map;
  };

  // ---------------------------------------------------------------- entrada
  const enterFull = (from: Map<Element, FullLook>) => {
    // 1 · Os três risquinhos piscam duas vezes (expansão + brilho) e somem.
    sparks.forEach((spark, index) => {
      const delay = index * SPARK_STAGGER;
      play(
        spark,
        from,
        [
          [140, { opacity: 1, scale: 1.2, rotate: 0 }, EASE.out],
          [320, { opacity: 1, scale: 1, rotate: 0 }, EASE.inOut],
          [380, { opacity: 1, scale: 1, rotate: 0 }, EASE.linear],
          [520, { opacity: 1, scale: 1.2, rotate: 0 }, EASE.out],
          [700, { opacity: 1, scale: 1, rotate: 0 }, EASE.inOut],
          [800, { opacity: 1, scale: 1, rotate: 0 }, EASE.linear],
          [SPARK_FADE_END, { opacity: 0, scale: 0.9, rotate: 0 }, EASE.soft],
        ],
        { delay, fill: 'both' },
      );
      play(
        halos[index],
        from,
        [
          [140, { opacity: 0.7 }, EASE.out],
          [320, { opacity: 0 }, EASE.inOut],
          [520, { opacity: 0.7 }, EASE.out],
          [700, { opacity: 0 }, EASE.inOut],
          [SPARK_FADE_END, { opacity: 0 }, EASE.linear],
        ],
        { delay, fill: 'both' },
      );
    });

    // 2 · O reflexo cruza a tela uma única vez; a opacidade sobe e desce nas pontas.
    play(glare, from, [[GLARE_DURATION, { translate: GLARE_TO }, EASE.sweep]], { delay: GLARE_AT, fill: 'backwards' });
    play(
      glare,
      from,
      [
        [380, { opacity: 1 }, EASE.soft],
        [GLARE_DURATION * 0.7, { opacity: 1 }, EASE.linear],
        [GLARE_DURATION, { opacity: 0 }, EASE.soft],
      ],
      { delay: GLARE_AT, fill: 'backwards' },
    );

    // 3 · A logo surge no fim do reflexo e fica até o ponteiro sair. Opacidade e escala
    // têm curvas e tempos próprios: a escala assenta por último, devagar.
    play(logo, from, [[LOGO_FADE, { opacity: 1 }, EASE.fade]], { delay: LOGO_AT, fill: 'both' });
    play(logo, from, [[LOGO_SETTLE, { scale: 1 }, EASE.out]], { delay: LOGO_AT, fill: 'both' });

    // 4 · A planta: uma primeira inclinação lenta e, dela, o balanço de vai e vem.
    for (const { name, el } of sway) {
      const { amp, half, lead, delay, dir } = SWAY[name];
      const lean = amp * dir;
      play(el, from, [[lead, { rotate: lean }, EASE.inOut]], { delay, fill: 'backwards' });
      // O balanço começa exatamente onde a inclinação termina; "fill: none" mantém
      // a animação inativa até lá, sem sobrepor a primeira.
      running.add(
        el.animate([{ rotate: `${lean}deg` }, { rotate: `${-lean}deg` }], {
          duration: half,
          delay: delay + lead,
          iterations: Infinity,
          direction: 'alternate',
          easing: EASE.inOut,
          fill: 'none',
        }),
      );
    }
  };

  // Redução de movimento: sem deslocamento, giro, reflexo nem balanço. Ficam só as
  // trocas de estado que carregam significado (os risquinhos saem, a logo aparece).
  const enterReduced = (from: Map<Element, FullLook>) => {
    // A logo escondida está um pouco menor (para a entrada normal assentar). Aqui ela só
    // esmaece, então parte já na escala final: nada cresce.
    if (logo) from.set(logo, { ...(from.get(logo) as FullLook), scale: 1 });
    sparks.forEach((spark) => {
      play(spark, from, [[300, { opacity: 0, scale: 1, rotate: 0 }, EASE.soft]], { fill: 'both' });
    });
    play(logo, from, [[450, { opacity: 1, scale: 1 }, EASE.soft]], { delay: 150, fill: 'both' });
  };

  // ------------------------------------------------------------------ saída
  const leaveFull = (from: Map<Element, FullLook>) => {
    const logoSeen = clamp01(logo ? (from.get(logo) as FullLook).opacity : 0); // quanto da logo havia aparecido
    const finite: Animation[] = [];
    const track = (animation: Animation | null) => {
      if (animation) finite.push(animation);
    };

    // 1 · A logo some, mais rápido do que entrou; a tela volta ao branco.
    track(play(logo, from, [[260, { opacity: 0, scale: LOGO_HIDDEN_SCALE }, EASE.exit]], { fill: 'backwards' }));

    // O reflexo, se ainda estava passando, esmaece no lugar onde está.
    if (glare) {
      const g = from.get(glare) as FullLook;
      track(play(glare, from, [[180, { opacity: 0, translate: g.translate }, EASE.soft]], { fill: 'backwards' }));
    }

    // 2 · Os risquinhos voltam. Se a logo estava na tela, levam um sustinho: um
    // pulo curto para fora, um recuo e o assentamento. Sem logo, só reaparecem.
    sparks.forEach((spark, index) => {
      const s = from.get(spark) as FullLook;
      const neverLeft = s.opacity >= 0.98 && logoSeen < 0.05;

      if (neverLeft) {
        track(play(spark, from, [[260, { opacity: 1, scale: 1, rotate: 0 }, EASE.inOut]], { fill: 'backwards' }));
        track(play(halos[index], from, [[260, { opacity: 0 }, EASE.soft]], { fill: 'backwards' }));
        return;
      }

      const delay = 100 + index * 45;
      const peak = 1.06 + 0.2 * logoSeen;
      const flinch = 6 * logoSeen;
      track(
        play(
          spark,
          from,
          [
            [90, { opacity: 1, scale: peak, rotate: -flinch }, EASE.out],
            [280, { opacity: 1, scale: 0.97, rotate: flinch * 0.6 }, EASE.inOut],
            [440, { opacity: 1, scale: 1.015, rotate: -flinch * 0.2 }, EASE.inOut],
            [620, { opacity: 1, scale: 1, rotate: 0 }, EASE.inOut],
          ],
          { delay, fill: 'backwards' },
        ),
      );
      track(
        play(
          halos[index],
          from,
          [
            [120, { opacity: 0.8 * logoSeen }, EASE.out],
            [420, { opacity: 0 }, EASE.soft],
          ],
          { delay, fill: 'backwards' },
        ),
      );
    });

    // 3 · A planta desacelera em oscilações cada vez menores até o repouso exato.
    for (const { name, el } of sway) {
      const { settle } = SWAY[name];
      const angle = (from.get(el) as FullLook).rotate;
      if (Math.abs(angle) < 0.02) {
        track(play(el, from, [[120, { rotate: 0 }, EASE.soft]], { fill: 'backwards' }));
        continue;
      }
      track(
        play(
          el,
          from,
          [
            [settle * 0.3, { rotate: -angle * 0.42 }, EASE.inOut],
            [settle * 0.58, { rotate: angle * 0.17 }, EASE.inOut],
            [settle * 0.82, { rotate: -angle * 0.05 }, EASE.inOut],
            [settle, { rotate: 0 }, EASE.inOut],
          ],
          { fill: 'backwards' },
        ),
      );
    }

    finishWhenDone(finite);
  };

  const leaveReduced = (from: Map<Element, FullLook>) => {
    const finite: Animation[] = [];
    const add = (animation: Animation | null) => {
      if (animation) finite.push(animation);
    };
    add(play(logo, from, [[200, { opacity: 0, scale: 1 }, EASE.soft]], { fill: 'backwards' }));
    sparks.forEach((spark) => {
      add(play(spark, from, [[300, { opacity: 1, scale: 1, rotate: 0 }, EASE.soft]], { delay: 80, fill: 'backwards' }));
    });
    finishWhenDone(finite);
  };

  /** Quando a última animação de saída termina, a ilustração já está no repouso: só falta limpar. */
  const finishWhenDone = (animations: Animation[]) => {
    const mine = generation;
    Promise.all(animations.map((animation) => animation.finished))
      .then(() => {
        if (mine !== generation) return;
        cancelAll();
        setPhase('rest');
      })
      .catch(() => {
        // Cancelada por uma nova entrada: a sequência nova cuida do resto.
      });
  };

  // ---------------------------------------------------------------- público
  setPhase('rest');

  return {
    enter() {
      if (!animatable || phase === 'awake') return;
      const from = snapshot();
      cancelAll();
      generation += 1;
      setPhase('awake');
      if (reducedQuery.matches) enterReduced(from);
      else enterFull(from);
    },

    leave() {
      if (!animatable || phase !== 'awake') return;
      const from = snapshot();
      cancelAll();
      generation += 1;
      setPhase('leaving');
      if (reducedQuery.matches) leaveReduced(from);
      else leaveFull(from);
    },

    dispose() {
      generation += 1;
      cancelAll();
      delete root.dataset.phase;
    },
  };
}
