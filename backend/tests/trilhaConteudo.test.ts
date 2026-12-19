import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { AREAS } from '../../frontend/src/components/dashboard/estudo/areas';
import { executarTudo, executarLinha, criarAmbiente, verificacoes } from '../../frontend/src/components/dashboard/estudo/shell';
import { conferirLatex, desempenho, veredito } from '../../frontend/src/components/dashboard/estudo/conferir';
import { saidaConfere } from '../../frontend/src/lib/execucao';
import { acertosMinimos, areasDaTrilha, etapaAtual, etapasDaArea } from '../../frontend/src/components/dashboard/estudo/regras';
import type { TarefaLatex, TarefaPython, TarefaShell } from '../../frontend/src/components/dashboard/estudo/tipos';

/*
 * O conteúdo da trilha é corrigido pelo portal, então ele mesmo precisa de
 * correção: gabarito válido, resolução de referência que de fato resolve, ids
 * únicos (são as chaves gravadas no cadastro de cada pessoa).
 */

test('ids únicos e questões bem formadas', () => {
  const ids = new Set<string>();
  for (const area of AREAS) {
    assert.match(area.id, /^[a-z0-9-]{1,40}$/);
    assert.ok(area.questoes.length >= 8, `${area.id}: poucas questões`);
    assert.ok(area.tarefas.length >= 5, `${area.id}: poucas tarefas`);
    assert.ok(area.contexto.documentacao.every((d) => d.url.startsWith('https://')), `${area.id}: documentação sem https`);
    for (const item of [...area.questoes, ...area.tarefas]) {
      assert.ok(!ids.has(item.id), `id repetido: ${item.id}`);
      ids.add(item.id);
    }
    for (const q of area.questoes) {
      assert.deepEqual(Object.keys(q.alternativas).sort(), ['a', 'b', 'c', 'd', 'e'], q.id);
      assert.ok(q.alternativas[q.correta], q.id);
      assert.equal(new Set(Object.values(q.alternativas)).size, 5, `${q.id}: alternativas repetidas`);
      assert.ok(q.comentario.length > 30, `${q.id}: comentário curto demais`);
    }
  }
});

test('o gabarito não se concentra numa letra só', () => {
  const contagem: Record<string, number> = {};
  const todas = AREAS.flatMap((a) => a.questoes);
  for (const q of todas) contagem[q.correta] = (contagem[q.correta] ?? 0) + 1;
  for (const [letra, n] of Object.entries(contagem)) assert.ok(n <= todas.length * 0.45, `letra ${letra} é a correta em ${n} de ${todas.length}`);
});

const temPython = spawnSync('python3', ['--version']).status === 0;

test('cada resolução de Python dá a saída esperada', { skip: !temPython && 'sem python3' }, () => {
  for (const area of AREAS) {
    for (const tarefa of area.tarefas.filter((t): t is TarefaPython => t.tipo === 'python')) {
      const r = spawnSync('python3', ['-I', '-c', tarefa.resolucao], { input: tarefa.entrada ?? '', encoding: 'utf8' });
      assert.equal(r.status, 0, `${tarefa.id}: ${r.stderr}`);
      assert.ok(saidaConfere(r.stdout, tarefa.saidaEsperada), `${tarefa.id}: saiu ${JSON.stringify(r.stdout)}`);
      // O código inicial não pode já resolver a tarefa.
      const inicial = spawnSync('python3', ['-I', '-c', tarefa.codigoInicial], { input: tarefa.entrada ?? '', encoding: 'utf8' });
      assert.ok(!saidaConfere(inicial.stdout, tarefa.saidaEsperada), `${tarefa.id}: o código inicial já resolve`);
    }
  }
});

