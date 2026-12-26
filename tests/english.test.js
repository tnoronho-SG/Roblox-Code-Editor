import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { blockDefinitions } from '../src/catalog/blockDefinitions.js';
import { englishDescriptions, englishNames } from '../src/catalog/blockEnglish.js';
import { blockTitle, groupOf, libraryKeys } from '../src/catalog/blockGroups.js';
import { createLuauGenerator } from '../src/core/LuauGenerator.js';
import { validateProject } from '../src/core/ProjectValidator.js';
import { normalizeVisualProjectTree } from '../src/core/VisualProjectFile.js';
import { contentIn } from '../src/helper/content.js';
import * as english from '../src/helper/english.js';
import { explainScript } from '../src/helper/explainScript.js';
import { changeValues, nextMove, valuesBetween } from '../src/helper/guide.js';
import { setLanguage } from '../src/helper/language.js';
import { createLocalTutor } from '../src/helper/localTutor.js';
import { tutorialsIn } from '../src/helper/tutorialsIn.js';

const generator = createLuauGenerator(blockDefinitions);
const full = tree => normalizeVisualProjectTree(structuredClone(tree), blockDefinitions);
const project = (tree = []) => { const blocks = full(tree); return { tree: blocks, selected: null, validation: validateProject(blocks, blockDefinitions, generator.generate(blocks), 'en') }; };
const empty = project();
const [ptLessons, enLessons] = [tutorialsIn('pt'), tutorialsIn('en')];
// Letra com acento ou palavra comum que só existe em português.
const PORTUGUESE = /[à-úÀ-Ú]|\b(voce|jogador|bloco|peca|para|quando|uma|nao|com|moedas?|espada|vida|segundos?|granada|zumbi|inimigo|destino|objeto|encostou|preco|lugar|distancia|elevador|embaixo|fumaca|direcao|alvo|cofre|desaparecer|chave|porta)\b/i;
const clean = (text, where) => assert.doesNotMatch(String(text), PORTUGUESE, where);
function tutorIn(language = 'en') {
  const current = { language };
  const tutor = createLocalTutor(undefined, () => current.language);
  tutor.setTutorials(language === 'en' ? enLessons : ptLessons);
  return Object.assign(tutor, { current, type: (question, tree) => tutor.reply(question, tree ? project(tree) : empty, true), press: ask => tutor.reply(ask, empty) });
}

test('tudo tem versão em inglês, com o mesmo formato', () => {
  libraryKeys.flatMap(key => groupOf(key)?.options.map(option => option.key) ?? [key]).forEach(key => { assert.ok(englishNames[key], key); assert.ok(englishDescriptions[key], key); clean(englishNames[key].replace(/\[.*?\]/g, ''), key); clean(englishDescriptions[key], key); });
  ptLessons.forEach((lesson, index) => {
    const other = english.tutorials[lesson.id];
    assert.equal(other?.steps.length, lesson.steps.length, lesson.id);
    assert.equal(Boolean(other.fix), Boolean(lesson.fix), lesson.id);
    assert.equal(other.parts?.length ?? 1, lesson.parts.length, lesson.id);
    assert.equal(other.elements.length, lesson.elements.length, lesson.id);
    assert.equal(enLessons[index].key, lesson.title);
    clean(JSON.stringify({ ...enLessons[index], key: '', level: '', words: '' }), lesson.id);
  });
  const { key: _key, ...shape } = contentIn('en');
  assert.deepEqual(Object.keys(shape), Object.keys(contentIn('pt')));
  contentIn('en').recipes.forEach(recipe => { assert.ok(recipe.title && recipe.prepare && recipe.tip, recipe.id); clean(`${recipe.title} ${recipe.prepare} ${recipe.tip}`, recipe.id); });
  contentIn('en').missions.forEach(mission => { clean(`${mission.title} ${mission.goal} ${mission.steps.map(step => step[0])}`, mission.id); assert.doesNotMatch(mission.steps.join(), /undefined/); });
});

test('os scripts em inglês geram código sem erro e sem português', () => {
  const trees = [...contentIn('en').recipes.map(item => [item.id, item.tree]), ...enLessons.flatMap(item => item.parts.map(part => [item.id, part.tree]))];
  trees.forEach(([id, tree]) => {
    const { validation, tree: blocks } = project(tree);
    assert.deepEqual(validation.errors, [], id);
    clean(generator.generate(blocks).code, id);
    setLanguage('en');
    clean(explainScript(blocks, generator.expression), id);
  });
});

// O arquivo de verdade fica só no computador do dono do site.
const QUIZZES = new URL('../privado/avaliacoes.json', import.meta.url);
test('as avaliações em inglês não têm português', { skip: !existsSync(QUIZZES) }, () => {
  Object.entries(JSON.parse(readFileSync(QUIZZES, 'utf8')).quizzes).forEach(([id, { en }]) => en.forEach(({ ask, options }) => clean([ask, ...options].join(' '), id)));
});

