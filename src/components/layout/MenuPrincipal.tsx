"use client";

import logoInovisao from "@/components/img/logoInovisao.png";
import type { UserRead } from "@/types/api";
import { BarChart3, CircleUserRound, LogOut, Menu, Shield, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ThemeToggle } from "./ThemeToggle";

export function MenuPrincipal() {
  const router = useRouter();
  const pathname = usePathname();
  const [menuAberto, setMenuAberto] = useState(false);
  const [user, setUser] = useState<UserRead | null>(null);

  useEffect(() => {
    let ativo = true;

    async function carregarUsuario() {
      try {
        const response = await fetch("/api/auth/me", { cache: "no-store" });

        if (!response.ok) {
          if (ativo) {
            setUser(null);
          }
          return;
        }

        const data = (await response.json()) as { user: UserRead | null };

        if (ativo) {
          setUser(data.user);
        }
      } catch {
        if (ativo) {
          setUser(null);
        }
      }
    }

    carregarUsuario();
    window.addEventListener("inowiki-auth-changed", carregarUsuario);

    return () => {
      ativo = false;
      window.removeEventListener("inowiki-auth-changed", carregarUsuario);
    };
  }, [pathname]);

  async function sair() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMenuAberto(false);
    window.dispatchEvent(new Event("inowiki-auth-changed"));
    router.push("/login");
    router.refresh();
  }

  const usuarioEhAdmin = user?.role === "system_admin";
  const podeVerRelatorios = user?.role === "system_admin" || user?.role === "professor";
  const perfilUsuario =
    user?.role === "system_admin" ? "Admin" : user?.role === "professor" ? "Professor" : "Usuario";

  return (
    <header
      id="Cabecalho-Principal"
      className="Cabecalho-Principal fixed left-0 top-0 z-50 w-full border-b border-slate-200 bg-white/95 backdrop-blur-md"
    >
      <nav
        id="Menu-Principal"
        className="Menu-Principal mx-auto flex h-16 w-[calc(100%-32px)] max-w-[1180px] items-center justify-between gap-6"
        aria-label="Navegacao principal"
      >
        <Link id="Link-Logo-Inovisao" className="Marca-Inovisao" href="/">
          <Image
            src={logoInovisao}
            alt="Logo Inovisao"
            className="h-9 w-9 rounded-lg object-contain"
            priority
          />
          <span>Inovisao</span>
        </Link>

        <div id="Links-Desktop" className="Links-Desktop hidden items-center gap-7 md:flex">
          <Link className="Link-Navegacao" href="/">
            Inicio
          </Link>
          <Link className="Link-Navegacao" href="/trilha">
            Trilha
          </Link>
          <Link className="Link-Navegacao" href="/#sobre">
            Sobre
          </Link>
          {usuarioEhAdmin && (
            <Link className="Link-Navegacao" href="/admin">
              Admin
            </Link>
          )}
          {podeVerRelatorios && (
            <Link className="Link-Navegacao" href="/relatorios">
              Relatorios
            </Link>
          )}
        </div>

        <div className="Acoes-Menu-Desktop hidden items-center gap-3 md:flex">
          <ThemeToggle />
          {user ? (
            <>
              <div className="Usuario-Conectado" title={user.email}>
                <CircleUserRound size={20} />
                <span>
                  <strong>{user.name}</strong>
                  <small>{perfilUsuario}</small>
                </span>
              </div>
              {usuarioEhAdmin && (
                <Link
                  id="Btn-Admin-Menu"
                  className="Btn-Secundario Btn-Menu-Desktop inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 font-bold text-blue-600 transition hover:border-blue-600 hover:bg-blue-50"
                  href="/admin"
                >
                  <Shield size={17} />
                  Admin
                </Link>
              )}
              {podeVerRelatorios && (
                <Link
                  id="Btn-Relatorios-Menu"
                  className="Btn-Secundario Btn-Menu-Desktop inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 font-bold text-blue-600 transition hover:border-blue-600 hover:bg-blue-50"
                  href="/relatorios"
                >
                  <BarChart3 size={17} />
                  Relatorios
                </Link>
              )}
              <button
                id="Btn-Sair-Menu"
                className="Btn-Primario Btn-Menu-Desktop inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-blue-600 bg-blue-600 px-5 py-2.5 font-bold text-white transition hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-lg"
                type="button"
                onClick={sair}
              >
                <LogOut size={17} />
                Sair
              </button>
            </>
          ) : (
            <>
              <Link
                id="Btn-CriarConta-Menu"
                className="Btn-Secundario Btn-Menu-Desktop inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 font-bold text-blue-600 transition hover:border-blue-600 hover:bg-blue-50"
                href="/cadastro"
              >
                Criar conta
              </Link>
              <Link
                id="Btn-Entrar-Menu"
                className="Btn-Primario Btn-Menu-Desktop inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-blue-600 bg-blue-600 px-5 py-2.5 font-bold text-white transition hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-lg"
                href="/login"
              >
                Entrar
              </Link>
            </>
          )}
        </div>

        <button
          id="Btn-AbrirMenu-Mobile"
          className="Btn-Icone-Mobile inline-flex h-10 w-10 items-center justify-center rounded-lg border border-transparent bg-transparent text-slate-800 md:hidden"
          type="button"
          aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
          aria-expanded={menuAberto}
          onClick={() => setMenuAberto((estadoAtual) => !estadoAtual)}
        >
          {menuAberto ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {menuAberto && (
        <div
          id="Menu-Mobile"
          className="Menu-Mobile mx-auto flex w-[calc(100%-32px)] max-w-[1180px] flex-col gap-3 border-t border-slate-200 py-4 md:hidden"
        >
          <Link className="Link-Navegacao-Mobile" href="/" onClick={() => setMenuAberto(false)}>
            Inicio
          </Link>
          <Link
            className="Link-Navegacao-Mobile"
            href="/trilha"
            onClick={() => setMenuAberto(false)}
          >
            Trilha
          </Link>
          <Link
            className="Link-Navegacao-Mobile"
            href="/#sobre"
            onClick={() => setMenuAberto(false)}
          >
            Sobre
          </Link>
          {usuarioEhAdmin && (
            <Link
              className="Link-Navegacao-Mobile"
              href="/admin"
              onClick={() => setMenuAberto(false)}
            >
              Admin
            </Link>
          )}
          {podeVerRelatorios && (
            <Link
              className="Link-Navegacao-Mobile"
              href="/relatorios"
              onClick={() => setMenuAberto(false)}
            >
              Relatorios
            </Link>
          )}
          <ThemeToggle />
          {user ? (
            <>
              <div className="Usuario-Conectado Usuario-Conectado-Mobile" title={user.email}>
                <CircleUserRound size={20} />
                <span>
                  <strong>{user.name}</strong>
                  <small>{perfilUsuario}</small>
                </span>
              </div>
              <button
                id="Btn-Sair-Mobile"
                className="Btn-Primario inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-blue-600 bg-blue-600 px-5 py-2.5 font-bold text-white transition hover:bg-blue-700"
                type="button"
                onClick={sair}
              >
                <LogOut size={17} />
                Sair
              </button>
            </>
          ) : (
            <>
              <Link
                id="Btn-CriarConta-Mobile"
                className="Btn-Secundario inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 font-bold text-blue-600 transition hover:border-blue-600 hover:bg-blue-50"
                href="/cadastro"
                onClick={() => setMenuAberto(false)}
              >
                Criar conta
              </Link>
              <Link
                id="Btn-Entrar-Mobile"
                className="Btn-Primario inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-blue-600 bg-blue-600 px-5 py-2.5 font-bold text-white transition hover:bg-blue-700"
                href="/login"
                onClick={() => setMenuAberto(false)}
              >
                Entrar
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}
