import { apiFetch } from "@/lib/api";
import { getAuthToken, getSessionUser, isAdmin } from "@/lib/session";
import type { CourseRead, LearningPathRead, UserRead } from "@/types/api";
import { AlertCircle, ArrowRight, BarChart3, BookOpen, ListChecks, ShieldCheck, Users } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

interface AdminMetric {
  label: string;
  value: string;
  description: string;
  status: "ok" | "warning";
}

async function safeCount<T>(path: string, token: string) {
  try {
    const items = await apiFetch<T[]>(path, {
      token,
      cache: "no-store",
    });

    return { count: items.length, error: false };
  } catch {
    return { count: 0, error: true };
  }
}

export default async function PaginaAdmin() {
  const [token, user] = await Promise.all([getAuthToken(), getSessionUser()]);

  if (!token || !user) {
    redirect("/login?next=/admin");
  }

  if (!isAdmin(user)) {
    redirect("/trilha");
  }

  const [users, courses, paths] = await Promise.all([
    safeCount<UserRead>("/users", token),
    safeCount<CourseRead>("/courses", token),
    safeCount<LearningPathRead>("/learning-paths", token),
  ]);

  const metrics: AdminMetric[] = [
    {
      label: "Usuarios",
      value: users.error ? "--" : String(users.count),
      description: users.error ? "Nao foi possivel carregar usuarios." : "Contas cadastradas no sistema.",
      status: users.error ? "warning" : "ok",
    },
    {
      label: "Cursos",
      value: courses.error ? "--" : String(courses.count),
      description: courses.error ? "Nao foi possivel carregar cursos." : "Conteudos disponiveis para organizacao.",
      status: courses.error ? "warning" : "ok",
    },
    {
      label: "Trilhas",
      value: paths.error ? "--" : String(paths.count),
      description: paths.error ? "Nao foi possivel carregar trilhas." : "Sequencias de aprendizagem configuradas.",
      status: paths.error ? "warning" : "ok",
    },
  ];

  return (
    <section id="Pagina-Admin" className="Pagina-Admin">
      <div className="Container">
        <header className="Cabecalho-Admin">
          <div>
            <span className="Etiqueta-Admin">
              <ShieldCheck size={16} />
              Administrador
            </span>
            <h1>Painel administrativo</h1>
            <p>Ola, {user.name}. Gerencie a estrutura do InoWiki e acompanhe a operacao da plataforma.</p>
          </div>
          <Link className="Btn-Primario" href="/trilha">
            Ver trilhas <ArrowRight size={18} />
          </Link>
        </header>

        <section className="Grade-Metricas-Admin" aria-label="Resumo administrativo">
          {metrics.map((metric) => (
            <article className="Card-Metrica-Admin" key={metric.label}>
              <div className="Topo-Metrica-Admin">
                <span>{metric.label}</span>
                {metric.status === "warning" && <AlertCircle size={18} />}
              </div>
              <strong>{metric.value}</strong>
              <p>{metric.description}</p>
            </article>
          ))}
        </section>

        <section className="Grade-Painel-Admin">
          <div className="Area-Acoes-Admin">
            <h2>Areas de gestao</h2>
            <div className="Lista-Acoes-Admin">
              <Link className="Acao-Admin Link-Acao-Admin" href="/admin/usuarios">
                <Users size={24} />
                <div>
                  <h3>Usuarios e permissoes</h3>
                  <p>Consultar contas, alterar perfis e desativar acessos quando necessario.</p>
                </div>
                <span>Abrir</span>
              </Link>

              <article className="Acao-Admin">
                <BookOpen size={24} />
                <div>
                  <h3>Conteudos</h3>
                  <p>Criar cursos, secoes, aulas e paginas para as trilhas do laboratorio.</p>
                </div>
                <span>Em breve</span>
              </article>

              <article className="Acao-Admin">
                <ListChecks size={24} />
                <div>
                  <h3>Trilhas</h3>
                  <p>Organizar cursos em sequencias de aprendizagem para novos integrantes.</p>
                </div>
                <span>Em breve</span>
              </article>

              <article className="Acao-Admin">
                <BarChart3 size={24} />
                <div>
                  <h3>Progresso e relatorios</h3>
                  <p>Acompanhar participacao, conclusoes e indicadores de aprendizagem.</p>
                </div>
                <span>Em breve</span>
              </article>
            </div>
          </div>

          <aside className="Resumo-Admin">
            <h2>Proximas integracoes</h2>
            <ol>
              <li>Listagem e edicao de usuarios.</li>
              <li>CRUD de cursos e paginas.</li>
              <li>Organizacao visual das trilhas.</li>
              <li>Dashboard de progresso dos participantes.</li>
            </ol>
          </aside>
        </section>
      </div>
    </section>
  );
}
