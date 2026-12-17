import { useState } from 'react';

/**
 * Imagem que pode não existir mais.
 *
 * O banco guarda o endereço da foto, mas o arquivo pode ter sumido do servidor
 * (o disco do plano gratuito é apagado a cada publicação). Sem isto a pessoa
 * aparece com o ícone de imagem quebrada; com isto, volta à reserva — as
 * iniciais ou a capa provisória. Trocar o endereço tenta de novo.
 */
export function useImagem(src?: string | null) {
  const [falhou, setFalhou] = useState<string | null>(null);
  return {
    src: src && src !== falhou ? src : undefined,
    onError: () => setFalhou(src ?? null),
  };
}
