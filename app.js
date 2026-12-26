import React from 'react';
import { createRoot } from 'react-dom/client';
import { blockDefinitions as definitions } from './src/catalog/blockDefinitions.js';
import { categories } from './src/catalog/blockCategories.js';
import { englishNames } from './src/catalog/blockEnglish.js';
import { blockCategory, blockTitle, groupOf, libraryKeys, optionLabel } from './src/catalog/blockGroups.js';
import { linkedFields, suggestionsFor } from './src/catalog/fieldSuggestions.js';
import { englishLabels, portugueseCategories, portugueseLabels } from './src/catalog/blockLabels.js';
import { describeBlock } from './src/catalog/blockDescriptions.js';
import { portugueseFieldLabels } from './src/catalog/fieldLabels.js';
import { normalizeVisualCatalog } from './src/core/VisualBlockDefinition.js';
import { VisualConnectionSystem } from './src/core/VisualConnectionSystem.js';
import { VisualBlockTree } from './src/core/VisualBlockTree.js';
import { appendVisualProjectMetadata, normalizeVisualProjectTree, readVisualProjectMetadata } from './src/core/VisualProjectFile.js';
import { createLuauGenerator, normalizeOperator } from './src/core/LuauGenerator.js';
import { isTextField, quoteLuauString, unquoteLuauString } from './src/core/LuauExpressionSerializer.js';
import { blockSide, validateProject } from './src/core/ProjectValidator.js';
import { ROBLOX_SERVICE_OPTIONS } from './src/core/RobloxServiceOptions.js';
import { ROBLOX_INSTANCE_CLASS_OPTIONS } from './src/core/RobloxInstanceClassOptions.js';
import { getDefaultEnumState, ROBLOX_ENUM_OPTIONS } from './src/core/RobloxEnumOptions.js';
import { GeneratedCodeDisplay, VisualBlockComponent } from './src/ui/VisualBlockComponents.js';
import { escapeHtml, highlightLines, highlightLuau } from './src/ui/highlightLuau.js';
import { createLessons, loadAccount, personalKey } from './src/ui/account.js';
import { startEvaluations } from './src/ui/evaluations.js';
import { startGuideLayer } from './src/ui/guideLayer.js';
import { startProjects } from './src/ui/projects.js';
import { startStudioSend } from './src/ui/studioSend.js';
import { startTutorChat } from './src/ui/tutorChat.js';
import { startTypingRush } from './src/ui/typingRush.js';

const account = await loadAccount();
if (!account) throw new Error('Editor fechado: ninguém entrou.');
const lessons = createLessons(account, () => state.language);

const h = React.createElement;
const $ = id => document.getElementById(id);
const PROJECT_KEY = personalKey(account, 'roblox-lua-builder:project');
const PREFERENCES_KEY = 'roblox-lua-builder:preferences';
const HISTORY_LIMIT = 50;

const visualDefinitions = normalizeVisualCatalog(definitions);
const generator = createLuauGenerator(definitions);

const state = {
  tree: [], selected: null, preview: null, category: 'events', zoom: 100, grid: true, history: [], future: [],
  language: 'pt', inlineCode: false, theme: 'light', codeSize: 15, collapsedBlocks: new Set(),
  generated: { code: '', owners: [] }, validation: { errors: [], warnings: [], side: null },
};
let drag = null;
let editingField = null;
let projects = null;

const say = (pt, en) => (state.language === 'pt' ? pt : en);
const labelFor = key => (state.language === 'pt' ? portugueseLabels[key] : englishNames[key] || englishLabels[key]) || definitions[key]?.label || key;
const categoryLabel = key => (state.language === 'pt' && portugueseCategories[key]) || categories[key].label;
const titleFor = key => blockTitle(key, state.language);
const categoryOf = key => categories[blockCategory(key)];
const fieldLabel = name => (state.language === 'pt' ? portugueseFieldLabels[name] : name === 'Categoria' && 'Category') || name;
const isValueBlock = key => ['VALUE', 'EXPRESSION'].includes(visualDefinitions[key].kind);
const canStandAlone = key => VisualConnectionSystem.canConnectSequence(visualDefinitions[key], visualDefinitions.wait);
const findNode = id => VisualBlockTree.find(state.tree, id);

// Refaz as ligações internas (corpo e campos) que se perdem ao copiar em JSON.
const cloneTree = tree => normalizeVisualProjectTree(JSON.parse(JSON.stringify(tree)), definitions);

function flattenChains(list) {
  const nodes = [];
  (list || []).forEach(node => { for (let current = node; current;) { const { next } = current; current.next = null; nodes.push(current); current = next; } });
  nodes.forEach(node => {
    Object.keys(node.bodies || {}).forEach(id => { node.bodies[id] = flattenChains(node.bodies[id]); });
    node.children = definitions[node.type].children ? (node.bodies.body ||= []) : undefined;
    (visualDefinitions[node.type].bodies || []).forEach(body => { node.bodies[body.id] ||= []; });
  });
  return nodes;
}

const readTree = tree => flattenChains(cloneTree(tree));

// Identifica o projeto no Studio: enviar de novo atualiza o mesmo script. Outro projeto, outro número.
const newStudioKey = () => [...crypto.getRandomValues(new Uint8Array(12))].map(byte => byte.toString(16).padStart(2, '0')).join('');
state.studioKey = newStudioKey();

/* ---------- Histórico e salvamento ---------- */

function snapshot() {
  state.history.push(JSON.stringify(state.tree));
  if (state.history.length > HISTORY_LIMIT) state.history.shift();
  state.future = [];
  editingField = null;
}

function travel(from, to) {
  if (!from.length) return;
  to.push(JSON.stringify(state.tree));
  state.tree = readTree(JSON.parse(from.pop()));
  state.selected = null;
  editingField = null;
  render();
}

function saveLocally() {
  let saved = true;
  try {
    localStorage.setItem(PROJECT_KEY, JSON.stringify({ version: 1, title: $('projectTitle').textContent, studioKey: state.studioKey, tree: state.tree }));
  } catch { saved = false; }
  $('saveStatus').textContent = saved ? projects?.isSaved() ? say('Salvo na sua conta', 'Saved to your account') : say('Salvo só neste navegador', 'Saved only in this browser') : say('Não foi possível salvar', 'Could not save');
  $('saveStatus').parentElement.classList.toggle('is-error', !saved);
}

function savePreferences() {
  const { language, theme, inlineCode, codeSize, grid } = state;
  try { localStorage.setItem(PREFERENCES_KEY, JSON.stringify({ language, theme, inlineCode, codeSize, grid })); } catch { /* sem armazenamento */ }
}

function restoreSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFERENCES_KEY)) || {};
    ['language', 'theme', 'inlineCode', 'codeSize', 'grid'].forEach(key => { if (typeof saved[key] === typeof state[key]) state[key] = saved[key]; });
  } catch { /* preferências inválidas: usa o padrão */ }
  try {
    const project = JSON.parse(localStorage.getItem(PROJECT_KEY));
    if (!project) return;
    state.tree = readTree(project.tree);
    if (project.title) $('projectTitle').textContent = project.title;
    if (project.studioKey) state.studioKey = project.studioKey;
  } catch (error) {
    // Guarda uma cópia antes que o próximo salvamento escreva por cima.
    try { localStorage.setItem(`${PROJECT_KEY}:backup`, localStorage.getItem(PROJECT_KEY)); } catch { /* sem armazenamento */ }
    console.warn('O projeto salvo não pôde ser aberto', error);
  }
}

/* ---------- Campos dos blocos ---------- */

function inputOptions(definition,meta,node){
  if(meta[1]==='service')return ROBLOX_SERVICE_OPTIONS.map(service=>({label:service,value:JSON.stringify(service)}));
  if(meta[1]==='instanceClass')return ROBLOX_INSTANCE_CLASS_OPTIONS.map(className=>({label:className,value:JSON.stringify(className)}));
  if(meta[1]==='enumCategory')return Object.keys(ROBLOX_ENUM_OPTIONS).map(category=>({label:category,value:category}));
  if(meta[1]==='enumState')return (ROBLOX_ENUM_OPTIONS[node?.properties?.enumType]||[]).map(value=>({label:value,value}));
  if(meta[1]==='keycode')return ROBLOX_ENUM_OPTIONS.KeyCode.filter(key=>key!=='None').map(value=>({label:value,value}));
  if(meta[1]==='boolean')return [{label:say('verdadeiro','true'),value:'true'},{label:say('falso','false'),value:'false'}];
  return (definition.operatorOptions||['==','~=','>','<','>=','<=']).map(value=>({label:value,value}));
}

const SELECT_TYPES = new Set(['operator', 'boolean', 'service', 'instanceClass', 'enumCategory', 'enumState', 'keycode', 'choice']);

function updateBlockInput(nodeId, propertyId, value) {
  const found = findNode(nodeId);
  if (!found) return;
  const field = `${nodeId}:${propertyId}`;
  if (editingField !== field) { snapshot(); editingField = field; }
  const definition = definitions[found.node.type];
  const stored = isTextField(definition, propertyId) ? quoteLuauString(value) : value;
  VisualBlockTree.setProperty(state.tree, nodeId, propertyId, stored);
  if(propertyId==='enumType'){VisualBlockTree.setProperty(state.tree,nodeId,'value',getDefaultEnumState(value))}
  render();
}

// Escolher na lista também ajusta os campos que dependem dele, como os valores que o evento entrega.
function chooseSuggestion(node, key, value) {
  const linked = linkedFields(definitions[node.type], key, value);
  editingField = null;
  updateBlockInput(node.id, key, value);
  Object.entries(linked).forEach(([other, text]) => {
    if (typeof node.properties[other] !== 'object') VisualBlockTree.setProperty(state.tree, node.id, other, text);
  });
  editingField = null;
  render();
}

function renderSuggestions(node, key) {
  const groups = suggestionsFor(node.type, key, definitions[node.type], node.properties);
  if (!groups) return null;
  const title = say('Escolher na lista', 'Choose from the list');
  const options = group => group.values.map(value => h('option', { key: value, value }, value.replace(/^Enum\.\w+\./, '').replace(/\.Value$/, '')));
  return h('select', { className: 'suggestions', value: '', title, 'aria-label': `${title}: ${fieldLabel(definitions[node.type].propsMeta[key][0])}`, onChange: event => chooseSuggestion(node, key, event.target.value) },
    h('option', { value: '', hidden: true }, ''),
    groups.map(group => (group.label ? h('optgroup', { key: group.label, label: group.label }, options(group)) : options(group))));
}

/* ---------- Blocos com lista de opções ---------- */

// Leva para a nova opção só o que a pessoa já tinha preenchido.
function propertiesForOption(node, key) {
  const from = definitions[node.type];
  const to = definitions[key];
  const result = { ...to.props };
  const fits = (oldKey, newKey) => from.propsMeta[oldKey][1] === to.propsMeta[newKey][1] && isTextField(from, oldKey) === isTextField(to, newKey)
    && (from.propsMeta[oldKey][1] !== 'operator' || String(from.operatorOptions) === String(to.operatorOptions));
  const newKeys = Object.keys(to.propsMeta || {});
  Object.keys(from.propsMeta || {}).forEach((oldKey, index) => {
    const value = node.properties[oldKey];
    if (value === undefined || value === from.props?.[oldKey]) return;
    const newKey = newKeys.includes(oldKey) ? oldKey : newKeys[index];
    if (newKey && !(newKey !== oldKey && newKey in (from.propsMeta || {})) && fits(oldKey, newKey)) result[newKey] = value;
  });
  return result;
}

function changeOption(id, key) {
  const found = findNode(id);
  if (!found || found.node.type === key) return;
  if (found.propertyId) {
    const input = visualDefinitions[found.parent.type].inputs.find(item => item.id === found.propertyId);
    if (input && !VisualConnectionSystem.canConnectValue(visualDefinitions[key], input)) {
      showToast(say('Essa opção não combina com este espaço', 'That option does not fit this slot'));
      return;
    }
  }
  snapshot();
  VisualBlockTree.changeType(found.node, visualDefinitions[key], propertiesForOption(found.node, key));
  state.selected = id;
  state.preview = null;
  render();
}

function groupContent(node, group) {
  const name = group.label[state.language];
  return {
    content: [h('span', { key: 'name', className: 'label-text' }, name),
      h('select', { key: 'option', className: 'option-select', value: node.type, title: say('Escolha a opção', 'Choose the option'), 'aria-label': name, onChange: event => changeOption(node.id, event.target.value) },
        group.options.map(({ key }) => h('option', { key, value: key }, optionLabel(key, state.language))))],
    free: Object.keys(definitions[node.type].propsMeta || {}),
  };
}

