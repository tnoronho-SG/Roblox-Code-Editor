import test from 'node:test';
import assert from 'node:assert/strict';
import { blockDefinitions as definitions } from '../src/catalog/blockDefinitions.js';
import { createLuauGenerator } from '../src/core/LuauGenerator.js';
import { compactProjectTree, normalizeVisualProjectTree } from '../src/core/VisualProjectFile.js';
import { tutorialsIn } from '../src/helper/tutorialsIn.js';
import { createSchool } from '../src/cloud/school.js';
import { fakeCloud } from './fakeFirebase.js';

const KEY = 'abcdef123456';
const tree = [{ id: 'a', type: 'print_block', properties: { value: '"oi"' }, bodies: {} }];
const project = (more = {}) => ({ title: 'Porta', tree, blocks: 1, base: null, ...more });
const refuses = (promise, status) => assert.rejects(promise, error => { assert.equal(error.status, status, error.message); return true; });

async function openAccounts() {
  const cloud = fakeCloud();
  const visit = () => createSchool(cloud.browser());
  const chefe = visit();
  await chefe('POST', 'setup', { username: 'chefe', name: 'Chefe', password: 'senha-boa' });
  await chefe('POST', 'panel/users', { role: 'student', people: ['Ana', 'Bia'].map(name => ({ name, password: 'senha-boa' })) });
  const enter = async username => { const ask = visit(); await ask('POST', 'login', { username, password: 'senha-boa' }); return ask; };
  return { cloud, chefe, visitor: visit(), ana: await enter('ana'), bia: await enter('bia') };
}

test('cada aluno salva, lista, abre e exclui só os seus projetos', async () => {
  const { ana, bia, visitor } = await openAccounts();
  const { updated } = await ana('PUT', `projects/${KEY}`, project());
  assert.deepEqual((await ana('GET', 'projects')).projects, [{ id: KEY, title: 'Porta', blocks: 1, updated }]);
  assert.deepEqual(await ana('GET', `projects/${KEY}`), { id: KEY, title: 'Porta', blocks: 1, updated, tree });

  assert.deepEqual((await bia('GET', 'projects')).projects, []);
  await refuses(bia('GET', `projects/${KEY}`), 404);
  await bia('DELETE', `projects/${KEY}`);
  await bia('PUT', `projects/${KEY}`, project({ title: 'Da Bia' })); // mesmo número, contas diferentes
  assert.equal((await ana('GET', `projects/${KEY}`)).title, 'Porta');
  for (const [method, path, body] of [['GET', 'projects'], ['GET', `projects/${KEY}`], ['PUT', `projects/${KEY}`, project()], ['DELETE', `projects/${KEY}`]]) await refuses(visitor(method, path, body), 401);

  await ana('DELETE', `projects/${KEY}`);
  assert.deepEqual((await ana('GET', 'projects')).projects, []);
  assert.equal((await bia('GET', `projects/${KEY}`)).title, 'Da Bia');
});

test('um computador com versão antiga não grava por cima da mais nova', async () => {
  const { ana } = await openAccounts();
  const first = (await ana('PUT', `projects/${KEY}`, project())).updated;
  const second = (await ana('PUT', `projects/${KEY}`, project({ title: 'Nova', base: first }))).updated;
  assert.ok(second > first);
  for (const base of [first, null]) await refuses(ana('PUT', `projects/${KEY}`, project({ title: 'Velha', base })), 409);
  assert.equal((await ana('GET', `projects/${KEY}`)).title, 'Nova');
});

test('há limite de tamanho e de quantidade, e excluir a conta apaga os projetos', async () => {
  const { cloud, ana, chefe } = await openAccounts();
  for (const bad of [project({ title: ' ' }), project({ tree: 'x' }), project({ blocks: -1 })]) await refuses(ana('PUT', `projects/${KEY}`, bad), 400);
  await refuses(ana('PUT', 'projects/x', project()), 400);
  await refuses(ana('PUT', `projects/${KEY}`, project({ tree: ['x'.repeat(400_000)] })), 413);
  await ana('PUT', `projects/${KEY}`, project({ tree: ['x'.repeat(100_000)] }));
  for (let index = 1; index < 50; index += 1) cloud.docs.set(`users/ana/projects/projeto-${index}`, { title: 'P', blocks: 1, updated: 1 });
  await refuses(ana('PUT', 'projects/mais-um-projeto', project()), 400);
  await ana('PUT', 'projects/projeto-1', project({ base: 1 }));
  await chefe('DELETE', 'panel/users/ana');
  assert.equal([...cloud.docs.keys()].some(key => key.startsWith('users/ana')), false);
});

test('o projeto compacto volta igual e fica menor', () => {
  const { generate } = createLuauGenerator(definitions);
  for (const { parts } of tutorialsIn('pt')) {
    for (const part of parts) {
      const full = normalizeVisualProjectTree(part.tree, definitions);
      const small = compactProjectTree(full);
      const back = normalizeVisualProjectTree(JSON.parse(JSON.stringify(small)), definitions);
      assert.equal(generate(back).code, generate(full).code);
      assert.deepEqual(compactProjectTree(back), small);
      assert.ok(JSON.stringify(small).length < JSON.stringify(full).length);
    }
  }
});
