import { FOCUS_RING } from '../dashboardUi';
import type { AreaDeEstudo } from './tipos';
import { BlocoDeCodigo, CARTAO, ROTULO, Texto } from './ui';

export interface MaterialDaCoordenacao {
  titulo: string;
  url?: string;
  descricao?: string;
}

/*
 * Etapa 1: o texto-base, uma página por vez: a abertura (o que é e o que você
 * vai saber), um tópico por página e, no fim, a revisão (o que mais cai e a
 * documentação oficial). Ler a última página libera as questões.
 */
export function paginasDoContexto(area: AreaDeEstudo) {
  return 2 + area.contexto.topicos.length;
}

export default function EtapaContexto({ area, materiais, pagina }: { area: AreaDeEstudo; materiais: MaterialDaCoordenacao[]; pagina: number }) {
  const { contexto } = area;
  const total = paginasDoContexto(area);
  const ultima = total - 1;
  const topico = pagina > 0 && pagina < ultima ? contexto.topicos[pagina - 1] : null;
  const titulo = pagina === 0 ? 'O que é e para que serve' : topico ? topico.titulo : 'Revisão: o que mais cai';

  return (
    <section className={`${CARTAO} px-6 py-6 sm:px-8`} aria-labelledby={`contexto-${area.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className={ROTULO}>
          Página {pagina + 1} de {total}
        </p>
        <ol aria-hidden="true" className="flex gap-1">
          {Array.from({ length: total }, (_, i) => (
            <li key={i} className={`h-1.5 w-6 rounded-full ${i <= pagina ? '' : 'bg-[#e4e8f1]'}`} style={i <= pagina ? { backgroundColor: area.cor } : undefined} />
          ))}
        </ol>
      </div>
      <h3 id={`contexto-${area.id}`} tabIndex={-1} className="mt-2 text-[1.3rem] font-extrabold text-[#101d70] outline-none">
        {titulo}
      </h3>

      {pagina === 0 && (
        <>
          <p className="mt-3 max-w-[72ch] text-[1rem] leading-[1.75] text-[#2c3557]">
            <Texto>{contexto.introducao}</Texto>
          </p>
          <h4 className={`${ROTULO} mt-6`}>Ao final você saberá</h4>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {contexto.objetivos.map((objetivo) => (
              <li key={objetivo} className="flex gap-2.5 rounded-[12px] bg-[#f5f7fc] px-3.5 py-3 text-[0.94rem] leading-snug text-[#2c3557]">
                <span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: area.cor }} />
                <span>
                  <Texto>{objetivo}</Texto>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {topico && (
        <div className="max-w-[78ch]">
          {topico.paragrafos.map((paragrafo) => (
            <p key={paragrafo.slice(0, 40)} className="mt-3 text-[1rem] leading-[1.75] text-[#2c3557]">
              <Texto>{paragrafo}</Texto>
            </p>
          ))}
          {topico.exemplo && <BlocoDeCodigo legenda={topico.exemplo.legenda}>{topico.exemplo.codigo}</BlocoDeCodigo>}
        </div>
      )}

      {pagina === ultima && (
        <div className="mt-4 grid gap-5 lg:grid-cols-2">
          <section className="rounded-[14px] border border-[#f5c21b]/70 bg-[#fffaea] px-5 py-5" aria-labelledby={`pontos-${area.id}`}>
            <h4 id={`pontos-${area.id}`} className="text-[1rem] font-extrabold text-[#101d70]">
              Pontos que caem nas questões
            </h4>
            <ol className="mt-3 space-y-2.5">
              {contexto.pontosChave.map((ponto, i) => (
                <li key={ponto} className="flex gap-2.5 text-[0.92rem] leading-snug text-[#2c3557]">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#13206f] text-[0.7rem] font-bold text-white">{i + 1}</span>
                  <span>
                    <Texto>{ponto}</Texto>
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <div className="space-y-5">
            <section aria-labelledby={`docs-${area.id}`}>
              <h4 id={`docs-${area.id}`} className="text-[1rem] font-extrabold text-[#101d70]">
                Documentação oficial
              </h4>
              <ul className="mt-3 space-y-2">
                {contexto.documentacao.map((doc) => (
                  <li key={doc.url}>
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`group flex items-center justify-between gap-2 rounded-[12px] border border-[#e4e8f1] px-3.5 py-3 text-[0.92rem] font-bold text-[#13206f] transition hover:border-[#aab4cf] hover:bg-[#f8f9fd] ${FOCUS_RING}`}
                    >
                      {doc.titulo}
                      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-[#7a84a6] group-hover:text-[#13206f]" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                        <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
                      </svg>
                      <span className="sr-only"> (abre em nova aba)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>

            {materiais.length > 0 && (
              <section aria-labelledby={`materiais-${area.id}`}>
                <h4 id={`materiais-${area.id}`} className="text-[1rem] font-extrabold text-[#101d70]">
                  Indicado pela coordenação
                </h4>
                <ul className="mt-3 space-y-2">
                  {materiais.map((material) => (
                    <li key={material.titulo + (material.url ?? '')} className="text-[0.9rem] leading-snug text-[#2c3557]">
                      {material.url ? (
                        <a href={material.url} target="_blank" rel="noopener noreferrer" className={`font-semibold text-[#13206f] underline underline-offset-2 ${FOCUS_RING}`}>
                          {material.titulo}
                        </a>
                      ) : (
                        <span className="font-semibold">{material.titulo}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
