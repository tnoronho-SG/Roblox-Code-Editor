// Modo aula: cronômetro para projetar e a playlist do professor. Roda só na tela dele.
import { send } from '../src/cloud/client.js';

const DEFAULT_PLAYLIST = 'PLYIxas_eYTow';
const STORAGE_KEY = 'codegator:modo-aula';
const PRESETS = [1, 5, 10, 15, 30];
const MAX_MINUTES = 180;
const ALARM_SECONDS = 6;

const root = document.getElementById('root');
const find = selector => root.querySelector(selector);
const escape = text => String(text).replace(/[&<>"']/g, letter => `&#${letter.charCodeAt(0)};`);

// total: tempo escolhido; full: o mesmo mais os minutos extras (a barra cheia).
let saved = { total: 10 * 60, full: 10 * 60, left: 10 * 60, started: false, endsAt: null, playlist: DEFAULT_PLAYLIST, volume: 40 };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem(STORAGE_KEY)) }; } catch { /* começa do padrão */ }
const save = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch { /* sem armazenamento */ } };

function show() {
  root.innerHTML = `<header class="admin-top"><a class="brand" href="../" target="_blank" aria-label="CodeGator: abrir o editor"><img class="brand-mark" src="../images/bytegator.webp" alt="" width="44" height="44" /><strong class="wordmark"><span>Code</span><span>Gator</span></strong></a><h1>Modo aula</h1><a class="primary-btn" href="../" target="_blank">Abrir o editor</a><a class="secondary-btn" href="painel.html" target="_blank">Abrir o painel</a></header>
    <main class="class-body">
      <section class="card timer" id="timer" aria-label="Cronômetro">
        <div class="timer-time" id="time" role="timer"></div>
        <div class="timer-bar"><i id="bar"></i></div>
        <p class="timer-note" id="note" role="status"></p>
        <div class="timer-row"><button type="button" class="primary-btn" data-do="toggle" id="toggle"></button><button type="button" class="secondary-btn" data-do="reset">Recomeçar</button><button type="button" class="secondary-btn" data-do="more">+1 min</button><button type="button" class="secondary-btn" data-do="full">Tela cheia</button></div>
        <div class="timer-row">${PRESETS.map(minutes => `<button type="button" class="secondary-btn" data-minutes="${minutes}">${minutes} min</button>`).join('')}
          <form id="custom"><input type="number" name="minutes" min="1" max="${MAX_MINUTES}" step="1" placeholder="Outro" aria-label="Outro tempo, em minutos" required /><button class="secondary-btn">Usar</button></form></div>
      </section>
      <section class="card music" aria-label="Música">
        <div class="student-head"><h2>Música</h2><button type="button" class="secondary-btn" data-do="playlist">Trocar playlist</button></div>
        <form id="playlist" class="person-row" hidden><input type="text" name="link" aria-label="Link da playlist" placeholder="Cole o link de uma playlist do YouTube" autocomplete="off" spellcheck="false" required /><button class="primary-btn">Salvar</button></form>
        <div class="music-player" id="player-box"><button type="button" class="primary-btn" data-do="music">Tocar a playlist</button></div>
        <p class="message" id="music-message" role="alert"></p>
        <div class="timer-row" id="music-controls" hidden><button type="button" class="secondary-btn" data-do="previous">Anterior</button><button type="button" class="secondary-btn" data-do="next">Próxima</button><button type="button" class="secondary-btn" data-do="shuffle" aria-pressed="false">Misturar</button><label>Volume <input type="range" id="volume" min="0" max="100" step="5" value="${saved.volume}" /></label></div>
        <ol class="songs" id="songs"></ol>
      </section>
    </main>`;
  drawTimer();
}

/* ---------- Cronômetro ---------- */

let audio = null;
let alarm = null;
const isRunning = () => saved.endsAt !== null;
const secondsLeft = () => (isRunning() ? Math.max(0, Math.ceil((saved.endsAt - Date.now()) / 1000)) : saved.left);
const clock = seconds => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

