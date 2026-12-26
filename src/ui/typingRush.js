// Typing Rush (Pop Hub): escolher desafio, digitar o código, responder e ver a nota.
import { blockDefinitions } from '../catalog/blockDefinitions.js';
import { blockDescriptions } from '../catalog/blockDescriptions.js';
import { portugueseLabels } from '../catalog/blockLabels.js';
import { retiredBlocks } from '../catalog/retiredBlocks.js';
import { createLuauGenerator } from '../core/LuauGenerator.js';
import { walkProject } from '../core/ProjectValidator.js';
import { CHALLENGES, challengeTree, LEVELS, OWN_CODE_GOAL } from '../game/typingChallenges.js';
import { accuracyOf, addToRanking, buildQuiz, createRound, gradeRound, multiplierOf, typeChar, wordsPerMinute } from '../game/typingScore.js';
import { createGameSounds } from './gameSounds.js';
import { escapeHtml, highlightLuau } from './highlightLuau.js';

const STORAGE_KEY = 'roblox-lua-builder:typing-rush';
const OWN_CODE_LINES = 30;
const KEY_NAMES = { '\n': 'Enter', ' ': 'Espaço' };
const generator = createLuauGenerator(blockDefinitions);
const quizPool = Object.keys(blockDefinitions).filter(id => !retiredBlocks.has(id));
const numberPt = value => value.toLocaleString('pt-BR');
const keyName = key => KEY_NAMES[key] || key;

let hub;
let panel;
let readProject = () => ({ code: '', tree: [], hasErrors: false });
let saved = { player: '', volume: 0.7, rankings: {} };
let sounds;
let game = null; // partida atual

const find = selector => panel.querySelector(selector);
const save = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch { /* sem armazenamento */ } };
const starsMarkup = count => `<span class="game-stars" role="img" aria-label="${count} de 3 estrelas">${'★'.repeat(count)}<i>${'★'.repeat(3 - count)}</i></span>`;

function frame(title, body, back = false) {
  const volume = Math.round(saved.volume * 100);
  panel.innerHTML = `
    <header class="game-head">
      ${back ? '<button type="button" class="game-btn" data-game="menu">← Desafios</button>' : ''}
      <h2 tabindex="-1">${escapeHtml(title)}</h2>
      <label class="game-volume">Som <input type="range" min="0" max="100" step="10" value="${volume}" aria-label="Volume do som" /></label>
      <button type="button" class="game-btn" data-game="close" aria-label="Fechar o jogo" title="Fechar (Esc)">×</button>
    </header>${body}`;
  panel.scrollTop = 0;
}

/* ---------- Menu ---------- */

function ownChallenge() {
  const { code, tree, hasErrors } = readProject();
  if (!tree.length) return { id: 'own', title: 'Meu código', blocked: 'Monte um script com blocos primeiro' };
  if (hasErrors) return { id: 'own', title: 'Meu código', blocked: 'Corrija os erros do seu script primeiro' };
  const lines = code.split('\n');
  return { id: 'own', title: 'Meu código', code: lines.slice(0, OWN_CODE_LINES).join('\n'), tree, goalWpm: OWN_CODE_GOAL, lines: Math.min(lines.length, OWN_CODE_LINES) };
}

function loadChallenge(id) {
  if (id === 'own') return ownChallenge();
  const challenge = CHALLENGES.find(item => item.id === id);
  const tree = challengeTree(challenge, blockDefinitions);
  return { ...challenge, tree, code: generator.generate(tree).code, goalWpm: LEVELS[challenge.level].goalWpm };
}

function card(challenge) {
  const best = saved.rankings[challenge.id]?.[0];
  const detail = challenge.blocked || (best ? `Recorde: ${numberPt(best.grade)} (${best.player})` : 'Ainda sem recorde');
  return `<button type="button" class="game-card" data-challenge="${challenge.id}"${challenge.blocked ? ' disabled' : ''}>
    <strong>${escapeHtml(challenge.title)}</strong>${starsMarkup(best?.stars || 0)}<span>${escapeHtml(detail)}</span></button>`;
}

