import type { Topico } from "@/types/trilha";
import { ArrowRight, BookOpen } from "lucide-react";
import Link from "next/link";

interface CardTopicoProps {
  topico: Topico;
  nivelSlug: string;
}

export function CardTopico({ topico, nivelSlug }: CardTopicoProps) {
  return (
    <article id={`Card-Topico-${topico.slug}`} className="Card-Topico">
      <Link className="Link-Card-Topico" href={`/trilha/${nivelSlug}/${topico.slug}`}>
        <div className="Icone-Topico">
          <BookOpen size={24} />
        </div>

        <h3>{topico.nome}</h3>
        <p className="Descricao-Card">{topico.descricao}</p>

        <p className="Contador-Subtopicos">
          <strong>{topico.subtopicos.length}</strong> subtópicos
        </p>

        <span id={`Btn-Aprender-${topico.slug}`} className="Btn-Secundario Btn-Card inline-flex w-full min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 font-bold text-blue-600 transition hover:border-blue-600 hover:bg-blue-50">
          Aprender <ArrowRight size={17} />
        </span>
      </Link>
    </article>
  );
}
