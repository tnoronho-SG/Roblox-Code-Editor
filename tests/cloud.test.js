import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createSchool } from '../src/cloud/school.js';
import { checkQuizFile, gradeOf, resultOf } from '../src/cloud/results.js';
import { isUsername, suggestUsername } from '../src/cloud/usernames.js';
import { friendly } from '../src/cloud/errors.js';
import { tutorials } from '../src/helper/tutorials.js';
import { pluginSource } from '../scripts/build.js';
import { checkLuau } from '../src/core/LuauSyntax.js';
import { fakeCloud } from './fakeFirebase.js';

const FIRST = tutorials[0];
const SECOND = tutorials[1];
const quizFile = () => ({
  quizzes: Object.fromEntries(tutorials.map(({ id }) => [id, { pt: [{ ask: 'P1', options: ['a', 'b'] }, { ask: 'P2', options: ['c', 'd'] }], en: [{ ask: 'Q1', options: ['A', 'B'] }, { ask: 'Q2', options: ['C', 'D'] }] }])),
  keys: Object.fromEntries(tutorials.map(({ id }) => [id, { right: [1, 0], step: [1, 2] }])),
});
const refuses = (promise, status, pattern = /./) => assert.rejects(promise, error => { assert.equal(error.status, status, error.message); assert.match(error.message, pattern); return true; });

// Um admin, dois professores e dois alunos, cada um no seu navegador.
async function openSchool() {
  let time = 1000;
  const cloud = fakeCloud();
  const visit = () => createSchool({ ...cloud.browser(), now: () => (time += 1000) });
  const enter = async (username, password = 'senha-boa') => { const ask = visit(); await ask('POST', 'login', { username, password }); return ask; };
  const chefe = visit();
  await chefe('POST', 'setup', { username: 'Chefe', name: 'Chefe', password: 'senha-boa' });
  const add = (role, names, more = {}) => chefe('POST', 'panel/users', { role, people: names.map(name => ({ name, password: 'senha-boa' })), ...more });
  await add('teacher', ['Rui', 'Lia']);
  await add('student', ['Ana'], { group: '5º A', teacher: 'rui' });
  await add('student', ['Beto'], { teacher: 'lia' });
  await chefe('POST', 'panel/quizzes', quizFile());
  return { cloud, visit, enter, chefe, add };
}
const person = (data, username) => data.users.find(item => item.username === username);
const finish = (ask, tutorial) => ask('POST', `tutorials/${tutorial.id}/progress`, { steps: tutorial.steps.length });

test('o primeiro admin é criado uma vez só, e sem entrar nada abre', async () => {
  const { visit, enter } = await openSchool();
  assert.deepEqual(await visit()('GET', 'setup'), { ready: true });
  await refuses(visit()('POST', 'setup', { username: 'outro', name: 'O', password: 'senha-boa' }), 409);
  for (const path of ['session', 'tutorials', 'projects', 'panel/users']) await refuses(visit()('GET', path), 401);
  await refuses(enter('ana', 'errada'), 403, /errados/);
  await refuses(enter('ninguem'), 403, /errados/);
  assert.deepEqual(await (await enter(' ANA ')) ('GET', 'session'), { role: 'student', username: 'ana', name: 'Ana' });
});

test('cada tipo de conta só faz o que pode', async () => {
  const { enter } = await openSchool();
  const [ana, rui] = [await enter('ana'), await enter('rui')];
  await refuses(ana('GET', 'panel/users'), 403);
  assert.deepEqual((await rui('GET', 'panel/users')).users.map(item => item.username), ['ana']);
  await refuses(rui('PUT', 'panel/users/beto/tutorials', { open: [FIRST.id] }), 404, /sua lista/);
  await refuses(rui('PATCH', 'panel/users/ana', { name: 'X' }), 403);
  await refuses(rui('POST', 'panel/quizzes', quizFile()), 403);
  const data = await rui('PUT', 'panel/users/ana/tutorials', { open: [FIRST.id] });
  assert.equal(person(data, 'ana').tutorials.find(item => item.id === FIRST.id).released, true);
  assert.deepEqual((await ana('GET', 'tutorials')).tutorials.map(item => item.id), [FIRST.id]);
});

