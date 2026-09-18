import { useCallback, useEffect, useRef, useState } from 'react';

export type ResourceStatus = 'loading' | 'ready' | 'error';

export interface Resource<T> {
  data: T | null;
  status: ResourceStatus;
  reload: () => void;
}

/**
 * Busca dados do Strapi dentro de uma ilha React. O site é estático: os
 * cadastros feitos no painel aparecem sem novo build porque a busca acontece no
 * navegador, a cada visita.
 */
export function useStrapiResource<T>(load: () => Promise<T>, deps: unknown[] = []): Resource<T> {
  const [data, setData] = useState<T | null>(null);
  const [status, setStatus] = useState<ResourceStatus>('loading');
  const [attempt, setAttempt] = useState(0);
  // A função de busca muda a cada render; guardá-la em ref deixa o efeito
  // depender só das chaves informadas em "deps" (e da tentativa manual).
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    let active = true;
    // Com dados na tela (troca de idioma, recarga), mantém o que há e só
    // troca quando o novo chega — sem piscar para "carregando".
    setStatus((current) => (current === 'ready' ? 'ready' : 'loading'));

    loadRef.current()
      .then((result) => {
        if (!active) return;
        setData(result);
        setStatus('ready');
      })
      .catch(() => {
        if (!active) return;
        setStatus('error');
      });

    return () => {
      active = false;
    };
  }, [attempt, ...deps]);

  const reload = useCallback(() => setAttempt((current) => current + 1), []);

  return { data, status, reload };
}
