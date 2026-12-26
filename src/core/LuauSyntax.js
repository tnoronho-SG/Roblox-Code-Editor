// Verificador de sintaxe Luau. Não executa nada: só lê o código gerado e aponta
// o primeiro erro de sintaxe e os nomes usados sem terem sido criados.

const KEYWORDS = new Set([
  'and', 'break', 'do', 'else', 'elseif', 'end', 'false', 'for', 'function', 'if', 'in',
  'local', 'nil', 'not', 'or', 'repeat', 'return', 'then', 'true', 'until', 'while',
]);

const SYMBOLS = [
  '...', '..=', '//=', '..', '==', '~=', '<=', '>=', '+=', '-=', '*=', '/=', '%=', '^=', '::', '->', '//',
  '+', '-', '*', '/', '%', '^', '#', '<', '>', '=', '(', ')', '{', '}', '[', ']', ';', ':', ',', '.', '?', '|', '&',
];

const COMPOUND = new Set(['+=', '-=', '*=', '/=', '//=', '%=', '^=', '..=']);

const BINARY = {
  or: 1, and: 2, '<': 3, '>': 3, '<=': 3, '>=': 3, '~=': 3, '==': 3,
  '..': 4, '+': 5, '-': 5, '*': 6, '/': 6, '//': 6, '%': 6, '^': 8,
};

export const LUAU_GLOBALS = new Set([
  'game', 'workspace', 'Workspace', 'script', 'plugin', 'shared', '_G', 'Enum', 'Instance', 'Vector3', 'Vector2',
  'CFrame', 'Color3', 'BrickColor', 'UDim', 'UDim2', 'Ray', 'Region3', 'Rect', 'TweenInfo', 'NumberSequence',
  'NumberSequenceKeypoint', 'NumberRange', 'ColorSequence', 'ColorSequenceKeypoint', 'RaycastParams',
  'OverlapParams', 'DateTime', 'Random', 'PhysicalProperties', 'Font', 'Axes', 'Faces', 'PathWaypoint',
  'math', 'string', 'table', 'task', 'coroutine', 'os', 'debug', 'utf8', 'bit32', 'buffer', 'vector',
  'print', 'warn', 'error', 'assert', 'pcall', 'xpcall', 'type', 'typeof', 'tostring', 'tonumber', 'select',
  'unpack', 'pairs', 'ipairs', 'next', 'setmetatable', 'getmetatable', 'rawget', 'rawset', 'rawequal', 'rawlen',
  'require', 'tick', 'time', 'elapsedTime', 'wait', 'delay', 'spawn', 'newproxy', 'gcinfo', 'settings',
]);

export class LuauSyntaxError extends Error {
  constructor(message, line) {
    super(message);
    this.line = line;
  }
}

