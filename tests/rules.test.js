// Regras de segurança de verdade, no simulador do Google: npm run test-rules
import test from 'node:test';
import assert from 'node:assert/strict';
import { initializeApp } from 'firebase/app';
import { connectFirestoreEmulator, getFirestore, setLogLevel } from 'firebase/firestore/lite';
import { openDatabase } from '../src/cloud/database.js';
import { createSchool } from '../src/cloud/school.js';
import { emptyWork } from '../src/cloud/results.js';
import { tutorials } from '../src/helper/tutorials.js';
import { fakeCloud } from './fakeFirebase.js';

const port = Number(process.env.RULES_PORT);
const only = { skip: !port && 'precisa do simulador' };
const [FIRST, SECOND] = tutorials;
const quizFile = {
  quizzes: Object.fromEntries(tutorials.map(({ id }) => [id, { pt: [{ ask: 'P', options: ['a', 'b'] }], en: [{ ask: 'Q', options: ['A', 'B'] }] }])),
  keys: Object.fromEntries(tutorials.map(({ id }) => [id, { right: [1], step: [1] }])),
};
let schools = 0;
setLogLevel('silent'); // as recusas são o esperado

// Banco vazio, com um navegador para cada pessoa. O login é imitado; o banco e as regras são os de verdade.
function newCloud() {
  const projectId = `teste-${process.pid}-${schools += 1}`;
  const logins = fakeCloud();
  const opened = new Map();
  const as = uid => {
    if (!opened.has(uid)) {
      const store = getFirestore(initializeApp({ projectId, apiKey: 'x' }, `${projectId}-${uid}`));
      connectFirestoreEmulator(store, '127.0.0.1', port, uid ? { mockUserToken: { user_id: uid } } : {});
      opened.set(uid, openDatabase(store));
    }
    return opened.get(uid);
  };
  const visit = () => {
    const { auth } = logins.browser();
    const db = Object.fromEntries(['get', 'list', 'commit', 'commitIf'].map(name => [name, async (...args) => as(await auth.current())[name](...args)]));
    return Object.assign(createSchool({ auth, db }), { db });
  };
  const enter = async (username, password = 'senha-boa') => { const ask = visit(); await ask('POST', 'login', { username, password }); return ask; };
  return { as, visit, enter };
}
async function openSchool() {
  const cloud = newCloud();
  const chefe = cloud.visit();
  await chefe('POST', 'setup', { username: 'chefe', name: 'Chefe', password: 'senha-boa' });
  const add = (role, name, teacher) => chefe('POST', 'panel/users', { role, teacher, people: [{ name, password: 'senha-boa' }] });
  await add('teacher', 'Rui');
  await add('teacher', 'Lia');
  await add('student', 'Ana', 'rui');
  await add('student', 'Beto', 'lia');
  await chefe('POST', 'panel/quizzes', quizFile);
  await chefe('PUT', 'panel/users/ana/tutorials', { open: [FIRST.id] });
  const [ana, beto, rui] = await Promise.all(['ana', 'beto', 'rui'].map(name => cloud.enter(name)));
  return { ...cloud, chefe, add, ana, beto, rui };
}
const status = async promise => { try { await promise; return 'passou'; } catch (error) { return error.status; } };
// Cada item: [o que tentou, pedido]. Todos precisam ser barrados.
async function blocked(list) {
  const results = [];
  for (const [label, attempt] of list) results.push([label, await status(attempt())]); // um por vez: gravações juntas se travam
 
  assert.deepEqual(results.filter(([, result]) => result !== 403), []);
}
const set = (db, path, data) => db.commit([{ set: path, data }]);
const update = (db, path, data) => db.commit([{ update: path, data }]);
const remove = (db, path) => db.commit([{ delete: path }]);
const PROJECT = { title: 'Jogo', blocks: 1, tree: [{ id: 'a' }] };
const SCRIPT = { name: 'Porta', key: 'abcdef123456', kind: 'Script', source: 'print(1)' };

