import { AREAS } from './areas';
import { ETAPAS, type AreaDeEstudo, type Etapa, type EstudoDaArea, type EstudoDaTrilha } from './tipos';

/*
 * Bloqueios da trilha de estudo: o que precisa estar feito para o próximo
 * passo (e a próxima área) aparecer.
 *
 *   Contexto  → sempre aberto. Feito ao ler todas as páginas.
 *   Questões  → abre com o contexto lido. Feito com as dez respondidas.
 *   Terminal  → abre com as dez respondidas e pelo menos 60% de acerto.
 *   Relatório → abre com todas as tarefas práticas concluídas.
 *   Próxima área → abre com o relatório da anterior entregue.
 *
 * O bloqueio é de método, não de segurança: quem coordena vê tudo aberto, para
 * revisar o conteúdo, e o servidor guarda o que vier.
 */

export const ACERTO_MINIMO = 0.6;

export interface SituacaoDaEtapa {
  liberada: boolean;
  feita: boolean;
  // O que falta para liberar o passo seguinte, em uma frase; null quando nada falta.
  falta: string | null;
  // Quanto do requisito já foi cumprido, para a barra da base da página.
  progresso: { atual: number; total: number };
}

export function acertosMinimos(area: AreaDeEstudo) {
  return Math.ceil(area.questoes.length * ACERTO_MINIMO);
}

export function contarArea(area: AreaDeEstudo, estudo: EstudoDaArea | undefined) {
  const respostas = estudo?.respostas ?? {};
  const respondidas = area.questoes.filter((q) => respostas[q.id]).length;
  const acertos = area.questoes.filter((q) => respostas[q.id] === q.correta).length;
  const feitas = new Set(estudo?.tarefas ?? []);
  const tarefas = area.tarefas.filter((t) => feitas.has(t.id)).length;
  return { respondidas, acertos, tarefas, questoes: area.questoes.length, totalTarefas: area.tarefas.length };
}

// Quem já respondeu ou praticou antes dos bloqueios leu o contexto: não volta a ser trancado.
export function contextoLido(estudo: EstudoDaArea | undefined) {
  return Boolean(estudo?.contextoLido || Object.keys(estudo?.respostas ?? {}).length || estudo?.tarefas?.length || estudo?.relatorio);
}

export function etapasDaArea(area: AreaDeEstudo, estudo: EstudoDaArea | undefined, livre = false): Record<Etapa, SituacaoDaEtapa> {
  const c = contarArea(area, estudo);
  const minimo = acertosMinimos(area);
  const lido = contextoLido(estudo);
  const questoesFeitas = c.respondidas === c.questoes;
  const aprovadoNasQuestoes = questoesFeitas && c.acertos >= minimo;
  const tarefasFeitas = c.tarefas === c.totalTarefas;
  const entregue = Boolean(estudo?.relatorio);

  const faltaNasQuestoes = !questoesFeitas
    ? `Responda as ${c.questoes} questões (faltam ${c.questoes - c.respondidas}).`
    : c.acertos < minimo
      ? `Acerte pelo menos ${minimo} de ${c.questoes}: você acertou ${c.acertos}. Refaça o bloco.`
      : null;

  return {
    contexto: {
      liberada: true,
      feita: lido,
      falta: lido ? null : 'Leia todas as páginas do contexto.',
      progresso: { atual: lido ? 1 : 0, total: 1 },
    },
    questoes: {
      liberada: livre || lido,
      feita: aprovadoNasQuestoes,
      falta: faltaNasQuestoes,
      progresso: { atual: questoesFeitas ? c.acertos : c.respondidas, total: questoesFeitas ? minimo : c.questoes },
    },
    terminal: {
      liberada: livre || (lido && aprovadoNasQuestoes),
      feita: tarefasFeitas,
      falta: tarefasFeitas ? null : `Conclua as ${c.totalTarefas} tarefas (faltam ${c.totalTarefas - c.tarefas}).`,
      progresso: { atual: c.tarefas, total: c.totalTarefas },
    },
    relatorio: {
      liberada: livre || (lido && aprovadoNasQuestoes && tarefasFeitas),
      feita: entregue,
      falta: entregue ? null : 'Escreva a síntese e entregue o relatório.',
      progresso: { atual: entregue ? 1 : 0, total: 1 },
    },
  };
}

// O passo em que a pessoa deve estar: o primeiro liberado e ainda por fazer.
export function etapaAtual(area: AreaDeEstudo, estudo: EstudoDaArea | undefined, livre = false): Etapa {
  const etapas = etapasDaArea(area, estudo, livre);
  return ETAPAS.find((e) => etapas[e].liberada && !etapas[e].feita) ?? 'relatorio';
}

export interface SituacaoDaAreaNaTrilha {
  liberada: boolean;
  // Quem destrava esta área, para a mensagem do cadeado.
  anterior: AreaDeEstudo | null;
}

/*
 * As áreas abrem em ordem. Uma área em que a pessoa já tinha começado continua
 * aberta: o bloqueio chegou depois, e tirar dela o que estava fazendo seria pior.
 */
export function areasDaTrilha(estudo: EstudoDaTrilha, livre = false): Record<string, SituacaoDaAreaNaTrilha> {
  const resultado: Record<string, SituacaoDaAreaNaTrilha> = {};
  AREAS.forEach((area, i) => {
    const anterior = i > 0 ? AREAS[i - 1] : null;
    const comecada = contextoLido(estudo[area.id]);
    const liberada = livre || !anterior || comecada || Boolean(estudo[anterior.id]?.relatorio);
    resultado[area.id] = { liberada, anterior };
  });
  return resultado;
}
