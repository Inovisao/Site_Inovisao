import { LazyMotion } from 'motion/react';
import type { ComponentType } from 'react';

/*
 * Animações carregadas à parte.
 *
 * Com `motion.div` a biblioteca inteira entrava no pacote de cada página: uns
 * 75 KB comprimidos, quase metade do JavaScript das páginas públicas, baixados
 * antes de a página responder ao toque. Com `m.div` dentro de LazyMotion, a
 * página fica interativa só com o núcleo, e os recursos de animação chegam
 * logo depois, sem segurar nada.
 *
 * Cada ilha do Astro é uma raiz React separada, então cada uma precisa deste
 * envoltório. Use `m.` e não `motion.` dentro dele: `motion.` traz a
 * biblioteca inteira de volta.
 */
const carregar = () => import('./recursos').then((modulo) => modulo.default);

export function comMovimento<P extends object>(Componente: ComponentType<P>) {
  function ComMovimento(props: P) {
    return (
      <LazyMotion features={carregar}>
        <Componente {...props} />
      </LazyMotion>
    );
  }
  ComMovimento.displayName = `ComMovimento(${Componente.displayName ?? Componente.name})`;
  return ComMovimento;
}
