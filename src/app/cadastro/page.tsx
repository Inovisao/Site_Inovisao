"use client";

import type { UserRead } from "@/types/api";
import { UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

interface RegisterResponse {
  user?: UserRead;
  message?: string;
}

export default function PaginaCadastro() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro(null);

    if (password.length < 8) {
      setErro("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }

    setCarregando(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, email, password }),
      });
      const data = (await response.json()) as RegisterResponse;

      if (!response.ok || !data.user) {
        setErro(data.message ?? "Nao foi possivel criar sua conta.");
        return;
      }

      window.dispatchEvent(new Event("inowiki-auth-changed"));
      router.replace("/trilha");
      router.refresh();
    } catch (error) {
      console.error("Erro ao criar conta", error);
      setErro("Nao foi possivel concluir o cadastro agora.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <section id="Pagina-Cadastro" className="Secao-Padrao">
      <div className="Container">
        <div className="Formulario-Autenticacao">
          <div className="Cabecalho-Secao">
            <h1>Criar conta</h1>
            <p>Cadastre-se para acessar as trilhas e acompanhar seu progresso.</p>
          </div>

          <form className="Formulario-Login" onSubmit={handleSubmit}>
            <label>
              <span>Nome</span>
              <input
                type="text"
                value={name}
                autoComplete="name"
                required
                onChange={(event) => setName(event.target.value)}
              />
            </label>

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
                autoComplete="new-password"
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
              <UserPlus size={18} />
              {carregando ? "Criando conta..." : "Criar conta"}
            </button>
          </form>

          <p className="Texto-Alternancia-Auth">
            Ja tem conta? <Link href="/login">Entrar</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
