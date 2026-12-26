import test from 'node:test';
import assert from 'node:assert/strict';
import { blockDefinitions } from '../src/catalog/blockDefinitions.js';
import { groupOf, libraryKeys } from '../src/catalog/blockGroups.js';
import { createLuauGenerator } from '../src/core/LuauGenerator.js';
import { isTextField, quoteLuauString, unquoteLuauString } from '../src/core/LuauExpressionSerializer.js';
import { normalizeVisualCatalog } from '../src/core/VisualBlockDefinition.js';
import { VisualBlockTree as Tree } from '../src/core/VisualBlockTree.js';
import { VisualConnectionSystem } from '../src/core/VisualConnectionSystem.js';
import { normalizeVisualProjectTree } from '../src/core/VisualProjectFile.js';
import { nextMove, stepsBuilt } from '../src/helper/guide.js';
import { prepareTutorial } from '../src/helper/localTutor.js';
import { tutorials } from '../src/helper/tutorials.js';

const visual = normalizeVisualCatalog(blockDefinitions);
const generator = createLuauGenerator(blockDefinitions);
const lessons = tutorials.map(prepareTutorial);
const create = type => Tree.createNode(visual[type], { ...blockDefinitions[type].props });
const full = tree => normalizeVisualProjectTree(structuredClone(tree), blockDefinitions);
const codeOf = tree => generator.generate(full(tree)).code;

// Faz o que o destaque pede, com as mesmas regras do editor.
function follow(tree, { kind, type, target, id, property, value }) {
  if (kind === 'add') {
    const node = create(type);
    if (target.type === 'socket') {
      const owner = Tree.find(tree, target.nodeId).node;
      const input = visual[owner.type].inputs.find(item => item.id === target.property);
      assert.ok(VisualConnectionSystem.canConnectValue(visual[type], input), `${type} não encaixa em ${owner.type}`);
      Tree.connectValue(owner, target.property, node);
    } else {
      assert.ok(VisualConnectionSystem.canConnectSequence(visual[type], visual.wait), type);
      if (target.beforeId) Tree.insertBefore(tree, target.beforeId, node);
      else if (target.nodeId) Tree.appendToBody(Tree.find(tree, target.nodeId).node, node, target.body);
      else tree.push(node);
    }
    return;
  }
  const found = Tree.find(tree, id);
  if (kind === 'option') Tree.changeType(found.node, visual[type], blockDefinitions[type].props);
  if (kind === 'fill') {
    // O que a pessoa digita passa pelo mesmo caminho do campo de verdade.
    const isText = isTextField(blockDefinitions[found.node.type], property);
    Tree.setProperty(tree, id, property, isText ? quoteLuauString(unquoteLuauString(value)) : value);
  }
  if (kind === 'remove') { if (found.propertyId) Tree.setProperty(tree, found.parent.id, found.propertyId, ''); else Tree.detach(tree, id); }
}

function finish(goal, tree) {
  for (let count = 0; count < 900; count += 1) {
    const { move } = nextMove(goal, tree);
    if (!move) return count;
    follow(tree, move);
  }
  assert.fail('o passo a passo não termina');
}

test('seguindo o destaque, todo tutorial fica igual ao original', () => {
  lessons.forEach((lesson, index) => {
    lesson.parts.forEach((part, number) => {
      const tree = [];
      let before = 0;
      let moves = 0;
      for (let state = nextMove(part.tree, tree); state.move; state = nextMove(part.tree, tree)) {
        assert.ok(lesson.steps[state.step], lesson.id);
        assert.ok((moves += 1) < 900, `${lesson.id} não termina: ${JSON.stringify(state.move)}`);
        const built = stepsBuilt(lesson, number, state.ready);
        assert.ok(built >= before && built < lesson.steps.length, lesson.id);
        before = built;
        follow(tree, state.move);
      }
      assert.equal(codeOf(tree), codeOf(tutorials[index].parts[number].tree), lesson.id);
      const last = number === lesson.parts.length - 1;
      assert.equal(stepsBuilt(lesson, number, nextMove(part.tree, tree).ready) === lesson.steps.length, last, lesson.id);
    });
  });
});

test('todo bloco pedido existe na biblioteca', () => {
  const check = node => {
    assert.ok(libraryKeys.includes(groupOf(node.type)?.options[0].key ?? node.type), node.type);
    Object.values(node.properties).filter(value => typeof value === 'object').forEach(check);
    node.children.forEach(check);
  };
  lessons.forEach(lesson => lesson.parts.forEach(part => part.tree.forEach(check)));
});

test('o guia conserta blocos errados, fora de ordem, faltando ou sobrando', () => {
  const [{ tree: goal }] = lessons.find(item => item.id === 'heart').parts;
  const wrong = [create('wait'), ...full(goal).slice(1), create('print_block')];
  wrong[1].children.splice(1, 1);
  wrong[1].children[0].properties.name = 'outro';
  Tree.connectValue(wrong[2], 'object', create('advanced_script_parent'));
  assert.equal(nextMove(goal, wrong).move.kind, 'remove');
  finish(goal, wrong);
  assert.equal(codeOf(wrong), codeOf(goal));

  const early = full(goal).slice(1); // começou pelo segundo bloco
  const { move } = nextMove(goal, early);
  assert.deepEqual([move.kind, move.target.beforeId], ['add', early[0].id]);
  finish(goal, early);
  assert.equal(codeOf(early), codeOf(goal));
});
