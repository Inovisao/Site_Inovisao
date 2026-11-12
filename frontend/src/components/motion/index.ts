/*
 * Primitivas de movimento do site, para ilhas React.
 * Em arquivos .astro use os atributos e classes de styles/motion.css — são os
 * mesmos efeitos, sem precisar hidratar nada.
 */
export { default as Reveal } from './Reveal';
export type { RevealDirection } from './Reveal';
export { RevealGroup, RevealItem } from './RevealGroup';
export { default as TextReveal } from './TextReveal';
export { Magnetic, SpotlightCard, TiltCard } from './Pointer';
export { default as Marquee } from './Marquee';
export { default as ShinyText } from './ShinyText';
