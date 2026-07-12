export interface Subtopico {
  id: string;
  nome: string;
  slug: string;
}

export interface Topico {
  id: string;
  nome: string;
  slug: string;
  descricao: string;
  objetivos: string[];
  preRequisitos: string[];
  aulas: string[];
  sugestoesPraticas: string[];
  materiaisRecomendados: string[];
  observacoes: string[];
  subtopicos: Subtopico[];
}

export interface NivelTrilha {
  id: string;
  nome: string;
  slug: string;
  cor: string;
  icone: string;
  descricao: string;
  topicos: Topico[];
}
