// Sons do Typing Rush: bipes gerados na hora e os memes da pasta /memes.
const MEMES = ['brawl-stars-scored-1', 'efeitos-sonoros-brasil-sil-sil-rede-globo', 'faaah', 'hadouken-sound-effect-256-kbps',
  'i-am-steve-minecraft-movie', 'la-ele', 'levelup', 'michael-jackson-hee-hee', 'oh-my-god-meme'].map(name => `memes/${name}.mp3`);

export function createGameSounds(volume = 0.7) {
  let context = null;
  let playing = null;
  let memes = MEMES;
  let searched = false;
  const sounds = { volume };

  function tone(frequency, type, delay = 0) {
    if (!sounds.volume) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    context ||= new AudioContext();
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(sounds.volume * 0.06, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.1);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.1);
  }

  return Object.assign(sounds, {
    hit: times => tone(520 + times * 90, 'triangle'),
    miss: () => tone(180, 'square'),
    good: () => { tone(660, 'triangle'); tone(880, 'triangle', 0.09); },
    // A lista da pasta é refeita a cada publicação (scripts/build.js). Sem ela, vale a lista acima.
    async findMemes() {
      if (searched) return;
      searched = true;
      try {
        const response = await fetch('dist/memes.json');
        if (!response.ok) return;
        const found = (await response.json()).map(file => `memes/${encodeURIComponent(file)}`);
        if (found.length) memes = found;
      } catch { /* sem lista: usa os sons conhecidos */ }
    },
    meme() {
      if (!sounds.volume) return;
      playing?.pause();
      playing = new Audio(memes[Math.floor(Math.random() * memes.length)]);
      playing.volume = sounds.volume * 0.85;
      playing.play().catch(() => {});
    },
    stop: () => playing?.pause(),
  });
}