test('cada sequência de comandos de referência passa na verificação, e o terminal vazio não', () => {
  for (const area of AREAS) {
    const tarefas = area.tarefas.filter((t): t is TarefaShell => t.tipo === 'shell');
    const comandos: string[] = [];
    for (const tarefa of tarefas) {
      const verificar = verificacoes[tarefa.verificacao];
      assert.ok(verificar, `${tarefa.id}: verificação ${tarefa.verificacao} não existe`);
      assert.equal(verificar(criarAmbiente(area.id)), false, `${tarefa.id}: passa sem fazer nada`);
      // As tarefas se encadeiam, como a pessoa as faz.
      comandos.push(...tarefa.resolucao.split('\n'));
      const estado = executarTudo(area.id, comandos);
      const falhas = estado.historico.filter((h) => !h.ok);
      assert.deepEqual(falhas, [], `${tarefa.id}: comando falhou`);
      assert.equal(verificar(estado), true, `${tarefa.id}: a resolução não passa`);
    }
  }
});

test('o terminal se comporta como bash nos casos que as tarefas cobram', () => {
  const e = criarAmbiente('linux');
  const rodar = (linha: string) => executarLinha(e, linha).saida;
  assert.equal(rodar('pwd'), '/home/aluno');
  assert.equal(rodar('cat rotulos.csv | grep gato | wc -l'), '3');
  assert.equal(rodar('cut -d, -f2 rotulos.csv | tail -n +2 | sort | uniq -c | head -1').trim(), '1 cachorro');
  assert.match(rodar('ls'), /dataset/);
  assert.doesNotMatch(rodar('ls'), /\.bashrc/);
  assert.match(rodar('ls -la'), /\.bashrc/);
  assert.equal(executarLinha(e, 'cd nada').ok, false);
  assert.equal(executarLinha(e, 'rm dataset').ok, false, 'rm sem -r apaga pasta');
  assert.equal(executarLinha(e, 'rm -rf ~').ok, false, 'a pasta pessoal é protegida');
  rodar('mkdir a && cd a && echo "oi" > b.txt && echo "tchau" >> b.txt');
  assert.equal(rodar('cat b.txt'), 'oi\ntchau');
  assert.equal(rodar('cd -'), '/home/aluno');
  assert.equal(executarLinha(e, 'false_cmd && echo nao').saida.includes('nao'), false);
  assert.equal(executarLinha(e, 'echo "aspas abertas').ok, false);

  const g = criarAmbiente('git');
  const git = (linha: string) => executarLinha(g, linha);
  assert.equal(git('git status').ok, false, 'git fora de repositório');
  git('cd artigo');
  git('git init');
  assert.match(git('git status').saida, /Untracked files:[\s\S]*compilacao\.log/);
  git('echo "*.log" > .gitignore');
  assert.doesNotMatch(git('git status').saida, /compilacao\.log/);
  git('git add .');
  assert.match(git('git commit -m "início"').saida, /root-commit/);
  assert.match(git('git status').saida, /working tree clean/);
  assert.equal(git('git commit -m "nada"').ok, false);
  git('git switch -c revisao');
  git('echo "x" >> main.tex');
  git('git commit -am "muda"');
  git('git switch main');
  assert.doesNotMatch(git('cat main.tex').saida, /^x$/m, 'a troca de ramo restaura o arquivo');
  git('echo "y" >> dados.csv');
  git('git commit -am "dados"');
  assert.match(git('git merge revisao').saida, /Merge made/);
  assert.match(git('cat main.tex').saida, /^x$/m);
  assert.match(git('cat dados.csv').saida, /^y$/m);
  assert.match(git('git log --oneline').saida, /HEAD -> main/);
});

test('cada documento LaTeX de referência é aceito, e o inicial não', () => {
  for (const area of AREAS) {
    for (const tarefa of area.tarefas.filter((t): t is TarefaLatex => t.tipo === 'latex')) {
      assert.deepEqual(conferirLatex(tarefa.resolucao, tarefa), [], tarefa.id);
      assert.ok(conferirLatex(tarefa.codigoInicial, tarefa).length > 0, `${tarefa.id}: o inicial já passa`);
      // Comentar a resolução inteira não vale.
      const comentado = tarefa.resolucao.split('\n').map((l) => `% ${l}`).join('\n');
      assert.ok(conferirLatex(comentado, tarefa).length > 0, `${tarefa.id}: código comentado passa`);
    }
  }
  const t3 = AREAS.flatMap((a) => a.tarefas).find((t) => t.id === 'latex-t3') as TarefaLatex;
  const labelAntes = t3.resolucao.replace('\\caption{Armadilha com insetos anotados.}\n  \\label{fig:armadilha}', '\\label{fig:armadilha}\n  \\caption{Armadilha com insetos anotados.}');
  assert.ok(conferirLatex(labelAntes, t3).some((e) => e.includes('depois do \\caption')));
});

