import { MenuPrincipal } from "@/components/layout/MenuPrincipal";
import { RodapePrincipal } from "@/components/layout/RodapePrincipal";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Inovisão - Trilha de Conhecimento",
  description:
    "Plataforma de onboarding e aprendizado para o grupo de pesquisa Inovisão.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <MenuPrincipal />
          <main id="Conteudo-Principal" className="Conteudo-Principal min-h-[72vh] pt-16">
            {children}
          </main>
          <RodapePrincipal />
        </ThemeProvider>
      </body>
    </html>
  );
}
