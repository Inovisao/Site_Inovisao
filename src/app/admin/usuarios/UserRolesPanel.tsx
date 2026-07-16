"use client";

import type { UserRead, UserRole } from "@/types/api";
import { RefreshCw, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const roleLabels: Record<UserRole, string> = {
  participant: "Usuario",
  professor: "Professor",
  system_admin: "Administrador",
};

const roles: UserRole[] = ["participant", "professor", "system_admin"];

interface UsersResponse {
  users?: UserRead[];
  user?: UserRead;
  currentUserId?: string;
  message?: string;
}

export function UserRolesPanel() {
  const [users, setUsers] = useState<UserRead[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [savingUserId, setSavingUserId] = useState<string | null>(null);

  const roleCounts = useMemo(() => {
    return users.reduce(
      (counts, user) => {
        counts[user.role] += 1;
        return counts;
      },
      { participant: 0, professor: 0, system_admin: 0 } satisfies Record<UserRole, number>,
    );
  }, [users]);

  async function carregarUsuarios() {
    setCarregando(true);
    setErro(null);

    try {
      const response = await fetch("/api/admin/users", { cache: "no-store" });
      const data = (await response.json()) as UsersResponse;

      if (!response.ok || !data.users) {
        setErro(data.message ?? "Nao foi possivel carregar os usuarios.");
        return;
      }

      setUsers(data.users);
      setCurrentUserId(data.currentUserId ?? null);
    } catch {
      setErro("Nao foi possivel conectar com o servidor.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarUsuarios();
  }, []);

  async function atualizarPerfil(userId: string, role: UserRole) {
    setErro(null);
    setSucesso(null);
    setSavingUserId(userId);

    try {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId, role }),
      });
      const data = (await response.json()) as UsersResponse;

      if (!response.ok || !data.user) {
        setErro(data.message ?? "Nao foi possivel atualizar o perfil.");
        return;
      }

      setUsers((currentUsers) =>
        currentUsers.map((user) => (user.id === data.user?.id ? data.user : user)),
      );
      setSucesso(`${data.user.name} agora esta como ${roleLabels[data.user.role]}.`);
    } catch {
      setErro("Nao foi possivel conectar com o servidor.");
    } finally {
      setSavingUserId(null);
    }
  }

  return (
    <div className="Painel-Usuarios-Admin">
      <section className="Grade-Metricas-Admin" aria-label="Resumo de perfis">
        <article className="Card-Metrica-Admin">
          <div className="Topo-Metrica-Admin">
            <span>Usuarios</span>
          </div>
          <strong>{users.length}</strong>
          <p>Contas cadastradas no InoWiki.</p>
        </article>
        <article className="Card-Metrica-Admin">
          <div className="Topo-Metrica-Admin">
            <span>Professores</span>
          </div>
          <strong>{roleCounts.professor}</strong>
          <p>Perfis com acesso a relatorios e gestao de conteudo.</p>
        </article>
        <article className="Card-Metrica-Admin">
          <div className="Topo-Metrica-Admin">
            <span>Administradores</span>
          </div>
          <strong>{roleCounts.system_admin}</strong>
          <p>Perfis com permissao total de administracao.</p>
        </article>
      </section>

      <section className="Card-Conteudo Lista-Usuarios-Admin">
        <div className="Cabecalho-ListaUsuarios">
          <div>
            <h2>Perfis cadastrados</h2>
            <p>Promova ou ajuste o perfil de acesso de cada integrante.</p>
          </div>
          <button className="ThemeToggle" type="button" title="Atualizar" onClick={carregarUsuarios}>
            <RefreshCw size={18} />
          </button>
        </div>

        {erro && (
          <p className="Mensagem-Erro" role="alert">
            {erro}
          </p>
        )}

        {sucesso && <p className="Mensagem-Sucesso">{sucesso}</p>}

        {carregando ? (
          <p className="Texto-Apoio">Carregando usuarios...</p>
        ) : users.length === 0 ? (
          <p className="Texto-Apoio">Nenhum usuario encontrado.</p>
        ) : (
          <div className="Tabela-Usuarios" role="table" aria-label="Perfis cadastrados">
            <div className="Linha-Usuario Linha-Usuario-Cabecalho" role="row">
              <span>Nome</span>
              <span>Email</span>
              <span>Perfil</span>
              <span>Status</span>
            </div>

            {users.map((user) => {
              const saving = savingUserId === user.id;
              const isCurrentUser = currentUserId === user.id;

              return (
                <div className="Linha-Usuario" role="row" key={user.id}>
                  <span>
                    {user.name}
                    {isCurrentUser && <small>Voce</small>}
                  </span>
                  <span>{user.email}</span>
                  <span>
                    <select
                      value={user.role}
                      disabled={saving}
                      aria-label={`Perfil de ${user.name}`}
                      onChange={(event) => atualizarPerfil(user.id, event.target.value as UserRole)}
                    >
                      {roles.map((role) => (
                        <option value={role} key={role}>
                          {roleLabels[role]}
                        </option>
                      ))}
                    </select>
                  </span>
                  <span className={user.is_active ? "Status-Ativo" : "Status-Inativo"}>
                    <ShieldCheck size={16} />
                    {user.is_active ? "Ativo" : "Inativo"}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