test('nota e veredito do relatório', () => {
  const area = AREAS[0];
  const tudo = desempenho(area, {
    respostas: Object.fromEntries(area.questoes.map((q) => [q.id, q.correta])),
    tarefas: area.tarefas.map((t) => t.id),
  });
  assert.equal(tudo.nota, 100);
  assert.equal(veredito(tudo.nota), 'apto');
  const nada = desempenho(area, undefined);
  assert.equal(nada.nota, 0);
  assert.equal(veredito(nada.nota), 'refazer');
  assert.equal(veredito(60), 'revisar');
});

test('bloqueios: cada passo abre só com o anterior cumprido', () => {
  const area = AREAS[0];
  const certas = Object.fromEntries(area.questoes.map((q) => [q.id, q.correta]));
  const minimo = acertosMinimos(area);
  const quase = Object.fromEntries(area.questoes.map((q, i) => [q.id, i < minimo - 1 ? q.correta : q.correta === 'a' ? 'b' : 'a']));

  const nova = etapasDaArea(area, undefined);
  assert.deepEqual([nova.contexto.liberada, nova.questoes.liberada, nova.terminal.liberada, nova.relatorio.liberada], [true, false, false, false]);
  assert.equal(etapaAtual(area, undefined), 'contexto');

  assert.equal(etapasDaArea(area, { contextoLido: true }).questoes.liberada, true);
  // Uma questão abaixo do mínimo não abre o terminal; o mínimo abre.
  assert.equal(etapasDaArea(area, { contextoLido: true, respostas: quase }).terminal.liberada, false);
  assert.match(etapasDaArea(area, { contextoLido: true, respostas: quase }).questoes.falta ?? '', /Refaça/);
  assert.equal(etapasDaArea(area, { contextoLido: true, respostas: certas }).terminal.liberada, true);
  // O relatório pede todas as tarefas.
  const quaseTodas = area.tarefas.slice(1).map((t) => t.id);
  assert.equal(etapasDaArea(area, { contextoLido: true, respostas: certas, tarefas: quaseTodas }).relatorio.liberada, false);
  assert.equal(etapasDaArea(area, { contextoLido: true, respostas: certas, tarefas: area.tarefas.map((t) => t.id) }).relatorio.liberada, true);

  // Quem coordena vê tudo aberto.
  assert.equal(etapasDaArea(area, undefined, true).relatorio.liberada, true);
});

test('bloqueios: as áreas abrem em ordem, sem trancar quem já tinha começado', () => {
  const [primeira, segunda, terceira] = AREAS;
  const vazio = areasDaTrilha({});
  assert.equal(vazio[primeira.id].liberada, true);
  assert.equal(vazio[segunda.id].liberada, false);
  assert.equal(vazio[segunda.id].anterior?.id, primeira.id);

  const relatorio = { acertos: 10, questoes: 10, tarefas: 1, totalTarefas: 1, nota: 100, aprendi: 'x', duvidas: '', aplicacao: '', autoavaliacao: 4, entregueEm: '2026-12-18T00:00:00.000Z' };
  const depois = areasDaTrilha({ [primeira.id]: { relatorio } });
  assert.equal(depois[segunda.id].liberada, true);
  assert.equal(depois[terceira.id].liberada, false);

  // Progresso de antes dos bloqueios continua aberto.
  assert.equal(areasDaTrilha({ [terceira.id]: { respostas: { x: 'a' } } })[terceira.id].liberada, true);
  assert.equal(areasDaTrilha({}, true)[terceira.id].liberada, true);
});
