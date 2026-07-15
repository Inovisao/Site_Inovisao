import { getSessionUser, isAdmin } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function PaginaAdmin() {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login?next=/admin");
  }

  if (!isAdmin(user)) {
    redirect("/trilha");
  }

  return (
    <section id="Pagina-Admin" className="Secao-Padrao">
      <div className="Container">
        <div className="Cabecalho-Secao">
          <h1>Administracao</h1>
          <p>
            Ola, {user.name}. Esta area aparece apenas para usuarios com perfil de
            administrador.
          </p>
        </div>

        <div className="Grade-Beneficios grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <article className="Card-Beneficio">
            <h3>Usuarios</h3>
            <p>Gerenciar contas, perfis e acesso dos integrantes.</p>
          </article>
          <article className="Card-Beneficio">
            <h3>Conteudos</h3>
            <p>Criar e organizar cursos, aulas e paginas da plataforma.</p>
          </article>
          <article className="Card-Beneficio">
            <h3>Progresso</h3>
            <p>Acompanhar a evolucao dos participantes nas trilhas.</p>
          </article>
        </div>
      </div>
    </section>
  );
}
