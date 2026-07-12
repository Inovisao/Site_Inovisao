import { Github, Linkedin, Mail } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import logoInovisao from "@/components/img/logoInovisao.png";

export function RodapePrincipal() {
  const anoAtual = new Date().getFullYear();

  return (
    <footer id="Rodape-Principal" className="Rodape-Principal">
      <div className="Container Grade-Rodape">
        <div id="Bloco-Marca-Rodape" className="Bloco-Rodape">
          <div className="Marca-Inovisao Marca-Rodape">
            <Image
              src={logoInovisao}
              alt="Logo Inovisão"
              className="h-9 w-9 rounded-lg object-contain"
            />
            <span>Inovisão</span>
          </div>
          <p>Aprenda. Desenvolva. Pesquise. Inove.</p>
        </div>

        <div id="Links-Rodape-Navegacao" className="Bloco-Rodape">
          <h3>Navegação</h3>
          <Link href="/">Início</Link>
          <Link href="/trilha">Trilha de Conhecimento</Link>
        </div>

        <div id="Links-Rodape-Recursos" className="Bloco-Rodape">
          <h3>Recursos</h3>
          <a href="#documentacao">Documentação</a>
          <a href="#faq">FAQ</a>
          <a href="#contato">Contato</a>
        </div>

        <div id="Links-Rodape-Sociais" className="Bloco-Rodape">
          <h3>Redes Sociais</h3>
          <div className="Lista-RedesSociais">
            <a href="#github" aria-label="GitHub">
              <Github size={20} />
            </a>
            <a href="#email" aria-label="Email">
              <Mail size={20} />
            </a>
            <a href="#linkedin" aria-label="LinkedIn">
              <Linkedin size={20} />
            </a>
          </div>
        </div>
      </div>

      <div className="Container Linha-Direitos">
        <p>© {anoAtual} Inovisão - Grupo de Pesquisa. Todos os direitos reservados.</p>
      </div>
    </footer>
  );
}
