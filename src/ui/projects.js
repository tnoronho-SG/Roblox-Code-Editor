// Projetos guardados na conta: salvar, listar, abrir e excluir.
// O navegador continua guardando o script aberto; a conta serve para ter vários e abrir em qualquer computador.
import { compactProjectTree } from '../core/VisualProjectFile.js';
import { ask, personalKey } from './account.js';
import { escapeHtml } from './highlightLuau.js';

const MARKS_KEPT = 60;
const DEFAULT_TITLES = ['Meu script', 'My script'];

// Resumo curto do texto, só para saber se algo mudou desde o último salvamento.
function summary(text) {
  let [a, b] = [5381, 52711];
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    a = Math.imul(a, 33) ^ code;
    b = Math.imul(b, 31) + code | 0;
  }
  return `${text.length}:${a >>> 0}:${b >>> 0}`;
}

export function startProjects({ account, saveButton, listButton, modal, readLanguage, editor }) {
  const say = (pt, en) => (readLanguage() === 'en' ? en : pt);
  const path = (id = '') => `projects${id && `/${id}`}?lang=${readLanguage()}`;
  const key = personalKey(account, 'roblox-lua-builder:saved');
  let marks = {}; // projeto → versão da conta que este navegador conhece
  try { marks = JSON.parse(localStorage.getItem(key)) || {}; } catch { /* sem armazenamento */ }
  let projects = [];
  let limit = 0;
  let saving = null;
  const find = selector => modal.querySelector(selector);

  const print = ({ title, tree }) => summary(JSON.stringify([title, compactProjectTree(tree)]));
  function remember(id, version, text) {
    delete marks[id];
    if (version) marks[id] = { version, text };
    marks = Object.fromEntries(Object.entries(marks).slice(-MARKS_KEPT));
    try { localStorage.setItem(key, JSON.stringify(marks)); } catch { /* sem armazenamento */ }
    editor.refresh();
  }
  const isSaved = () => { const script = editor.read(); return marks[script.studioKey]?.text === print(script); };

  async function store() {
    const script = editor.read();
    const [title, tree, id] = [script.title.trim() || 'Meu script', compactProjectTree(script.tree), script.studioKey];
    const put = (to, name, base) => ask('PUT', path(to), { title: name, tree, blocks: script.blocks, base });
    const text = print({ title, tree: script.tree });
    try {
      const { updated } = await put(id, title, marks[id]?.version ?? null);
      remember(id, updated, text);
      return say('Salvo na sua conta', 'Saved to your account');
    } catch (error) {
      if (error.status !== 409) throw error;
      // Há uma versão mais nova, de outro computador: guarda as duas.
      const copy = { id: editor.newKey(), title: `${title.slice(0, 50)} ${say('(cópia)', '(copy)')}` };
      const { updated } = await put(copy.id, copy.title, null);
      if (editor.read().studioKey === id) editor.identify(copy.id, copy.title);
      remember(copy.id, updated, print({ title: copy.title, tree: script.tree }));
      return say('Este projeto foi mudado em outro computador. Salvei o daqui como cópia', 'This project was changed on another computer. I saved this one as a copy');
    }
  }
  // Devolve true se salvou. Dois cliques seguidos contam como um.
  function save(fail = editor.say) {
    if (!editor.read().tree.length) { fail(say('Monte alguns blocos primeiro', 'Add some blocks first')); return false; }
    // No primeiro salvamento, um nome próprio: senão a lista enche de "Meu script".
    const { studioKey, title } = editor.read();
    if (!saving && !marks[studioKey] && DEFAULT_TITLES.includes(title) && !editor.askName()) return false;
    saving ??= store().then(message => { editor.say(message); return true; }, error => { fail(error.message); return false; }).finally(() => { saving = null; });
    return saving;
  }

  /* ---------- Janela ---------- */
  const fail = message => { if (!modal.hidden) find('.evaluation-error').textContent = message; };
  function frame(title, content) {
    modal.innerHTML = `<div class="evaluation-panel"><div class="code-modal-head"><h2 tabindex="-1">${title}</h2><button type="button" class="icon-btn" data-project="close" title="${say('Fechar', 'Close')}" aria-label="${say('Fechar', 'Close')}">×</button></div><p class="evaluation-error" role="alert"></p>${content}</div>`;
    modal.hidden = false;
    find('h2').focus();
  }
  const button = (action, text, id = '', main = false) => `<button type="button" class="${main ? 'primary' : 'secondary'}-btn" data-project="${action}" ${id && `data-id="${id}"`}>${text}</button>`;
  const when = time => new Date(time).toLocaleString(say('pt-BR', 'en-US'), { dateStyle: 'short', timeStyle: 'short' });

  function draw(content) {
    frame(say('Meus projetos', 'My projects'), `${content}<div class="evaluation-foot project-foot">${button('file', say('Abrir arquivo', 'Open file'))}${button('download', say('Baixar arquivo', 'Download file'))}${button('new', say('Novo projeto', 'New project'), '', true)}</div>`);
  }
  function drawList() {
    const open = editor.read().studioKey;
    draw(projects.length ? `<ul class="evaluation-list">${projects.map(({ id, title, blocks, updated }) => `<li><div><b>${escapeHtml(title)}</b><span>${id === open ? `${say('Aberto agora', 'Open now')} · ` : ''}${blocks} ${blocks === 1 ? say('bloco', 'block') : say('blocos', 'blocks')} · ${when(updated)}</span></div>${button('open', say('Abrir', 'Open'), id)}${button('remove', say('Excluir', 'Delete'), id)}</li>`).join('')}</ul><p class="project-count">${projects.length} ${say('de', 'of')} ${limit}</p>`
      : `<p>${say('Você ainda não tem projetos na conta. Clique em <b>Salvar</b>, no topo, para guardar o que está montando.', 'You have no projects in your account yet. Click <b>Save</b>, at the top, to keep what you are building.')}</p>`);
  }
  async function show() {
    draw(`<p role="status">${say('Carregando…', 'Loading…')}</p>`);
    try {
      ({ projects, limit } = await ask('GET', path()));
      if (!modal.hidden) drawList();
    } catch (error) { fail(error.message); }
  }
  function close() { modal.hidden = true; modal.innerHTML = ''; listButton.focus(); }

  // Antes de trocar o script aberto, cuida do que ainda não está na conta.
  function beforeLeaving(action, id) {
    editor.leaveGuide();
    if (!editor.read().tree.length || isSaved()) return false;
    frame(say('Salvar antes?', 'Save first?'), `<p>${say(`"${escapeHtml(editor.read().title)}" tem mudanças que não estão na sua conta. Se não salvar, você perde essas mudanças.`, `"${escapeHtml(editor.read().title)}" has changes that are not in your account. If you do not save, you lose them.`)}</p>
      <div class="evaluation-foot">${button(action, say('Não salvar', 'Do not save'), id).replace('data-project', 'data-sure="1" data-project')}${button(action, say('Salvar e continuar', 'Save and continue'), id, true).replace('data-project', 'data-save="1" data-project')}</div>`);
    return true;
  }
  async function open(id) {
    const project = await ask('GET', path(id));
    if (modal.hidden) return;
    editor.write({ title: project.title, tree: project.tree, studioKey: id });
    remember(id, project.updated, print(editor.read()));
    close();
    editor.say(say('Projeto aberto', 'Project opened'));
  }

  saveButton.onclick = () => save();
  listButton.onclick = show;
  modal.addEventListener('click', async event => {
    const target = event.target.closest('[data-project]');
    if (!target) return;
    const { project: action, id, save: saveFirst, sure } = target.dataset;
    if (action === 'close') { close(); return; }
    if (action === 'download') { editor.download(); return; }
    target.disabled = true;
    fail('');
    try {
      if (action === 'remove') {
        const { title } = projects.find(item => item.id === id);
        if (confirm(say(`Excluir "${title}" da sua conta? Isso não pode ser desfeito.`, `Delete "${title}" from your account? This cannot be undone.`))) {
          await ask('DELETE', path(id));
          remember(id, null);
          projects = projects.filter(item => item.id !== id);
          if (!modal.hidden) drawList();
        }
      } else if (saveFirst ? await save(fail) : sure || !beforeLeaving(action, id)) {
        if (action === 'open') await open(id);
        if (action === 'new') { editor.write({ title: say('Meu script', 'My script'), tree: [] }); close(); }
        if (action === 'file') { close(); editor.openFile(); }
      }
    } catch (error) { fail(error.message); }
    target.disabled = false;
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !modal.hidden) close(); });
  return { save, isSaved };
}
