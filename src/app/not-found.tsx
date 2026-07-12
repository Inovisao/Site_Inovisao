import Link from "next/link";

export default function PaginaNaoEncontrada() {
  return (
    <section id="Pagina-NaoEncontrada" className="Pagina-NaoEncontrada">
      <div className="Container">
        <h1>Página não encontrada</h1>
        <p>Não encontramos a rota solicitada. Volte para a trilha e continue navegando pelos conteúdos.</p>
        <Link id="Btn-VoltarParaTrilha" className="Btn-Primario" href="/trilha">
          Voltar para Trilha
        </Link>
      </div>
    </section>
  );
}
