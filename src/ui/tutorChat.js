// Janela de conversa com o ByteGator. Todas as respostas são textos prontos de src/helper/.
import { gamePlans } from '../helper/gamePlans.js';
import { createLocalTutor } from '../helper/localTutor.js';
import { recipes } from '../helper/recipes.js';
import { speechParts, speechText, spokenText } from '../helper/speechParts.js';
import { personalKey } from './account.js';
import { escapeHtml, highlightLuau } from './highlightLuau.js';
import { createRecordedVoice } from './recordedVoice.js';

const VOICE_KEY = 'roblox-lua-builder:tutor-voice';
const MISSIONS_KEY = 'roblox-lua-builder:missions';
const TEXTS = {
  pt: {
    open: 'ByteGator', title: 'ByteGator, seu ajudante', close: 'Fechar', voice: 'Ler em voz alta', voiceNote: 'Voz gerada por computador', restart: 'Nova conversa',
    notice: 'O ByteGator é um programa com respostas prontas, não uma pessoa.',
    hello: 'Oi! Eu sou o ByteGator. Vejo os blocos do seu script e ajudo você a criar jogos. O que vamos fazer?',
    ask: ['Quero criar algo', 'Tutoriais', 'Explique meu script', 'O que está errado?', 'Me dê um desafio'],
    placeholder: 'Escreva sua pergunta', send: 'Enviar',
    speech: 'pt-BR',
  },
  en: {
    open: 'ByteGator', title: 'ByteGator, your helper', close: 'Close', voice: 'Read aloud', voiceNote: 'Computer-generated voice', restart: 'New chat',
    notice: 'ByteGator is a program with ready-made answers, not a person.',
    hello: 'Hi! I am ByteGator. I can see your blocks and help you build games. What shall we do?',
    ask: ['I want to make something', 'Tutorials', 'Explain my script', 'What is wrong?', 'Give me a challenge'],
    placeholder: 'Type your question', send: 'Send',
    speech: 'en-US',
  },
};

function readProgress(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    const plan = saved?.plan;
    const known = gamePlans.some(item => item.id === plan?.game) && Array.isArray(plan.steps) && plan.steps.every(id => recipes.some(item => item.id === id)) && Number.isInteger(plan.done);
    return { done: Array.isArray(saved?.done) ? saved.done : [], current: saved?.current ?? null, plan: known ? plan : null };
  } catch { return { done: [], current: null }; }
}
const inline = text => escapeHtml(text).replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');