function renderLiteral(node, key, inSocket) {
  const definition = definitions[node.type];
  const meta = definition.propsMeta[key];
  const value = node.properties[key] ?? definition.props?.[key] ?? '';
  const common = { 'data-prop': key, 'aria-label': fieldLabel(meta[0]), title: fieldLabel(meta[0]) };
  if (SELECT_TYPES.has(meta[1])) {
    const options = inputOptions(definition, meta, node);
    let current = meta[1] === 'operator' ? normalizeOperator(value) : String(value);
    if (meta[1] === 'keycode') current = current.replace(/^Enum\.KeyCode\./, '').replace(/["']/g, '');
    if (!options.some(option => option.value === current)) options.unshift({ label: current || '—', value: current });
    return h('select', { ...common, key, value: current, onChange: event => updateBlockInput(node.id, key, event.target.value) },
      options.map(option => h('option', { key: option.value, value: option.value }, option.label)));
  }
  const isText = isTextField(definition, key);
  const shown = isText ? unquoteLuauString(value) : String(value);
  const placeholder = fieldLabel(meta[0]);
  const size = Math.min(34, Math.max(3, (shown || placeholder).length + 1));
  const input = h('input', {
    ...common, type: 'text', value: shown, placeholder, spellCheck: false, autoComplete: 'off', style: { width: `${size}ch` },
    onChange: event => updateBlockInput(node.id, key, event.target.value),
  });
  return h('span', { key, className: `literal${isText ? ' is-text' : ''}${inSocket ? ' accepts-block' : ''}` }, input, renderSuggestions(node, key));
}

function renderBlockInput(node, key, showLabel = false) {
  const definition = definitions[node.type];
  const meta = definition.propsMeta[key];
  const value = node.properties[key];
  const nested = value && typeof value === 'object';
  let field;
  if (meta[2] === 'socket') {
    field = h('div', { key, className: `socket${nested ? ' socket-filled' : ''}`, 'data-socket': node.id, 'data-socket-prop': key },
      nested ? renderVisualNode(value, true) : renderLiteral(node, key, true));
  } else field = renderLiteral(node, key, false);
  if (!showLabel) return field;
  return h('span', { key, className: 'field' }, h('span', { className: 'field-name' }, fieldLabel(meta[0])), field);
}

// Troca "[objeto]:[método]()" pelos próprios campos, na posição em que aparecem no código.
function labelWithInputs(node) {
  const group = groupOf(node.type);
  if (group) return groupContent(node, group);
  const definition = definitions[node.type];
  const keys = Object.keys(definition.propsMeta || {});
  const parts = labelFor(node.type).split(/\[([^\]]+)\]/);
  const free = [...keys];
  const slots = parts.filter((_, index) => index % 2).length;
  const content = parts.map((part, index) => {
    if (index % 2 === 0) return part && h('span', { key: `t${index}`, className: 'label-text' }, part);
    const same = free.findIndex(key => slots < keys.length && [key, definition.propsMeta[key][0], fieldLabel(definition.propsMeta[key][0])]
      .some(name => name.toLowerCase() === part.toLowerCase()));
    const [key] = free.splice(Math.max(0, same), 1);
    return key ? renderBlockInput(node, key) : part;
  });
  return { content, free };
}

/* ---------- Canvas ---------- */

function renderVisualNode(node, expression = false) {
  return h(VisualBlockComponent, {
    key: node.id, hasInputs: Object.keys(definitions[node.type].propsMeta || {}).length > 0, node, expression, renderBlock: renderBlockContent,
  });
}

function renderBody(node, body, isCollapsed) {
  const children = node.bodies?.[body.id] || [];
  return h(React.Fragment, { key: body.id },
    body.id === 'else' ? h('div', { className: 'body-divider' }, say('senão', 'else')) : null,
    h('div', {
      className: 'nested', 'data-parent': node.id, 'data-body': body.id, 'data-empty': say('solte blocos aqui dentro', 'drop blocks in here'),
      style: isCollapsed ? { display: 'none' } : undefined,
    }, children.map(child => renderVisualNode(child))));
}

function renderBlockContent({ node, expression }) {
  const definition = definitions[node.type];
  const visual = visualDefinitions[node.type];
  const { content, free } = labelWithInputs(node);
  const isCommentBlock = node.type === 'comment_block';
  const isCollapsed = state.collapsedBlocks.has(node.id);
  const problems = [...state.validation.errors, ...state.validation.warnings].filter(item => item.id === node.id);
  const hasError = state.validation.errors.some(item => item.id === node.id);
  const collapseTitle = isCollapsed ? say('Mostrar blocos de dentro', 'Expand inner blocks') : say('Esconder blocos de dentro', 'Collapse inner blocks');

  const header = h('div', { className: 'block', draggable: true, tabIndex: 0 },
    definition.children ? h('button', {
      type: 'button', className: 'collapse-toggle', title: collapseTitle, 'aria-label': collapseTitle, 'aria-expanded': !isCollapsed,
      onClick: () => { if (isCollapsed) state.collapsedBlocks.delete(node.id); else state.collapsedBlocks.add(node.id); render(); },
    }, isCollapsed ? '▸' : '▾') : null,
    h('span', { className: 'block-icon', 'aria-hidden': true }, definition.icon),
    h('div', { className: 'block-label' }, content),
    ...free.map(key => renderBlockInput(node, key, free.length > 1 && !['Left', 'Right', 'Operator'].includes(definition.propsMeta[key][0]))),
    problems.length ? h('span', { className: `block-alert${hasError ? ' is-error' : ''}`, title: problems.map(item => item.msg).join('\n') }, '!') : null,
    h('button', { type: 'button', className: 'delete-mini', title: say('Excluir bloco', 'Delete block'), 'aria-label': say('Excluir bloco', 'Delete block'), onClick: () => deleteNode(node.id) }, '×'));

  return h('div', {
    className: ['block-wrap', `block-kind-${visual.kind.toLowerCase()}`, expression && 'expression-wrap', definition.children && 'has-body',
      isCommentBlock && 'comment-container', state.selected === node.id && 'selected', hasError && 'has-error'].filter(Boolean).join(' '),
    'data-id': node.id, style: { '--block-color': categoryOf(node.type).color },
  },
  header,
  !expression && state.inlineCode ? h('code', { className: 'inline-code', dangerouslySetInnerHTML: { __html: highlightLuau(inlineCodeOf(node)) } }) : null,
  definition.children ? visual.bodies.map(body => renderBody(node, body, isCollapsed)) : null,
  definition.children ? h('div', { className: 'block-foot' }) : null);
}

function inlineCodeOf(node) {
  const bare = definitions[node.type].children ? { ...node, children: [], bodies: {} } : node;
  return generator.nodeCode(bare).split('\n')[0];
}

/* ---------- Desenhar a tela ---------- */

const treeRoot = createRoot($('treeRoot'));
const codeRoot = createRoot($('codeOutput'));
const modalCodeRoot = createRoot($('codeModalOutput'));

function render() {
  state.generated = generator.generate(state.tree);
  state.validation = validateProject(state.tree, definitions, state.generated, state.language);
  treeRoot.render(h(React.Fragment, null, state.tree.map(node => renderVisualNode(node))));

  const count = VisualBlockTree.count(state.tree);
  $('dropHint').hidden = count > 0;
  $('blockCount').textContent = `${count} ${count === 1 ? say('bloco', 'block') : say('blocos', 'blocks')}`;
  $('undoBtn').disabled = !state.history.length;
  $('redoBtn').disabled = !state.future.length;
  $('duplicateBtn').disabled = !state.selected;
  renderCode();
  renderProblems();
  renderInspector();
  saveLocally();
  guide.update();
}

function renderCode() {
  const { code, owners } = state.generated;
  const highlight = source => highlightLines(source, owners, state.selected);
  codeRoot.render(h(GeneratedCodeDisplay, { code, highlight }));
  modalCodeRoot.render(h(GeneratedCodeDisplay, { code, highlight }));
  const lines = code.split('\n').length;
  $('lineCount').textContent = `${lines} ${lines === 1 ? say('linha', 'line') : say('linhas', 'lines')}`;
  $('codeModalLines').textContent = $('lineCount').textContent;
}

const SIDES = {
  client: ['LocalScript', 'Coloque em um LocalScript: ele roda no computador do jogador', 'Goes in a LocalScript'],
  server: ['Script', 'Coloque em um Script no ServerScriptService: ele roda no servidor', 'Goes in a server Script'],
  mixed: ['Separar scripts', 'Há blocos de LocalScript e de Script juntos', 'Client and server blocks are mixed'],
};

function renderProblems() {
  const { errors, warnings, side } = state.validation;
  const items = [...errors.map(item => ({ ...item, level: 'error' })), ...warnings.map(item => ({ ...item, level: 'warning' }))];
  const summary = errors.length
    ? `${errors.length} ${errors.length === 1 ? say('erro', 'error') : say('erros', 'errors')}`
    : warnings.length ? `${warnings.length} ${warnings.length === 1 ? say('aviso', 'warning') : say('avisos', 'warnings')}` : say('Tudo certo', 'All good');
  const level = errors.length ? 'error' : warnings.length ? 'warning' : 'ok';
  $('validState').className = `valid-state is-${level}`;
  $('validState').textContent = summary;
  $('validState').hidden = !state.tree.length;
  $('scriptSide').hidden = !side;
  if (side) { [$('scriptSide').textContent] = SIDES[side]; $('scriptSide').title = say(SIDES[side][1], SIDES[side][2]); }
  $('errorsPanel').hidden = !items.length;
  $('errorsPanel').innerHTML = items.map(item => `<button type="button" class="problem is-${item.level}" data-problem="${escapeHtml(item.id || '')}"><span aria-hidden="true">!</span>${escapeHtml(item.msg)}</button>`).join('');
}

function usageTip(key) {
  if (isValueBlock(key)) return say('É um bloco de valor: encaixe dentro de um espaço de outro bloco.', 'Value block: drop it into a slot of another block.');
  if (definitions[key].children) return say('Coloque outros blocos dentro dele.', 'Put other blocks inside it.');
  return say('Coloque dentro de um evento ou em sequência com outros blocos.', 'Place it inside an event or after other blocks.');
}

function renderInspector() {
  const node = state.selected && findNode(state.selected)?.node;
  const key = node?.type || state.preview;
  if (!key) {
    $('inspectorContent').innerHTML = `<div class="empty-inspector"><strong>${say('Clique em um bloco', 'Click a block')}</strong><span>${say('A explicação dele aparece aqui.', 'Its explanation shows up here.')}</span></div>`;
    return;
  }
  const definition = definitions[key];
  const side = blockSide(definition);
  const sample = node || makeNode(key);
  const shown = isValueBlock(key) ? generator.expression(sample) : generator.nodeCode(definition.children ? { ...sample, children: [], bodies: {} } : sample);
  const problems = node ? [...state.validation.errors, ...state.validation.warnings].filter(item => item.id === node.id) : [];
  $('inspectorContent').innerHTML = `
    <div class="inspector-title" style="--block-color:${categoryOf(key).color}">
      <span class="lib-icon" aria-hidden="true">${definition.icon}</span>
      <div><strong>${escapeHtml(titleFor(key))}</strong><span>${escapeHtml(categoryLabel(blockCategory(key)))}${side ? ` · ${SIDES[side][0]}` : ''}</span></div>
      ${node ? '' : `<button type="button" class="secondary-btn" data-add="${key}">${say('Adicionar', 'Add')}</button>`}
    </div>
    <p class="inspector-summary">${escapeHtml(describeBlock(key, state.language))}</p>
    <p class="inspector-tip">${usageTip(key)}${groupOf(key) ? ` ${say(`Este bloco tem ${groupOf(key).options.length} opções: troque na lista dele.`, `This block has ${groupOf(key).options.length} options: switch them in its list.`)}` : ''}</p>
    ${problems.map(item => `<p class="inspector-problem">${escapeHtml(item.msg)}</p>`).join('')}
    <div class="inspector-preview"><span>${say('Código deste bloco', 'Code for this block')}</span><pre><code>${highlightLuau(shown)}</code></pre></div>`;
}

const KIND_NAMES = {
  STRUCTURE: ['guarda blocos dentro', 'wraps other blocks'], COMMAND: ['faz uma ação', 'does an action'],
  VALUE: ['valor para encaixar', 'value to plug in'], EXPRESSION: ['valor para encaixar', 'value to plug in'],
};
const normalizeText = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function renderLibrary() {
  $('categoryTabs').innerHTML = Object.entries(categories).map(([key, category]) => `<button type="button" class="cat-tab ${state.category === key ? 'active' : ''}" data-cat="${key}" style="--block-color:${category.color}" aria-pressed="${state.category === key}"><i aria-hidden="true">${category.icon}</i><span>${escapeHtml(categoryLabel(key))}</span></button>`).join('');
  const words = normalizeText($('blockSearch').value).split(/\s+/).filter(Boolean);
  const textOf = key => normalizeText(`${titleFor(key)} ${labelFor(key)} ${definitions[key].label} ${describeBlock(key, state.language)} ${definitions[key].template}`);
  const found = key => { const text = textOf(key); return words.every(word => text.includes(word)); };
  const named = key => { const text = normalizeText(optionLabel(key, state.language)); return words.every(word => text.includes(word)); };
  // Na busca, o grupo aparece já com a opção que combina.
  const items = words.length
    ? libraryKeys.map(key => {
      if (!groupOf(key)) return found(key) ? key : null;
      const matches = groupOf(key).options.map(option => option.key).filter(found);
      return matches.find(named) || matches[0];
    }).filter(Boolean)
    : libraryKeys.filter(key => blockCategory(key) === state.category);
  $('categoryTabs').classList.toggle('is-searching', words.length > 0);
  $('libraryTitle').textContent = words.length ? say(`${items.length} resultado(s)`, `${items.length} result(s)`) : categoryLabel(state.category);
  const cardText = key => {
    const group = groupOf(key);
    if (!group) return [titleFor(key), say(...KIND_NAMES[visualDefinitions[key].kind])];
    return [words.length ? titleFor(key) : group.label[state.language].replace(/[,:]$/, ''), `▾ ${group.options.length} ${say('opções', 'options')}`];
  };
  $('libraryList').innerHTML = items.map(key => `<div class="library-card ${state.preview === key && !state.selected ? 'active' : ''}" draggable="true" tabindex="0" data-key="${key}" style="--block-color:${categoryOf(key).color}" title="${escapeHtml(describeBlock(key, state.language))}"><span class="lib-icon" aria-hidden="true">${definitions[key].icon}</span><div><strong>${escapeHtml(cardText(key)[0])}</strong><span>${cardText(key)[1]}</span></div><button type="button" class="card-add" data-add="${key}" title="${say('Adicionar ao script', 'Add to script')}" aria-label="${say('Adicionar ao script', 'Add to script')}">+</button></div>`).join('')
    || `<p class="library-empty">${say('Nenhum bloco encontrado. Tente outra palavra.', 'No blocks found. Try another word.')}</p>`;
}

/* ---------- Criar, mover e excluir ---------- */

function makeNode(key) {
  return VisualBlockTree.createNode(visualDefinitions[key], { ...definitions[key].props });
}

const isInside = (node, id) => Boolean(VisualBlockTree.find([node], id));

function select(id) {
  if (state.selected === id) return;
  state.selected = id;
  if (id) state.preview = null;
  render();
}

function deleteNode(id) {
  const found = findNode(id);
  if (!found) return;
  snapshot();
  if (found.propertyId) VisualBlockTree.setProperty(state.tree, found.parent.id, found.propertyId, definitions[found.parent.type].props?.[found.propertyId] ?? '');
  else VisualBlockTree.detach(state.tree, id);
  state.selected = null;
  render();
}

function detachForMove(id) {
  const found = findNode(id);
  if (found.propertyId) {
    VisualBlockTree.setProperty(state.tree, found.parent.id, found.propertyId, definitions[found.parent.type].props?.[found.propertyId] ?? '');
    return found.node;
  }
  return VisualBlockTree.detach(state.tree, id);
}

function place(target, source) {
  const moving = source.id ? findNode(source.id)?.node : null;
  const key = source.key || moving?.type;
  if (!key) return;
  if (target.type === 'socket') {
    const owner = findNode(target.nodeId);
    const input = owner && visualDefinitions[owner.node.type].inputs.find(item => item.id === target.property);
    if (!input || !VisualConnectionSystem.canConnectValue(visualDefinitions[key], input)) {
      showToast(isValueBlock(key) ? say('Esse valor não combina com esse espaço', 'That value does not fit here') : say('Só blocos de valor entram aqui', 'Only value blocks fit here'));
      return;
    }
  } else if (!canStandAlone(key)) {
    showToast(say('Encaixe este bloco no espaço de outro bloco', 'Drop this block into a slot of another block'));
    return;
  }
  const anchorId = target.nodeId || target.beforeId;
  if (moving && anchorId && isInside(moving, anchorId)) {
    if (anchorId !== moving.id) showToast(say('Um bloco não cabe dentro dele mesmo', 'A block cannot go inside itself'));
    return;
  }
  snapshot();
  const node = moving ? detachForMove(moving.id) : makeNode(key);
  if (target.type === 'socket') VisualBlockTree.connectValue(findNode(target.nodeId).node, target.property, node);
  else if (target.beforeId) VisualBlockTree.insertBefore(state.tree, target.beforeId, node);
  else if (target.nodeId) VisualBlockTree.appendToBody(findNode(target.nodeId).node, node, target.body);
  else state.tree.push(node);
  state.selected = node.id;
  state.preview = null;
  render();
}

function scrollToBlock(id) {
  requestAnimationFrame(() => document.querySelector(`.block-wrap[data-id="${CSS.escape(id)}"] > .block`)?.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' }));
}

// Receita do ajudante: entra no fim, sem mexer no que já existe.
function addRecipe(tree) {
  snapshot();
  const added = readTree(tree);
  state.tree.push(...added);
  state.selected = added[0].id;
  state.preview = null;
  render();
  scrollToBlock(added[0].id);
  showToast(say('Receita montada! Ctrl+Z desfaz', 'Recipe added! Ctrl+Z undoes it'));
}

// Botão "+": coloca depois do bloco selecionado, ou dentro dele se ele aceitar blocos.
function addFromLibrary(key) {
  const wanted = guide.wanted(key);
  if (wanted) { place(wanted.target, { key }); return; }
  const selected = state.selected && findNode(state.selected);
  if (!canStandAlone(key)) {
    const input = selected && visualDefinitions[selected.node.type].inputs.find(item => item.accepts.includes('VALUE')
      && typeof selected.node.properties[item.id] !== 'object' && VisualConnectionSystem.canConnectValue(visualDefinitions[key], item));
    if (input) place({ type: 'socket', nodeId: selected.node.id, property: input.id }, { key });
    else showToast(say('Selecione um bloco com espaço livre ou arraste este valor até ele', 'Select a block with a free slot first'));
    return;
  }
  if (selected?.node.children) place({ type: 'body', nodeId: selected.node.id, body: 'body' }, { key });
  else {
    const list = selected && !selected.propertyId ? selected.list : null;
    const next = list?.[list.indexOf(selected.node) + 1];
    if (next) place({ type: 'body', beforeId: next.id }, { key });
    else if (list && selected.parent) place({ type: 'body', nodeId: selected.parent.id, body: bodyIdOf(selected.parent, list) }, { key });
    else place({ type: 'body' }, { key });
  }
  requestAnimationFrame(() => document.querySelector('.block-wrap.selected')?.scrollIntoView({ block: 'nearest' }));
}

const bodyIdOf = (parent, list) => Object.keys(parent.bodies || {}).find(id => parent.bodies[id] === list) || 'body';

function duplicateNode() {
  const found = state.selected && findNode(state.selected);
  if (!found) return;
  if (found.propertyId) { showToast(say('Selecione o bloco de fora para duplicar', 'Select the outer block to duplicate')); return; }
  snapshot();
  const [copy] = readTree([found.node]);
  const renew = node => {
    node.id = crypto.randomUUID();
    Object.values(node.bodies || {}).forEach(body => body.forEach(renew));
    Object.values(node.properties || {}).forEach(value => { if (value && typeof value === 'object') renew(value); });
  };
  renew(copy);
  found.list.splice(found.list.indexOf(found.node) + 1, 0, copy);
  state.selected = copy.id;
  render();
}

/* ---------- Arrastar e soltar ---------- */

function childAtHeight(container, y) {
  return [...container.children].find(child => {
    if (!child.classList.contains('block-wrap')) return false;
    const box = child.getBoundingClientRect();
    return y < box.top + box.height / 2;
  });
}

function dropTargetFor(event) {
  const element = event.target instanceof Element ? event.target : null;
  const key = drag?.key || (drag?.id && findNode(drag.id)?.node.type);
  if (!element || !key) return null;
  const socket = element.closest('.socket');
  if (isValueBlock(key) && socket) {
    return { target: { type: 'socket', nodeId: socket.dataset.socket, property: socket.dataset.socketProp }, element: socket, mark: 'socket-target' };
  }
  if (!canStandAlone(key)) return null;

  const wrap = element.closest('.block-wrap:not(.expression-wrap)');
  const header = wrap && element.closest('.block, .inline-code') ? wrap.querySelector(':scope > .block') : null;
  if (header) {
    const box = header.getBoundingClientRect();
    if (event.clientY < box.top + box.height / 2) return { target: { type: 'body', beforeId: wrap.dataset.id }, element: wrap, mark: 'drop-before' };
    const nested = wrap.querySelector(':scope > .nested');
    if (nested) {
      const first = nested.querySelector(':scope > .block-wrap');
      return first
        ? { target: { type: 'body', beforeId: first.dataset.id }, element: first, mark: 'drop-before' }
        : { target: { type: 'body', nodeId: wrap.dataset.id, body: 'body' }, element: nested, mark: 'drop-inside' };
    }
  }
  const container = (header ? wrap.parentElement : element.closest('.nested')) || $('treeRoot');
  const before = header ? wrap.nextElementSibling : childAtHeight(container, event.clientY);
  if (before?.classList.contains('block-wrap')) return { target: { type: 'body', beforeId: before.dataset.id }, element: before, mark: 'drop-before' };
  const last = [...container.children].filter(child => child.classList.contains('block-wrap')).at(-1);
  const target = container.classList.contains('nested') ? { type: 'body', nodeId: container.dataset.parent, body: container.dataset.body } : { type: 'body' };
  return { target, element: last || container, mark: last ? 'drop-after' : 'drop-inside' };
}

function clearDropMarks() {
  document.querySelectorAll('.socket-target,.drop-before,.drop-after,.drop-inside').forEach(element => element.classList.remove('socket-target', 'drop-before', 'drop-after', 'drop-inside'));
}

function endDrag() {
  drag = null;
  clearDropMarks();
  document.body.classList.remove('is-dragging', 'is-dragging-value');
}

let pressedElement = null;
document.addEventListener('pointerdown', event => { pressedElement = event.target; }, true);
document.addEventListener('dragstart', event => {
  const card = event.target.closest?.('.library-card');
  const block = event.target.closest?.('.block');
  if (!card && !block) return;
  // Arrastar dentro de um campo serve para selecionar o texto, não para mover o bloco.
  if (block && pressedElement?.closest?.('input,select')) { event.preventDefault(); return; }
  drag = card ? { key: card.dataset.key } : { id: block.parentElement.dataset.id };
  const key = drag.key || findNode(drag.id).node.type;
  event.dataTransfer.effectAllowed = card ? 'copy' : 'move';
  event.dataTransfer.setData('text/plain', titleFor(key));
  document.body.classList.add('is-dragging');
  document.body.classList.toggle('is-dragging-value', isValueBlock(key));
});
document.addEventListener('dragend', endDrag);

const canvas = $('canvas');
canvas.addEventListener('dragover', event => {
  if (!drag) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = drag.key ? 'copy' : 'move';
  const drop = dropTargetFor(event);
  if (drop?.element.classList.contains(drop.mark)) return;
  clearDropMarks();
  drop?.element.classList.add(drop.mark);
});
canvas.addEventListener('dragleave', event => { if (!canvas.contains(event.relatedTarget)) clearDropMarks(); });
canvas.addEventListener('drop', event => {
  if (!drag) return;
  event.preventDefault();
  const drop = dropTargetFor(event);
  const source = drag;
  endDrag();
  if (drop) place(drop.target, source);
  else showToast(say('Encaixe este bloco no espaço de outro bloco', 'Drop this block into a slot of another block'));
});

const library = document.querySelector('.library-panel');
library.addEventListener('dragover', event => { if (drag?.id) event.preventDefault(); });
library.addEventListener('drop', event => { if (!drag?.id) return; event.preventDefault(); const { id } = drag; endDrag(); deleteNode(id); });

/* ---------- Cliques e seleção ---------- */

canvas.addEventListener('click', event => {
  if (event.target.closest('button')) return;
  const block = event.target.closest('.block-wrap');
  select(block?.dataset.id || null);
});
canvas.addEventListener('focusin', event => {
  const block = event.target.closest('.block-wrap');
  if (block && !event.target.closest('button')) select(block.dataset.id);
});
canvas.addEventListener('focusout', () => { editingField = null; });

document.addEventListener('click', event => {
  const add = event.target.closest('[data-add]');
  if (add) { addFromLibrary(add.dataset.add); return; }
  const category = event.target.closest('[data-cat]');
  if (category) { state.category = category.dataset.cat; $('blockSearch').value = ''; renderLibrary(); $('libraryList').scrollTop = 0; guide.update(); return; }
  const card = event.target.closest('.library-card');
  if (card) { state.preview = card.dataset.key; state.selected = null; render(); document.querySelectorAll('.library-card').forEach(item => item.classList.toggle('active', item === card)); return; }
  const owner = event.target.closest('[data-problem]')?.dataset.problem || (!String(getSelection()) && event.target.closest('[data-line-owner]')?.dataset.lineOwner);
  if (owner) {
    if (event.target.closest('#codeModal')) closeCodeModal();
    select(owner);
    scrollToBlock(owner);
  }
});

/* ---------- Código ampliado ---------- */

let focusBeforeModal = null;
function openCodeModal() {
  focusBeforeModal = document.activeElement;
  $('codeModal').hidden = false;
  $('codeModalTitle').textContent = $('projectTitle').textContent;
  $('closeCodeModal').focus();
}
function closeCodeModal() { $('codeModal').hidden = true; focusBeforeModal?.focus(); }
function setCodeSize(size) {
  state.codeSize = Math.max(11, Math.min(28, size));
  $('codeModalOutput').style.fontSize = `${state.codeSize}px`;
  savePreferences();
}

async function copyCode() {
  try { await navigator.clipboard.writeText(state.generated.code); showToast(say('Código copiado. Cole no Roblox Studio', 'Code copied')); }
  catch { showToast(say('O navegador bloqueou a cópia. Selecione o código e use Ctrl+C', 'Copy was blocked. Select the code and press Ctrl+C')); }
}

/* ---------- Arquivos ---------- */

function saveProjectFile() {
  const title = $('projectTitle').textContent.trim() || 'Meu script';
  const contents = appendVisualProjectMetadata(state.generated.code, state.tree, title);
  const url = URL.createObjectURL(new Blob([contents], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')}.lua`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(say('Arquivo salvo com código e blocos', 'File saved'));
}

async function loadProjectFile(file) {
  try {
    const project = readVisualProjectMetadata(await file.text());
    if (!project) { showToast(say('Este arquivo não tem blocos. Use um arquivo salvo por aqui', 'This file has no blocks')); return; }
    const tree = readTree(project.tree);
    snapshot();
    state.tree = tree;
    state.selected = null;
    state.studioKey = newStudioKey();
    $('projectTitle').textContent = project.title || 'Meu script';
    render();
    showToast(say('Projeto aberto', 'Project opened'));
  } catch (error) { showToast(say(`Não foi possível abrir: ${error.message}`, `Could not open: ${error.message}`)); }
}

/* ---------- Barra, tema e idioma ---------- */

let toastTimer = null;
function showToast(text) {
  $('toast').textContent = text;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2800);
}

function setZoom(value) {
  state.zoom = Math.max(50, Math.min(150, value));
  $('canvasInner').style.zoom = state.zoom / 100;
  $('zoomValue').textContent = `${state.zoom}%`;
}

function applyPreferences() {
  document.documentElement.lang = state.language === 'pt' ? 'pt-BR' : 'en';
  document.body.classList.toggle('dark-theme', state.theme === 'dark');
  $('themeBtn').textContent = state.theme === 'dark' ? '☀' : '☾';
  $('languageBtn').textContent = state.language === 'pt' ? 'EN' : 'PT';
  canvas.classList.toggle('no-grid', !state.grid);
  $('gridToggle').classList.toggle('active', state.grid);
  $('inlineCodeBtn').classList.toggle('active', state.inlineCode);
  // Textos fixos: o português fica no HTML e o inglês em data-en / data-en-title.
  document.querySelectorAll('[data-en]').forEach(element => { element.dataset.pt ??= element.textContent; element.textContent = state.language === 'pt' ? element.dataset.pt : element.dataset.en; });
  document.querySelectorAll('[data-en-title]').forEach(element => {
    element.dataset.ptTitle ??= element.title;
    element.title = state.language === 'pt' ? element.dataset.ptTitle : element.dataset.enTitle;
    element.setAttribute('aria-label', element.title);
  });
  $('blockSearch').placeholder = say('Buscar em todos os blocos', 'Search all blocks');
  tutor.refresh();
  evaluations.refresh();
  savePreferences();
}

function setPreference(key, value) { state[key] = value; applyPreferences(); renderLibrary(); render(); }

function renameProject() {
  const name = prompt(say('Nome do script', 'Script name'), $('projectTitle').textContent)?.trim().slice(0, 60);
  if (name) { $('projectTitle').textContent = name; saveLocally(); }
  return Boolean(name);
}

function checkProject() {
  const { errors, warnings, side } = state.validation;
  if (!state.tree.length) showToast(say('Adicione um bloco primeiro', 'Add a block first'));
  else if (errors.length) { showToast(say(`${errors.length} erro(s) para corrigir. Veja a lista à direita`, `${errors.length} error(s) to fix`)); select(errors[0].id); }
  else if (warnings.length) showToast(say(`Sem erros, mas veja ${warnings.length} aviso(s) à direita`, `No errors, ${warnings.length} warning(s)`));
  else showToast(side === 'client' ? say('Tudo certo! Cole em um LocalScript', 'All good! Paste into a LocalScript') : say('Tudo certo! Copie e cole em um Script', 'All good! Paste into a Script'));
}

$('undoBtn').onclick = () => travel(state.history, state.future);
$('redoBtn').onclick = () => travel(state.future, state.history);
$('duplicateBtn').onclick = duplicateNode;
$('clearBtn').onclick = () => {
  if (!state.tree.length) return;
  snapshot();
  state.tree = [];
  state.selected = null;
  state.studioKey = newStudioKey();
  render();
  showToast(say('Tudo limpo. Ctrl+Z traz de volta', 'Cleared. Ctrl+Z brings it back'));
};
$('copyBtn').onclick = copyCode;
$('copyModalBtn').onclick = copyCode;
$('expandCodeBtn').onclick = openCodeModal;
$('closeCodeModal').onclick = closeCodeModal;
$('codeModal').onclick = event => { if (event.target === $('codeModal')) closeCodeModal(); };
$('codeSmaller').onclick = () => setCodeSize(state.codeSize - 2);
$('codeBigger').onclick = () => setCodeSize(state.codeSize + 2);
$('runBtn').onclick = checkProject;
$('renameProject').onclick = renameProject;
$('loadCodeInput').onchange = event => { const file = event.target.files?.[0]; if (file) loadProjectFile(file); event.target.value = ''; };
$('zoomIn').onclick = () => setZoom(state.zoom + 10);
$('zoomOut').onclick = () => setZoom(state.zoom - 10);
$('gridToggle').onclick = () => setPreference('grid', !state.grid);
$('inlineCodeBtn').onclick = () => setPreference('inlineCode', !state.inlineCode);
$('themeBtn').onclick = () => setPreference('theme', state.theme === 'light' ? 'dark' : 'light');
$('languageBtn').onclick = () => { setPreference('language', state.language === 'pt' ? 'en' : 'pt'); guide.changeLanguage(); };
$('blockSearch').oninput = () => { renderLibrary(); guide.update(); };

/* ---------- Teclado e mover a área ---------- */

let hand=false,lastPoint=null,spacePanActive=false;
function setHandMode(enabled){hand=enabled;if(!enabled)lastPoint=null;$('handTool').classList.toggle('active',hand);$('selectTool').classList.toggle('active',!hand);canvas.classList.toggle('is-hand',hand)}
function isEditingText(target){return target instanceof Element&&Boolean(target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"]'))}
function isSpaceKey(event){return event.code==='Space'||event.key===' '}
$('handTool').onclick=()=>setHandMode(!hand);
$('selectTool').onclick=()=>setHandMode(false);
canvas.onpointerdown=e=>{if(!hand)return;lastPoint={x:e.clientX,y:e.clientY,scrollLeft:canvas.scrollLeft,scrollTop:canvas.scrollTop};canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(!hand||!lastPoint)return;canvas.scrollLeft=lastPoint.scrollLeft-(e.clientX-lastPoint.x);canvas.scrollTop=lastPoint.scrollTop-(e.clientY-lastPoint.y)};
canvas.onpointerup=()=>{lastPoint=null};
canvas.addEventListener('wheel',event=>{if(!event.ctrlKey)return;event.preventDefault();setZoom(state.zoom+(event.deltaY<0?10:-10))},{passive:false});
document.addEventListener('keydown',event=>{if(isSpaceKey(event)){if(spacePanActive){event.preventDefault();return}if(event.repeat||isEditingText(event.target)||event.target.closest?.('button')||overlayOpen())return;spacePanActive=true;setHandMode(true);event.preventDefault()}});
document.addEventListener('keyup',event=>{if(!spacePanActive||!isSpaceKey(event))return;spacePanActive=false;setHandMode(false);event.preventDefault()});
window.addEventListener('blur',()=>{if(!spacePanActive)return;spacePanActive=false;setHandMode(false)});

const overlayOpen = () => !$('codeModal').hidden || !$('evaluationModal').hidden || !$('studioModal').hidden || !$('projectsModal').hidden || !$('typingHub').classList.contains('hidden');

document.addEventListener('keydown', event => {
  const command = event.ctrlKey || event.metaKey;
  const key = event.key.toLowerCase();
  if (event.key === 'Escape') { if (!$('codeModal').hidden) closeCodeModal(); else if (!overlayOpen()) select(null); return; }
  if (command && key === 's') { event.preventDefault(); if (!overlayOpen()) projects.save(); return; }
  if (overlayOpen()) return;
  const inSearch = event.target === $('blockSearch');
  if (command && key === 'k') { event.preventDefault(); $('blockSearch').focus(); $('blockSearch').select(); return; }
  if (event.key === 'Enter' && event.target.matches?.('.library-card')) { addFromLibrary(event.target.dataset.key); return; }
  if (inSearch) return;
  if (command && key === 'z' && !event.shiftKey) { event.preventDefault(); travel(state.history, state.future); return; }
  if (command && (key === 'y' || (key === 'z' && event.shiftKey))) { event.preventDefault(); travel(state.future, state.history); return; }
  if (isEditingText(event.target)) return;
  if (command && key === 'd') { event.preventDefault(); duplicateNode(); return; }
  if ((event.key === 'Delete' || event.key === 'Backspace') && state.selected) { event.preventDefault(); deleteNode(state.selected); }
});

const evaluations = startEvaluations({ button: $('studentBtn'), modal: $('evaluationModal'), account, lessons, readLanguage: () => state.language, onOpenTutorial: lesson => tutor.openTutorial(lesson), onGuide: id => guide.start(id) });
const tutor = startTutorChat({
  account, lessons, onEvaluation: evaluations.startEvaluation, onGuide: id => guide.start(id),
  button: $('tutorBtn'), panel: $('tutorPanel'), readLanguage: () => state.language,
  onSelect: id => { if (findNode(id)) { select(id); scrollToBlock(id); } else showToast(say('Esse bloco não está mais no editor', 'That block is gone')); },
  onAddBlock: addFromLibrary,
  onAddRecipe: addRecipe,
  readProject: () => ({ tree: state.tree, validation: state.validation, selected: state.selected && findNode(state.selected)?.node, code: state.tree.length ? state.generated.code : '', problems: [...state.validation.errors, ...state.validation.warnings].map(item => item.msg) }),
});

/* ---------- Passo a passo na tela ---------- */

// Num grupo, o aluno pega o primeiro bloco e troca a opção depois. Se o primeiro não couber no lugar, já vai o certo.
function cardTypeFor(type) {
  const first = groupOf(type)?.options[0].key ?? type;
  return isValueBlock(first) === isValueBlock(type) && canStandAlone(first) === canStandAlone(type) ? first : type;
}

const guideEditor = {
  say: showToast,
  copy: copyCode,
  nameOf: titleFor,
  send: () => studio.start(),
  readScript: () => ({ title: $('projectTitle').textContent, tree: state.tree, studioKey: state.studioKey }),
  // Troca o script inteiro. O histórico recomeça, para o Ctrl+Z não misturar os dois.
  writeScript({ title, tree, studioKey }) {
    state.tree = readTree(tree);
    state.studioKey = studioKey || newStudioKey();
    Object.assign(state, { history: [], future: [], selected: null, preview: null });
    editingField = null;
    $('projectTitle').textContent = title;
    render();
  },
  findCard(type) {
    const wanted = cardTypeFor(type);
    const element = $('libraryList').querySelector(`[data-add="${wanted}"]`);
    if (element) return { type: wanted, element };
    const category = blockCategory(type);
    return { type: wanted, tab: true, name: categoryLabel(category), element: $('categoryTabs').querySelector(`[data-cat="${category}"]`) };
  },
  findPlace({ type, nodeId, beforeId, property }) {
    const id = nodeId || beforeId;
    if (!id) return null;
    const block = document.querySelector(`.block-wrap[data-id="${CSS.escape(id)}"]`);
    return type === 'socket' ? block?.querySelector(`[data-socket="${CSS.escape(id)}"][data-socket-prop="${property}"]`) : block?.querySelector(':scope > .block');
  },
  findPart({ kind, id, property }) {
    const block = document.querySelector(`.block-wrap[data-id="${CSS.escape(id)}"] > .block`);
    // Bloco fechado dentro de outro: abre tudo para o destaque aparecer.
    if (block && !block.offsetWidth && state.collapsedBlocks.size) { state.collapsedBlocks.clear(); render(); }
    if (kind === 'remove') return block?.querySelector(':scope > .delete-mini');
    if (kind === 'option') return block?.querySelector(':scope > .block-label > .option-select');
    // O campo deste bloco, e não o de um bloco encaixado nele.
    return [...(block?.querySelectorAll(`[data-prop="${property}"]`) || [])].find(field => field.closest('.block-wrap').dataset.id === id);
  },
  describeField({ id, property, value }) {
    const definition = definitions[findNode(id).node.type];
    const meta = definition.propsMeta[property];
    const list = SELECT_TYPES.has(meta[1]);
    const text = isTextField(definition, property) ? unquoteLuauString(value) : value;
    return { label: fieldLabel(meta[0]), list, text: list ? inputOptions(definition, meta, findNode(id).node).find(option => option.value === value)?.label ?? text : text };
  },
  doMove(move) {
    if (move.kind === 'add') place(move.target, { key: move.type });
    if (move.kind === 'remove') deleteNode(move.id);
    if (move.kind === 'option') changeOption(move.id, move.type);
    if (move.kind === 'fill') {
      const isText = isTextField(definitions[findNode(move.id).node.type], move.property);
      editingField = null;
      updateBlockInput(move.id, move.property, isText ? unquoteLuauString(move.value) : move.value);
      editingField = null;
    }
  },
};
const studio = startStudioSend({
  button: $('studioBtn'), modal: $('studioModal'), readLanguage: () => state.language,
  readScript() {
    const problem = !state.tree.length ? say('Monte alguns blocos primeiro.', 'Add some blocks first.')
      : state.validation.errors.length ? say('Há um erro nos blocos. Arrume o que está em vermelho e envie de novo.', 'There is a mistake in the blocks. Fix what is in red and send it again.')
        : state.validation.side === 'mixed' ? say('Há blocos de Script e de LocalScript juntos. Separe em dois projetos.', 'Script and LocalScript blocks are mixed. Split them into two projects.') : null;
    return { problem, name: $('projectTitle').textContent.trim(), key: state.studioKey, kind: state.validation.side === 'client' ? 'LocalScript' : 'Script', source: state.generated.code };
  },
});

const guide = startGuideLayer({ layer: $('guideLayer'), account, lessons, readLanguage: () => state.language, editor: guideEditor, onEvaluation: evaluations.startEvaluation, isCovered: overlayOpen });

projects = startProjects({
  account, saveButton: $('saveCodeBtn'), listButton: $('projectsBtn'), modal: $('projectsModal'), readLanguage: () => state.language,
  editor: {
    say: showToast,
    read: () => ({ ...guideEditor.readScript(), blocks: VisualBlockTree.count(state.tree) }),
    write: guideEditor.writeScript,
    askName: renameProject,
    newKey: newStudioKey,
    identify(key, title) { state.studioKey = key; $('projectTitle').textContent = title; saveLocally(); },
    refresh: saveLocally,
    leaveGuide: () => guide.leave(),
    download: saveProjectFile,
    openFile: () => $('loadCodeInput').click(),
  },
});

restoreSession();
applyPreferences();
setCodeSize(state.codeSize);
startTypingRush(() => ({ code: state.generated.code, tree: state.tree, hasErrors: state.validation.errors.length > 0 }), account);
renderLibrary();
render();
guide.resume();