test('todo o uso normal passa pelas regras', only, async () => {
  const { chefe, ana, rui, enter, visit, add } = await openSchool();
  const path = `tutorials/${FIRST.id}/evaluation`;
  await ana('POST', `tutorials/${FIRST.id}/progress`, { steps: 1 });
  await ana('POST', `tutorials/${FIRST.id}/progress`, { steps: FIRST.steps.length });
  await ana('GET', path);
  assert.equal((await ana('POST', path, { answers: ['a'] })).grade, 0);
  assert.equal((await ana('POST', path, { answers: ['b'] })).grade, 10);
  assert.equal((await ana('GET', 'tutorials')).tutorials[0].best, 10);
  const { updated } = await ana('PUT', 'projects/projeto-1', PROJECT);
  await ana('PUT', 'projects/projeto-1', { ...PROJECT, title: 'Outro', base: updated });
  assert.equal(await status(ana('PUT', 'projects/projeto-1', { ...PROJECT, base: updated })), 409);
  assert.equal((await ana('GET', 'projects')).projects.length, 1);
  assert.deepEqual((await ana('GET', 'projects/projeto-1')).tree, PROJECT.tree);
  await ana('PUT', 'projects/projeto-2', PROJECT);
  await ana('DELETE', 'projects/projeto-2');
  const { code } = await ana('POST', 'studio/send', SCRIPT);
  assert.equal((await visit().db.get(`studio/${code}`)).script.source, SCRIPT.source); // é assim que o plugin lê
  await ana('POST', 'studio/open', { name: 'Outro', key: 'abcdef999999', kind: 'Script' });
  await ana('POST', 'studio/new-code');
  await ana('POST', 'studio/send', SCRIPT);

  const seen = await rui('GET', 'panel/users');
  assert.deepEqual([seen.users.map(user => user.username), seen.users[0].tutorials.find(item => item.id === FIRST.id).best], [['ana'], 10]);
  await rui('PUT', 'panel/users/ana/tutorials', { open: [SECOND.id], close: [FIRST.id] });
  await rui('GET', 'panel/users/ana');
  for (const mine of ['tutorials', 'projects']) await rui('GET', mine);
  await rui('POST', 'studio/send', SCRIPT);
  await chefe('POST', 'studio/send', SCRIPT);

  await chefe('PATCH', 'panel/users/ana', { name: 'Ana Lima' });
  await chefe('PUT', 'panel/users/ana/class', { group: '5A', teacher: 'lia' });
  await chefe('PUT', 'panel/users/ana/active', { active: false });
  assert.equal(await status(enter('ana')), 403);
  await chefe('PUT', 'panel/users/ana/active', { active: true });
  await chefe('POST', 'panel/users/ana/password', { password: 'outra-boa' });
  await enter('ana', 'outra-boa');
  await add('admin', 'Vice');
  await (await enter('vice'))('GET', 'panel/users');
  await chefe('DELETE', 'panel/users/lia');
  await chefe('DELETE', 'panel/users/ana');
  await add('student', 'Ana');
});

test('quem não entrou, ou criou um login por fora, não lê nem grava', only, async () => {
  const { as, ana } = await openSchool();
  const { code } = await ana('POST', 'studio/send', SCRIPT);
  for (const db of [as(null), as('intruso')]) await blocked([
    ...['users', 'work', 'keys', 'quizzes', 'accounts', 'logins', 'studio', 'studioCodes', 'config', 'users/ana/projects'].map(path => [`listar ${path}`, () => db.list(path)]),
    ...['users/ana', 'work/ana', `keys/${FIRST.id}`, `quizzes/${FIRST.id}`, 'studioCodes/ana', 'accounts/uid-1'].map(path => [`ler ${path}`, () => db.get(path)]),
    ['virar admin', () => set(db, 'users/intruso', { uid: 'intruso', role: 'admin', active: true })],
    ['criar conta', () => set(db, 'accounts/intruso', { username: 'chefe' })],
    ['refazer o começo', () => db.commit([{ set: 'config/setup', data: { uid: 'intruso', username: 'intruso' } }, { set: 'accounts/intruso', data: { username: 'intruso' } }, { set: 'users/intruso', data: { uid: 'intruso', role: 'admin', active: true } }])],
    ['mudar o script', () => update(db, `studio/${code}`, { sent: '1' })],
    ['apagar o script', () => remove(db, `studio/${code}`)],
    ['apagar login', () => remove(db, 'logins/ana')],
  ]);
});

