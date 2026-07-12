import { CardNivel } from "@/components/trilha/CardNivel";
import { trilhas } from "@/data/trilhas";
import { ArrowRight, BookOpen, Users, Zap } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import logoInovisao from "@/components/img/logoInovisao.png";

export default function PaginaInicial() {
  return (
    <div id="Pagina-Inicial" className="Pagina-Inicial">
      <section id="Area-Inicio" className="Secao-Hero">
        <div className="Container Grade-Hero grid grid-cols-1 items-center gap-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(320px,0.95fr)]">
          <div className="Texto-Hero">
            <h1>Trilha de aprendizado para novos alunos do inovisao</h1>
            <p>
              Bem-vindo ao Inovisão, a plataforma de onboarding e aprendizado para o grupo de pesquisa.
              Siga uma trilha estruturada de estudos e prepare-se para contribuir em projetos inovadores.
            </p>

            <div id="Acoes-Hero" className="Grupo-Botoes flex flex-wrap gap-3">
              <Link id="Btn-ComecarTrilha-Hero" className="Btn-Primario Btn-Grande inline-flex min-h-13 items-center justify-center gap-2 rounded-lg border border-blue-600 bg-blue-600 px-6 py-3.5 font-bold text-white transition hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-lg" href="/trilha">
                Começar Trilha <ArrowRight size={20} />
              </Link>
              <Link id="Btn-ConhecerInovisao" className="Btn-Secundario Btn-Grande inline-flex min-h-13 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-6 py-3.5 font-bold text-blue-600 transition hover:border-blue-600 hover:bg-blue-50" href="#sobre">
                Conhecer o Inovisão
              </Link>
            </div>
          </div>

          <div id="Imagem-Hero-Pesquisa" className="Ilustracao-Hero" aria-hidden="true">
            <div className="Painel-Hero">
              <img
                src ={logoInovisao.src}
                alt ="Logo do Inovisão"
                className = "h-90 object-contain">
                </img>
           <div className="Logo-Inovisao-Inicio"> </div>
              
              <p className ="px-10">Trilha guiada para novos integrantes</p>
            </div>
          </div>
        </div>
      </section>

      <section id="sobre" className="Secao-Padrao">
        <div className="Container">
          <div className="Cabecalho-Secao">
            <h2>Sobre o Inovisão</h2>
            <p>
              O Inovisão é um grupo de pesquisa dedicado à inovação, tecnologia e desenvolvimento científico.
              A plataforma facilita o onboarding de novos integrantes com uma trilha clara e progressiva.
            </p>
          </div>

          <div id="Grade-Beneficios" className="Grade-Beneficios grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            <article id="Card-Beneficio-Trilha" className="Card-Beneficio">
              <BookOpen size={28} />
              <h3>Trilha Estruturada</h3>
              <p>Aprenda de forma progressiva, dos fundamentos até tópicos avançados de pesquisa.</p>
            </article>
            <article id="Card-Beneficio-Pratica" className="Card-Beneficio">
              <Zap size={28} />
              <h3>Conteúdo Prático</h3>
              <p>Cada tópico inclui objetivos, práticas recomendadas e materiais de referência.</p>
            </article>
            <article id="Card-Beneficio-Comunidade" className="Card-Beneficio">
              <Users size={28} />
              <h3>Comunidade</h3>
              <p>Faça parte de uma comunidade de pesquisadores e desenvolvedores focados em inovação.</p>
            </article>
          </div>
        </div>
      </section>

      <section id="Area-TrilhasHome" className="Secao-Padrao Secao-Cinza">
        <div className="Container">
          <div className="Cabecalho-Secao">
            <h2>Trilhas de Aprendizado</h2>
            <p>Escolha seu nível e comece a aprender com uma sequência organizada de tópicos.</p>
          </div>

          <div className="Grade-Niveis grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {trilhas.map((nivel) => (
              <CardNivel key={nivel.id} nivel={nivel} />
            ))}
          </div>
        </div>
      </section>

      <section id="Chamada-Final" className="Secao-Padrao">
        <div className="Container">
          <div className="Bloco-ChamadaFinal">
            <h2>Pronto para começar?</h2>
            <p>Explore a trilha de aprendizado e prepare-se para contribuir em projetos inovadores do Inovisão.</p>
            <Link id="Btn-AcessarTrilha-Final" className="Btn-Claro Btn-Grande inline-flex min-h-13 items-center justify-center gap-2 rounded-lg border border-white bg-white px-6 py-3.5 font-bold text-blue-600 transition hover:-translate-y-0.5 hover:shadow-lg" href="/trilha">
              Acessar Trilha <ArrowRight size={20} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
