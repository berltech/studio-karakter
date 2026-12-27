"""Dijalankan di container studio-suara: mencatat waktu tiap kata dari berkas wav. Argumen: folder."""
import json, sys, wave
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel

m = WhisperModel("small", device="cpu", compute_type="int8", download_root="/model", cpu_threads=6)
for f in sorted(Path(sys.argv[1]).glob("req-*.wav")):
    with wave.open(str(f)) as w: sr, x = w.getframerate(), np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    y = np.interp(np.arange(0, len(x) / sr, 1 / 16000), np.arange(len(x)) / sr, x).astype(np.float32)
    s, _ = m.transcribe(y, language="id", word_timestamps=True, vad_filter=False, condition_on_previous_text=False, beam_size=5)
    f.with_suffix(".json").write_text(json.dumps([[round(k.start, 3), round(k.end, 3), k.word.strip()] for b in s for k in b.words], ensure_ascii=False))