test('o aluno faz a avaliação, vê a nota, e o professor também vê', async () => {
  const { enter, chefe, cloud } = await openSchool();
  await chefe('PUT', 'panel/users/ana/tutorials', { open: [FIRST.id] });
  const [ana, rui] = [await enter('ana'), await enter('rui')];
  const path = `tutorials/${FIRST.id}/evaluation`;
  await refuses(ana('GET', path), 403, /Termine/);
  await refuses(ana('GET', `tutorials/${SECOND.id}/evaluation`), 403, /liberou/);
  await finish(ana, FIRST);
  assert.deepEqual((await ana('GET', path)).questions.map(item => [item.ask, [...item.options].sort()]), [['P1', ['a', 'b']], ['P2', ['c', 'd']]]);
  await refuses(ana('POST', path, { answers: ['a', 'z'] }), 400);
  const wrong = await ana('POST', path, { answers: ['a', 'c'] });
  assert.deepEqual([wrong.grade, wrong.correct, wrong.checked.map(item => item.right)], [5, 1, [false, true]]);
  assert.equal((await ana('POST', `${path}?lang=en`, { answers: ['B', 'C'] })).grade, 10);
  const { best, attempts, stepsDone } = (await ana('GET', 'tutorials')).tutorials[0];
  assert.deepEqual([best, attempts, stepsDone], [10, 2, FIRST.steps.length]);
  const seen = person(await rui('GET', 'panel/users'), 'ana').tutorials.find(item => item.id === FIRST.id);
  assert.deepEqual([seen.best, seen.first, seen.attempts], [10, 5, 2]);
  // No banco ficam as respostas, nunca a nota.
  assert.deepEqual(Object.keys(cloud.docs.get('work/ana').log[0]).sort(), ['a', 'at', 't']);
});

test('trocar a senha, pausar e excluir valem na hora', async () => {
  const { enter, chefe, add, cloud } = await openSchool();
  let ana = await enter('ana');
  await chefe('POST', 'panel/users/ana/password', { password: 'outra-senha' });
  await refuses(ana('GET', 'session'), 401);
  await refuses(enter('ana'), 403);
  ana = await enter('ana', 'outra-senha');
  await refuses(ana('POST', 'password', { current: 'errada', password: 'minha-nova' }), 403, /atual/);
  await ana('POST', 'password', { current: 'outra-senha', password: 'minha-nova' });
  ana = await enter('ana', 'minha-nova');
  await chefe('PUT', 'panel/users/ana/active', { active: false });
  await refuses(ana('GET', 'session'), 401, /pausado/);
  await refuses(enter('ana', 'minha-nova'), 403, /pausado/);
  await refuses(chefe('DELETE', 'panel/users/chefe'), 400);

  await chefe('DELETE', 'panel/users/rui'); // os alunos dele ficam sem professor
  assert.equal(person(await chefe('GET', 'panel/users'), 'ana').teacher, '');
  await chefe('DELETE', 'panel/users/ana');
  assert.equal([...cloud.docs.keys()].some(key => /(^|\/)ana(\/|$)/.test(key)), false);
  const { created } = await add('student', ['Ana']); // o mesmo usuário pode voltar, com outro login
  assert.equal(created[0].username, 'ana');
  assert.equal((await (await enter('ana'))('GET', 'session')).name, 'Ana');
});

test('cadastro confere nomes, senhas, turma e professor', async () => {
  const { add, chefe } = await openSchool();
  await refuses(add('student', []), 400);
  await refuses(add('student', ['x'.repeat(61)]), 400);
  await refuses(add('student', ['Eva'], { teacher: 'ana' }), 400, /professor/);
  await refuses(chefe('POST', 'panel/users', { role: 'teacher', people: [{ name: 'Eva', password: 'curta' }] }), 400, /8/);
  assert.deepEqual((await add('student', ['Ana', 'Ana'])).created.map(item => item.username), ['ana2', 'ana3']);
  for (const name of ['José da Silva', 'Ó', '李', '---', 'a'.repeat(60)]) assert.ok(isUsername(suggestUsername(name, new Set())), name);
  for (const bad of ['a', 'a..b', '.ab', 'ab.', 'a b']) assert.equal(isUsername(bad), false, bad);
});

