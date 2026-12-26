import test from 'node:test';
import assert from 'node:assert/strict';

import { blockDefinitions } from '../src/catalog/blockDefinitions.js';
import { blockDescriptions } from '../src/catalog/blockDescriptions.js';
import { retiredBlocks } from '../src/catalog/retiredBlocks.js';
import { createLuauGenerator } from '../src/core/LuauGenerator.js';
import { checkLuau } from '../src/core/LuauSyntax.js';
import { walkProject } from '../src/core/ProjectValidator.js';
import { CHALLENGES, challengeTree, LEVELS } from '../src/game/typingChallenges.js';
import { accuracyOf, addToRanking, buildQuiz, createRound, gradeRound, isFinished, typeChar } from '../src/game/typingScore.js';

const play = (round, keys, step = 200) => [...keys].map((key, index) => typeChar(round, key, (index + 1) * step));
const solve = (round, step) => { let now = 0; while (!isFinished(round)) typeChar(round, round.text[round.pos], now += step); return round; };

test('Every challenge is valid Luau made of blocks in the library', () => {
  const generator = createLuauGenerator(blockDefinitions);
  CHALLENGES.forEach(challenge => {
    const tree = challengeTree(challenge, blockDefinitions);
    const { code } = generator.generate(tree);
    const { error, unknown } = checkLuau(code);
    assert.equal(error, null, challenge.id);
    assert.deepEqual(unknown.filter(item => item.name !== 'player'), [], challenge.id);
    assert.ok(code.split('\n').length <= 14, challenge.id);
    assert.ok(LEVELS[challenge.level]);
    walkProject(tree, node => assert.ok(!retiredBlocks.has(node.type), node.type));
    assert.ok(isFinished(solve(createRound(code), 200)));
  });
});

test('Indentation is automatic and a wrong key does not advance', () => {
  const round = createRound('do\n\n  x()\nend');
  play(round, 'do\n');
  assert.equal(round.text[round.pos], 'x');
  const { pos, points } = round;
  assert.equal(typeChar(round, 'z', 900).type, 'miss');
  assert.equal(round.pos, pos);
  assert.equal(round.points, points);
});

test('Clean typing raises the multiplier and a mistake drops one level', () => {
  const round = createRound('a'.repeat(60));
  const results = play(round, 'a'.repeat(30));
  assert.equal(results[0].gained, 10);
  assert.equal(results[29].gained, 30);
  typeChar(round, 'b', 9000);
  assert.equal(round.combo, 10);
  assert.equal(typeChar(round, 'a', 9200).gained, 2);
  assert.equal(typeChar(round, 'a', 9400).gained, 20);
});

test('Accuracy remembers corrected mistakes', () => {
  const round = createRound('abcd');
  play(round, 'abxcd');
  assert.equal(accuracyOf(round), 4 / 5);
  assert.deepEqual(round.missedKeys, { c: 1 });
});

test('Grade rewards precision over speed', () => {
  const options = { goalWpm: 12, quizCorrect: 3, quizTotal: 3 };
  const careful = solve(createRound('print("oi")\n'.repeat(6)), 1000);
  const perfect = solve(createRound('print("oi")\n'.repeat(6)), 300);
  assert.deepEqual([gradeRound(perfect, options).grade, gradeRound(perfect, options).stars], [10, 3]);

  const masher = createRound('print("oi")\n'.repeat(6));
  let now = 0;
  while (!isFinished(masher)) { play(masher, '\u0001\u0001'); typeChar(masher, masher.text[masher.pos], now += 50); }
  assert.ok(gradeRound(masher, options).grade < 3);
  assert.ok(gradeRound(careful, options).grade > gradeRound(masher, options).grade);
});

test('Long pauses to read do not ruin the pace', () => {
  const round = createRound('ab');
  typeChar(round, 'a', 0);
  typeChar(round, 'b', 600000);
  assert.equal(round.activeMs, 4000);
});

test('Quiz has one right answer among three different options', () => {
  const pool = Object.keys(blockDefinitions).filter(id => !retiredBlocks.has(id));
  const quiz = buildQuiz(['wait', 'print_block', 'wait'], { descriptions: blockDescriptions, categoryOf: id => blockDefinitions[id].type, pool });
  assert.equal(quiz.length, 2);
  quiz.forEach(({ type, options }) => {
    assert.equal(new Set(options.map(option => option.text)).size, 3);
    assert.deepEqual(options.filter(option => option.correct).map(option => option.text), [blockDescriptions[type]]);
  });
});

test('Ranking keeps the best game of each player', () => {
  let ranking = [];
  [['Ana', 7], ['Leo', 9], ['ana', 8], ['Leo', 4]].forEach(([player, grade]) => { ranking = addToRanking(ranking, { player, grade, points: 1 }); });
  assert.deepEqual(ranking.map(item => [item.player, item.grade]), [['Leo', 9], ['ana', 8]]);
});
