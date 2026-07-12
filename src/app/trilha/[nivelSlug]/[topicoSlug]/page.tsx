import { BreadcrumbTrilha } from "@/components/trilha/BreadcrumbTrilha";
import { DetalheTopico } from "@/components/trilha/DetalheTopico";
import { buscarNivelPorSlug, buscarTopicoNaTrilha, trilhas } from "@/data/trilhas";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

interface PaginaTopicoProps {
  params: Promise<{ nivelSlug: string; topicoSlug: string }>;
}

export function generateStaticParams() {
  return trilhas.flatMap((nivel) =>
    nivel.topicos.map((topico) => ({
      nivelSlug: nivel.slug,
      topicoSlug: topico.slug,
    })),
  );
}

export default async function PaginaTopico({ params }: PaginaTopicoProps) {
  const { nivelSlug, topicoSlug } = await params;
  const nivel = buscarNivelPorSlug(nivelSlug);
  const topico = buscarTopicoNaTrilha(nivelSlug, topicoSlug);

  if (!nivel || !topico) {
    notFound();
  }

  return (
    <div id={`Pagina-Topico-${topico.slug}`} className="Pagina-Topico">
      <section id="Cabecalho-Topico" className="Cabecalho-Pagina">
        <div className="Container">
          <Link id="Btn-VoltarNivelTopo" className="Btn-Voltar" href={`/trilha/${nivel.slug}`}>
            <ArrowLeft size={18} /> Voltar
          </Link>

          <BreadcrumbTrilha
            itens={[
              { rotulo: "Início", href: "/" },
              { rotulo: "Trilha", href: "/trilha" },
              { rotulo: nivel.nome, href: `/trilha/${nivel.slug}` },
              { rotulo: topico.nome },
            ]}
          />

          <div className="Titulo-Pagina">
            <div className="Linha-EtiquetaNivel">
              <span className="Icone-Nivel-Topico" aria-hidden="true">
                {nivel.icone}
              </span>
              <span className="Etiqueta-Nivel">{nivel.nome}</span>
            </div>
            <h1>{topico.nome}</h1>
            <p>{topico.descricao}</p>
          </div>
        </div>
      </section>

      <section id="Area-DetalheTopico" className="Secao-Padrao">
        <div className="Container">
          <DetalheTopico nivel={nivel} topico={topico} />
        </div>
      </section>
    </div>
  );
}
