import assert from 'node:assert/strict';
import { test } from 'node:test';
import { consultaInterna, limparResposta } from '../src/middlewares/revisaoPrivada';
import { temAcessoAoPortal } from '../src/utils/submission';

/*
 * O que sai junto de um registro aprovado. O escopo de leitura protege o
 * registro principal; a relação populada vinha crua, e levava para qualquer
 * visitante o projeto ou a pessoa que ainda esperava análise.
 */

const integrante = () => ({
  documentId: 'ana',
  name: 'Ana',
  submissionStatus: 'approved',
  submittedByUsername: 'ana.souza',
  reviewNote: 'Trocar a foto',
  accessGranted: true,
  pendingChanges: { fields: { bio: 'nova' } },
  projects: [
    { documentId: 'p1', title: 'Publicado', submissionStatus: 'approved', reviewNote: 'ok', summary: 'texto' },
    { documentId: 'p2', title: 'Em análise', submissionStatus: 'pending', reviewNote: 'segredo', summary: 'rascunho' },
    // Quem pede só o título não pode, com isso, esconder que está pendente.
    { documentId: 'p3', title: 'Sem situação' },
  ],
  advisor: { documentId: 'beto', name: 'Beto', submissionStatus: 'pending', birthDate: '1990-01-01' },
});

test('visitante não recebe registro em análise dentro de um aprovado', () => {
  const registro = integrante();
  limparResposta(registro, 'visitante');

  assert.deepEqual(registro.projects.map((projeto) => projeto.documentId), ['p1']);
  assert.equal(registro.advisor, null);
});

test('visitante não recebe parecer, usuário nem situação de acesso', () => {
  const registro = integrante();
  limparResposta([registro], 'visitante');

  const texto = JSON.stringify(registro);
  for (const campo of ['reviewNote', 'submittedByUsername', 'accessGranted']) assert.ok(!texto.includes(campo), campo);
});

test('quem está logado vê que o registro existe, mas não o conteúdo em análise', () => {
  const registro = integrante();
  limparResposta(registro, 'conta');

  // Continua na lista: sumir daqui faria a edição de um projeto perder a equipe.
  assert.deepEqual(registro.projects.map((projeto) => projeto.documentId), ['p1', 'p2', 'p3']);
  assert.deepEqual(registro.projects[1], { documentId: 'p2', title: 'Em análise', submissionStatus: 'pending' });
  assert.deepEqual(registro.advisor, { documentId: 'beto', name: 'Beto', submissionStatus: 'pending' });
  // Do registro principal, o painel precisa do autor e do parecer.
  assert.equal(registro.submittedByUsername, 'ana.souza');
  assert.equal(registro.reviewNote, 'Trocar a foto');
});

test('quem audita recebe tudo, menos revisão de relance dentro de outro registro', () => {
  const registro = { ...integrante(), owner: { ...integrante(), submissionStatus: 'pending' } };
  limparResposta(registro, 'auditor');

  assert.equal(registro.projects[1].summary, 'rascunho');
  assert.ok(registro.pendingChanges);
  assert.ok(!('pendingChanges' in registro.owner));
});

test('visitante não filtra nem ordena por campo interno', () => {
  const filtro = { filters: { reviewNote: { $contains: 'a' } } };
  assert.equal(consultaInterna('', filtro), true);
  assert.equal(consultaInterna('Basic abc', { sort: ['submittedByUsername:asc'] }), true);
  assert.equal(consultaInterna('', { filters: { projects: { pendingChanges: { $notNull: 'true' } } } }), true);
  // O site filtra pela situação, e o painel consulta com a própria sessão.
  assert.equal(consultaInterna('', { filters: { submissionStatus: { $eq: 'approved' } } }), false);
  assert.equal(consultaInterna('Bearer abc', filtro), false);
});

test('rebaixar para Candidato tira o acesso mesmo com o cadastro aprovado', () => {
  assert.equal(temAcessoAoPortal({ accessGranted: false, submissionStatus: 'approved' }, 'candidate'), false);
  // Promovido de volta, entra outra vez.
  assert.equal(temAcessoAoPortal({ accessGranted: false, submissionStatus: 'approved' }, 'authenticated'), true);
  // Aprovado antes de o campo existir.
  assert.equal(temAcessoAoPortal({ accessGranted: null, submissionStatus: 'approved' }, 'candidate'), true);
  // Editou o próprio cadastro: volta para a fila sem perder o portal.
  assert.equal(temAcessoAoPortal({ accessGranted: true, submissionStatus: 'pending' }, 'authenticated'), true);
  assert.equal(temAcessoAoPortal({ accessGranted: false, submissionStatus: 'pending' }, 'candidate'), false);
  assert.equal(temAcessoAoPortal(null, 'candidate'), false);
});