function showMenu() {
  game = null;
  sounds.stop();
  frame('Typing Rush', `
    <p class="game-intro">Digite o código, acerte de primeira para subir o combo e mostre que entendeu o que ele faz.</p>
    <label class="game-player">Seu apelido <input type="text" id="typingPlayer" maxlength="16" autocomplete="off" spellcheck="false" placeholder="Jogador" value="${escapeHtml(saved.player)}" /></label>
    <section><h3>Seu projeto</h3><div class="game-cards">${card(ownChallenge())}</div></section>
    ${Object.entries(LEVELS).map(([level, { name }]) => `<section><h3>${name}</h3><div class="game-cards">${CHALLENGES.filter(item => item.level === level).map(card).join('')}</div></section>`).join('')}`);
}

/* ---------- Partida ---------- */

function startChallenge(id) {
  const challenge = loadChallenge(id);
  if (challenge.blocked) { showMenu(); return; }
  game = { challenge, round: createRound(challenge.code), stage: 'typing' };
  frame(challenge.title, `
    <div class="game-stats">
      <div><span>Pontos</span><strong id="gamePoints">0</strong></div>
      <div><span>Combo</span><strong id="gameCombo">x1</strong></div>
      <div><span>Precisão</span><strong id="gameAccuracy">100%</strong></div>
      <div><span>Palavras por minuto</span><strong id="gameSpeed">0</strong></div>
    </div>
    <div class="game-place"><div class="game-progress"><i id="gameProgress"></i></div><span id="gameLine"></span></div>
    <div class="game-code" id="gameCode"><div class="game-row" id="gameRow"></div><pre id="gameText"></pre>
      <textarea id="gameInput" aria-label="Digite o código aqui" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea></div>
    <p class="game-status" id="gameStatus" role="status">Comece a digitar. O tempo só conta depois da primeira tecla.</p>`, true);
  const input = find('#gameInput');
  let composing = false;
  // Acentos chegam em duas etapas: só lemos a letra quando ela fica pronta.
  const read = () => { if (composing) return; const typed = input.value; input.value = ''; typeText(typed); };
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; read(); });
  input.addEventListener('input', read);
  input.addEventListener('paste', event => { event.preventDefault(); setStatus('Colar não vale. Digite o código!', 'miss'); });
  input.addEventListener('drop', event => event.preventDefault());
  input.addEventListener('keydown', event => {
    if (event.key === 'Tab') return;
    if (event.repeat) event.preventDefault();
    if (event.getModifierState?.('CapsLock') && /^[a-z]$/i.test(event.key)) game.capsLock = true;
    else game.capsLock = false;
  });
  drawCode();
  input.focus({ preventScroll: true });
  find('#gameCode').scrollIntoView({ block: 'nearest' });
}

function setStatus(message, kind = '') {
  find('#gameStatus').textContent = message;
  find('#gameStatus').className = `game-status ${kind ? `is-${kind}` : ''}`;
}

function drawCode(missed = false) {
  const { text, pos } = game.round;
  const char = text[pos] ?? '';
  const lineBreak = char === '\n';
  find('#gameText').innerHTML = `<span class="is-done">${escapeHtml(text.slice(0, pos))}</span><span class="is-now${missed ? ' is-missed' : ''}">${lineBreak ? '↵' : escapeHtml(char)}</span>${lineBreak ? '\n' : ''}${escapeHtml(text.slice(pos + 1))}`;
  const now = find('.is-now');
  const box = find('#gameCode');
  const { offsetTop: insideTop, offsetLeft: insideLeft } = find('#gameText');
  const row = insideTop + now.offsetTop;
  // O campo invisível anda junto: o navegador rola a tela até ele a cada tecla.
  find('#gameInput').style.top = `${row}px`;
  find('#gameInput').style.left = `${insideLeft + now.offsetLeft}px`;
  Object.assign(find('#gameRow').style, { top: `${row}px`, height: `${now.offsetHeight}px` });
  const lines = text.split('\n').length;
  find('#gameLine').textContent = `Linha ${Math.min(lines, text.slice(0, pos).split('\n').length)} de ${lines}`;
  if (row !== game.row) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.scrollTo({ top: row - box.clientHeight * 0.4, behavior: game.row === undefined || calm ? 'auto' : 'smooth' });
    game.row = row;
  }
}

