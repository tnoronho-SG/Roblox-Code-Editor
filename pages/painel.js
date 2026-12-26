import { send } from '../src/cloud/client.js';
import { shortestPassword as shortest } from '../src/cloud/usernames.js';

const root = document.getElementById('root');
const find = selector => root.querySelector(selector);
const escape = text => String(text).replace(/[&<>"']/g, letter => `&#${letter.charCodeAt(0)};`);
const grade = value => (value === null ? '–' : value.toLocaleString('pt-BR', { minimumFractionDigits: 1 }));
const date = time => new Date(time).toLocaleDateString('pt-BR');
const ROLES = { student: ['Aluno', 'Alunos'], teacher: ['Professor', 'Professores'], admin: ['Admin', 'Admins'] };

let me = null;
let users = [];
let quizzes = 0; // avaliações que já estão no banco
let role = 'student'; // tipo aberto na lista
let selected = null;
let filter = ''; // turma aberta na lista: '' mostra todas
let created = []; // contas e senhas recém-criadas: só ficam aqui, até sair da página
let editing = null; // pessoa que está recebendo outra senha

const isAdmin = () => me.role === 'admin';
const NO_TEACHER = '?sem-professor';
const NO_GROUP = '?sem-turma';
const matches = item => !filter || (filter === NO_TEACHER ? !item.teacher : filter === NO_GROUP ? !item.group : item.group === filter);
const shown = () => users.filter(item => item.role === role && (role !== 'student' || matches(item)));
const studentsOf = username => users.filter(item => item.role === 'student' && item.teacher === username);
const groups = () => [...new Set(users.map(item => item.group).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
const option = (value, text, current) => `<option value="${escape(value)}" ${value === current ? 'selected' : ''}>${escape(text)}</option>`;
const teacherOptions = current => option('', 'Sem professor', current) + users.filter(item => item.role === 'teacher').map(item => option(item.username, `${item.name} (${item.username})`, current)).join('');
const classFields = (group = '') => `<label>Turma<input type="text" name="group" list="groups" value="${escape(group)}" placeholder="Ex.: 5º A" maxlength="40" autocomplete="off" /></label>
        <label>Professor<select name="teacher"></select></label>`;

function average({ tutorials }) {
  const done = tutorials.filter(item => item.best !== null);
  return done.length ? Math.round(done.reduce((sum, item) => sum + item.best, 0) / done.length * 10) / 10 : null;
}

const personRow = () => `<div class="person-row"><input type="text" name="fullName" aria-label="Nome" placeholder="Nome" maxlength="60" autocomplete="off" required /><input type="text" name="secret" aria-label="Senha" placeholder="Senha" maxlength="200" autocomplete="off" autocapitalize="none" spellcheck="false" required /><button type="button" class="icon-btn" data-do="less" title="Tirar esta pessoa" aria-label="Tirar esta pessoa">×</button></div>`;

function showPanel() {
  root.innerHTML = `<header class="admin-top"><a class="brand" href="../" aria-label="CodeGator: abrir o editor"><img class="brand-mark" src="../images/bytegator.webp" alt="" width="44" height="44" /><strong class="wordmark"><span>Code</span><span>Gator</span></strong></a><h1>Painel do ${isAdmin() ? 'admin' : 'professor'}</h1><a class="primary-btn" href="aula.html" target="_blank">Modo aula</a><a class="secondary-btn" href="../">Abrir o editor</a><a class="secondary-btn" href="senha.html">Trocar minha senha</a><button type="button" class="secondary-btn" data-do="logout">Sair</button></header>
    <main class="admin-body"><div>
      ${isAdmin() ? `<form class="card" id="add"><h2>Cadastrar</h2>
        <label>Tipo de conta<select id="role">${Object.entries(ROLES).map(([key, [one]]) => `<option value="${key}">${one}</option>`).join('')}</select></label>
        <div class="class-fields" id="add-class">${classFields()}</div>
        <div id="people">${personRow()}</div>
        <button type="button" class="secondary-btn" data-do="more">+ Outra pessoa</button>
        <p class="muted">Você escolhe a senha: pelo menos 6 caracteres para aluno e 8 para professor e admin. Use só o primeiro nome ou um apelido. O site cria o usuário a partir do nome.</p>
        <p class="message" role="alert"></p><button class="primary-btn">Cadastrar</button></form>` : ''}
      <section class="card">${isAdmin() ? '<div class="role-tabs" role="group" aria-label="Tipo de conta"></div>' : '<h2 id="count"></h2>'}<label id="filter-box">Mostrar<select id="filter"></select></label><ul class="student-list"></ul></section>
      ${isAdmin() ? '<section class="card" id="quizzes"></section>' : ''}
    </div><div><section class="card" id="created" aria-live="polite" hidden></section><section class="card" id="detail"></section></div></main><datalist id="groups"></datalist>`;
  draw();
}

function draw() {
  const students = users.filter(item => item.role === 'student');
  // A turma escolhida pode ter deixado de existir.
  if (filter && !students.some(matches)) filter = '';
  find('#filter-box').hidden = role !== 'student' || !students.length;
  find('#filter').innerHTML = option('', 'Todas as turmas', filter) + groups().map(group => option(group, group, filter)).join('')
    + (students.some(item => !item.group) ? option(NO_GROUP, 'Sem turma', filter) : '') + (isAdmin() && students.some(item => !item.teacher) ? option(NO_TEACHER, 'Sem professor', filter) : '');
  find('#groups').innerHTML = groups().map(group => `<option value="${escape(group)}"></option>`).join('');
  if (isAdmin()) {
    const choice = find('#add-class select');
    choice.innerHTML = teacherOptions(choice.value);
    find('#add-class').hidden = find('#role').value !== 'student';
  }
  const list = shown();
  if (!list.some(item => item.username === selected)) selected = list[0]?.username ?? null;
  const count = key => users.filter(item => item.role === key).length;
  if (isAdmin()) find('.role-tabs').innerHTML = Object.entries(ROLES).map(([key, [, many]]) => `<button type="button" data-role="${key}" aria-pressed="${key === role}">${many} (${count(key)})</button>`).join('');
  else find('#count').textContent = `Meus alunos (${students.length})`;
  const note = user => (user.active ? (user.role === 'student' ? `média ${grade(average(user))}` : user.role === 'teacher' ? `${studentsOf(user.username).length} aluno(s)` : '') : 'pausado');
  find('.student-list').innerHTML = list.map(user => `<li><button type="button" data-user="${user.username}" aria-current="${user.username === selected}"><span class="who"><b>${escape(user.name)}</b>${user.group ? `<small class="muted">${escape(user.group)}</small>` : ''}</span><span class="muted note">${note(user)}</span></button></li>`).join('')
    || `<li class="muted">${isAdmin() ? 'Ninguém cadastrado ainda.' : 'Você ainda não tem alunos. Peça para o admin ligar os alunos a você.'}</li>`;
  drawQuizzes();
  drawCreated();
  drawDetail();
}

// As perguntas ficam só no banco: o código do site é público.
function drawQuizzes(message = '') {
  const box = find('#quizzes');
  if (!box) return;
  box.innerHTML = `<h2>Avaliações</h2><p class="${quizzes ? 'muted' : 'message'}">${quizzes ? `${quizzes} avaliações no banco. Para mudar as perguntas, envie o arquivo de novo.` : 'As perguntas ainda não estão no banco. Envie o arquivo <code>privado/avaliacoes.json</code>, que está na pasta do projeto.'}</p>
    <label>Arquivo de avaliações<input type="file" id="quiz-file" accept=".json,application/json" /></label><p class="message" role="alert">${escape(message)}</p>`;
}

function drawCreated() {
  const box = find('#created');
  box.hidden = !created.length;
  box.innerHTML = created.length ? `<div class="student-head"><h2>Contas prontas</h2><button type="button" class="secondary-btn" data-do="copy">Copiar tudo</button><button type="button" class="secondary-btn" data-do="hide">Já anotei</button></div>
    <p class="muted">Entregue o usuário e a senha para cada pessoa. A senha aparece só agora; se alguém esquecer, defina outra em "Trocar senha".</p>
    <div class="table-wrap"><table><thead><tr><th>Nome</th><th>Tipo</th><th>Usuário</th><th>Senha</th></tr></thead><tbody>${created.map(item => `<tr><td>${escape(item.name)}</td><td>${ROLES[item.role][0]}</td><td><code>${item.username}</code></td><td><code>${item.password}</code></td></tr>`).join('')}</tbody></table></div>` : '';
}

function drawDetail(message = '') {
  const user = users.find(item => item.username === selected);
  const alert = `<p class="message" role="alert">${escape(message)}</p>`;
  if (!user) { find('#detail').innerHTML = `${alert}<p class="muted">Quando houver alguém cadastrado, os detalhes aparecem aqui.</p>`; return; }
  const myself = user.username === me.username;
  const buttons = !isAdmin() ? '' : `<button type="button" class="secondary-btn" data-do="rename">Mudar nome</button>${myself ? '' : `
      <button type="button" class="secondary-btn" data-do="password">Trocar senha</button>
      <button type="button" class="secondary-btn" data-do="pause">${user.active ? 'Pausar acesso' : 'Liberar acesso'}</button>
      <button type="button" class="secondary-btn danger" data-do="remove">Excluir</button>`}`;
  find('#detail').innerHTML = `<div class="student-head"><h2>${escape(user.name)}</h2>${buttons}</div>
    <p>${ROLES[user.role][0]}${myself ? ' (você)' : ''} · usuário <code>${user.username}</code>${!isAdmin() && user.group ? ` · turma ${escape(user.group)}` : ''}${user.active ? '' : ' · acesso pausado'}</p>${alert}
    ${editing === user.username ? `<form id="new-password" class="person-row"><input type="text" name="secret" aria-label="Senha nova de ${escape(user.name)}" placeholder="Senha nova (${shortest(user.role)} ou mais caracteres)" minlength="${shortest(user.role)}" maxlength="200" autocomplete="off" autocapitalize="none" spellcheck="false" required /><button class="primary-btn">Salvar</button><button type="button" class="secondary-btn" data-do="cancel">Cancelar</button></form>` : ''}
    ${user.role === 'student' ? `${isAdmin() ? `<form id="class" class="class-fields">${classFields(user.group)}<button class="primary-btn">Salvar turma e professor</button></form>` : ''}${lessonsTable(user)}`
    : user.role === 'admin' ? '<p class="muted">Cadastra pessoas, liga alunos a professores, troca senhas e libera tutoriais.</p>' : teacherStudents(user)}`;
  if (find('#class')) find('#class select').innerHTML = teacherOptions(user.teacher);
}

function teacherStudents({ username }) {
  const list = studentsOf(username);
  return `<p class="muted">Vê as notas e libera tutoriais só dos alunos ligados a ele. Não cadastra.</p><h3>Alunos (${list.length})</h3>
    ${list.length ? `<div class="table-wrap"><table><thead><tr><th>Nome</th><th>Turma</th><th>Média</th></tr></thead><tbody>${list.map(item => `<tr><td>${escape(item.name)}</td><td>${escape(item.group || '–')}</td><td>${grade(average(item))}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Nenhum ainda. Abra um aluno e escolha o professor dele.</p>'}`;
}

function lessonsTable({ tutorials }) {
  const open = tutorials.filter(item => item.released).length;
  const levels = [...new Set(tutorials.map(item => item.level))];
  const row = item => `<tr><td>${title(item)}</td><td>${item.stepsDone} de ${item.steps}</td><td><b>${grade(item.best)}</b></td><td>${item.attempts || '–'}</td><td>${item.last ? date(item.last) : '–'}</td></tr>`;
  const levelRows = level => {
    const items = tutorials.filter(item => item.level === level);
    const free = items.filter(item => item.released).length;
    return `<tr class="level-row"><th colspan="5" scope="rowgroup"><div><b>${escape(level)}</b><span>${free} de ${items.length} liberados</span><button type="button" class="secondary-btn" data-level="${escape(level)}">${free < items.length ? 'Liberar nível' : 'Bloquear nível'}</button></div></th></tr>${items.map(row).join('')}`;
  };
  const title = item => `<label><input type="checkbox" data-tutorial="${item.id}" ${item.released ? 'checked' : ''} /> ${escape(item.title)}</label>`;
  return `<div class="student-head"><h3>Tutoriais liberados: ${open} de ${tutorials.length}</h3>
      <button type="button" class="secondary-btn" data-do="all">Liberar todos</button><button type="button" class="secondary-btn" data-do="none">Bloquear todos</button></div>
    <div class="table-wrap"><table><thead><tr><th>Tutorial</th><th>Etapas</th><th>Melhor nota</th><th>Tentativas</th><th>Última</th></tr></thead><tbody>
      ${levels.map(levelRows).join('')}
    </tbody></table></div>`;
}

async function change(method, path = '', body, fail = drawDetail) {
  try {
    const data = await send(method, `panel/users${path}`, body);
    ({ me, users, quizzes } = data);
    // Junta as contas novas às que ainda não foram anotadas.
    if (data.created) created = [...created.filter(old => !data.created.some(item => item.username === old.username)), ...data.created];
    created = created.filter(item => users.some(user => user.username === item.username));
    if (data.created) { filter = ''; role = data.created[0].role; selected = data.created[0].username; }
    draw();
    if (data.problem) fail(data.problem);
    return true;
  } catch (error) {
    if (error.status === 401) location.replace('entrar.html'); else fail(error.message);
    return false;
  }
}

root.addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.target;
  const button = form.querySelector('.primary-btn');
  const showError = message => { find('#add .message').textContent = message; };
  button.disabled = true;
  if (form.id === 'new-password') {
    const username = editing;
    const secret = form.secret.value;
    editing = null;
    await change('POST', `/${username}/password`, { password: secret });
  } else if (form.id === 'class') {
    await change('PUT', `/${selected}/class`, { group: form.group.value, teacher: form.teacher.value });
  } else {
    showError('');
    const people = [...form.querySelectorAll('.person-row')].map(row => ({ name: row.querySelector('[name=fullName]').value, password: row.querySelector('[name=secret]').value }));
    if (await change('POST', '', { role: find('#role').value, group: form.group.value, teacher: form.teacher.value, people }, showError)) find('#people').innerHTML = personRow();
  }
  button.disabled = false;
});

root.addEventListener('change', async event => {
  if (event.target.id === 'role') { find('#add-class').hidden = event.target.value !== 'student'; return; }
  if (event.target.id === 'filter') { filter = event.target.value; editing = null; draw(); return; }
  if (event.target.id === 'quiz-file') {
    try {
      ({ me, users, quizzes } = await send('POST', 'panel/quizzes', JSON.parse(await event.target.files[0].text())));
      draw();
    } catch (error) { drawQuizzes(error instanceof SyntaxError ? 'Esse arquivo não pôde ser lido.' : error.message); }
    return;
  }
  const id = event.target.dataset.tutorial;
  if (!id) return;
  await change('PUT', `/${selected}/tutorials`, { [event.target.checked ? 'open' : 'close']: [id] });
  find(`[data-tutorial="${id}"]`)?.focus();
});

root.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (button?.dataset.role) {
    editing = null;
    role = button.dataset.role;
    draw();
    find(`[data-role="${role}"]`).focus();
    return;
  }
  if (button?.dataset.user) {
    editing = null;
    selected = button.dataset.user;
    draw();
    find(`[data-user="${selected}"]`).focus();
    await change('GET', `/${selected}`); // busca as notas mais novas
    return;
  }
  if (button?.dataset.level) {
    const { level } = button.dataset;
    const items = users.find(item => item.username === selected).tutorials.filter(item => item.level === level);
    await change('PUT', `/${selected}/tutorials`, { [items.every(item => item.released) ? 'close' : 'open']: items.map(item => item.id) });
    find(`[data-level="${level}"]`)?.focus();
    return;
  }
  const action = button?.dataset.do;
  if (!action) return;
  if (action === 'logout') { await send('POST', 'logout', {}).catch(() => {}); location.replace('entrar.html'); return; }
  if (action === 'more') { find('#people').insertAdjacentHTML('beforeend', personRow()); find('.person-row:last-child input').focus(); return; }
  if (action === 'less') { if (root.querySelectorAll('#people .person-row').length > 1) button.parentElement.remove(); else button.parentElement.querySelectorAll('input').forEach(input => { input.value = ''; }); return; }
  if (action === 'cancel') { editing = null; drawDetail(); return; }
  if (action === 'hide') { created = []; drawCreated(); return; }
  if (action === 'copy') {
    const text = created.map(item => `${item.name}: usuário ${item.username}, senha ${item.password}`).join('\n');
    button.textContent = await navigator.clipboard.writeText(text).then(() => 'Copiado!', () => 'Selecione e use Ctrl+C');
    return;
  }
  const user = users.find(item => item.username === selected);
  const path = `/${user.username}`;
  if (action === 'rename') { const name = prompt('Nome:', user.name); if (name?.trim()) await change('PATCH', path, { name }); }
  if (action === 'pause') await change('PUT', `${path}/active`, { active: !user.active });
  if (action === 'password') { editing = user.username; drawDetail(); find('#new-password input').focus(); }
  if (action === 'remove' && confirm(`Excluir ${user.name}${user.role === 'student' ? ', as notas e os projetos salvos' : ' e os projetos salvos'}?${user.role === 'teacher' && studentsOf(user.username).length ? ' Os alunos dele ficam sem professor.' : ''} Isso não pode ser desfeito.`)) await change('DELETE', path);
  if (action === 'all') await change('PUT', `${path}/tutorials`, { open: user.tutorials.map(item => item.id) });
  if (action === 'none') await change('PUT', `${path}/tutorials`, { close: user.tutorials.map(item => item.id) });
});

try {
  ({ me, users, quizzes } = await send('GET', 'panel/users'));
  showPanel();
} catch (error) {
  // Aluno volta para o editor; quem não entrou vê a tela de entrada.
  if (error.status === 401) location.replace('entrar.html');
  else if (error.status === 403) location.replace('../');
  else root.innerHTML = `<main class="entry"><p class="message" role="alert">${escape(error.message)}</p></main>`;
}
