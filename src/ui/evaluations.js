// Janela com o nome do aluno, os tutoriais dele e as avaliações.
import { leave } from './account.js';
import { escapeHtml } from './highlightLuau.js';
import { levels } from '../core/tutorialLevels.js';
import { levelName } from '../helper/content.js';

const byLevel = list => [...new Set(list.map(item => item.level))].map(level => [level, list.filter(item => item.level === level)]);

export function startEvaluations({ button, modal, account, lessons, readLanguage, onOpenTutorial, onGuide }) {
  const say = (pt, en) => (readLanguage() === 'en' ? en : pt);
  const number = value => value.toLocaleString(say('pt-BR', 'en-US'), { minimumFractionDigits: 1 });
  const isStudent = account.role === 'student';
  const find = selector => modal.querySelector(selector);
  let current = null;

  button.textContent = account.name;
  const refresh = () => { button.title = `${account.name}: ${say('minhas avaliações', 'my quizzes')}`; };
  refresh();

  function frame(title, content) {
    modal.innerHTML = `<div class="evaluation-panel"><div class="code-modal-head"><h2 tabindex="-1">${escapeHtml(title)}</h2><button type="button" class="icon-btn" data-do="close" title="${say('Fechar', 'Close')}" aria-label="${say('Fechar', 'Close')}">×</button></div><p class="evaluation-error" role="alert"></p>${content}</div>`;
    find('h2').focus();
  }
  const fail = error => { find('.evaluation-error').textContent = error.message; };

  function describe(item) {
    if (item.best !== null) return `${say('Nota', 'Grade')} ${number(item.best)}${item.attempts > 1 ? ` (${item.attempts} ${say('tentativas', 'tries')})` : ''}`;
    if (item.stepsDone >= item.steps.length) return say('Pronto para a avaliação', 'Ready for the quiz');
    return item.stepsDone ? say(`Etapa ${item.stepsDone} de ${item.steps.length}`, `Step ${item.stepsDone} of ${item.steps.length}`) : say('Ainda não começou', 'Not started yet');
  }

  function showList() {
    current = null;
    const graded = [...lessons.open, ...lessons.locked].filter(item => item.best !== null);
    const average = graded.length ? `<p class="evaluation-average">${say('Sua média', 'Your average')}: <b>${number(Math.round(graded.reduce((sum, item) => sum + item.best, 0) / graded.length * 10) / 10)}</b></p>` : '';
    const openRow = item => {
      const ready = !isStudent || item.stepsDone >= item.steps.length;
      return `<li><div><b>${escapeHtml(item.title)}</b><span>${isStudent ? describe(item) : say('Prévia: a nota não é guardada', 'Preview: the grade is not saved')}</span></div><button type="button" class="secondary-btn" data-tutorial="${item.id}">${say('Ler', 'Read')}</button><button type="button" class="secondary-btn" data-guide-lesson="${item.id}">${say('Passo a passo', 'Step by step')}</button>${ready ? `<button type="button" class="primary-btn" data-evaluation="${item.id}">${item.best === null ? say('Fazer avaliação', 'Take the quiz') : say('Tentar de novo', 'Try again')}</button>` : ''}</li>`;
    };
    const lockedRow = item => `<li class="is-locked"><div><b>🔒 ${escapeHtml(item.title)}</b><span>${item.best === null ? say('O professor ainda vai liberar', 'Your teacher will unlock it later') : `${say('Nota', 'Grade')} ${number(item.best)}`}</span></div></li>`;
    const all = byLevel([...lessons.open, ...lessons.locked]).sort(([a], [b]) => levels.indexOf(a) - levels.indexOf(b));
    const groups = all.map(([level, items]) => {
      const graded = items.filter(item => item.best !== null).length;
      return `<section class="evaluation-level"><h3>${escapeHtml(levelName(level, readLanguage()))}${isStudent ? `<span>${say(`${graded} de ${items.length} com nota`, `${graded} of ${items.length} graded`)}</span>` : ''}</h3><ul class="evaluation-list">${items.map(item => (lessons.open.includes(item) ? openRow(item) : lockedRow(item))).join('')}</ul></section>`;
    }).join('');
    frame(isStudent ? say(`Avaliações de ${account.name}`, `${account.name}'s quizzes`) : say('Avaliações', 'Quizzes'), `${average}${groups}
      <div class="evaluation-foot"><a class="secondary-btn" href="pages/senha.html">${say('Trocar minha senha', 'Change my password')}</a>${isStudent ? '' : `<a class="secondary-btn" href="pages/painel.html">${say('Abrir o painel', 'Open the panel')}</a>`}<button type="button" class="secondary-btn" data-do="leave">${say('Sair da conta', 'Sign out')}</button></div>`);
  }

  async function open() {
    modal.hidden = false;
    frame(say('Avaliações', 'Quizzes'), `<p>${say('Carregando…', 'Loading…')}</p>`);
    try { await lessons.refresh(); showList(); } catch (error) { fail(error); }
  }

  async function startEvaluation(id) {
    modal.hidden = false;
    if (!modal.firstElementChild) frame(say('Avaliação', 'Quiz'), `<p>${say('Carregando…', 'Loading…')}</p>`);
    try {
      const { title, questions } = await lessons.readEvaluation(id);
      current = id;
      frame(`${say('Avaliação', 'Quiz')}: ${title}`, `<form>${questions.map(({ ask, options }, index) => `<fieldset><legend>${index + 1}. ${escapeHtml(ask)}</legend>${options.map(option => `<label><input type="radio" name="q${index}" value="${escapeHtml(option)}" required /> ${escapeHtml(option)}</label>`).join('')}</fieldset>`).join('')}
        <div class="evaluation-foot"><button type="button" class="secondary-btn" data-do="list">${say('Voltar', 'Back')}</button><button class="primary-btn">${say('Entregar', 'Hand in')}</button></div></form>`);
    } catch (error) { fail(error); }
  }

  function showResult({ grade, correct, total, checked }) {
    const wrong = checked.filter(item => !item.right);
    frame(`${say('Sua nota', 'Your grade')}: ${number(grade)}`, `<p>${escapeHtml(account.name)}, ${say('você acertou', 'you got')} ${correct} ${say('de', 'out of')} ${total}${say('', ' right')}. ${wrong.length ? say('Reveja as etapas abaixo e tente de novo. Vale a sua melhor nota.', 'Look at the steps below again and try once more. Your best grade counts.') : say('Parabéns, você entendeu tudo! 🎉', 'Well done, you understood everything! 🎉')}</p>
      <ul class="evaluation-list">${checked.map(item => `<li><div><b>${item.right ? '✅' : '❌'} ${escapeHtml(item.ask)}</b><span>${say('Você respondeu', 'You answered')}: ${escapeHtml(item.answer)}${item.right ? '' : `. ${say('Reveja a', 'Look again at')} ${escapeHtml(item.review)}`}</span></div></li>`).join('')}</ul>
      <div class="evaluation-foot"><button type="button" class="secondary-btn" data-do="list">${say('Ver todas', 'See all')}</button>${wrong.length ? `<button type="button" class="primary-btn" data-evaluation="${current}">${say('Tentar de novo', 'Try again')}</button>` : ''}</div>`);
  }

  function close() { modal.hidden = true; modal.innerHTML = ''; button.focus(); }

  button.onclick = open;
  modal.addEventListener('click', event => {
    const target = event.target.closest('button');
    if (!target) return;
    if (target.dataset.evaluation) startEvaluation(target.dataset.evaluation);
    if (target.dataset.tutorial) { const lesson = lessons.open.find(item => item.id === target.dataset.tutorial); close(); onOpenTutorial(lesson); }
    if (target.dataset.guideLesson) { close(); onGuide(target.dataset.guideLesson); }
    if (target.dataset.do === 'close') close();
    if (target.dataset.do === 'list') open();
    if (target.dataset.do === 'leave') leave().catch(fail);
  });
  modal.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = event.submitter;
    if (submit) submit.disabled = true;
    const answers = [...new FormData(event.target).values()];
    try { showResult(await lessons.sendEvaluation(current, answers)); } catch (error) { fail(error); if (submit) submit.disabled = false; }
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !modal.hidden) close(); });

  return { startEvaluation, refresh };
}
