// Compara o que o aluno montou com o tutorial e diz qual é o próximo clique.
// Olha sempre os blocos de verdade: se o aluno errar, desfizer ou adiantar algo, a dica se ajusta.
import { blockDefinitions } from '../catalog/blockDefinitions.js';
import { groupOf } from '../catalog/blockGroups.js';

const isNode = value => Boolean(value) && typeof value === 'object';
const readValue = (node, key) => node.properties[key] ?? blockDefinitions[node.type].props?.[key] ?? '';
const same = (a, b) => String(a).trim() === String(b).trim();
const sameFamily = (a, b) => a.type === b.type || (groupOf(a.type) !== null && groupOf(a.type) === groupOf(b.type));

// Anota em cada bloco a etapa que explica ele. Bloco sem etapa usa a do bloco de fora ou a do seguinte.
export function markSteps(tree, steps) {
  const stepOf = node => steps.findIndex(([, , nodes]) => nodes.includes(node));
  const mark = (node, step) => ({
    ...node, step,
    properties: Object.fromEntries(Object.entries(node.properties).map(([key, value]) => [key, isNode(value) ? mark(value, step) : value])),
    children: markList(node.children, step),
  });
  const markList = (list, outside) => list.map((node, index) => {
    const own = stepOf(node);
    return mark(node, own >= 0 ? own : outside ?? list.slice(index).map(stepOf).find(step => step >= 0) ?? 0);
  });
  return markList(tree);
}

function* everyNode(tree) {
  for (const node of tree) {
    yield node;
    yield* everyNode(Object.values(node.properties).filter(isNode));
    yield* everyNode(node.children);
  }
}

// Devolve { move, step, done, total }. move é null quando está tudo montado; senão, um destes:
// { kind: 'add', type, target }  { kind: 'option', id, type }  { kind: 'fill', id, property, value }  { kind: 'remove', id }
export function nextMove(goal, tree) {
  const ready = new Set();
  const stop = (node, move) => ({ move, step: node.step });

  function checkNode(wanted, actual) {
    if (wanted.type !== actual.type) return stop(wanted, sameFamily(wanted, actual) ? { kind: 'option', id: actual.id, type: wanted.type } : { kind: 'remove', id: actual.id });
    for (const property of Object.keys(blockDefinitions[wanted.type].propsMeta || {})) {
      const value = readValue(wanted, property);
      const current = readValue(actual, property);
      if (isNode(value)) {
        const result = isNode(current) ? checkNode(value, current) : stop(value, { kind: 'add', type: value.type, target: { type: 'socket', nodeId: actual.id, property } });
        if (result) return result;
      } else if (isNode(current)) return stop(wanted, { kind: 'remove', id: current.id });
      else if (!same(value, current)) return stop(wanted, { kind: 'fill', id: actual.id, property, value: String(value) });
    }
    const result = checkList(wanted.children, actual.children || [], { nodeId: actual.id, body: 'body' }, wanted);
    if (!result) ready.add(wanted);
    return result;
  }

  function checkList(wanted, actual, parent, owner) {
    for (const [index, node] of wanted.entries()) {
      const current = actual[index];
      if (!current) return stop(node, { kind: 'add', type: node.type, target: { type: 'body', ...parent } });
      if (!sameFamily(node, current)) {
        // O aluno adiantou um bloco que vem depois: falta colocar este antes dele.
        const early = actual.length < wanted.length && wanted.slice(index + 1).some(later => sameFamily(later, current));
        return stop(node, early ? { kind: 'add', type: node.type, target: { type: 'body', beforeId: current.id } } : { kind: 'remove', id: current.id });
      }
      const result = checkNode(node, current);
      if (result) return result;
    }
    const extra = actual[wanted.length];
    return extra ? stop(owner ?? wanted.at(-1), { kind: 'remove', id: extra.id }) : null;
  }

  const result = checkList(goal, tree, {}, null) ?? { move: null, step: goal.at(-1).step };
  return { ...result, done: ready.size, total: [...everyNode(goal)].length, ready };
}

// Valores que mudam de um idioma para o outro no mesmo tutorial: { valor antigo → valor novo }.
export function valuesBetween(from, to) {
  const values = new Map();
  const others = to.parts.flatMap(({ tree }) => [...everyNode(tree)]);
  from.parts.flatMap(({ tree }) => [...everyNode(tree)]).forEach((node, index) => Object.entries(node.properties).forEach(([key, value]) => {
    const other = others[index].properties[key];
    if (!isNode(value) && value !== other) values.set(String(value), other);
  }));
  return values;
}

// Passa para o outro idioma o que o aluno já montou.
export const changeValues = (tree, values) => tree.map(node => ({
  ...node,
  properties: Object.fromEntries(Object.entries(node.properties).map(([key, value]) => [key, isNode(value) ? changeValues([value], values)[0] : values.get(String(value)) ?? value])),
  children: changeValues(node.children || [], values),
}));

// Quantas etapas seguidas, desde a primeira, já estão montadas. As partes anteriores contam como prontas.
export function stepsBuilt({ parts, steps }, part, ready) {
  const missing = parts.flatMap(({ tree }, index) => (index < part ? [] : [...everyNode(tree)].filter(node => index > part || !ready.has(node)).map(node => node.step)));
  return missing.length ? Math.min(...missing) : steps.length;
}