// O som fica agendado no relógio do áudio: toca na hora mesmo com a aba escondida.
function scheduleAlarm() {
  cancelAlarm();
  if (!isRunning()) return;
  audio ??= new AudioContext();
  audio.resume();
  const start = audio.currentTime + Math.max(0, (saved.endsAt - Date.now()) / 1000);
  alarm = audio.createGain();
  alarm.connect(audio.destination);
  for (let ring = 0; ring < 3; ring += 1) {
    [659, 784, 1047].forEach((pitch, step) => {
      const at = start + ring * 2 + step * 0.22;
      const note = audio.createOscillator();
      const shape = audio.createGain();
      note.type = 'triangle';
      note.frequency.value = pitch;
      shape.gain.setValueAtTime(0, at);
      shape.gain.linearRampToValueAtTime(0.5, at + 0.02);
      shape.gain.exponentialRampToValueAtTime(0.001, at + 0.9);
      note.connect(shape).connect(alarm);
      note.start(at);
      note.stop(at + 1);
    });
  }
}
function cancelAlarm() { alarm?.disconnect(); alarm = null; }

function setTime(seconds) {
  cancelAlarm();
  Object.assign(saved, { total: seconds, full: seconds, left: seconds, started: false, endsAt: null });
  save();
  drawTimer();
}

function toggle() {
  if (isRunning()) { Object.assign(saved, { left: secondsLeft(), endsAt: null }); cancelAlarm(); }
  else {
    if (!saved.left) Object.assign(saved, { left: saved.total, full: saved.total });
    saved.started = true;
    saved.endsAt = Date.now() + saved.left * 1000;
    scheduleAlarm();
  }
  save();
  drawTimer();
}

function addMinute() {
  const left = Math.min(secondsLeft() + 60, MAX_MINUTES * 60);
  saved.full = Math.max(saved.full, left);
  if (isRunning()) { saved.endsAt = Date.now() + left * 1000; scheduleAlarm(); } else saved.left = left;
  save();
  drawTimer();
}

function drawTimer() {
  if (isRunning() && Date.now() >= saved.endsAt) {
    Object.assign(saved, { left: 0, endsAt: null });
    save();
    quietMusic();
  }
  const left = secondsLeft();
  const text = clock(left);
  find('#time').textContent = text;
  find('#bar').style.width = `${(left / saved.full) * 100}%`;
  find('#timer').classList.toggle('is-over', left === 0);
  find('#timer').classList.toggle('is-ending', left > 0 && left <= 60 && isRunning());
  find('#toggle').textContent = isRunning() ? 'Pausar' : left && saved.started ? 'Continuar' : 'Começar';
  const note = left === 0 ? 'Acabou o tempo!' : isRunning() ? (left <= 60 ? 'Último minuto' : 'Valendo!') : saved.started ? 'Pausado' : 'Escolha o tempo e clique em Começar';
  if (find('#note').textContent !== note) find('#note').textContent = note;
  document.title = isRunning() || left === 0 ? `${left ? text : 'Acabou o tempo!'} | CodeGator` : 'Modo aula | CodeGator';
}

/* ---------- Música ---------- */

let player = null;
let loading = false;
let songs = []; // ids na ordem da playlist
let shuffled = false;
const titles = new Map(); // id -> título, ou null quando o vídeo não pode tocar aqui
const musicMessage = text => { find('#music-message').textContent = text; };

const loadApi = () => new Promise((resolve, reject) => {
  if (window.YT?.Player) { resolve(); return; }
  const script = document.createElement('script');
  const giveUp = () => { script.remove(); reject(new Error('sem YouTube')); };
  const timeout = setTimeout(giveUp, 15000);
  window.onYouTubeIframeAPIReady = () => { clearTimeout(timeout); resolve(); };
  script.onerror = () => { clearTimeout(timeout); giveUp(); };
  script.src = 'https://www.youtube.com/iframe_api';
  document.head.append(script);
});

async function startMusic() {
  if (loading) return;
  loading = true;
  musicMessage('');
  try { await loadApi(); } catch {
    loading = false;
    musicMessage('Não consegui abrir o YouTube. Confira a internet ou se a escola bloqueia o site.');
    return;
  }
  find('#player-box').innerHTML = '<div id="player"></div>';
  const created = new window.YT.Player('player', {
    host: 'https://www.youtube-nocookie.com',
    playerVars: { listType: 'playlist', list: saved.playlist, autoplay: 1, loop: 1, rel: 0, playsinline: 1, origin: location.origin },
    events: {
      onReady: () => { player = created; loading = false; player.setVolume(saved.volume); find('#music-controls').hidden = false; readSongs(); },
      onStateChange: () => { readSongs(); drawSongs(); },
      onError: ({ data }) => skipBroken(data),
    },
  });
}

function readSongs() {
  const list = player?.getPlaylist?.() || [];
  if (!list.length || list.join() === songs.join()) return;
  songs = list;
  drawSongs();
  readTitles();
}

