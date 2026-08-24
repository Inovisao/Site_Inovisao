import { ChevronRight } from "lucide-react";
import Link from "next/link";

interface ItemBreadcrumb {
  rotulo: string;
  href?: string;
}

interface BreadcrumbTrilhaProps {
  itens: ItemBreadcrumb[];
}

export function BreadcrumbTrilha({ itens }: BreadcrumbTrilhaProps) {
  return (
    <nav id="Navegacao-Breadcrumb" className="Breadcrumb-Trilha" aria-label="Caminho da página">
      {itens.map((item, indice) => (
        <span className="Item-Breadcrumb" key={`${item.rotulo}-${indice}`}>
          {indice > 0 && <ChevronRight className="Icone-Breadcrumb" size={16} aria-hidden="true" />}
          {item.href ? (
            <Link href={item.href}>{item.rotulo}</Link>
          ) : (
            <strong>{item.rotulo}</strong>
          )}
        </span>
      ))}
    </nav>
  );
}
