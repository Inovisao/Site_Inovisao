import { BreadcrumbTrilha } from "@/components/trilha/BreadcrumbTrilha";
import { CardNivel } from "@/components/trilha/CardNivel";
import { trilhas } from "@/data/trilhas";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function PaginaTrilha() {
  return (
    <div id="Pagina-Trilha" className="Pagina-Trilha">
      <section id="Cabecalho-Trilha" className="Cabecalho-Pagina">
        <div className="Container">
          <Link id="Btn-VoltarInicio" className="Btn-Voltar" href="/">
            <ArrowLeft size={18} /> Voltar
          </Link>

          <BreadcrumbTrilha
            itens={[
              { rotulo: "Início", href: "/" },
              { rotulo: "Trilha de Conhecimento" },
            ]}
          />

          <div className="Titulo-Pagina">
            <h1>Trilha de Conhecimento</h1>
            <p>
              Escolha seu nível de aprendizado e explore tópicos estruturados para pesquisa,
              desenvolvimento e inovação.
            </p>
          </div>
        </div>
      </section>

      <section id="Area-ListaNiveis" className="Secao-Padrao">
        <div className="Container Grade-Niveis grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {trilhas.map((nivel) => (
            <CardNivel key={nivel.id} nivel={nivel} />
          ))}
        </div>
      </section>

      <section id="Area-ComoUsar" className="Secao-Padrao Secao-Cinza">
        <div className="Container Texto-Explicativo">
          <h2>Como usar a plataforma</h2>
          <p>
            <strong>1. Escolha seu nível:</strong> comece pelo Básico se você é novo, ou avance para
            uma trilha compatível com sua experiência.
          </p>
          <p>
            <strong>2. Explore os tópicos:</strong> cada nível reúne conteúdos relacionados com objetivos,
            aulas e materiais.
          </p>
          <p>
            <strong>3. Aprenda e pratique:</strong> siga as sugestões práticas para consolidar conhecimento.
          </p>
          <p>
            <strong>4. Avance:</strong> depois de dominar um tópico, siga para o próximo no seu ritmo.
          </p>
        </div>
      </section>
    </div>
  );
}
