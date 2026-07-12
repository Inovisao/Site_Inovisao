import type { NivelTrilha } from "@/types/trilha";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

interface CardNivelProps {
  nivel: NivelTrilha;
}

export function CardNivel({ nivel }: CardNivelProps) {
  return (
    <article id={`Card-Nivel-${nivel.slug}`} className="Card-Nivel">
      <Link className="Link-Card-Nivel" href={`/trilha/${nivel.slug}`}>
        <div className="Topo-Card-Nivel">
          <span className="Icone-Nivel" aria-hidden="true">
            {nivel.icone}
          </span>
          <h3>{nivel.nome}</h3>
        </div>

        <p className="Descricao-Card">{nivel.descricao}</p>

        <p className="Contador-Topicos">
          <strong>{nivel.topicos.length}</strong> tópicos
        </p>

        <span id={`Btn-Explorar-${nivel.slug}`} className="Btn-Primario Btn-Card inline-flex w-full min-h-10 items-center justify-center gap-2 rounded-lg border border-blue-600 bg-blue-600 px-5 py-2.5 font-bold text-white transition hover:bg-blue-700">
          Explorar <ArrowRight size={17} />
        </span>
      </Link>
    </article>
  );
}