export function tokenizeLuau(source) {
  const text = String(source);
  const tokens = [];
  let index = 0;
  let line = 1;
  const push = (type, value, start) => tokens.push({ type, value, line: start });
  const longBracket = at => /^\[(=*)\[/.exec(text.slice(at, at + 20));
  const skipLong = (at, level) => {
    const end = text.indexOf(`]${level}]`, at);
    if (end < 0) throw new LuauSyntaxError('Texto longo sem fechamento', line);
    line += text.slice(index, end).split('\n').length - 1;
    index = end + level.length + 2;
  };

  while (index < text.length) {
    const char = text[index];
    if (char === '\n') { line += 1; index += 1; continue; }
    if (/\s/.test(char)) { index += 1; continue; }
    if (text.startsWith('--', index)) {
      const long = longBracket(index + 2);
      if (long) { skipLong(index + 2 + long[0].length, long[1]); continue; }
      const end = text.indexOf('\n', index);
      index = end < 0 ? text.length : end;
      continue;
    }
    if (char === '"' || char === "'") {
      let end = index + 1;
      while (end < text.length && text[end] !== char) {
        if (text[end] === '\n') throw new LuauSyntaxError('Texto sem aspas no final', line);
        end += text[end] === '\\' ? 2 : 1;
      }
      if (end >= text.length) throw new LuauSyntaxError('Texto sem aspas no final', line);
      push('string', text.slice(index, end + 1), line);
      index = end + 1;
      continue;
    }
    const long = char === '[' && longBracket(index);
    if (long) {
      const start = index;
      const startLine = line;
      skipLong(index + long[0].length, long[1]);
      push('string', text.slice(start, index), startLine);
      continue;
    }
    const number = /^(?:0[xX][\da-fA-F_]+|0[bB][01_]+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?\d+)?)/.exec(text.slice(index, index + 64));
    if (number && /[\d.]/.test(char) && number[0] !== '.') {
      index += number[0].length;
      if (/[A-Za-z_]/.test(text[index] || '')) throw new LuauSyntaxError(`Número inválido perto de "${number[0]}${text[index]}"`, line);
      push('number', number[0], line);
      continue;
    }
    const name = /^[A-Za-z_]\w*/.exec(text.slice(index, index + 200));
    if (name) {
      push(KEYWORDS.has(name[0]) ? 'keyword' : 'name', name[0], line);
      index += name[0].length;
      continue;
    }
    const symbol = SYMBOLS.find(item => text.startsWith(item, index));
    if (!symbol) throw new LuauSyntaxError(`Símbolo inesperado: ${char}`, line);
    push('symbol', symbol, line);
    index += symbol.length;
  }
  tokens.push({ type: 'eof', value: 'fim do código', line });
  return tokens;
}

class Parser {
  constructor(source) {
    this.tokens = tokenizeLuau(source);
    this.position = 0;
    this.scopes = [new Set()];
    this.assigned = new Set();
    this.reads = [];
  }

  get token() { return this.tokens[this.position]; }
  peek(offset = 1) { return this.tokens[Math.min(this.position + offset, this.tokens.length - 1)]; }
  is(value) { return this.token.value === value && this.token.type !== 'string' && this.token.type !== 'eof'; }
  accept(value) { if (!this.is(value)) return false; this.position += 1; return true; }
  fail(message) { throw new LuauSyntaxError(message, this.token.line); }
  expect(value) { if (!this.accept(value)) this.fail(`Esperava "${value}", mas encontrei "${this.token.value}"`); }
  name() {
    if (this.token.type !== 'name') this.fail(`Esperava um nome, mas encontrei "${this.token.value}"`);
    this.position += 1;
    return this.tokens[this.position - 1].value;
  }
  declare(name) { this.scopes.at(-1).add(name); }
  read(token) {
    if (!this.scopes.some(scope => scope.has(token.value))) this.reads.push({ name: token.value, line: token.line });
  }
  scoped(callback) { this.scopes.push(new Set()); callback(); this.scopes.pop(); }
  blockEnd() { return this.token.type === 'eof' || ['end', 'else', 'elseif', 'until'].some(word => this.is(word)); }

  block() {
    while (!this.blockEnd()) {
      const last = this.statement();
      this.accept(';');
      if (last && !this.blockEnd()) this.fail('Existe código depois de "return", "break" ou "continue"');
    }
  }

  statement() {
    if (this.accept('do')) { this.scoped(() => this.block()); this.expect('end'); return false; }
    if (this.accept('while')) { this.expression(); this.expect('do'); this.scoped(() => this.block()); this.expect('end'); return false; }
    if (this.accept('repeat')) { this.scoped(() => { this.block(); this.expect('until'); this.expression(); }); return false; }
    if (this.accept('if')) {
      this.expression(); this.expect('then'); this.scoped(() => this.block());
      while (this.accept('elseif')) { this.expression(); this.expect('then'); this.scoped(() => this.block()); }
      if (this.accept('else')) this.scoped(() => this.block());
      this.expect('end');
      return false;
    }
    if (this.accept('for')) {
      const names = [this.name()];
      if (this.accept('=')) {
        this.expression(); this.expect(','); this.expression();
        if (this.accept(',')) this.expression();
      } else {
        while (this.accept(',')) names.push(this.name());
        this.expect('in'); this.expressionList();
      }
      this.expect('do');
      this.scoped(() => { names.forEach(name => this.declare(name)); this.block(); });
      this.expect('end');
      return false;
    }
    if (this.accept('function')) {
      const token = this.token;
      this.name();
      let method = false;
      let plain = true;
      while (this.is('.') || this.is(':')) { method = this.is(':'); plain = false; this.position += 1; this.name(); if (method) break; }
      if (plain) this.assigned.add(token.value); else this.read(token);
      this.functionBody(method);
      return false;
    }
    if (this.accept('local')) {
      if (this.accept('function')) { this.declare(this.name()); this.functionBody(); return false; }
      const names = [];
      do { names.push(this.name()); if (this.accept(':')) this.type(); } while (this.accept(','));
      if (this.accept('=')) this.expressionList();
      names.forEach(name => this.declare(name));
      return false;
    }
    if (this.accept('return')) { if (!this.blockEnd() && !this.is(';')) this.expressionList(); return true; }
    if (this.accept('break')) return true;
    if (this.token.type === 'name' && this.token.value === 'continue' && !['=', '(', '.', ':', '['].includes(this.peek().value)) { this.position += 1; return true; }
    const isType = this.token.value === 'type' && this.peek().type === 'name';
    const isExport = this.token.value === 'export' && this.peek().value === 'type';
    if (this.token.type === 'name' && (isType || isExport)) {
      this.position += isExport ? 2 : 1;
      this.name(); this.expect('='); this.type();
      return false;
    }

    const start = this.token;
    const kind = this.suffixed(true);
    if (COMPOUND.has(this.token.value) && this.token.type === 'symbol') {
      if (kind !== 'name' && kind !== 'index') this.fail('Só é possível mudar o valor de uma variável ou propriedade');
      if (kind === 'name') this.read(start);
      this.position += 1;
      this.expression();
      return false;
    }
    if (this.is('=') || this.is(',')) {
      const targets = [[kind, start]];
      while (this.accept(',')) { const next = this.token; targets.push([this.suffixed(true), next]); }
      if (targets.some(([type]) => type !== 'name' && type !== 'index')) this.fail('Só é possível dar valor a uma variável ou propriedade');
      this.expect('=');
      this.expressionList();
      targets.forEach(([type, token]) => { if (type === 'name') this.assigned.add(token.value); });
      return false;
    }
    if (kind !== 'call') { this.position -= 1; this.fail(`"${start.value}" sozinho não faz nada. Encaixe em outro bloco`); }
    return false;
  }

  functionBody(method = false) {
    this.expect('(');
    const names = method ? ['self'] : [];
    while (!this.is(')')) {
      if (this.accept('...')) { if (this.accept(':')) this.type(); break; }
      names.push(this.name());
      if (this.accept(':')) this.type();
      if (!this.accept(',')) break;
    }
    this.expect(')');
    if (this.accept(':')) this.type();
    this.scoped(() => { names.forEach(name => this.declare(name)); this.block(); });
    this.expect('end');
  }

  type() {
    const single = () => {
      if (this.accept('{')) {
        while (!this.is('}')) {
          if (this.accept('[')) { this.type(); this.expect(']'); this.expect(':'); this.type(); } else if (this.token.type === 'name' && this.peek().value === ':') { this.position += 2; this.type(); } else this.type();
          if (!this.accept(',') && !this.accept(';')) break;
        }
        this.expect('}');
      } else if (this.accept('(')) {
        while (!this.is(')')) { if (!this.accept('...')) this.type(); if (!this.accept(',')) break; }
        this.expect(')');
        if (this.accept('->')) this.type();
      } else if (this.token.type === 'string' || this.is('nil') || this.is('true') || this.is('false')) this.position += 1;
      else {
        this.name();
        while (this.accept('.')) this.name();
        if (this.accept('<')) { do this.type(); while (this.accept(',')); this.expect('>'); }
      }
      this.accept('?');
    };
    single();
    while (this.accept('|') || this.accept('&')) single();
  }

  expressionList() { do this.expression(); while (this.accept(',')); }

  expression(limit = 0) {
    let kind;
    if (this.is('not') || this.is('-') || this.is('#')) {
      const negativeNumber = this.is('-') && this.peek().type === 'number';
      this.position += 1;
      this.expression(7);
      kind = negativeNumber ? 'number' : 'unary';
    } else kind = this.simple();
    while (this.accept('::')) { this.type(); kind = 'cast'; }
    while (this.token.type !== 'string' && BINARY[this.token.value] > limit) {
      const operator = this.token.value;
      this.position += 1;
      this.expression(operator === '^' || operator === '..' ? BINARY[operator] - 1 : BINARY[operator]);
      kind = 'binary';
    }
    return kind;
  }

  simple() {
    if (this.token.type === 'number' || this.token.type === 'string') { const { type } = this.token; this.position += 1; return type; }
    if (this.accept('nil') || this.accept('true') || this.accept('false') || this.accept('...')) return 'constant';
    if (this.is('{')) { this.table(); return 'table'; }
    if (this.accept('function')) { this.functionBody(); return 'function'; }
    if (this.accept('if')) {
      this.expression(); this.expect('then'); this.expression();
      while (this.accept('elseif')) { this.expression(); this.expect('then'); this.expression(); }
      this.expect('else'); this.expression();
      return 'ifelse';
    }
    return this.suffixed();
  }

  suffixed(target = false) {
    let kind;
    const start = this.token;
    if (this.accept('(')) { this.expression(); this.expect(')'); kind = 'paren'; } else { this.name(); kind = 'name'; }
    const first = kind;
    for (;;) {
      if (this.accept('.')) { this.name(); kind = 'index'; } else if (this.accept('[')) { this.expression(); this.expect(']'); kind = 'index'; } else if (this.accept(':')) { this.name(); this.arguments(); kind = 'call'; } else if (this.is('(') || this.is('{') || this.token.type === 'string') { this.arguments(); kind = 'call'; } else break;
    }
    if (first === 'name' && !(target && kind === 'name')) this.read(start);
    return kind;
  }

  arguments() {
    if (this.token.type === 'string') { this.position += 1; return; }
    if (this.is('{')) { this.table(); return; }
    this.expect('(');
    if (!this.is(')')) this.expressionList();
    this.expect(')');
  }

  table() {
    this.expect('{');
    while (!this.is('}')) {
      if (this.accept('[')) { this.expression(); this.expect(']'); this.expect('='); this.expression(); } else if (this.token.type === 'name' && this.peek().value === '=') { this.position += 2; this.expression(); } else this.expression();
      if (!this.accept(',') && !this.accept(';')) break;
    }
    this.expect('}');
  }
}

export function checkLuau(source) {
  let parser;
  try {
    parser = new Parser(source);
    parser.block();
    if (parser.token.type !== 'eof') parser.fail(`"${parser.token.value}" está sobrando`);
  } catch (error) {
    if (!(error instanceof LuauSyntaxError)) throw error;
    return { error: { message: error.message, line: error.line }, unknown: [] };
  }
  const unknown = parser.reads.filter(({ name }) => !LUAU_GLOBALS.has(name) && !parser.assigned.has(name));
  return { error: null, unknown };
}

// Devolve o tipo da expressão ("binary", "call", "string"...) ou null se não for uma expressão válida.
export function luauExpressionKind(source) {
  try {
    const parser = new Parser(source);
    const kind = parser.expression();
    return parser.token.type === 'eof' ? kind : null;
  } catch (error) {
    if (error instanceof LuauSyntaxError) return null;
    throw error;
  }
}
