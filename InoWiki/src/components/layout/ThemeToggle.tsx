"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const temaEscuroAtivo = mounted && resolvedTheme === "dark";

  return (
    <button
      id="Btn-AlternarTema"
      className="ThemeToggle"
      type="button"
      aria-label={temaEscuroAtivo ? "Ativar modo claro" : "Ativar modo escuro"}
      title={temaEscuroAtivo ? "Ativar modo claro" : "Ativar modo escuro"}
      onClick={() => setTheme(temaEscuroAtivo ? "light" : "dark")}
    >
      {temaEscuroAtivo ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
