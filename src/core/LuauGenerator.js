import { ROBLOX_SERVICE_OPTIONS } from './RobloxServiceOptions.js';
import { LUAU_HELPERS } from './LuauHelpers.js';
import { fillLuauTemplate, isTextField, serializeLuauExpression } from './LuauExpressionSerializer.js';
import { tokenizeLuau } from './LuauSyntax.js';

export const EMPTY_CODE = '-- Arraste blocos para gerar código Luau';

const INDENT = '  ';
const IF_BLOCKS = new Set(['if_block', 'if_else_block', 'advanced_if', 'advanced_if_else']);
const ELSE_BLOCKS = new Set(['else_if_block', 'else_block']);
const WAITS = /\b(?:task\.wait|wait|WaitForChild)\s*\(|:Wait\(\)|Async\(/;

export function normalizeOperator(value) {
  const operator = String(value ?? '').trim();
  if (operator === '=') return '==';
  if (operator === '!=' || operator === '≠') return '~=';
  return operator;
}

const indent = (lines, depth) => lines.map(line => ({ ...line, text: line.text ? INDENT.repeat(depth) + line.text : line.text }));
const isStatementCall = definition => definition.statement === true;

// O fechamento vem do próprio modelo: "(function()" pede "end)", "= function()" e "then" pedem "end".
function closingFor(definition) {
  if (definition.close !== undefined) return definition.close;
  return /\(function\([^()]*\)$/.test(definition.template) ? 'end)' : 'end';
}

const NAME = /^[A-Za-z_]\w*$/;
const GAME_PATH = /^(?:script|workspace|game|Enum)[.:][\w.:()]+$/;

export function createLuauGenerator(definitions) {
  // Variáveis que o projeto cria. Num argumento de método, "personagem" é a variável, e não um texto.
  let variables = new Set();

  function findVariables(value, found = new Set()) {
    if (Array.isArray(value)) value.forEach(item => findVariables(item, found));
    else if (value && typeof value === 'object') {
      const definition = definitions[value.type];
      const read = key => String(value.properties?.[key] ?? definition.props?.[key] ?? '');
      Object.entries(definition?.propsMeta || {}).forEach(([key, meta]) => {
        if (meta[1] === 'name') found.add(read(key).trim());
        if (meta[1] === 'code' && /^(Parameters?|Arguments)$/.test(meta[0])) read(key).split(',').forEach(name => found.add(name.trim()));
      });
      for (const [, names] of (definition?.template || '').matchAll(/function\(([^()]*)\)/g)) (names || '').split(',').forEach(name => found.add(name.trim()));
      for (const [, name] of (definition?.template || '').matchAll(/local (\w+) =/g)) found.add(name);
      [value.children, value.next, ...Object.values(value.bodies || {}), ...Object.values(value.properties || {})].forEach(item => { if (item && typeof item === 'object') findVariables(item, found); });
    }
    return found;
  }

  function readArguments(node) {
    const definition = definitions[node.type];
    const properties = { ...node.properties };
    Object.entries(definition.propsMeta || {}).forEach(([key, meta]) => {
      if (!/^Argument/.test(meta[0]) || !isTextField(definition, key) || typeof properties[key] !== 'string') return;
      const raw = properties[key].trim();
      if ((NAME.test(raw) && variables.has(raw)) || (NAME.test(raw.split(/[.:]/)[0]) && variables.has(raw.split(/[.:]/)[0]) && /^[\w.:()]+$/.test(raw)) || GAME_PATH.test(raw)) properties[key] = { type: 'custom_expression', properties: { expression: raw } };
    });
    return { ...node, properties };
  }

  const expression = original => {
    const node = readArguments(original);
    const definition = definitions[node.type];
    const header = serializeLuauExpression(node, definitions, normalizeOperator, expression);
    if (!definition.children) return header;
    return [header, ...emitList(node.children || []).map(line => INDENT + line.text), 'end'].join('\n');
  };
  const fill = (template, node) => fillLuauTemplate(template, readArguments(node), definitions, normalizeOperator, expression);
  const toLines = (code, node) => code.split('\n').map(text => ({ text, id: node.id }));

  // Projetos antigos podiam ligar blocos por "next"; aqui tudo vira uma lista só.
  function flatten(list) {
    return (list || []).flatMap(node => {
      const chain = [];
      for (let current = node; current; current = current.next) chain.push(current);
      return chain;
    });
  }

  function emitList(list, insideIf = false) {
    const nodes = flatten(list);
    const output = [];
    for (let index = 0; index < nodes.length; index += 1) {
      const node = nodes[index];
      if (IF_BLOCKS.has(node.type)) {
        output.push(...emitIfHeader(node));
        while (ELSE_BLOCKS.has(nodes[index + 1]?.type)) { index += 1; output.push(...emitElse(nodes[index])); }
        output.push({ text: 'end', id: node.id });
      } else if (ELSE_BLOCKS.has(node.type)) {
        // Dentro do corpo de um "se", o "senão" volta um nível para alinhar com ele.
        output.push(...emitElse(node).map(line => ({ ...line, dedent: insideIf })));
      } else output.push(...emitNode(node, index === nodes.length - 1));
    }
    return output;
  }

  const body = (node, bodyId = 'body', insideIf = false) => {
    const list = bodyId === 'body' ? node.children || node.bodies?.body : node.bodies?.[bodyId];
    return emitList(list, insideIf).map(({ dedent, ...line }) => ({ ...line, text: dedent || !line.text ? line.text : INDENT + line.text }));
  };

  function emitIfHeader(node) {
    const lines = [...toLines(fill(definitions[node.type].template, node), node), ...body(node, 'body', true)];
    if (node.bodies?.else?.length) lines.push({ text: 'else', id: node.id }, ...body(node, 'else'));
    return lines;
  }

  function emitElse(node) {
    return [...toLines(fill(definitions[node.type].template, node), node), ...body(node)];
  }

  function emitNode(node, isLast) {
    const definition = definitions[node.type];
    if (node.type === 'comment_block') {
      const text = String(node.properties?.comment ?? '').split(/\r?\n/);
      return [...text.map(line => ({ text: `-- ${line}`, id: node.id })), ...emitList(node.children || [])];
    }
    const isValue = definition.kind === 'VALUE' || definition.kind === 'EXPRESSION';
    if (isValue || (!definition.children && !definition.kind && ['operators', 'logic', 'math'].includes(definition.type))) {
      const code = expression(node);
      return toLines(isStatementCall(definition) ? code : `local _ = ${code}`, node);
    }

    const header = toLines(fill(definition.template, node), node);
    if (!definition.children) {
      // Em Luau nada pode vir depois de return/break/continue no mesmo corpo.
      if (!isLast && /^(return\b|break$|continue$)/.test(header[0].text)) {
        return [{ text: `do ${header[0].text} end`, id: node.id }, ...header.slice(1)];
      }
      return header;
    }

    // O corpo fica um nível abaixo da última linha do modelo que abre um bloco.
    const last = header.at(-1).text;
    const opens = /(?:\b(?:then|do|repeat|else)|function\([^()]*\))$/.test(last);
    const extraDepth = Math.max(0, /^ */.exec(last)[0].length / INDENT.length - (opens ? 0 : 1));
    const inner = body(node);
    if (node.type === 'every_second') {
      const waits = flatten(node.children).some(child => !definitions[child.type].children && WAITS.test(fill(definitions[child.type].template, child)));
      if (!waits) inner.push({ text: `${INDENT}task.wait()`, id: node.id });
    }
    return [...header, ...indent(inner, extraDepth), ...toLines(fill(closingFor(definition), node), node)];
  }

  // Serviços e funções de apoio entram sozinhos no topo, só quando são usados.
  function prelude(code) {
    const names = new Set();
    const declared = new Set();
    const scan = source => {
      let tokens;
      try { tokens = tokenizeLuau(source); } catch { return; }
      tokens.forEach((token, index) => {
        if (token.type !== 'name') return;
        const previous = tokens[index - 1]?.value;
        if (previous === 'local' || (previous === 'function' && tokens[index - 2]?.value === 'local')) declared.add(token.value);
        else if (previous !== '.' && previous !== ':') names.add(token.value);
      });
    };
    scan(code);
    const helpers = [];
    let changed = true;
    while (changed) {
      changed = false;
      LUAU_HELPERS.forEach(helper => {
        if (helpers.includes(helper) || !helper.names.some(name => names.has(name) && !declared.has(name))) return;
        helpers.push(helper);
        scan(helper.code);
        helper.names.forEach(name => declared.delete(name));
        changed = true;
      });
    }
    const services = ROBLOX_SERVICE_OPTIONS.filter(service => service !== 'Workspace' && names.has(service) && !declared.has(service));
    const lines = services.map(service => `local ${service} = game:GetService("${service}")`);
    LUAU_HELPERS.filter(helper => helpers.includes(helper)).forEach(helper => {
      if (lines.length) lines.push('');
      lines.push(...helper.code.trim().split('\n'));
    });
    if (lines.length) lines.push('');
    return lines.map(text => ({ text, id: null }));
  }

  return {
    expression,
    nodeCode: node => (emitList([node]).map(line => line.text).join('\n')),
    generate(tree) {
      variables = findVariables(tree);
      const main = emitList(tree).flatMap(({ text, id }) => text.split('\n').map(part => ({ text: part, id })));
      if (!main.length) return { code: EMPTY_CODE, owners: [null] };
      const lines = [...prelude(main.map(line => line.text).join('\n')), ...main];
      return { code: lines.map(line => line.text).join('\n'), owners: lines.map(line => line.id) };
    },
  };
}