function typeText(typed) {
  if (game?.stage !== 'typing') return;
  const { round } = game;
  let result = null;
  for (const char of typed.normalize('NFC')) {
    result = typeChar(round, char, performance.now());
    if (result.type === 'miss' || result.type === 'finished') break;
  }
  if (!result) return;
  const times = multiplierOf(round.combo);
  const missed = result.type === 'miss';
  if (missed) {
    sounds.miss();
    setStatus(game.capsLock ? 'O Caps Lock está ligado. Desligue para continuar.' : `Aqui é "${keyName(result.expected)}". Tente de novo.`, 'miss');
  } else if (result.levelUp) {
    sounds.meme();
    setStatus(`Combo x${times}! Cada acerto agora vale ${times * 10} pontos.`, 'combo');
  } else if (result.perfectLine) {
    sounds.good();
    setStatus('Linha perfeita! +50 pontos', 'combo');
  } else {
    sounds.hit(times);
    if (find('#gameStatus').classList.contains('is-miss')) setStatus('Isso! Continue.');
  }
  drawCode(missed);
  find('#gamePoints').textContent = numberPt(round.points);
  find('#gameCombo').textContent = `x${times}`;
  find('#gameAccuracy').textContent = `${Math.round(accuracyOf(round) * 100)}%`;
  find('#gameSpeed').textContent = wordsPerMinute(round);
  find('#gameProgress').style.width = `${(round.pos / round.text.length) * 100}%`;
  if (result.type === 'finished') startQuiz();
}

/* ---------- Perguntas ---------- */

function startQuiz() {
  const types = [];
  walkProject(game.challenge.tree, node => types.push(node.type));
  Object.assign(game, {
    stage: 'quiz', question: 0, quizCorrect: 0,
    quiz: buildQuiz(types, { descriptions: blockDescriptions, categoryOf: id => blockDefinitions[id].type, pool: quizPool }),
  });
  showQuestion();
}

function sampleLine(type) {
  let node = null;
  walkProject(game.challenge.tree, item => { if (!node && item.type === type) node = item; });
  const isValue = ['VALUE', 'EXPRESSION'].includes(blockDefinitions[type].kind);
  return isValue ? generator.expression(node) : generator.nodeCode({ ...node, children: [], bodies: {} });
}

function showQuestion() {
  const question = game.quiz[game.question];
  if (!question) { showResult(); return; }
  const label = (portugueseLabels[question.type] || blockDefinitions[question.type].label).replace(/[[\]]/g, '');
  frame('O que este código faz?', `
    <p class="game-intro">Pergunta ${game.question + 1} de ${game.quiz.length}. Você acabou de digitar o bloco <b>${escapeHtml(label)}</b>:</p>
    <pre class="game-sample"><code>${highlightLuau(sampleLine(question.type))}</code></pre>
    <div class="game-options">${question.options.map((option, index) => `<button type="button" data-option="${index}">${escapeHtml(option.text)}</button>`).join('')}</div>
    <p class="game-status" id="gameStatus" role="status">Escolha uma resposta.</p>
    <button type="button" class="game-btn is-main" data-game="next" hidden>Continuar</button>`, true);
  // O foco fica no título: um Enter a mais no fim da digitação não pode responder sozinho.
  find('h2').focus();
}

function answer(index) {
  const { options } = game.quiz[game.question];
  const right = options[index].correct;
  panel.querySelectorAll('[data-option]').forEach((button, position) => {
    button.disabled = true;
    if (options[position].correct) button.classList.add('is-right');
    else if (position === index) button.classList.add('is-wrong');
  });
  if (right) { game.quizCorrect += 1; sounds.good(); } else sounds.miss();
  setStatus(right ? 'Certo! +150 pontos' : 'Quase! A resposta certa está em verde.', right ? 'combo' : 'miss');
  find('[data-game="next"]').hidden = false;
  find('[data-game="next"]').focus();
}

/* ---------- Resultado ---------- */

function adviceFor(result) {
  if (result.parts.precision < 5) return 'Vá mais devagar e mire em acertar de primeira: a precisão é o que mais vale na nota.';
  if (result.parts.understanding < 2) return 'Clique nos blocos do editor e leia a explicação deles. Entender o código também vale nota.';
  if (result.parts.pace < 1.5) return 'Sua precisão está ótima. Agora tente digitar um pouco mais rápido.';
  return 'Mandou muito bem! Tente um desafio mais difícil.';
}

