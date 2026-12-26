// Contas, tutoriais, notas, projetos e envio para o Studio, direto no Firebase.
// As telas pedem por endereço, como faziam com o servidor: handle('GET', 'tutorials').
// Aqui ficam a lógica e as mensagens. Quem impede um aluno de mexer no que não pode é o firestore.rules.
import { tutorials } from '../helper/tutorials.js';
import { tutorialsIn } from '../helper/tutorialsIn.js';
import { usesParent } from '../core/usesParent.js';
import { checkQuizFile, countRight, emptyWork, gradeOf, resultOf } from './results.js';
import { cleanUsername, isUsername, isValidPassword, shortestPassword, suggestUsername } from './usernames.js';

const NAME_LIMIT = 60;
const GROUP_LIMIT = 40;
const PROJECT_LIMIT = 50; // por pessoa
const PROJECT_SIZE = 400_000; // letras; o Firestore aceita até 1 MB por documento
const SOURCE_LIMIT = 190_000; // o Studio aceita quase 200 mil letras por script
const TRIES_LIMIT = 300;
const ROLES = ['student', 'teacher', 'admin'];
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sem 0/O, 1/I/L, que confundem
const CODE_SIZE = 8;

const cleanName = text => (typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '');
const stop = (status, message) => { throw Object.assign(new Error(message), { status }); };
// O Firebase entra com e-mail: o aluno usa só o usuário, e este endereço nunca recebe nada.
// example.com é reservado: ninguém pode ter esse endereço.
// O número muda quando o admin troca a senha, porque a troca cria outro login para a mesma pessoa.
const emailOf = (username, number) => `${username}-${number}@codegator.example.com`;

function shuffle(list) {
  const result = [...list];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}
const randomCode = () => {
  let code = '';
  while (code.length < CODE_SIZE) code += [...crypto.getRandomValues(new Uint8Array(16))].filter(byte => byte < 248).map(byte => CODE_LETTERS[byte % 31]).join('');
  return code.slice(0, CODE_SIZE);
};