test('seguindo todos os botões em inglês, nenhuma resposta tem português', () => {
  const start = ['Quero criar algo', 'Tutoriais', 'Explique meu script', 'O que está errado?', 'Me dê um desafio', 'algo que ninguém entende xyz', 'como publicar', 'robux', 'como salvar o projeto', 'output', 'trava', 'explorer', 'quem é você', 'obrigado', 'onde eu colo o codigo',
    'como apagar um bloco', 'estou triste', ...['variavel', 'loop', 'evento', 'condicao', 'funcao', 'parametro', 'propriedade', 'tabela', 'humanoid', 'localscript', 'anchored', 'serverscriptservice', 'serverstorage', 'workspace', 'proximityprompt', 'clickdetector', 'vector3', 'cframe', 'leaderstats', 'cancollide'].map(word => `o que é ${word}`)];
  const seen = new Set();
  let paths = start.map(ask => [ask]);
  while (paths.length) {
    const next = [];
    for (const path of paths) {
      const tutor = tutorIn();
      let result;
      path.forEach(ask => { result = tutor.press(ask) || tutor.unknown(); });
      // O que está entre crases é código do aluno ou nome do Roblox, mas as receitas também são traduzidas.
      const labels = result.actions.map(action => action.label).join(' | ');
      clean(result.content.replace('Disque 100', ''), path.join(' > '));
      clean(labels, path.join(' > '));
      assert.doesNotMatch(`${result.content} ${labels}`, /undefined|\[object/, path.join(' > '));
      result.actions.filter(action => action.block).forEach(action => assert.ok(blockDefinitions[action.block], action.block));
      result.actions.filter(action => action.ask).forEach(action => { if (!seen.has(action.ask + (path.length > 1 ? path.at(-1) : '')) && path.length < 5) { seen.add(action.ask + (path.length > 1 ? path.at(-1) : '')); next.push([...path, action.ask]); } });
    }
    paths = next.slice(0, 700);
  }
  assert.ok(seen.size > 200, String(seen.size));
});

test('entende perguntas escritas em inglês', () => {
  const cases = {
    'How do I make a door that opens?': /Door that opens with a button/, 'i want to make a coin': /Coin/, 'lava that hurts players': /lava/i, 'how can I teleport the player?': /[Tt]eleport/, 'enemy that follows me': /Enemy that chases|which one do you want/i,
    'make an obby': /Obby/, 'I want to make a race game': /Race/, 'what is a variable?': /box with a name/, 'what does the wait block do?': /\*\*.*wait/i, 'how do I use repeat': /repeat|same blocks/i,
    'explain my script': /editor is still empty/, 'what is wrong?': /editor is empty/, 'it does not work': /editor is empty/, 'give me a challenge': /Challenge/, 'hello': /^Hi!/, 'thanks!': /welcome/, 'who are you?': /I am ByteGator/,
    'how do I get free robux': /no free Robux/, 'how do I publish my game?': /Publish to Roblox/, 'why does my game lag': /freezes/, 'tutorials': /Choose the level/, 'tutorial Super jump': /Super jump/, 'where do I paste the code?': /Copy/,
    'someone hits me at home': /not your fault/, 'i want to die': /not your fault/, 'day and night': /Day and night/, 'how to save coins': /Save|save/, 'rainbow part': /Rainbow part/, 'super jump': /jump/i, 'como faço uma porta': /Door|which one do you want/i,
  };
  const said = question => { const result = tutorIn().type(question); return result ? `${result.content} ${result.actions.map(action => action.label)}` : 'nada'; };
  const wrong = Object.keys(cases).filter(question => !cases[question].test(said(question))).map(question => [question, said(question).slice(0, 120)]);
  assert.deepEqual(wrong, []);
});

test('a conversa em etapas funciona em inglês', () => {
  const tutor = tutorIn();
  tutor.type('make a game');
  assert.match(tutor.type('obby').content, /special obstacle/);
  assert.match(tutor.type('Blinking laser').content, /power/);
  assert.match(tutor.type('no power').content, /Your plan: Obby/);
  tutor.type('how do I make lava');
  assert.match(tutor.press('Mudar a receita Lava que tira vida')?.content ?? '', /How much health/);
  const result = tutor.type('make it 55');
  assert.match(result.content, /55/);
  assert.match(JSON.stringify(result.actions), /55/);

  const other = tutorIn();
  other.press('Mudar a receita Mensagem de boas-vindas');
  assert.match(JSON.stringify(other.type('! Nice to see you').actions[0].tree), /Hi, .*Nice to see you/);
});

test('trocar o idioma refaz o que estava aberto', () => {
  const tutor = tutorIn('pt');
  tutor.press('Tutorial Super pulo');
  const before = tutor.press('Próxima etapa').content;
  tutor.current.language = 'en';
  tutor.setTutorials(enLessons);
  const after = tutor.resume().content;
  assert.match(before, /^\*\*1 de 4/);
  assert.match(after, /^\*\*1 of 4: The player steps on it/);
  tutor.reset();
  assert.ok(!tutor.resume());
});

test('o que foi montado pela metade passa para o outro idioma', () => {
  const values = tree => JSON.stringify(tree);
  ptLessons.forEach((lesson, index) => lesson.parts.forEach((part, number) => {
    const other = enLessons[index].parts[number].tree;
    const toEnglish = changeValues(full(part.tree), valuesBetween(lesson, enLessons[index]));
    assert.equal(nextMove(other, toEnglish).move, null, lesson.id);
    const back = changeValues(toEnglish, valuesBetween(enLessons[index], lesson));
    assert.equal(nextMove(part.tree, back).move, null, lesson.id);
    assert.ok(values(back));
  }));
});
