"use client";

import type { UserRead } from "@/types/api";
import { LogIn } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";

interface LoginResponse {
  user?: UserRead;
  message?: string;
}

function getDestination(user: UserRead) {
  if (user.role === "system_admin") {
    return "/admin";
  }

  return "/trilha";
}

function ConteudoLogin() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro(null);
    setCarregando(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });
      const data = (await response.json()) as LoginResponse;

      if (!response.ok || !data.user) {
        setErro(data.message ?? "Nao foi possivel entrar com esses dados.");
        return;
      }

      window.dispatchEvent(new Event("inowiki-auth-changed"));
      router.replace(searchParams.get("next") ?? getDestination(data.user));
      router.refresh();
    } catch {
      setErro("Nao foi possivel conectar com o servidor.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <section id="Pagina-Login" className="Secao-Padrao">
      <div className="Container">
        <div className="Formulario-Autenticacao">
          <div className="Cabecalho-Secao">
            <h1>Entrar no InoWiki</h1>
            <p>Use sua conta para acessar trilhas, progresso e areas administrativas.</p>
          </div>

          <form className="Formulario-Login" onSubmit={handleSubmit}>
            <label>
              <span>Email</span>
              <input
                type="email"
                value={email}
                autoComplete="email"
                required
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>

            <label>
              <span>Senha</span>
              <input
                type="password"
                value={password}
                autoComplete="current-password"
                required
                minLength={8}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>

            {erro && (
              <p className="Mensagem-Erro" role="alert">
                {erro}
              </p>
            )}

            <button className="Btn-Primario Btn-LarguraTotal" type="submit" disabled={carregando}>
              <LogIn size={18} />
              {carregando ? "Entrando..." : "Entrar"}
            </button>
          </form>

          <p className="Texto-Alternancia-Auth">
            Ainda nao tem conta? <Link href="/cadastro">Criar conta</Link>
          </p>
        </div>
      </div>
    </section>
  );
}

export default function PaginaLogin() {
  return (
    <Suspense>
      <ConteudoLogin />
    </Suspense>
  );
}
