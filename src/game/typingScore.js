// Regras do Typing Rush, sem tela: o que vale ponto, o que conta como erro e a nota final.

export const COMBO_LEVELS = [{ at: 0, times: 1 }, { at: 10, times: 2 }, { at: 25, times: 3 }, { at: 50, times: 4 }];
export const POINTS = { firstTry: 10, corrected: 2, perfectLine: 50, quiz: 150, speed: 200 };
const MAX_PAUSE_MS = 4000; // parar para ler não derruba a velocidade
const LAST_TYPEABLE = 0x24f; // emojis e símbolos fora do teclado são pulados

const levelOf = combo => COMBO_LEVELS.findLastIndex(level => combo >= level.at);
export const multiplierOf = combo => COMBO_LEVELS[levelOf(combo)].times;

// Espaços do começo da linha e linhas vazias entram sozinhos, como em um editor de código.
function skipAutomatic(round) {
  const { text } = round;
  while (round.pos < text.length) {
    const lineStart = round.pos === 0 || text[round.pos - 1] === '\n';
    const indentation = /[ \t]/.test(text[round.pos]) && !text.slice(text.lastIndexOf('\n', round.pos - 1) + 1, round.pos).trim();
    if (indentation || (lineStart && text[round.pos] === '\n') || text.charCodeAt(round.pos) > LAST_TYPEABLE) round.pos += 1;
    else break;
  }
}

export function createRound(code) {
  const text = String(code).replace(/\r/g, '').split('\n').map(line => line.trimEnd()).join('\n').trimEnd().normalize('NFC');
  const round = {
    text, pos: 0, points: 0, combo: 0, bestCombo: 0, hits: 0, mistakes: 0, perfectLines: 0,
    missedHere: false, lineHadMistake: false, missedKeys: {}, activeMs: 0, lastKeyAt: null,
  };
  skipAutomatic(round);
  return round;
}

export const isFinished = round => round.pos >= round.text.length;

// Só a tecla certa avança. Assim apagar, colar ou repetir não rende pontos.
export function typeChar(round, char, now) {
  if (isFinished(round)) return { type: 'ignored', gained: 0 };
  if (round.lastKeyAt !== null) round.activeMs += Math.min(MAX_PAUSE_MS, Math.max(0, now - round.lastKeyAt));
  round.lastKeyAt = now;

  const expected = round.text[round.pos];
  const before = levelOf(round.combo);
  if (char !== expected) {
    round.mistakes += 1;
    round.missedKeys[expected] = (round.missedKeys[expected] || 0) + 1;
    // O erro desce um nível do combo em vez de zerar tudo.
    if (!round.missedHere) round.combo = COMBO_LEVELS[Math.max(0, before - 1)].at;
    round.missedHere = true;
    round.lineHadMistake = true;
    return { type: 'miss', gained: 0, expected };
  }

  round.hits += 1;
  let gained = POINTS.corrected;
  if (!round.missedHere) {
    round.combo += 1;
    round.bestCombo = Math.max(round.bestCombo, round.combo);
    gained = POINTS.firstTry * multiplierOf(round.combo);
  }
  round.missedHere = false;
  round.pos += 1;

  const lineDone = expected === '\n' || isFinished(round);
  const perfectLine = lineDone && !round.lineHadMistake;
  if (perfectLine) { round.perfectLines += 1; gained += POINTS.perfectLine; }
  if (lineDone) round.lineHadMistake = false;
  round.points += gained;
  skipAutomatic(round);
  return { type: isFinished(round) ? 'finished' : 'hit', gained, perfectLine, levelUp: levelOf(round.combo) > before };
}

export function accuracyOf(round) {
  const total = round.hits + round.mistakes;
  return total ? round.hits / total : 1;
}

export function wordsPerMinute(round) {
  return round.activeMs < 1000 ? 0 : Math.round((round.hits / 5) / (round.activeMs / 60000));
}

const clamp = value => Math.max(0, Math.min(1, value));
const oneDecimal = value => Math.round(value * 10) / 10;

// Nota de 0 a 10: precisão vale 6, ritmo vale 2 e entender o código vale 2.
export function gradeRound(round, { goalWpm, quizCorrect, quizTotal }) {
  const accuracy = accuracyOf(round);
  const wpm = wordsPerMinute(round);
  const precision = clamp((accuracy - 0.4) / 0.55); // 95% de acerto já vale tudo
  const pace = clamp(wpm / goalWpm) * precision; // correr errando não compensa
  const understanding = quizTotal ? quizCorrect / quizTotal : 1;
  const parts = { precision: oneDecimal(precision * 6), pace: oneDecimal(pace * 2), understanding: oneDecimal(understanding * 2) };
  const grade = oneDecimal(parts.precision + parts.pace + parts.understanding);
  const points = round.points + Math.round(pace * POINTS.speed) + quizCorrect * POINTS.quiz;
  const stars = grade >= 9 ? 3 : grade >= 7 ? 2 : grade >= 5 ? 1 : 0;
  const practice = Object.entries(round.missedKeys).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([key]) => key);
  return { grade, stars, points, parts, accuracy: Math.round(accuracy * 100), wpm, bestCombo: round.bestCombo, perfectLines: round.perfectLines, practice };
}

function shuffle(items, random) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Perguntas "o que este bloco faz?" sobre os blocos que o aluno acabou de digitar.
export function buildQuiz(types, { descriptions, categoryOf, pool, random = Math.random, limit = 3 }) {
  const asked = shuffle([...new Set(types)].filter(type => descriptions[type]), random).slice(0, limit);
  return asked.map(type => {
    const wrong = shuffle(pool, random)
      .filter(other => descriptions[other] !== descriptions[type] && categoryOf(other) !== categoryOf(type) && !types.includes(other))
      .slice(0, 2);
    return { type, options: shuffle([type, ...wrong], random).map(option => ({ text: descriptions[option], correct: option === type })) };
  });
}

// Guarda só a melhor partida de cada jogador e mantém os 5 primeiros.
export function addToRanking(ranking, entry) {
  const better = (a, b) => b.grade - a.grade || b.points - a.points;
  const best = new Map();
  [...(ranking || []), entry].sort(better).forEach(item => {
    const key = item.player.toLowerCase();
    if (!best.has(key)) best.set(key, item);
  });
  return [...best.values()].slice(0, 5);
}
