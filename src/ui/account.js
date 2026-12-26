// Quem está usando o editor, e o que o banco guarda sobre essa pessoa.
import { send } from '../cloud/client.js';
import { escapeHtml } from './highlightLuau.js';

const toEntry = () => location.replace('pages/entrar.html');

export async function loadAccount() {
  try {
    return await send('GET', 'session');
  } catch (error) {
    if (error.status === 401) toEntry();
    else document.body.innerHTML = `<main class="closed-site"><h1>O CodeGator não abriu</h1><p>${escapeHtml(error.message)}</p></main>`;
    return null;
  }
}

// Cada pessoa tem o seu projeto, mesmo dividindo o computador. O do admin continua no lugar de sempre.
export const personalKey = (account, key) => (account.role === 'admin' ? key : `${key}:conta-${account.username}`);

export async function ask(method, path, body) {
  try { return await send(method, path, body); } catch (error) {
    if (error.status === 401) toEntry(); // o projeto já está salvo no navegador
    throw error;
  }
}

export function createLessons(account, readLanguage = () => 'pt') {
  const isStudent = account.role === 'student';
  let saving = Promise.resolve();
  const inLanguage = (path, language = readLanguage()) => (language === 'en' ? `${path}?lang=en` : path);
  const lessons = {
    open: [],
    locked: [],
    async refresh() {
      await saving;
      const language = readLanguage();
      const { tutorials, locked } = await ask('GET', inLanguage('tutorials', language));
      if (language === readLanguage()) Object.assign(lessons, { open: tutorials, locked }); // trocou de idioma no meio: vale o pedido novo
    },
    readIn: async language => (await ask('GET', inLanguage('tutorials', language))).tutorials,
    // Guarda até onde o aluno chegou.
    saveStep({ id, steps }) {
      const tutorial = lessons.open.find(item => item.id === id);
      if (!isStudent || !tutorial || steps <= tutorial.stepsDone) return;
      saving = saving.then(() => ask('POST', `tutorials/${id}/progress`, { steps })).then(() => { tutorial.stepsDone = steps; }, () => {});
    },
    async readEvaluation(id) { await saving; return ask('GET', inLanguage(`tutorials/${id}/evaluation`)); },
    sendEvaluation: (id, answers) => ask('POST', inLanguage(`tutorials/${id}/evaluation`), { answers }),
  };
  return lessons;
}

export async function leave() {
  await send('POST', 'logout', {});
  try { sessionStorage.clear(); } catch { /* sem armazenamento */ }
  toEntry();
}
