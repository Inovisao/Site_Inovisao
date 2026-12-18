import { lazy, Suspense, type ComponentProps } from 'react';

/*
 * O calendário (react-day-picker, Radix e os idiomas do date-fns) pesa uns
 * 55 KB comprimidos e só aparece em formulário aberto. O painel abre sem ele;
 * enquanto chega, fica no lugar um campo vazio do mesmo tamanho.
 */
export { INVALID_DATE } from './date-picker-valor';

const Data = lazy(() => import('./date-picker').then((m) => ({ default: m.DateField })));

type Props = ComponentProps<typeof Data>;

export function DateField(props: Props) {
  return (
    <Suspense fallback={<input id={props.id} className={props.inputClassName} placeholder={props.placeholder} disabled aria-busy="true" />}>
      <Data {...props} />
    </Suspense>
  );
}
