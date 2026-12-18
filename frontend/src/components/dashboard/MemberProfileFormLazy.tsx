import { lazy, Suspense, type ComponentProps } from 'react';

/*
 * A ficha de perfil é o maior pacote do portal (60 KB comprimidos, com o
 * seletor de datas). Só quem abre "Meu cadastro" ou edita uma pessoa precisa
 * dela; o resto do painel abre sem esperar por ela.
 */
const Ficha = lazy(() => import('./MemberProfileForm'));

export default function MemberProfileFormLazy(props: ComponentProps<typeof Ficha>) {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-10" role="status">
          <span className="sr-only">{props.locale === 'en' ? 'Loading…' : 'Carregando…'}</span>
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#dfe9ff] border-t-[#2f6be6] motion-reduce:animate-none" aria-hidden="true" />
        </div>
      }
    >
      <Ficha {...props} />
    </Suspense>
  );
}
