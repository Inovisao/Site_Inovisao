import { getSessionUser, isAdmin } from "@/lib/session";
import { ShieldCheck } from "lucide-react";
import { redirect } from "next/navigation";
import { UserRolesPanel } from "./UserRolesPanel";

export default async function PaginaUsuariosAdmin() {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login?next=/admin/usuarios");
  }

  if (!isAdmin(user)) {
    redirect("/trilha");
  }

  return (
    <section id="Pagina-Usuarios-Admin" className="Pagina-Admin">
      <div className="Container">
        <header className="Cabecalho-Admin">
          <div>
            <span className="Etiqueta-Admin">
              <ShieldCheck size={16} />
              Administrador
            </span>
            <h1>Usuarios e permissoes</h1>
            <p>
              Consulte os perfis do InoWiki e promova usuarios para professor ou administrador
              quando necessario.
            </p>
          </div>
        </header>

        <UserRolesPanel />
      </div>
    </section>
  );
}