test('o aluno não mexe no que é dos outros, nem na própria ficha', only, async () => {
  const { ana, beto, rui } = await openSchool();
  await beto('PUT', 'projects/projeto-1', PROJECT);
  const { code } = await beto('POST', 'studio/send', SCRIPT);
  const { db } = ana;
  await blocked([
    ...['users', 'work', 'keys', 'accounts', 'logins', 'studio', 'studioCodes', 'users/beto/projects', 'users/beto/trees'].map(path => [`listar ${path}`, () => db.list(path)]),
    ['listar colegas', () => db.list('users', ['teacher', 'rui'])],
    ...['users/beto', 'users/rui', 'work/beto', 'users/beto/projects/projeto-1', 'users/beto/trees/projeto-1', 'studioCodes/beto', `quizzes/${SECOND.id}`, `keys/${FIRST.id}`, `keys/${SECOND.id}`].map(path => [`ler ${path}`, () => db.get(path)]),
    ['liberar tutorial para si', () => update(db, 'users/ana', { released: [SECOND.id] })],
    ['virar admin', () => update(db, 'users/ana', { role: 'admin' })],
    ['trocar de professor', () => update(db, 'users/ana', { teacher: 'lia' })],
    ['criar usuário', () => set(db, 'users/eva', { uid: 'uid-9', role: 'student', active: true })],
    ['apagar colega', () => remove(db, 'users/beto')],
    ['etapas do colega', () => db.commit([{ merge: 'work/beto', data: { steps: { x: 1 } } }])],
    ['zerar o próprio trabalho', () => set(db, 'work/ana', { ...emptyWork(), extra: 1 })],
    ['apagar o próprio trabalho', () => remove(db, 'work/ana')],
    ['projeto do colega', () => update(db, 'users/beto/projects/projeto-1', { title: 'x' })],
    ['apagar projeto do colega', () => remove(db, 'users/beto/projects/projeto-1')],
    ['blocos do colega', () => update(db, 'users/beto/trees/projeto-1', { tree: '[]' })],
    ['script do colega', () => update(db, `studio/${code}`, { sent: '1' })],
    ['tomar o script', () => set(db, `studio/${code}`, { owner: 'ana' })],
    ['apagar script do colega', () => remove(db, `studio/${code}`)],
    ['script em nome do colega', () => set(db, 'studio/ABCDEFGH', { owner: 'beto' })],
    ['mudar avaliação', () => set(db, `quizzes/${FIRST.id}`, { pt: [] })],
    ['mudar gabarito', () => set(db, `keys/${FIRST.id}`, { right: [0] })],
    ['mudar o começo', () => set(db, 'config/setup', { uid: 'uid-4', username: 'ana' })],
    ['mudar login', () => set(db, 'logins/beto', { number: 9 })],
    ['trocar a própria conta', () => set(db, 'accounts/uid-4', { username: 'chefe' })],
    ['projeto com campo a mais', () => set(db, 'users/ana/projects/projeto-9', { title: 'x', blocks: 1, updated: 1, extra: 1 })],
    ['projeto grande demais', () => set(db, 'users/ana/trees/projeto-9', { tree: 'x'.repeat(400_001) })],
    ['professor vendo projetos', () => rui.db.list('users/ana/projects')],
  ]);
});

test('as respostas da avaliação só aumentam', only, async () => {
  const { ana } = await openSchool();
  const { db } = ana;
  const entry = (t = FIRST.id, a = [0]) => ({ t, a, at: 5 });
  const attempt = (log, done = [FIRST.id]) => update(db, 'work/ana', { log, done });
  await blocked([
    ['tutorial bloqueado', () => attempt([entry(SECOND.id)], [SECOND.id])],
    ['marcar feito sem responder', () => update(db, 'work/ana', { done: [FIRST.id] })],
    ['duas de uma vez', () => attempt([entry(), entry()])],
    ['abrir outro gabarito junto', () => attempt([entry()], [FIRST.id, SECOND.id])],
    ['campo a mais', () => attempt([{ ...entry(), nota: 10 }])],
    ['etapas junto', () => update(db, 'work/ana', { log: [entry()], done: [FIRST.id], steps: { x: 1 } })],
  ]);
  await attempt([entry()]);
  assert.deepEqual((await db.get(`keys/${FIRST.id}`)).right, [1]); // agora pode ver
  await attempt([entry(), entry(FIRST.id, [1])]);
  await blocked([
    ['apagar tudo', () => attempt([], [])],
    ['apagar a primeira', () => attempt([entry(FIRST.id, [1])])],
    ['corrigir a primeira', () => attempt([entry(FIRST.id, [1]), entry(FIRST.id, [1]), entry()])],
    ['esquecer que fez', () => attempt([entry(), entry(FIRST.id, [1]), entry()], [])],
    ['ver outro gabarito', () => db.get(`keys/${SECOND.id}`)],
  ]);
});