function showResult() {
  const { challenge, round } = game;
  game.stage = 'result';
  const result = gradeRound(round, { goalWpm: challenge.goalWpm, quizCorrect: game.quizCorrect, quizTotal: game.quiz.length });
  const player = saved.player || 'Jogador';
  const entry = { player, grade: result.grade, points: result.points, stars: result.stars };
  const ranking = addToRanking(saved.rankings[challenge.id], entry);
  saved.rankings[challenge.id] = ranking;
  save();
  const record = ranking[0] === entry;
  const part = (name, value, max, detail) => `<li><span>${name}</span><div class="game-bar"><i style="width:${(value / max) * 100}%"></i></div><b>${numberPt(value)} de ${max}</b><small>${detail}</small></li>`;
  frame(challenge.title, `
    <div class="game-result">
      <div class="game-grade"><span>Nota</span><strong>${numberPt(result.grade)}</strong>${starsMarkup(result.stars)}<span>${numberPt(result.points)} pontos</span>${record ? '<b>Novo recorde!</b>' : ''}</div>
      <ul class="game-parts">
        ${part('Precisão', result.parts.precision, 6, `${result.accuracy}% das teclas certas`)}
        ${part('Ritmo', result.parts.pace, 2, `${result.wpm} palavras por minuto; a meta é ${challenge.goalWpm}`)}
        ${part('Entendimento', result.parts.understanding, 2, `${game.quizCorrect} de ${game.quiz.length} respostas certas`)}
      </ul>
    </div>
    <p class="game-status is-combo">${adviceFor(result)}</p>
    <p class="game-intro">Maior combo: ${result.bestCombo} acertos seguidos. Linhas perfeitas: ${result.perfectLines}.${result.practice.length ? ` Teclas para treinar: ${result.practice.map(key => `<kbd>${escapeHtml(keyName(key))}</kbd>`).join(' ')}` : ''}</p>
    <h3>Ranking deste computador</h3>
    <ol class="game-ranking">${ranking.map(item => `<li${item === entry ? ' class="is-me"' : ''}><span>${escapeHtml(item.player)}</span><b>${numberPt(item.grade)}</b><span>${numberPt(item.points)} pontos</span></li>`).join('')}</ol>
    <div class="game-actions"><button type="button" class="game-btn is-main" data-game="again">Jogar de novo</button><button type="button" class="game-btn" data-game="menu">Outro desafio</button></div>`, true);
  if (result.stars === 3) sounds.meme(); else sounds.good();
  find('[data-game="again"]').focus();
}

/* ---------- Abrir, fechar e cliques ---------- */

let focusBefore = null;
function openHub() {
  focusBefore = document.activeElement;
  hub.classList.remove('hidden');
  hub.setAttribute('aria-hidden', 'false');
  sounds.findMemes();
  showMenu();
  find('#typingPlayer').focus();
}

function closeHub() {
  sounds.stop();
  game = null;
  hub.classList.add('hidden');
  hub.setAttribute('aria-hidden', 'true');
  panel.innerHTML = '';
  focusBefore?.focus();
}

function handleClick(event) {
  const target = event.target.closest('button');
  if (!target) { if (event.target.closest('#gameCode')) find('#gameInput').focus(); return; }
  if (target.dataset.challenge) startChallenge(target.dataset.challenge);
  else if (target.dataset.option) answer(Number(target.dataset.option));
  else if (target.dataset.game === 'menu') showMenu();
  else if (target.dataset.game === 'close') closeHub();
  else if (target.dataset.game === 'again') startChallenge(game.challenge.id);
  else if (target.dataset.game === 'next') { game.question += 1; showQuestion(); }
}

function handleInput(event) {
  if (event.target.id === 'typingPlayer') { saved.player = event.target.value.trim(); save(); }
  if (event.target.type === 'range') { saved.volume = Number(event.target.value) / 100; sounds.volume = saved.volume; save(); }
}

export function startTypingRush(getProject, account) {
  readProject = getProject;
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (stored && typeof stored.rankings === 'object') saved = { ...saved, ...stored };
  } catch { /* dados inválidos: começa do zero */ }
  if (account.role === 'student') saved.player = account.name.slice(0, 16);
  sounds = createGameSounds(saved.volume);
  hub = document.getElementById('typingHub');
  panel = hub.querySelector('.typing-panel');
  document.getElementById('typingHubBtn').onclick = openHub;
  panel.addEventListener('click', handleClick);
  panel.addEventListener('input', handleInput);
  // Ao soltar o volume no meio da partida, o teclado volta para o jogo.
  panel.addEventListener('change', event => { if (event.target.type === 'range') find('#gameInput')?.focus(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !hub.classList.contains('hidden')) closeHub(); });
}
