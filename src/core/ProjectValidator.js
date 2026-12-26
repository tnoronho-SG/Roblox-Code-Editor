import { checkLuau } from './LuauSyntax.js';

const CLIENT_ONLY = /LocalPlayer|RenderStepped|:FireServer|:InvokeServer|OnClientEvent|OnClientInvoke|UserInputService|ContextActionService|PlayLocalSound|CurrentCamera|BindToRenderStep|\{inputAction\}/;
const SERVER_ONLY = /DataStore|DataLoaded|DataSaved|PlayerData|:FireClient|:FireAllClients|OnServerEvent|OnServerInvoke|:InvokeClient|ServerStorage|ServerScriptService|ProcessReceipt|BindToClose|NetworkOwner|LoadCharacter|:Kick|banPlayer|unbanUser|Administrator|Moderator|setRole|setPermission|executeCommand|TeleportAsync|MemoryStoreService|MessagingService|BadgeService/;
const CONDITION_BLOCKS = new Set(['if_block', 'if_else_block', 'else_if_block', 'while_block', 'repeat_until_block', 'wait_until_block']);
const IDENTIFIER = /^[A-Za-z_]\w*$/;
const RESERVED = /^(and|break|do|else|elseif|end|false|for|function|if|in|local|nil|not|or|repeat|return|then|true|until|while)$/;

// "client" = LocalScript, "server" = Script, null = funciona nos dois.
export function blockSide(definition) {
  const template = definition?.template || '';
  if (CLIENT_ONLY.test(template)) return 'client';
  if (SERVER_ONLY.test(template)) return 'server';
  return null;
}

export function walkProject(tree, visit) {
  (tree || []).forEach(node => {
    visit(node);
    const bodies = Object.entries(node.bodies || {}).filter(([id]) => id !== 'body').flatMap(([, body]) => body);
    walkProject(node.children, visit);
    walkProject(bodies, visit);
    walkProject(Object.values(node.properties || {}).filter(value => value && typeof value === 'object'), visit);
    if (node.next) walkProject([node.next], visit);
  });
}

export function validateProject(tree, definitions, generated, language = 'pt') {
  const say = (pt, en) => (language === 'pt' ? pt : en);
  const errors = [];
  const warnings = [];
  const sides = { client: null, server: null };

  walkProject(tree, node => {
    const definition = definitions[node.type];
    const side = blockSide(definition);
    if (side && !sides[side]) sides[side] = node.id;
    Object.entries(definition.propsMeta || {}).forEach(([key, meta]) => {
      const value = node.properties?.[key] ?? definition.props?.[key];
      if (meta[1] !== 'name' || typeof value === 'object') return;
      const name = String(value).trim();
      if (!IDENTIFIER.test(name) || RESERVED.test(name)) {
        errors.push({ id: node.id, msg: say(`"${name}" não pode ser nome. Use letras sem acento, números e _, sem espaços`, `"${name}" is not a valid name. Use letters, numbers and _ only`) });
      }
    });
    if (CONDITION_BLOCKS.has(node.type)) {
      const left = node.properties?.left;
      if (typeof left !== 'object' && !String(left ?? '').trim()) errors.push({ id: node.id, msg: say('Falta dizer a condição: o que comparar?', 'The condition is empty') });
    }
  });

  if (tree.length) {
    const { error, unknown } = checkLuau(generated.code);
    const ownerOf = line => generated.owners[line - 1] ?? null;
    if (error) {
      const id = ownerOf(error.line);
      if (!errors.some(item => item.id === id)) {
        const lonelyElse = /^"(else|elseif)"/.test(error.message);
        errors.push({
          id,
          line: error.line,
          msg: lonelyElse
            ? say('"Senão" precisa vir logo depois de um "se"', '"Else" must come right after an "if"')
            : say(`Linha ${error.line}: ${error.message}`, `Line ${error.line}: syntax error`),
        });
      }
    }
    const seen = new Set();
    unknown.forEach(({ name, line }) => {
      if (seen.has(name)) return;
      seen.add(name);
      warnings.push({ id: ownerOf(line), line, msg: say(`"${name}" ainda não foi criado. Crie com o bloco "variável local = valor" ou troque o nome`, `"${name}" was never created`) });
    });
    if (sides.client && sides.server) {
      warnings.push({ id: sides.client, msg: say('Há blocos de LocalScript e de Script (servidor) juntos. Separe em dois scripts', 'LocalScript and server blocks are mixed. Split them into two scripts') });
    }
  }
  const side = sides.client && sides.server ? 'mixed' : sides.client ? 'client' : sides.server ? 'server' : null;
  return { errors, warnings, side };
}
