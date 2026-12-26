import test from 'node:test';
import assert from 'node:assert/strict';

import { blockDefinitions } from '../src/catalog/blockDefinitions.js';
import { blockDescriptions, categoryDescriptions } from '../src/catalog/blockDescriptions.js';
import { categories, categoryForType } from '../src/catalog/blockCategories.js';
import { portugueseLabels } from '../src/catalog/blockLabels.js';
import { retiredBlocks } from '../src/catalog/retiredBlocks.js';
import { blockGroups, blockTitle, libraryKeys } from '../src/catalog/blockGroups.js';
import { linkedFields, suggestionsFor } from '../src/catalog/fieldSuggestions.js';
import { isTextField, quoteLuauString } from '../src/core/LuauExpressionSerializer.js';
import { createLuauGenerator } from '../src/core/LuauGenerator.js';
import { checkLuau } from '../src/core/LuauSyntax.js';
import { validateProject } from '../src/core/ProjectValidator.js';
import { normalizeVisualCatalog } from '../src/core/VisualBlockDefinition.js';

const generator = createLuauGenerator(blockDefinitions);
const visual = normalizeVisualCatalog(blockDefinitions);
let nextId = 0;
const node = (type, properties = {}, children = [], bodies = {}) => ({ id: `n${nextId++}`, type, properties: { ...blockDefinitions[type].props, ...properties }, children, bodies });
const codeOf = tree => generator.generate(tree).code;

// Alguns blocos só fazem sentido acompanhados; o resto é testado sozinho.
function exampleOf(type) {
  const block = node(type);
  if (['VALUE', 'EXPRESSION'].includes(visual[type].kind)) return [node('local_set_variable', { name: 'x', value: block })];
  if (type.startsWith('else_')) return [node('if_block', { left: '1', operator: '==', right: '1' }), block];
  if (/break|continue/.test(type)) return [node('repeat_block', { times: '3' }, [block])];
  return [block];
}

test('Every block generates valid Luau with its default values', () => {
  const invalid = Object.keys(blockDefinitions).flatMap(type => {
    const { error } = checkLuau(codeOf(exampleOf(type)));
    return error ? [`${type}: ${error.message}`] : [];
  });
  assert.deepEqual(invalid, []);
});

test('Every block has its own description, label and category', () => {
  const ids = Object.keys(blockDefinitions);
  assert.deepEqual(ids.filter(id => !blockDescriptions[id]), []);
  assert.deepEqual(Object.keys(blockDescriptions).filter(id => !blockDefinitions[id]), []);
  assert.deepEqual(ids.filter(id => blockDescriptions[id]?.length > 120), []);
  // Nomes de API (ex.: [som]:Play()) ficam iguais nas duas línguas.
  assert.deepEqual(ids.filter(id => /^(When|For|Create|Show|Get|If) /.test(portugueseLabels[id] || blockDefinitions[id].label)), []);
  assert.deepEqual(ids.filter(id => !categories[categoryForType(blockDefinitions[id].type)] || !categoryDescriptions[blockDefinitions[id].type]), []);
});

test('Events close their function and may hold other blocks', () => {
  const code = codeOf([node('when_player_touches', {}, [node('print_block', { value: '"oi"' })])]);
  assert.match(code, /Connect\(function\(/);
  assert.match(code, /\nend\)$/);
  assert.equal(checkLuau(code).error, null);
});

test('Else blocks join the previous if in a single chain', () => {
  const code = codeOf([
    node('if_block', { left: '1', operator: '==', right: '1' }, [node('print_block')]),
    node('else_block', {}, [node('print_block')]),
  ]);
  assert.equal(code.match(/\bend\b/g).length, 1);
  assert.match(code, /\nelse\n/);
});

test('Nested math keeps its order of operations', () => {
  const sum = node('arithmetic_block', { left: '1', operator: '+', right: '2' });
  const code = codeOf([node('local_set_variable', { name: 'total', value: node('arithmetic_block', { left: sum, operator: '*', right: '3' }) })]);
  assert.match(code, /\(1 \+ 2\) \* 3/);
});

test('The validator points at the block that caused the problem', () => {
  const orphan = node('else_block');
  let result = validateProject([orphan], blockDefinitions, generator.generate([orphan]));
  assert.equal(result.errors[0].id, orphan.id);

  const badName = node('local_set_variable', { name: 'minha variável', value: '1' });
  result = validateProject([badName], blockDefinitions, generator.generate([badName]));
  assert.equal(result.errors[0].id, badName.id);
});

test('Retired blocks leave no empty category and still work in saved projects', () => {
  const ids = Object.keys(blockDefinitions);
  assert.deepEqual([...retiredBlocks].filter(id => !blockDefinitions[id]), []);
  const visible = new Set(ids.filter(id => !retiredBlocks.has(id)).map(id => categoryForType(blockDefinitions[id].type)));
  assert.deepEqual(Object.keys(categories).filter(category => !visible.has(category)), []);
  assert.match(codeOf([node('teleport_to')]), /PivotTo/);
});

test('Blocks with an option list hold interchangeable blocks and hide none', () => {
  const seen = new Set();
  blockGroups.forEach(group => {
    assert.ok(categories[group.category], group.id);
    assert.ok(group.options.length > 1, group.id);
    assert.equal(new Set(group.options.map(option => option.text)).size, group.options.length, group.id);
    // Trocar a opção não pode mudar o lugar em que o bloco encaixa.
    const shapes = new Set(group.options.map(({ key }) => {
      assert.ok(blockDefinitions[key] && !retiredBlocks.has(key) && !seen.has(key), key);
      seen.add(key);
      const value = ['VALUE', 'EXPRESSION'].includes(visual[key].kind);
      return [value, Boolean(visual[key].statement), Boolean(blockDefinitions[key].children)].join();
    }));
    assert.equal(shapes.size, 1, group.id);
  });
  const reachable = new Set([...libraryKeys, ...seen]);
  assert.deepEqual(Object.keys(blockDefinitions).filter(key => !retiredBlocks.has(key) && !reachable.has(key)), []);
  assert.equal(new Set(libraryKeys.map(key => blockTitle(key))).size, libraryKeys.length);
});

test('Every suggested value generates valid Luau', () => {
  const invalid = [];
  Object.entries(blockDefinitions).forEach(([type, definition]) => Object.keys(definition.propsMeta || {}).forEach(key => {
    (suggestionsFor(type, key, definition, definition.props) || []).flatMap(group => group.values).forEach(value => {
      const stored = isTextField(definition, key) ? quoteLuauString(value) : value;
      const sample = node(type, { [key]: stored, ...linkedFields(definition, key, value) });
      const [first] = exampleOf(type);
      const tree = first.type === type ? [sample] : [node('local_set_variable', { name: 'x', value: sample })];
      const { error } = checkLuau(codeOf(tree));
      if (error) invalid.push(`${type}.${key} = ${value}: ${error.message}`);
    });
  }));
  assert.deepEqual(invalid, []);
});