// Aceita só negrito e código. O resto da resposta entra como texto comum.
export function formatReply(text) {
  return String(text).split(/```/).map((part, index) => (index % 2
    ? `<pre>${highlightLuau(part.replace(/^(?:lua|luau)?[^\S\n]*\n/i, '').trimEnd())}</pre>`
    : part.trim() && `<p>${inline(part.trim())}</p>`)).join('');
}

// Voz de filhote: um pouco mais fina (1 é a normal). Acima de 1.3 as vozes do Windows soam robóticas.
export const VOICE_STYLE = { pitch: 1.25, rate: 1.05 };
// Da mais jovem para a mais adulta. Os navegadores não informam idade, só o nome.
const YOUNG_VOICES = [/\b(leticia|letícia|ana)\b/i, /\bthalita\b/i, /\b(francisca|maria|luciana|jenny|aria|zira|samantha)\b/i, /female|google/i];
export function pickVoice(voices, language) {
  const same = voices.filter(voice => voice.lang.replace('_', '-').toLowerCase().startsWith(language.slice(0, 2).toLowerCase()));
  const rank = voice => {
    const age = YOUNG_VOICES.findIndex(names => names.test(voice.name));
    // As vozes naturais do Edge soam como gente, mas mandam o texto lido para a Microsoft (o dono do site autorizou).
    // Depois vêm as do próprio computador e, por último, as outras da internet.
    return (/natural/i.test(voice.name) ? 0 : voice.localService ? 100 : 200) + (voice.lang.replace('_', '-').toLowerCase() === language.toLowerCase() ? 0 : 10) + (age < 0 ? YOUNG_VOICES.length : age);
  };
  return same.sort((a, b) => rank(a) - rank(b))[0] || null;
}

const storage = {
  get(area, key) { try { return area().getItem(key) || ''; } catch { return ''; } },
  set(area, key, value) { try { area().setItem(key, value); } catch { /* sem armazenamento */ } },
};

export function startTutorChat({ account, lessons, onEvaluation, onGuide, button, panel, readProject, readLanguage, onSelect, onAddBlock, onAddRecipe }) {
  let messages = [];
  let waiting = false;
  const progressKey = personalKey(account, MISSIONS_KEY);
  const local = createLocalTutor(readProgress(progressKey), readLanguage);
  let shownLanguage = readLanguage();
  let voice = storage.get(() => localStorage, VOICE_KEY) === '1';
  const t = () => TEXTS[readLanguage()] || TEXTS.pt;
  const find = selector => panel.querySelector(selector);

  if ('speechSynthesis' in window) speechSynthesis.getVoices(); // a primeira chamada só manda o navegador carregar a lista
  const hush = () => { recorded.stop(); if ('speechSynthesis' in window) speechSynthesis.cancel(); };
  const recorded = createRecordedVoice();
  function speak(text) {
    if (!voice || panel.hidden) return;
    hush();
    if (t().speech !== 'pt-BR') { speakWithBrowser(speechText(text)); return; }
    recorded.play(speechParts(text), (part, done) => speakWithBrowser(spokenText(part), done));
  }
  // Voz do navegador: para o que não foi gravado, como valores do script do aluno.
  function speakWithBrowser(words, done = () => {}, onlyLocal = false) {
    if (!('speechSynthesis' in window)) { done(); return; }
    const language = t().speech;
    const speech = new SpeechSynthesisUtterance(words);
    speech.lang = language;
    const young = pickVoice(speechSynthesis.getVoices().filter(item => !onlyLocal || item.localService), language);
    if (young) speech.voice = young;
    Object.assign(speech, VOICE_STYLE);
    speech.onend = done;
    speech.onerror = event => {
      if (['canceled', 'interrupted', 'not-allowed'].includes(event.error)) return;
      // Sem internet, a voz natural falha: repete com a voz do computador.
      if (young && !young.localService) speakWithBrowser(words, done, true); else done();
    };
    speechSynthesis.speak(speech);
  }

  function draw() {
    const text = t();
    const draft = find('textarea')?.value || '';
    panel.setAttribute('aria-label', text.title);
    panel.innerHTML = `
      <div class="tutor-head"><img src="images/bytegator.webp" alt="" width="44" height="44" /><h2>${text.title}</h2><button type="button" class="icon-btn" data-tutor="close" title="${text.close}" aria-label="${text.close}">×</button></div>
      <p class="tutor-notice">${text.notice}</p>
      <div class="tutor-log" role="log" tabindex="0" aria-label="${text.title}"></div>
      <p class="tutor-status" role="status"></p>
      <form><textarea rows="2" maxlength="600" placeholder="${text.placeholder}" aria-label="${text.placeholder}"></textarea><button type="submit" class="primary-btn">${text.send}</button></form>
      <div class="tutor-foot"><label title="${text.voiceNote}"><input type="checkbox" data-tutor="voice" ${voice ? 'checked' : ''} /> ${text.voice}</label><button type="button" class="tool-btn" data-tutor="restart">${text.restart}</button></div>`;
    find('textarea').value = draft;
    drawLog();
    drawState();
  }

  const bubble = ({ role, content }) => (role === 'user'
    ? `<div class="tutor-msg is-user"><p>${escapeHtml(content)}</p></div>`
    : `<div class="tutor-msg">${formatReply(content)}</div>`);
  const buttons = actions => `<div class="tutor-ask">${actions.map((action, index) => `<button type="button" class="secondary-btn" data-action="${index}">${escapeHtml(action.label)}</button>`).join('')}</div>`;
  const actionsNow = () => (messages.length ? messages.at(-1).actions || [] : t().ask.map((label, index) => ({ label, ask: TEXTS.pt.ask[index] }))); // por dentro, o pedido é sempre em português

  function drawLog() {
    const log = find('.tutor-log');
    log.innerHTML = [{ role: 'assistant', content: t().hello }, ...messages].map(bubble).join('') + (actionsNow().length ? buttons(actionsNow()) : '');
    // Resposta longa: mostra o começo dela, não o fim.
    const last = log.querySelectorAll('.tutor-msg');
    const question = [...last].findLast(item => item.classList.contains('is-user'));
    log.scrollTop = question ? question.offsetTop - log.offsetTop : 0;
  }

  const drawState = note => { find('.tutor-status').textContent = note ?? ''; };

  // Pergunta ao banco o que o professor já liberou.
  async function updateLessons() {
    try { await lessons.refresh(); local.setTutorials(lessons.open, lessons.locked); return ''; } catch (error) { return error.message; }
  }

  // question: o que o ajudante entende. shown: o que aparece no balão do aluno.
  async function ask(question, typed = false, shown = question) {
    const content = question.trim();
    if (!content || waiting) return;
    hush();
    waiting = true;
    const problem = await updateLessons();
    waiting = false;
    if (panel.hidden) return;
    const ready = local.reply(content, readProject(), typed);
    messages.push({ role: 'user', content: shown.trim() });
    find('textarea').value = '';
    if (local.lesson && ready?.own) lessons.saveStep(local.lesson);
    answerReady(ready || local.unknown(), problem);
  }

  function answerReady(result, note) {
    storage.set(() => localStorage, progressKey, JSON.stringify(local.progress));
    messages.push({ role: 'assistant', ...result });
    drawLog();
    drawState(note);
    speak(result.content);
  }

  // Outro idioma: a conversa pronta recomeça, já com o que estava aberto.
  async function changeLanguage() {
    hush();
    shownLanguage = readLanguage();
    messages = [];
    const problem = await updateLessons();
    if (messages.length || waiting || shownLanguage !== readLanguage()) return;
    const open = local.resume();
    if (open) messages.push({ role: 'assistant', ...open });
    if (!panel.hidden) { drawLog(); drawState(problem); }
  }

  function restart() { hush(); messages = []; local.reset(); drawLog(); drawState(); find('textarea').focus(); }
  function open() { panel.hidden = false; button.setAttribute('aria-expanded', 'true'); draw(); find('textarea').focus(); }
  function close() { hush(); panel.hidden = true; button.setAttribute('aria-expanded', 'false'); button.focus(); }

  button.onclick = () => (panel.hidden ? open() : close());
  panel.addEventListener('click', event => {
    const target = event.target.closest('button');
    if (target?.dataset.action) {
      const action = actionsNow()[Number(target.dataset.action)];
      if (action.ask) { ask(action.ask, false, readLanguage() === 'pt' ? action.ask : action.label); find('textarea').focus(); }
      else if (action.evaluation) onEvaluation(action.evaluation);
      else if (action.guide) { close(); onGuide(action.guide); }
      else if (action.select) onSelect(action.select);
      else if (action.block) onAddBlock(action.block);
      else if (action.tree) onAddRecipe(action.tree);
    }
    if (target?.dataset.tutor === 'close') close();
    if (target?.dataset.tutor === 'restart') restart();
  });
  panel.addEventListener('change', event => {
    if (event.target.dataset.tutor !== 'voice') return;
    voice = event.target.checked;
    storage.set(() => localStorage, VOICE_KEY, voice ? '1' : '');
    const last = messages.at(-1);
    if (!voice) hush(); else speak(last?.role === 'assistant' ? last.content : t().hello); // já dá para ouvir como é a voz
  });
  panel.addEventListener('submit', event => { event.preventDefault(); ask(find('textarea').value, true); });
  // Os atalhos do editor (Delete, Ctrl+Z) não devem agir enquanto se conversa.
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') close();
    else if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.target.matches('textarea')) { event.preventDefault(); ask(event.target.value, true); }
    event.stopPropagation();
  });

  return { openTutorial({ key, title }) { if (panel.hidden) open(); ask(`Tutorial ${key}`, false, `Tutorial: ${title}`); }, refresh() { if (shownLanguage !== readLanguage()) changeLanguage(); button.textContent = t().open; if (!panel.hidden) draw(); } };
}
