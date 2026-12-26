// Toca as falas gravadas do ByteGator (pasta voz/), uma frase depois da outra.
import { speechKey } from '../helper/speechParts.js';

export function createRecordedVoice() {
  let list = null; // nomes dos áudios que existem
  let turn = 0; // muda a cada fala nova: a antiga para
  let playing = null;
  const load = () => (list ??= fetch('voz/lista.json').then(response => (response.ok ? response.json() : [])).then(keys => new Set(keys)).catch(() => { list = null; return new Set(); }));
  const audioOf = key => { const audio = new Audio(`voz/${key}.mp3`); audio.preload = 'auto'; return audio; };

  function stop() { turn += 1; playing?.pause(); playing = null; }

  // sayOther fala o que não foi gravado e chama a função recebida quando termina.
  async function play(parts, sayOther) {
    stop();
    const mine = turn;
    const known = await load();
    if (mine !== turn) return;
    const ready = parts.map(part => { const key = speechKey(part); return known.has(key) ? key : null; });
    const audios = [];
    const step = index => {
      if (mine !== turn || index >= parts.length) { playing = null; return; }
      const next = () => { if (mine === turn) step(index + 1); };
      if (!ready[index]) { sayOther(parts[index], next); return; }
      if (ready[index + 1]) audios[index + 1] = audioOf(ready[index + 1]); // já carrega o próximo, para não haver pausa
      playing = audios[index] || audioOf(ready[index]);
      let done = false;
      const other = () => { if (!done && mine === turn) { done = true; sayOther(parts[index], next); } };
      playing.onended = () => { if (!done) { done = true; setTimeout(next, 120); } };
      playing.onerror = other;
      playing.play().catch(error => { if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') other(); });
    };
    step(0);
  }
  return { play, stop };
}