test('o professor só alcança os alunos dele, e só libera tutoriais', only, async () => {
  const { rui, beto } = await openSchool();
  const { db } = rui;
  await beto('PUT', 'projects/projeto-1', PROJECT);
  assert.deepEqual((await db.list('users', ['teacher', 'rui'])).map(({ id }) => id), ['ana']);
  await blocked([
    ['listar todos', () => db.list('users')],
    ['listar alunos da Lia', () => db.list('users', ['teacher', 'lia'])],
    ...['users/beto', 'users/lia', 'users/chefe', 'work/beto', 'users/beto/projects/projeto-1', 'studioCodes/ana'].map(path => [`ler ${path}`, () => db.get(path)]),
    ['liberar para aluno da Lia', () => update(db, 'users/beto', { released: [FIRST.id] })],
    ['puxar aluno da Lia', () => update(db, 'users/beto', { teacher: 'rui' })],
    ['renomear aluno', () => update(db, 'users/ana', { name: 'X' })],
    ['pausar aluno', () => update(db, 'users/ana', { active: false })],
    ['liberar e promover', () => update(db, 'users/ana', { released: [], role: 'admin' })],
    ['liberação inválida', () => update(db, 'users/ana', { released: 'tudo' })],
    ['apagar aluno', () => remove(db, 'users/ana')],
    ['cadastrar', () => set(db, 'users/eva', { uid: 'x', role: 'student', active: true, teacher: 'rui' })],
    ['mudar respostas do aluno', () => update(db, 'work/ana', { log: [] })],
    ['virar admin', () => update(db, 'users/rui', { role: 'admin' })],
    ['mudar gabarito', () => set(db, `keys/${FIRST.id}`, { right: [0] })],
    ['criar login', () => set(db, 'logins/eva', { number: 1 })],
  ]);
});

test('pausar, trocar a senha e excluir tiram o acesso de quem já estava dentro', only, async () => {
  const { chefe, ana, beto, rui, as } = await openSchool();
  await ana('PUT', 'projects/projeto-1', PROJECT);
  const old = as('uid-4'); // o login da Ana antes da troca
  assert.equal((await old.get('users/ana')).name, 'Ana');
  await chefe('POST', 'panel/users/ana/password', { password: 'outra-boa' });
  await blocked([
    ...['users/ana', 'work/ana', 'users/ana/projects/projeto-1'].map(path => [`login antigo: ${path}`, () => old.get(path)]),
    ['login antigo volta', () => set(old, 'accounts/uid-4', { username: 'ana' })],
  ]);
  await chefe('PUT', 'panel/users/beto/active', { active: false });
  await blocked([
    ['pausado lê projetos', () => beto.db.list('users/beto/projects')],
    ['pausado grava', () => set(beto.db, 'users/beto/projects/projeto-1', { title: 'x', blocks: 1, updated: 1 })],
    ['pausado se ativa', () => update(beto.db, 'users/beto', { active: true })],
  ]);
  await chefe('DELETE', 'panel/users/rui');
  await blocked([['excluído lista', () => rui.db.list('users', ['teacher', 'rui'])], ['excluído libera', () => update(rui.db, 'users/ana', { released: [] })]]);
  await blocked([['admin apaga a si mesmo', () => remove(chefe.db, 'users/chefe')]]);
});

test('no começo, só vale criar o próprio admin', only, async () => {
  const { as } = newCloud();
  const db = as('uid-x');
  const start = (uid, username, role) => [{ set: 'config/setup', data: { uid, username } }, { set: 'accounts/uid-x', data: { username } }, { set: `users/${username}`, data: { uid, role, active: true } }];
  await blocked([
    ['admin sem marcar o começo', () => db.commit(start('uid-x', 'x', 'admin').slice(1))],
    ['marcar sem criar', () => set(db, 'config/setup', { uid: 'uid-x', username: 'x' })],
    ['para outra pessoa', () => db.commit(start('uid-y', 'x', 'admin'))],
    ['sem entrar', () => as(null).commit(start('uid-x', 'x', 'admin'))],
  ]);
  await db.commit(start('uid-x', 'x', 'admin'));
  assert.equal((await db.list('users')).length, 1);
});