async function readTitles() {
  const waiting = songs.filter(id => !titles.has(id));
  const worker = async () => {
    for (let id = waiting.shift(); id; id = waiting.shift()) {
      try {
        const response = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, { credentials: 'omit' });
        if (response.ok) titles.set(id, (await response.json()).title);
        else if ([401, 403, 404].includes(response.status)) titles.set(id, null);
      } catch { /* fica com o nome provisório */ }
      drawSongs();
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
}

let failures = 0;
function skipBroken(code) {
  const id = songs[player?.getPlaylistIndex?.() ?? -1];
  if (id) titles.set(id, null);
  failures += 1;
  drawSongs();
  if (!songs.length || failures > songs.length) { musicMessage(`Não consegui tocar esta playlist. Veja se ela é pública ou não listada. (YouTube: erro ${code})`); return; }
  setTimeout(() => player.nextVideo(), 800);
}

function drawSongs() {
  const now = player?.getPlaylistIndex?.() ?? -1;
  if (player?.getPlayerState?.() === 1) { failures = 0; musicMessage(''); }
  const box = find('#songs');
  const { scrollTop } = box;
  const focused = document.activeElement?.dataset?.song;
  box.innerHTML = songs.map((id, index) => {
    const blocked = titles.get(id) === null;
    const name = titles.get(id) || (blocked ? 'Este vídeo não toca em outros sites' : `Vídeo ${index + 1}`);
    return `<li><button type="button" data-song="${index}" ${index === now ? 'aria-current="true"' : ''} ${blocked ? 'disabled' : ''}><img src="https://i.ytimg.com/vi/${escape(id)}/default.jpg" alt="" width="64" height="48" loading="lazy" /><span>${escape(name)}</span></button></li>`;
  }).join('');
  box.scrollTop = scrollTop;
  if (focused) find(`[data-song="${focused}"]`)?.focus({ preventScroll: true });
}

// No fim do tempo a música abaixa, para a turma ouvir o aviso.
function quietMusic() {
  if (!player) return;
  player.setVolume(Math.min(saved.volume, 10));
  setTimeout(() => player?.setVolume(saved.volume), ALARM_SECONDS * 1000);
}

function changePlaylist(link) {
  const id = link.match(/[?&]list=([\w-]+)/)?.[1] || link.trim().match(/^[\w-]{12,}$/)?.[0];
  if (!id) { musicMessage('Esse link não é de uma playlist. Ele precisa ter "list=" no endereço.'); return false; }
  saved.playlist = id;
  save();
  player?.destroy();
  player = null;
  songs = [];
  shuffled = false;
  failures = 0;
  loading = false;
  find('#music-controls').hidden = true;
  find('[data-do=shuffle]').setAttribute('aria-pressed', 'false');
  drawSongs();
  startMusic();
  return true;
}

/* ---------- Cliques ---------- */

const actions = {
  toggle,
  more: addMinute,
  reset: () => setTime(saved.total),
  full: () => { if (document.fullscreenElement) document.exitFullscreen(); else find('#timer').requestFullscreen?.(); },
  music: startMusic,
  next: () => player.nextVideo(),
  previous: () => player.previousVideo(),
  shuffle: button => { shuffled = !shuffled; player.setShuffle(shuffled); button.setAttribute('aria-pressed', shuffled); setTimeout(readSongs, 500); },
  playlist: () => { const form = find('#playlist'); form.hidden = !form.hidden; if (!form.hidden) form.link.focus(); },
};

root.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.minutes) setTime(Number(button.dataset.minutes) * 60);
  else if (button.dataset.song) player.playVideoAt(Number(button.dataset.song));
  else actions[button.dataset.do]?.(button);
});
root.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  if (form.id === 'custom') { setTime(Math.min(MAX_MINUTES, Math.max(1, Math.round(form.minutes.value))) * 60); form.reset(); }
  else if (changePlaylist(form.link.value)) { form.reset(); form.hidden = true; }
});
root.addEventListener('input', event => {
  if (event.target.id !== 'volume') return;
  saved.volume = Number(event.target.value);
  player?.setVolume(saved.volume);
  save();
});
// Depois de recarregar, o navegador só libera o som no primeiro clique.
document.addEventListener('pointerdown', () => { if (isRunning() && !alarm) scheduleAlarm(); });

try {
  const { role } = await send('GET', 'session');
  if (role === 'student') location.replace('../');
  else { show(); setInterval(drawTimer, 250); }
} catch (error) {
  if (error.status === 401) location.replace('entrar.html');
  else root.innerHTML = `<main class="entry"><p class="message" role="alert">${escape(error.message)}</p></main>`;
}
