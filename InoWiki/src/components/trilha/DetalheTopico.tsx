"use client";

import type { NivelTrilha, Topico } from "@/types/trilha";
import { AlertCircle, BookOpen, CheckCircle2, FileText, Lightbulb, Target } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

interface DetalheTopicoProps {
  nivel: NivelTrilha;
  topico: Topico;
}

const abasTopico = [
  { id: "visao-geral", rotulo: "Visão Geral" },
  { id: "aulas", rotulo: "Aulas" },
  { id: "pratica", rotulo: "Prática" },
  { id: "recursos", rotulo: "Recursos" },
] as const;

type AbaTopico = (typeof abasTopico)[number]["id"];

export function DetalheTopico({ nivel, topico }: DetalheTopicoProps) {
  const [abaSelecionada, setAbaSelecionada] = useState<AbaTopico>("visao-geral");

  return (
    <div id="Conteudo-DetalheTopico" className="Grade-DetalheTopico grid grid-cols-1 items-start gap-7 lg:grid-cols-[minmax(0,2fr)_minmax(280px,0.85fr)]">
      <section id="Area-AbasTopico" className="Area-AbasTopico">
        <div className="Lista-AbasTopico mb-6 grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-1.5 md:grid-cols-4" role="tablist" aria-label="Informações do tópico">
          {abasTopico.map((aba) => (
            <button
              id={`Btn-Aba-${aba.id}`}
              className={
                abaSelecionada === aba.id
                  ? "Btn-Aba Ativa inline-flex min-h-10 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white px-2 py-2.5 font-bold text-slate-800 shadow-sm transition"
                  : "Btn-Aba inline-flex min-h-10 cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent px-2 py-2.5 font-bold text-slate-800 transition"
              }
              key={aba.id}
              type="button"
              role="tab"
              aria-selected={abaSelecionada === aba.id}
              onClick={() => setAbaSelecionada(aba.id)}
            >
              {aba.rotulo}
            </button>
          ))}
        </div>

        {abaSelecionada === "visao-geral" && (
          <div id="Painel-VisaoGeral" className="Conteudo-AbaTopico" role="tabpanel">
            <BlocoLista
              id="Card-Objetivos"
              titulo="Objetivos de Aprendizado"
              icone={<Target size={26} />}
              itens={topico.objetivos}
              marcador="check"
            />

            {topico.preRequisitos.length > 0 && (
              <BlocoLista
                id="Card-PreRequisitos"
                titulo="Pré-requisitos"
                icone={<AlertCircle size={26} />}
                itens={topico.preRequisitos}
                marcador="ponto"
              />
            )}

            <section id="Card-Subtopicos" className="Card-Conteudo">
              <h3>Subtópicos ({topico.subtopicos.length})</h3>
              <div className="Grade-Subtopicos">
                {topico.subtopicos.map((subtopico) => (
                  <span id={`Item-Subtopico-${subtopico.slug}`} className="Item-Subtopico" key={subtopico.id}>
                    <CheckCircle2 size={18} /> {subtopico.nome}
                  </span>
                ))}
              </div>
            </section>
          </div>
        )}

        {abaSelecionada === "aulas" && (
          <div id="Painel-Aulas" className="Conteudo-AbaTopico" role="tabpanel">
            <BlocoLista
              id="Card-Aulas"
              titulo="Aulas Sugeridas"
              icone={<BookOpen size={24} />}
              itens={topico.aulas}
              marcador="numero"
            />
          </div>
        )}

        {abaSelecionada === "pratica" && (
          <div id="Painel-Pratica" className="Conteudo-AbaTopico" role="tabpanel">
            <BlocoLista
              id="Card-Praticas"
              titulo="Sugestões de Prática"
              icone={<Lightbulb size={24} />}
              itens={topico.sugestoesPraticas}
              marcador="numero"
            />
          </div>
        )}

        {abaSelecionada === "recursos" && (
          <div id="Painel-Recursos" className="Conteudo-AbaTopico" role="tabpanel">
            <BlocoLista
              id="Card-Materiais"
              titulo="Materiais Recomendados"
              icone={<FileText size={24} />}
              itens={topico.materiaisRecomendados}
              marcador="seta"
            />

            {topico.observacoes.length > 0 && (
              <BlocoLista
                id="Card-Observacoes"
                titulo="Observações Importantes"
                itens={topico.observacoes}
                marcador="ponto"
                destaque
              />
            )}
          </div>
        )}
      </section>

      <aside id="Painel-Lateral-Topico" className="Painel-Lateral-Topico" aria-label="Progresso e navegação">
        <section id="Card-Progresso" className="Card-Conteudo Card-Fixo">
          <h3>Progresso</h3>
          <div className="Linha-Progresso">
            <span>Conclusão</span>
            <strong>0%</strong>
          </div>
          <div className="Barra-Progresso" aria-label="Progresso de conclusão em 0%">
            <span />
          </div>
          <p>Você ainda não iniciou este tópico. Comece pelos objetivos de aprendizado e pelas aulas sugeridas.</p>
          <button id="Btn-IniciarAprendizado" className="Btn-Primario Btn-LarguraTotal inline-flex w-full min-h-10 items-center justify-center gap-2 rounded-lg border border-blue-600 bg-blue-600 px-5 py-2.5 font-bold text-white transition hover:bg-blue-700" type="button">
            Iniciar Aprendizado
          </button>
        </section>

        <section id="Card-NavegacaoTopico" className="Card-Conteudo">
          <h3>Navegação</h3>
          <Link id="Btn-VoltarNivel" className="Btn-Secundario Btn-LarguraTotal inline-flex w-full min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 font-bold text-blue-600 transition hover:border-blue-600 hover:bg-blue-50" href={`/trilha/${nivel.slug}`}>
            ← Voltar para {nivel.nome}
          </Link>
          <Link id="Btn-VerTodasTrilhas" className="Btn-Secundario Btn-LarguraTotal inline-flex w-full min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 font-bold text-blue-600 transition hover:border-blue-600 hover:bg-blue-50" href="/trilha">
            ← Todas as Trilhas
          </Link>
        </section>
      </aside>
    </div>
  );
}

interface BlocoListaProps {
  id: string;
  titulo: string;
  itens: string[];
  icone?: React.ReactNode;
  marcador: "check" | "numero" | "ponto" | "seta";
  destaque?: boolean;
}

function BlocoLista({ id, titulo, itens, icone, marcador, destaque = false }: BlocoListaProps) {
  return (
    <section id={id} className={destaque ? "Card-Conteudo Card-Destaque" : "Card-Conteudo"}>
      <div className="Titulo-CardConteudo">
        {icone}
        <h3>{titulo}</h3>
      </div>
      <ul className="Lista-Conteudo">
        {itens.map((item, indice) => (
          <li key={`${item}-${indice}`}>
            <span className={`Marcador-Lista Marcador-${marcador}`}>
              {marcador === "check" && <CheckCircle2 size={18} />}
              {marcador === "numero" && indice + 1}
              {marcador === "ponto" && "•"}
              {marcador === "seta" && "→"}
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
