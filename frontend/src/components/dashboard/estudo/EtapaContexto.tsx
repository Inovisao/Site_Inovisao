import { FOCUS_RING } from '../dashboardUi';
import type { AreaDeEstudo } from './tipos';
import { BlocoDeCodigo, CARTAO, ROTULO, Texto } from './ui';

export interface MaterialDaCoordenacao {
  titulo: string;
  url?: string;
  descricao?: string;
}

/*
 * Etapa 1: o texto-base. Lido antes das questões, como a teoria de um edital:
 * o que é, para que serve no laboratório, os pontos que mais caem e onde está
 * a documentação oficial para aprofundar.
 */
export default function EtapaContexto({ area, materiais }: { area: AreaDeEstudo; materiais: MaterialDaCoordenacao[] }) {
  const { contexto } = area;
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-6">
        <section className={`${CARTAO} px-6 py-6 sm:px-8`} aria-labelledby={`contexto-${area.id}`}>
          <h3 id={`contexto-${area.id}`} className="text-[1.25rem] font-extrabold text-[#101d70]">
            Contexto geral
          </h3>
          <p className="mt-3 text-[1rem] leading-[1.75] text-[#2c3557]">
            <Texto>{contexto.introducao}</Texto>
          </p>
          <h4 className={`${ROTULO} mt-6`}>Ao final desta área você saberá</h4>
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
        </section>

        {contexto.topicos.map((topico, i) => (
          <section key={topico.titulo} className={`${CARTAO} px-6 py-6 sm:px-8`} aria-labelledby={`topico-${area.id}-${i}`}>
            <p className={ROTULO}>Tópico {i + 1}</p>
            <h3 id={`topico-${area.id}-${i}`} className="mt-1 text-[1.15rem] font-extrabold text-[#101d70]">
              {topico.titulo}
            </h3>
            {topico.paragrafos.map((paragrafo) => (
              <p key={paragrafo.slice(0, 40)} className="mt-3 text-[0.98rem] leading-[1.75] text-[#2c3557]">
                <Texto>{paragrafo}</Texto>
              </p>
            ))}
            {topico.exemplo && <BlocoDeCodigo legenda={topico.exemplo.legenda}>{topico.exemplo.codigo}</BlocoDeCodigo>}
          </section>
        ))}
      </div>

      <aside className="space-y-6 xl:sticky xl:top-28 xl:self-start">
        <section className="rounded-[18px] border border-[#f5c21b]/70 bg-[#fffaea] px-5 py-5" aria-labelledby={`pontos-${area.id}`}>
          <h3 id={`pontos-${area.id}`} className="flex items-center gap-2 text-[1rem] font-extrabold text-[#101d70]">
            <span aria-hidden="true" className="h-5 w-1 rounded-full bg-[#f5c21b]" />O que mais cai
          </h3>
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

        <section className={`${CARTAO} px-5 py-5`} aria-labelledby={`docs-${area.id}`}>
          <h3 id={`docs-${area.id}`} className="text-[1rem] font-extrabold text-[#101d70]">
            Documentação oficial
          </h3>
          <ul className="mt-3 space-y-2">
            {contexto.documentacao.map((doc) => (
              <li key={doc.url}>
                <a
                  href={doc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group block rounded-[12px] border border-[#e4e8f1] px-3.5 py-3 transition hover:border-[#aab4cf] hover:bg-[#f8f9fd] ${FOCUS_RING}`}
                >
                  <span className="flex items-center justify-between gap-2 text-[0.92rem] font-bold text-[#13206f]">
                    {doc.titulo}
                    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-[#7a84a6] group-hover:text-[#13206f]" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                      <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
                    </svg>
                  </span>
                  <span className="mt-1 block text-[0.84rem] leading-snug text-[#4a5578]">{doc.descricao}</span>
                  <span className="sr-only"> (abre em nova aba)</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        {materiais.length > 0 && (
          <section className={`${CARTAO} px-5 py-5`} aria-labelledby={`materiais-${area.id}`}>
            <h3 id={`materiais-${area.id}`} className="text-[1rem] font-extrabold text-[#101d70]">
              Indicado pela coordenação
            </h3>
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
                  {material.descricao && <span className="block text-[0.84rem] text-[#4a5578]">{material.descricao}</span>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>
    </div>
  );
}
