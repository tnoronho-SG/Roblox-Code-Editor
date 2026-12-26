import { luauExpressionKind } from './LuauSyntax.js';

const isQuoted = raw => /^("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')$/.test(raw);
const RAW_TYPES = new Set(['name', 'member', 'code', 'choice', 'enumCategory', 'enumState', 'service', 'instanceClass', 'boolean']);

// Campo que guarda um texto literal (o valor padrão vem entre aspas).
export function isTextField(definition, key) {
  return definition?.propsMeta?.[key]?.[1] === 'text' && isQuoted(String(definition.props?.[key] ?? ''));
}

function formatField(definition, key, value) {
  const type = definition.propsMeta[key][1];
  const raw = String(value).trim();
  if (type === 'keycode') return `Enum.KeyCode.${raw.replace(/^Enum\.KeyCode\./, '').replace(/["']/g, '') || 'E'}`;
  if (RAW_TYPES.has(type)) return raw;
  if (isTextField(definition, key)) return isQuoted(raw) ? raw : quoteLuauString(raw);
  if (!raw) return 'nil';
  if (type === 'number') return raw;
  // Palavras soltas são nomes de variáveis; frases que não são código viram texto.
  return raw === '...' || luauExpressionKind(raw) ? raw : quoteLuauString(raw);
}

export function unquoteLuauString(value) {
  const raw = String(value ?? '');
  return isQuoted(raw.trim()) ? raw.trim().slice(1, -1).replace(/\\n/g, '\n').replace(/\\(.)/g, '$1') : raw;
}

export function quoteLuauString(value) {
  const raw = String(value ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, '\\n');
  return `"${raw}"`;
}

export function formatLuauValue(type, key, value, definitions, normalizeOperator, expressionCode) {
  if (key === 'operator') return normalizeOperator(value);
  if (value === undefined || value === null) {
    value = definitions[type]?.props?.[key] ?? 'nil';
  }
  if (value && typeof value === 'object') return expressionCode(value);
  if (type !== 'text_value' && definitions[type]?.propsMeta?.[key]) return formatField(definitions[type], key, value);
  if (type === 'advanced_enum' && (key === 'enumType' || key === 'value')) return String(value);
  if (key === 'object' && definitions[type]?.output === 'OBJECT') {
    return String(value).trim() || 'nil';
  }
  if (key === 'value' && definitions[type]?.output === 'TEXT') return quoteLuauString(value);
  if (value === 'any') return 'nil';

  if (typeof value === 'string') {
    const raw = value.trim();
    if (['name', 'variable', 'newName', 'function', 'functionName'].includes(key)) return raw || 'value';
    if (!raw) return '""';
    if ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))) return raw;
    if (/^true$|^false$|^nil$/.test(raw) || /^-?\d+(?:\.\d+)?$/.test(raw) || /^[-+*/%<>=!~()\[\].]+$/.test(raw)) return raw;
    if (/[+\-*/%<>=!~()\[\].]/.test(raw) || raw.includes(' ') || raw.includes('\t')) return raw;
    return quoteLuauString(raw);
  }

  if (key === 'text' || (key === 'value' && type === 'print') || (key === 'value' && definitions[type]?.props?.valueType === 'Texto')) {
    return quoteLuauString(value);
  }
  if (key === 'value' && definitions[type]?.props?.valueType === 'Boolean') {
    return String(value).toLowerCase() === 'true' ? 'true' : 'false';
  }
  return value;
}

// Decide se um valor precisa de parênteses no lugar em que vai entrar no modelo do bloco.
function wrapForContext(code, before, after) {
  if (/^\s*[.:[]/.test(after) && !/^\s*\.\./.test(after)) {
    const kind = luauExpressionKind(code);
    return kind && !['name', 'index', 'call', 'paren'].includes(kind) ? `(${code})` : code;
  }
  const opens = /(?:^|[(,=[{\n]|\b(?:return|until|if|while|in|then|else|do))\s*$/.test(before);
  const closes = /^\s*(?:$|[),\]}\n]|(?:then|do|else)\b)/.test(after);
  if (opens && closes) return code;
  return ['binary', 'unary', 'cast', 'ifelse', 'function'].includes(luauExpressionKind(code)) ? `(${code})` : code;
}

const CONDITION = '{left} {operator} {right}';
const isBlank = value => value === undefined || value === null || (typeof value !== 'object' && !String(value).trim());

export function fillLuauTemplate(template, node, definitions, normalizeOperator, expressionCode) {
  const definition = definitions[node.type];
  const valueOf = key => node.properties?.[key] ?? definition.props?.[key];
  // "se [condição]" sem o segundo lado vira só a condição.
  const source = template.includes(CONDITION) && definition.children !== undefined && isBlank(valueOf('right'))
    ? template.replace(CONDITION, '{left}')
    : template;
  return source.replace(/\{(\w+)\}/g, (placeholder, key, offset) => {
    const known = definition.propsMeta ? key in definition.propsMeta : key in (node.properties || {});
    if (!known) return placeholder;
    const code = String(formatLuauValue(node.type, key, valueOf(key), definitions, normalizeOperator, expressionCode));
    const type = definition.propsMeta?.[key]?.[1];
    if (!definition.propsMeta || key === 'operator' || RAW_TYPES.has(type)) return code;
    return wrapForContext(code, source.slice(0, offset), source.slice(offset + placeholder.length));
  });
}

export function serializeLuauExpression(node, definitions, normalizeOperator, expressionCode) {
  const nested = expressionCode || (child => serializeLuauExpression(child, definitions, normalizeOperator));
  return fillLuauTemplate(definitions[node.type].template, node, definitions, normalizeOperator, nested);
}
