"""Grava as falas do ByteGator com o Supertonic 3 (voz M1 encolhida, para soar como um menino).

1. node scripts/list-voice-lines.js <pasta>/falas.json
2. <pasta>/venv/Scripts/python scripts/record_voice.py <pasta>/falas.json <pasta>/modelo voz
Pode parar e rodar de novo: só grava o que falta e apaga o que não é mais falado.
"""
import json, sys, time
from pathlib import Path
import numpy as np
import soundfile as sf
from supertonic import TTS

VOICE, SIZE, SPEED = 'M1', 1.45, 1.05  # SIZE maior = voz mais de criança
lines_file, model, out = sys.argv[1], sys.argv[2], Path(sys.argv[3])
limit = int(sys.argv[4]) if len(sys.argv) > 4 else None
out.mkdir(exist_ok=True)
lines = json.loads(Path(lines_file).read_text(encoding='utf-8'))
wanted = {line['key'] for line in lines}
tts = TTS(model_dir=model, auto_download=True)
style = tts.get_voice_style(VOICE)

def save_list():
    names = sorted(file.stem for file in out.glob('*.mp3') if file.stem in wanted)
    (out / 'lista.json').write_text(json.dumps(names), encoding='utf-8')
    return len(names)

def record(text, path):
    wav, _ = tts.synthesize(text, voice_style=style, lang='pt', speed=SPEED / SIZE)
    wav = np.asarray(wav, dtype=np.float64).squeeze()
    count = int(len(wav) / SIZE)
    wav = np.interp(np.arange(count) * SIZE, np.arange(len(wav)), wav)
    loud = np.flatnonzero(np.abs(wav) > 0.01 * np.abs(wav).max())
    pad = int(0.04 * tts.sample_rate)
    wav = wav[max(0, loud[0] - pad):loud[-1] + 2 * pad]
    level = np.sqrt(np.mean(wav[np.abs(wav) > 0.02] ** 2))
    wav = np.clip(wav * min(0.13 / level, 0.95 / np.abs(wav).max()), -1, 1)
    part = path.with_suffix('.tmp')
    sf.write(str(part), wav, tts.sample_rate, format='MP3', compression_level=0.75)
    part.replace(path)
    return len(wav) / tts.sample_rate

todo = [line for line in lines if not (out / f"{line['key']}.mp3").exists()][:limit]
print(f'{len(todo)} falas para gravar', flush=True)
start, seconds, failed = time.time(), 0, []
for index, line in enumerate(todo, 1):
    try:
        seconds += record(line['spoken'], out / f"{line['key']}.mp3")
    except Exception as error:
        failed.append(line['text'])
        print('FALHOU:', line['text'], error, flush=True)
    if index % 50 == 0:
        save_list()
        print(f'{index}/{len(todo)}: {seconds / 60:.0f} min de fala em {(time.time() - start) / 60:.0f} min', flush=True)
if limit is None:
    for file in out.glob('*.mp3'):
        if file.stem not in wanted:
            file.unlink()
print(f'{save_list()} falas gravadas, {len(failed)} falharam, {(time.time() - start) / 60:.1f} min')