test('o script vai para o código do aluno, e trocar o código apaga o antigo', async () => {
  const { enter, cloud } = await openSchool();
  const [ana, beto] = [await enter('ana'), await enter('beto')];
  const script = { name: 'Porta', key: 'abcdef123456', kind: 'Script', source: 'script.Parent.Color = 1' };
  const { code } = await ana('POST', 'studio/send', script);
  assert.match(code, /^[A-HJKMNP-Z2-9]{8}$/);
  const saved = cloud.docs.get(`studio/${code}`);
  assert.deepEqual([saved.owner, saved.script.source, saved.script.needsParent, saved.open.name, typeof saved.sent], ['ana', script.source, true, 'Porta', 'string']);
  await ana('POST', 'studio/open?lang=en', { name: 'Outro', key: 'abcdef999999', kind: 'LocalScript', needsParent: false });
  assert.deepEqual([cloud.docs.get(`studio/${code}`).open.name, cloud.docs.get(`studio/${code}`).script.name, cloud.docs.get(`studio/${code}`).language], ['Outro', 'Porta', 'en']);
  assert.notEqual((await beto('POST', 'studio/send', script)).code, code);
  const next = await ana('POST', 'studio/new-code');
  assert.equal(cloud.docs.has(`studio/${code}`), false);
  assert.equal((await ana('POST', 'studio/send', script)).code, next.code);
  for (const bad of [{ source: ' ' }, { kind: 'Folder' }, { key: '../..' }]) await refuses(ana('POST', 'studio/send', { ...script, ...bad }), 400);
  await refuses(ana('POST', 'studio/send', { ...script, source: 'x'.repeat(190_001) }), 413);
});

test('o plugin sai com o projeto do Firebase e sem erro de escrita', () => {
  assert.match(pluginSource('meu-projeto-1'), /local PROJECT = "meu-projeto-1"/);
  assert.throws(() => pluginSource('x"; os.exit() --'));
  const { error, unknown } = checkLuau(pluginSource('meu-projeto-1'));
  assert.equal(error, null);
  assert.deepEqual(unknown.map(({ name }) => name), ['DockWidgetPluginGuiInfo']); // só existe em plugins
});

test('notas saem das respostas, e o arquivo de avaliações é conferido', () => {
  assert.equal(gradeOf([1, 1, 0], [1, 0, 0]), 6.7);
  assert.equal(resultOf({ steps: {}, log: [{ t: 'x', a: [1], at: 5 }] }, new Map(), 'x').best, null); // sem gabarito
  assert.equal(checkQuizFile(quizFile(), tutorials), '');
  for (const spoil of [file => { delete file.keys[FIRST.id]; }, file => { file.keys[FIRST.id].right[0] = 9; }, file => { file.quizzes[FIRST.id].en.pop(); }, file => { file.keys[FIRST.id].step[0] = 99; }]) {
    const file = quizFile();
    spoil(file);
    assert.match(checkQuizFile(file, tutorials), /Falta algo/);
  }
  assert.match(checkQuizFile({}, tutorials), /não é/);
});

// O arquivo de verdade fica só no computador do dono do site.
const REAL = new URL('../privado/avaliacoes.json', import.meta.url);
test('as avaliações de verdade estão completas nos dois idiomas', { skip: !existsSync(REAL) }, () => {
  const file = JSON.parse(readFileSync(REAL, 'utf8'));
  assert.equal(checkQuizFile(file, tutorials), '');
  Object.values(file.quizzes).forEach(({ en }) => en.forEach(item => assert.doesNotMatch(JSON.stringify(item), /[à-úÀ-Ú]/)));
});

test('erros do Firebase viram frases, sem detalhes técnicos', () => {
  assert.deepEqual([friendly({ code: 'auth/invalid-credential' }).status, friendly({ code: 'permission-denied' }).status, friendly({ code: 'resource-exhausted' }).message], [403, 403, 'O limite grátis do Firebase acabou por hoje. Tente de novo amanhã.']);
  assert.doesNotMatch(friendly(Object.assign(new Error('segredo interno'), { code: 'x' })).message, /segredo/);
});