export function createSchool({ auth, db, now = Date.now }) {
  const prepared = {};
  const tutorialsOf = language => (prepared[language] ??= tutorialsIn(language));
  const keys = new Map(); // gabaritos que esta pessoa já pode ver
  let username = null; // de quem está usando esta página
  let people = new Map(); // painel: usuário → ficha
  let works = new Map(); // painel: usuário → etapas e respostas

  /* ---------- Quem está usando ---------- */
  async function readMe() {
    const uid = await auth.current();
    if (!uid) return null;
    username ??= (await db.get(`accounts/${uid}`))?.username ?? null;
    // Conta excluída ou com senha trocada: as regras já não deixam ler a ficha.
    const user = username && await db.get(`users/${username}`).catch(error => { if (error.status === 403) return null; throw error; });
    return user && user.uid === uid ? { username, ...user } : null;
  }
  async function needMe(...roles) {
    const user = await readMe();
    if (!user?.active) { await forget(); stop(401, user ? 'Seu acesso está pausado. Fale com o admin.' : 'Entre com o seu usuário e senha para continuar.'); }
    if (roles.length && !roles.includes(user.role)) stop(403, 'Seu tipo de conta não pode fazer isso.');
    return user;
  }
  async function forget() { username = null; keys.clear(); people = new Map(); works = new Map(); await auth.signOut(); }
  const checkNew = (name, password, role) => {
    if (!name || name.length > NAME_LIMIT) stop(400, `Cada nome precisa ter de 1 a ${NAME_LIMIT} letras.`);
    if (!isValidPassword(password, role)) stop(400, `A senha de ${name} precisa ter pelo menos ${shortestPassword(role)} caracteres.`);
  };
  // Cria o login no Firebase. Se o e-mail já foi usado, tenta o número seguinte.
  async function createLogin(create, name, password, number = 1) {
    for (;; number += 1) {
      try { return { uid: await create(emailOf(name, number), password), number }; } catch (error) { if (error.code !== 'auth/email-already-in-use') throw error; }
    }
  }
  const newUser = ({ uid, name, role, group = '', teacher = '' }) => ({ uid, name, role, active: true, group, teacher, released: [] });

  /* ---------- Entrada ---------- */
  const entry = {
    'GET session': async () => { const { role, username: mine, name } = await needMe(); return { role, username: mine, name }; },
    async 'GET setup'() {
      // Qualquer visitante pode ler isto: se o banco recusar, as regras ainda não foram publicadas.
      const setup = await db.get('config/setup').catch(error => (error.status === 403 ? stop(503, 'O banco recusou o acesso. Crie o Firestore Database e publique o conteúdo de firestore.rules no Console do Firebase e confira o projectId.') : Promise.reject(error)));
      return { ready: Boolean(setup) };
    },
    async 'POST setup'({ body }) {
      const [mine, name] = [cleanUsername(body.username), cleanName(body.name)];
      if (await db.get('config/setup')) stop(409, 'O primeiro admin já foi criado.');
      if (!isUsername(mine)) stop(400, 'O usuário precisa ter de 2 a 30 letras ou números, sem espaço.');
      checkNew(name, body.password, 'admin');
      const { uid, number } = await createLogin(auth.signUp, mine, body.password);
      await db.commit([
        { set: 'config/setup', data: { uid, username: mine } },
        { set: `accounts/${uid}`, data: { username: mine } },
        { set: `users/${mine}`, data: newUser({ uid, name, role: 'admin' }) },
        { set: `logins/${mine}`, data: { number } },
      ]);
      username = mine;
      return { role: 'admin' };
    },
    async 'POST login'({ body }) {
      const typed = cleanUsername(body.username);
      const login = isUsername(typed) && await db.get(`logins/${typed}`);
      if (!login) stop(403, 'Usuário ou senha errados.');
      username = null;
      keys.clear();
      await auth.signIn(emailOf(typed, login.number), String(body.password ?? ''));
      const user = await readMe();
      if (!user) { await forget(); stop(403, 'Usuário ou senha errados.'); }
      if (!user.active) { await forget(); stop(403, 'Seu acesso está pausado. Fale com o admin.'); }
      return { role: user.role };
    },
    async 'POST password'({ body }) {
      const { role } = await needMe();
      if (!isValidPassword(body.password, role)) stop(400, `A senha nova precisa ter pelo menos ${shortestPassword(role)} caracteres.`);
      await auth.changePassword(String(body.current ?? ''), body.password);
      return { role };
    },
    'POST logout': async () => { await forget(); return { ok: true }; },
  };

  /* ---------- Tutoriais e avaliações ---------- */
  const isOpen = (user, id) => user.role !== 'student' || user.released.includes(id);
  const readKey = async id => { if (!keys.has(id)) { const key = await db.get(`keys/${id}`); if (key) keys.set(id, key); } return keys.get(id); };
  async function myWork(user) {
    if (user.role !== 'student') return emptyWork();
    const work = await db.get(`work/${user.username}`) ?? emptyWork();
    await Promise.all(work.done.map(readKey));
    return work;
  }
  async function openTutorial(id, language, say) {
    const user = await needMe();
    const tutorial = tutorialsOf(language).find(item => item.id === id);
    if (!tutorial) stop(404, say('Esse tutorial não existe.', 'That tutorial does not exist.'));
    if (!isOpen(user, id)) stop(403, say('O professor ainda não liberou esse tutorial.', 'Your teacher has not unlocked this tutorial yet.'));
    return { user, tutorial };
  }
  async function openQuiz(id, language, say) {
    const { user, tutorial } = await openTutorial(id, language, say);
    const work = await myWork(user);
    if (user.role === 'student' && resultOf(work, keys, id).stepsDone < tutorial.steps.length) stop(403, say('Termine as etapas do tutorial antes da avaliação.', 'Finish the steps of the tutorial before the quiz.'));
    const quiz = await db.get(`quizzes/${id}`);
    if (!quiz) stop(404, say('Essa avaliação ainda não está no banco. Avise o admin.', 'This quiz is not in the database yet. Tell the admin.'));
    return { user, tutorial, work, questions: quiz[language] };
  }

  const lessons = {
    async 'GET tutorials'({ language }) {
      const user = await needMe();
      const work = await myWork(user);
      const all = tutorialsOf(language);
      return {
        tutorials: all.filter(({ id }) => isOpen(user, id)).map(tutorial => ({ ...tutorial, ...resultOf(work, keys, tutorial.id) })),
        locked: all.filter(({ id }) => !isOpen(user, id)).map(({ id, level, key, title }) => ({ id, level, key, title, ...resultOf(work, keys, id) })),
      };
    },
    async 'POST tutorials/:id/progress'({ id, body, language, say }) {
      const { user, tutorial } = await openTutorial(id, language, say);
      const { steps } = body;
      if (!Number.isInteger(steps) || steps < 1 || steps > tutorial.steps.length) stop(400, 'Etapa inválida.');
      if (user.role === 'student' && steps > ((await db.get(`work/${user.username}`))?.steps[id] ?? 0)) await db.commit([{ merge: `work/${user.username}`, data: { steps: { [id]: steps } } }]);
      return { ok: true };
    },
    async 'GET tutorials/:id/evaluation'({ id, language, say }) {
      const { tutorial, questions } = await openQuiz(id, language, say);
      return { title: tutorial.title, questions: questions.map(({ ask, options }) => ({ ask, options: shuffle(options) })) };
    },
    async 'POST tutorials/:id/evaluation'({ id, body, language, say }) {
      const { user, tutorial, work, questions } = await openQuiz(id, language, say);
      const answers = Array.isArray(body.answers) ? questions.map(({ options }, index) => options.indexOf(body.answers[index])) : [];
      if (!answers.length || answers.includes(-1)) stop(400, say('Responda todas as perguntas.', 'Answer all the questions.'));
      if (user.role === 'student') {
        if (work.log.length >= TRIES_LIMIT) stop(400, say('Você já fez avaliações demais. Fale com o professor.', 'You have taken too many quizzes. Talk to your teacher.'));
        await db.commit([{ update: `work/${user.username}`, data: { log: [...work.log, { t: id, a: answers, at: now() }], done: [...new Set([...work.done, id])] } }]);
      }
      // O gabarito só abre depois que a resposta foi gravada.
      const { right, step } = await readKey(id);
      const checked = questions.map(({ ask, options }, index) => ({ ask, answer: options[answers[index]], right: answers[index] === right[index], review: `${say('Etapa', 'Step')} ${step[index]}: ${tutorial.steps[step[index] - 1].title}` }));
      return { grade: gradeOf(answers, right), correct: countRight(answers, right), total: right.length, checked };
    },
  };

  /* ---------- Projetos: a lista fica separada dos blocos, para abrir rápido ---------- */
  const checkProject = (id, say) => { if (!/^[\w-]{8,60}$/.test(id)) stop(400, say('Projeto inválido.', 'Invalid project.')); };
  const listProjects = async owner => (await db.list(`users/${owner}/projects`)).map(({ id, title, blocks, updated }) => ({ id, title, blocks, updated }));
  const projects = {
    async 'GET projects'() {
      const { username: mine } = await needMe();
      return { projects: (await listProjects(mine)).sort((a, b) => b.updated - a.updated), limit: PROJECT_LIMIT };
    },
    async 'GET projects/:id'({ id, say }) {
      checkProject(id, say);
      const { username: mine } = await needMe();
      const [project, content] = await Promise.all([db.get(`users/${mine}/projects/${id}`), db.get(`users/${mine}/trees/${id}`)]);
      if (!project || !content) stop(404, say('Esse projeto não está mais na sua conta.', 'That project is no longer in your account.'));
      return { id, ...project, tree: JSON.parse(content.tree) };
    },
    async 'PUT projects/:id'({ id, body, say }) {
      checkProject(id, say);
      const { username: mine } = await needMe();
      const { tree, blocks, base = null } = body;
      const title = cleanName(body.title).slice(0, NAME_LIMIT);
      if (!title || !Array.isArray(tree) || !Number.isInteger(blocks) || blocks < 0) stop(400, say('Não entendi esse projeto.', 'I did not understand that project.'));
      const text = JSON.stringify(tree);
      if (text.length > PROJECT_SIZE) stop(413, say('Esse projeto é grande demais para a conta. Baixe o arquivo ou divida em dois.', 'That project is too big for the account. Download the file or split it in two.'));
      if (base === null) {
        const list = await listProjects(mine);
        if (list.length >= PROJECT_LIMIT && !list.some(item => item.id === id)) stop(400, say(`Sua conta já tem ${PROJECT_LIMIT} projetos. Exclua um para salvar este.`, `Your account already has ${PROJECT_LIMIT} projects. Delete one to save this one.`));
      }
      const updated = Math.max(now(), (Number(base) || 0) + 1);
      const saved = await db.commitIf(`users/${mine}/projects/${id}`, old => !old || old.updated === base, [
        { set: `users/${mine}/projects/${id}`, data: { title, blocks, updated } },
        { set: `users/${mine}/trees/${id}`, data: { tree: text } },
      ]);
      if (!saved) stop(409, say('Esse projeto foi salvo em outro lugar depois.', 'That project was saved somewhere else later.'));
      return { updated };
    },
    async 'DELETE projects/:id'({ id, say }) {
      checkProject(id, say);
      const { username: mine } = await needMe();
      await db.commit([{ delete: `users/${mine}/projects/${id}` }, { delete: `users/${mine}/trees/${id}` }]);
      return { ok: true };
    },
  };

  /* ---------- Studio: o plugin lê o último script pelo código do aluno ---------- */
  async function studioCode(mine, renew = false) {
    const old = (await db.get(`studioCodes/${mine}`))?.code;
    if (old && !renew) return old;
    const code = randomCode();
    await db.commit([...(old ? [{ delete: `studio/${old}` }] : []), { set: `studioCodes/${mine}`, data: { code } }]);
    return code;
  }
  const isScript = (key, kind) => /^[\w-]{8,60}$/.test(key) && ['Script', 'LocalScript'].includes(kind);
  const describeOpen = ({ key, kind, name }, needsParent) => ({ key, kind, name: cleanName(name).slice(0, NAME_LIMIT) || 'CodeGator', needsParent });
  const studio = {
    // Qual script está aberto no editor: o plugin mostra e deixa escolher o lugar dele.
    async 'POST studio/open'({ body, language }) {
      const { username: mine, name } = await needMe();
      if (!isScript(body.key, body.kind)) stop(400, 'Não entendi esse script.');
      await db.commit([{ merge: `studio/${await studioCode(mine)}`, data: { owner: mine, name, language, open: describeOpen(body, body.needsParent === true) } }]);
      return { ok: true };
    },
    'GET studio': async () => ({ code: await studioCode((await needMe()).username) }),
    'POST studio/new-code': async () => ({ code: await studioCode((await needMe()).username, true) }),
    async 'POST studio/send'({ body, language, say }) {
      const { username: mine, name: owner } = await needMe();
      const { source, key, kind } = body;
      if (typeof source !== 'string' || !source.trim() || !isScript(key, kind)) stop(400, say('Não entendi esse script.', 'I did not understand that script.'));
      if (source.length > SOURCE_LIMIT) stop(413, say('Esse script é grande demais para o Studio.', 'That script is too big for Studio.'));
      const code = await studioCode(mine);
      const open = describeOpen(body, usesParent(source));
      await db.commit([{ set: `studio/${code}`, data: { owner: mine, name: owner, language, open, script: { ...open, source }, sent: String(now()) } }]);
      return { code };
    },
  };

  /* ---------- Painel ---------- */
  const isMine = (user, teacher) => user.role === 'student' && user.teacher === teacher;
  function describe(name) {
    const user = people.get(name);
    const base = { username: name, name: user.name, role: user.role, active: user.active };
    if (user.role !== 'student') return { ...base, tutorials: [] };
    return { ...base, group: user.group, teacher: user.teacher,
      tutorials: tutorials.map(({ id, level, title, steps }) => ({ id, level, title, steps: steps.length, released: user.released.includes(id), ...resultOf(works.get(name), keys, id) })) };
  }
  const panelData = me => ({ me: { role: me.role, username: me.username }, users: [...people.keys()].map(describe).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')), quizzes: keys.size });
  const readWork = async name => works.set(name, await db.get(`work/${name}`) ?? emptyWork());
  async function readPeople(me) {
    const list = me.role === 'admin' ? await db.list('users') : await db.list('users', ['teacher', me.username]);
    people = new Map(list.filter(user => me.role === 'admin' || isMine(user, me.username)).map(({ id, ...user }) => [id, user]));
    works = new Map();
    await Promise.all([...people].filter(([, user]) => user.role === 'student').map(([name]) => readWork(name)));
    if (!keys.size) for (const { id, ...key } of await db.list('keys')) keys.set(id, key);
  }
  // Busca a ficha na hora: outra pessoa pode ter mexido nela.
  async function target(me, name) {
    const user = isUsername(name) ? await db.get(`users/${name}`).catch(error => { if (error.status === 403) return null; throw error; }) : null;
    if (!user || (me.role !== 'admin' && !isMine(user, me.username))) { people.delete(name); stop(404, me.role === 'admin' ? 'Essa pessoa não está mais no cadastro.' : 'Esse aluno não está na sua lista.'); }
    people.set(name, user);
    return user;
  }
  async function change(name, data) { await db.commit([{ update: `users/${name}`, data }]); people.set(name, { ...people.get(name), ...data }); }
  async function readClass({ group, teacher = '' }) {
    const cleanGroup = cleanName(group);
    if (cleanGroup.length > GROUP_LIMIT) stop(400, `A turma pode ter até ${GROUP_LIMIT} letras.`);
    if (teacher && (!isUsername(teacher) || (await db.get(`users/${teacher}`))?.role !== 'teacher')) stop(400, 'Esse professor não está no cadastro.');
    return { group: cleanGroup, teacher };
  }
  const notMyself = (me, name) => { if (me.username === name) stop(400, 'Você não pode pausar nem excluir a sua própria conta.'); };

  const panel = {
    async 'GET panel/users'() { const me = await needMe('teacher', 'admin'); await readPeople(me); return panelData(me); },
    // Só as notas de uma pessoa: gasta bem menos leituras que a lista inteira.
    async 'GET panel/users/:id'({ id }) {
      const me = await needMe('teacher', 'admin');
      if ((await target(me, id)).role === 'student') await readWork(id);
      return panelData(me);
    },
    async 'PUT panel/users/:id/tutorials'({ id, body: { open = [], close = [] } }) {
      const me = await needMe('teacher', 'admin');
      const user = await target(me, id);
      if (user.role !== 'student') stop(400, 'Só alunos precisam de liberação.');
      if (![open, close].every(list => Array.isArray(list) && list.every(item => tutorials.some(tutorial => tutorial.id === item)))) stop(400, 'Lista de tutoriais inválida.');
      await change(id, { released: [...new Set([...user.released, ...open])].filter(item => !close.includes(item)) });
      return panelData(me);
    },
    async 'POST panel/users'({ body }) {
      const me = await needMe('admin');
      const { role } = body;
      const list = Array.isArray(body.people) ? body.people.map(person => ({ name: cleanName(person?.name), password: person?.password })) : [];
      if (!ROLES.includes(role)) stop(400, 'Escolha o tipo de conta.');
      if (!list.length || list.length > 100) stop(400, 'Cadastre de 1 a 100 pessoas por vez.');
      list.forEach(({ name, password }) => checkNew(name, password, role));
      const link = role === 'student' ? await readClass(body) : {};
      const taken = new Set((await db.list('users')).map(user => user.id));
      const created = [];
      let problem = '';
      for (const { name, password } of list) {
        const id = suggestUsername(name, taken);
        taken.add(id);
        try {
          const { uid, number } = await createLogin(auth.createOther, id, password);
          const user = newUser({ uid, name, role, ...link });
          await db.commit([
            { set: `users/${id}`, data: user }, { set: `accounts/${uid}`, data: { username: id } }, { set: `logins/${id}`, data: { number } },
            ...(role === 'student' ? [{ set: `work/${id}`, data: emptyWork() }] : []),
          ]);
          people.set(id, user);
          created.push({ username: id, name, role, password });
        } catch (error) {
          // Quem já foi criado continua valendo: a senha precisa aparecer.
          if (!created.length) throw error;
          problem = `Cadastrei ${created.length} de ${list.length}. Parou em ${name}: ${error.message}`;
          break;
        }
      }
      return { ...panelData(me), created, problem };
    },
    async 'PATCH panel/users/:id'({ id, body }) {
      const me = await needMe('admin');
      await target(me, id);
      const name = cleanName(body.name);
      if (!name || name.length > NAME_LIMIT) stop(400, `O nome precisa ter de 1 a ${NAME_LIMIT} letras.`);
      await change(id, { name });
      return panelData(me);
    },
    async 'PUT panel/users/:id/active'({ id, body }) {
      const me = await needMe('admin');
      notMyself(me, id);
      await target(me, id);
      if (typeof body.active !== 'boolean') stop(400, 'Não entendi esse pedido.');
      await change(id, { active: body.active });
      return panelData(me);
    },
    async 'POST panel/users/:id/password'({ id, body: { password } }) {
      const me = await needMe('admin');
      if (id === me.username) stop(400, 'Para a sua conta, use "Trocar minha senha".');
      const { name, role, uid: oldUid } = await target(me, id);
      checkNew(name, password, role);
      const { number: old = 0 } = await db.get(`logins/${id}`) ?? {};
      const { uid, number } = await createLogin(auth.createOther, id, password, old + 1);
      // O login antigo perde o acesso na mesma hora, porque a conta dele deixa de existir.
      await db.commit([{ update: `users/${id}`, data: { uid } }, { set: `accounts/${uid}`, data: { username: id } }, { delete: `accounts/${oldUid}` }, { set: `logins/${id}`, data: { number } }]);
      people.set(id, { ...people.get(id), uid });
      return { ...panelData(me), created: [{ username: id, name, role, password }] };
    },
    async 'PUT panel/users/:id/class'({ id, body }) {
      const me = await needMe('admin');
      if ((await target(me, id)).role !== 'student') stop(400, 'Só alunos têm turma e professor.');
      await change(id, await readClass(body));
      return panelData(me);
    },
    async 'DELETE panel/users/:id'({ id }) {
      const me = await needMe('admin');
      notMyself(me, id);
      const user = await target(me, id);
      if (user.role === 'teacher') for (const student of await db.list('users', ['teacher', id])) { people.set(student.id, people.get(student.id) ?? student); await change(student.id, { teacher: '' }); }
      const [saved, code] = [await db.list(`users/${id}/projects`), (await db.get(`studioCodes/${id}`))?.code];
      await db.commit([
        ...saved.flatMap(project => [{ delete: `users/${id}/projects/${project.id}` }, { delete: `users/${id}/trees/${project.id}` }]),
        ...(code ? [{ delete: `studio/${code}` }, { delete: `studioCodes/${id}` }] : []),
        { delete: `work/${id}` }, { delete: `logins/${id}` }, { delete: `accounts/${user.uid}` }, { delete: `users/${id}` },
      ]);
      people.delete(id);
      works.delete(id);
      return panelData(me);
    },
    async 'POST panel/quizzes'({ body }) {
      const me = await needMe('admin');
      const problem = checkQuizFile(body, tutorials);
      if (problem) stop(400, problem);
      await db.commit(tutorials.flatMap(({ id }) => [{ set: `quizzes/${id}`, data: body.quizzes[id] }, { set: `keys/${id}`, data: body.keys[id] }]));
      keys.clear();
      for (const { id } of tutorials) keys.set(id, body.keys[id]);
      return panelData(me);
    },
  };

  /* ---------- Do endereço para a função ---------- */
  const routes = Object.entries({ ...entry, ...lessons, ...projects, ...studio, ...panel }).map(([route, work]) => {
    const [method, path] = route.split(' ');
    return { method, pattern: new RegExp(`^${path.replace(':id', '([^/]+)')}$`), work };
  });
  return async function handle(method, url, body = {}) {
    const [path, query = ''] = url.replace(/^\/?(api\/)?/, '').split('?');
    const language = new URLSearchParams(query).get('lang') === 'en' ? 'en' : 'pt';
    const say = (pt, en) => (language === 'en' ? en : pt);
    for (const route of routes) {
      const found = route.method === method && route.pattern.exec(path);
      if (found) return route.work({ id: found[1], body, language, say });
    }
    return stop(404, 'Não entendi esse pedido.');
  };
}
