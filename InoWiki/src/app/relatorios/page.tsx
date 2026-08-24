import { apiFetch } from "@/lib/api";
import { canViewReports, getAuthToken, getSessionUser } from "@/lib/session";
import type { CourseRead, LearningPathRead } from "@/types/api";
import { AlertCircle, ArrowRight, BarChart3, BookOpen, Clock, GraduationCap, ListChecks, TrendingUp } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

interface ReportMetric {
  label: string;
  value: string;
  description: string;
  status: "ok" | "warning";
}

async function safeList<T>(path: string, token: string) {
  try {
    const items = await apiFetch<T[]>(path, {
      token,
      cache: "no-store",
    });

    return { items, error: false };
  } catch {
    return { items: [] as T[], error: true };
  }
}

export default async function PaginaRelatorios() {
  const [token, user] = await Promise.all([getAuthToken(), getSessionUser()]);

  if (!token || !user) {
    redirect("/login?next=/relatorios");
  }

  if (!canViewReports(user)) {
    redirect("/trilha");
  }

  const [courses, paths] = await Promise.all([
    safeList<CourseRead>("/courses", token),
    safeList<LearningPathRead>("/learning-paths", token),
  ]);

  const publishedCourses = courses.items.filter((course) => course.status === "published").length;
  const draftCourses = courses.items.filter((course) => course.status === "draft").length;
  const publishedPaths = paths.items.filter((path) => path.status === "published").length;

  const metrics: ReportMetric[] = [
    {
      label: "Cursos publicados",
      value: courses.error ? "--" : String(publishedCourses),
      description: courses.error ? "Nao foi possivel carregar cursos." : "Conteudos visiveis para participantes.",
      status: courses.error ? "warning" : "ok",
    },
    {
      label: "Cursos em rascunho",
      value: courses.error ? "--" : String(draftCourses),
      description: courses.error ? "Nao foi possivel carregar rascunhos." : "Materiais ainda em preparacao.",
      status: courses.error ? "warning" : "ok",
    },
    {
      label: "Trilhas publicadas",
      value: paths.error ? "--" : String(publishedPaths),
      description: paths.error ? "Nao foi possivel carregar trilhas." : "Sequencias disponiveis para estudo.",
      status: paths.error ? "warning" : "ok",
    },
  ];

  return (
    <section id="Pagina-Relatorios" className="Pagina-Relatorios">
      <div className="Container">
        <header className="Cabecalho-Admin">
          <div>
            <span className="Etiqueta-Admin">
              <BarChart3 size={16} />
              Relatorios
            </span>
            <h1>Desempenho e acompanhamento</h1>
            <p>
              Ola, {user.name}. Esta area concentra indicadores para professores
              acompanharem conteudos, trilhas e progresso dos participantes.
            </p>
          </div>
          <Link className="Btn-Primario" href="/trilha">
            Ver cursos <ArrowRight size={18} />
          </Link>
        </header>

        <section className="Grade-Metricas-Admin" aria-label="Resumo de relatorios">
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
            <h2>Dashboards planejados</h2>
            <div className="Lista-Acoes-Admin">
              <article className="Acao-Admin">
                <GraduationCap size={24} />
                <div>
                  <h3>Desempenho por participante</h3>
                  <p>Ver progresso individual, aulas iniciadas e paginas concluidas.</p>
                </div>
                <span>Em breve</span>
              </article>

              <article className="Acao-Admin">
                <BookOpen size={24} />
                <div>
                  <h3>Engajamento por curso</h3>
                  <p>Identificar cursos com maior acesso, abandono ou conclusao.</p>
                </div>
                <span>Em breve</span>
              </article>

              <article className="Acao-Admin">
                <ListChecks size={24} />
                <div>
                  <h3>Conclusao de trilhas</h3>
                  <p>Acompanhar quais trilhas estao sendo finalizadas pelos alunos.</p>
                </div>
                <span>Em breve</span>
              </article>

              <article className="Acao-Admin">
                <TrendingUp size={24} />
                <div>
                  <h3>Evolucao geral</h3>
                  <p>Visualizar crescimento de uso e atividade recente na plataforma.</p>
                </div>
                <span>Em breve</span>
              </article>
            </div>
          </div>

          <aside className="Resumo-Admin">
            <h2>Dados necessarios</h2>
            <ol>
              <li>Endpoint de progresso consolidado por curso.</li>
              <li>Resumo de progresso por participante.</li>
              <li>Eventos recentes de aprendizagem.</li>
              <li>Filtros por periodo, curso e trilha.</li>
            </ol>
            <div className="Aviso-Relatorio">
              <Clock size={18} />
              <p>Os cards atuais usam dados ja disponiveis. Os dashboards completos dependem de novas rotas agregadas no back-end.</p>
            </div>
          </aside>
        </section>
      </div>
    </section>
  );
}
