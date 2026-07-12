import { BreadcrumbTrilha } from "@/components/trilha/BreadcrumbTrilha";
import { CardTopico } from "@/components/trilha/CardTopico";
import { buscarNivelPorSlug, trilhas } from "@/data/trilhas";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

interface PaginaNivelProps {
  params: Promise<{ nivelSlug: string }>;
}

export function generateStaticParams() {
  return trilhas.map((nivel) => ({ nivelSlug: nivel.slug }));
}

export default async function PaginaNivel({ params }: PaginaNivelProps) {
  const { nivelSlug } = await params;
  const nivel = buscarNivelPorSlug(nivelSlug);

  if (!nivel) {
    notFound();
  }

  return (
    <div id={`Pagina-Nivel-${nivel.slug}`} className="Pagina-Nivel">
      <section id="Cabecalho-Nivel" className="Cabecalho-Pagina">
        <div className="Container">
          <Link id="Btn-VoltarTrilha" className="Btn-Voltar" href="/trilha">
            <ArrowLeft size={18} /> Voltar
          </Link>

          <BreadcrumbTrilha
            itens={[
              { rotulo: "Início", href: "/" },
              { rotulo: "Trilha", href: "/trilha" },
              { rotulo: nivel.nome },
            ]}
          />

          <div className="Titulo-Pagina Titulo-ComIcone">
            <span className="Icone-Nivel-Grande" aria-hidden="true">
              {nivel.icone}
            </span>
            <div>
              <h1>{nivel.nome}</h1>
              <p>{nivel.descricao}</p>
            </div>
          </div>
        </div>
      </section>

      <section id="Area-TopicosNivel" className="Secao-Padrao">
        <div className="Container">
          <div className="Cabecalho-Lista">
            <h2>Tópicos ({nivel.topicos.length})</h2>
          </div>

          <div className="Grade-Topicos grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {nivel.topicos.map((topico) => (
              <CardTopico key={topico.id} topico={topico} nivelSlug={nivel.slug} />
            ))}
          </div>
        </div>
      </section>

      <section id="Area-SobreNivel" className="Secao-Padrao Secao-Cinza">
        <div className="Container Texto-Explicativo">
          <h2>Sobre este nível</h2>
          <p>
            Este nível contém <strong>{nivel.topicos.length} tópicos</strong> essenciais para sua formação.
          </p>
          <p>
            Cada tópico inclui subtópicos, objetivos de aprendizado, materiais recomendados e sugestões de prática.
          </p>
          <p>
            Não há uma ordem obrigatória, mas seguir a sequência apresentada ajuda na compreensão.
          </p>
        </div>
      </section>
    </div>
  );
}
