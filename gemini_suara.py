"""Satu permintaan ke Gemini TTS untuk beberapa giliran bicara, paling banyak dua suara per permintaan.
Kunci dibaca dari ~/.config/berl/api.env dan tidak pernah dicetak."""
import base64, json, time, urllib.error, urllib.request
from pathlib import Path

KUNCI = Path.home() / ".config/berl/api.env"
URL = "https://generativelanguage.googleapis.com/v1beta/interactions"
MODEL = ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"]


class KuotaHabis(Exception): pass


def kunci():
    for b in KUNCI.read_text().splitlines():
        if b.startswith("GEMINI_API_KEY="): return b.split("=", 1)[1].strip().strip("\"'")
    raise SystemExit("GEMINI_API_KEY belum ada di ~/.config/berl/api.env")


def cari_audio(x):
    if isinstance(x, dict):
        if x.get("type") == "audio" and x.get("data"): return x["data"]
        if isinstance(x.get("output_audio"), dict): return x["output_audio"].get("data")
        x = list(x.values())
    for v in x if isinstance(x, list) else []:
        if d := cari_audio(v): return d


def bicara(giliran, suara, model=None):
    """giliran: [(siapa, teks, gaya)]. suara: {siapa: nama suara}. Mengembalikan (wav, model yang dipakai)."""
    orang = list(dict.fromkeys(g[0] for g in giliran)); assert len(orang) <= 2
    isi = [{"type": "text", "text": t, "annotations": [{"type": "speech_metadata", "style": gaya, **({"speaker": s} if len(orang) == 2 else {})}]} for s, t, gaya in giliran]
    atur = {"speakers": [{"speaker": s, "voice": suara[s]} for s in orang]} if len(orang) == 2 else [{"voice": suara[orang[0]]}]
    galat = ""
    for m in [model] if model else MODEL:
        badan = json.dumps({"model": m, "input": [{"type": "user_input", "content": isi}], "response_format": {"type": "audio"}, "generation_config": {"speech_config": atur}}).encode()
        for coba in range(4):
            try:
                r = urllib.request.urlopen(urllib.request.Request(URL, badan, {"content-type": "application/json", "x-goog-api-key": kunci()}), timeout=180)
                if d := cari_audio(json.load(r)): return base64.b64decode(d), m
                galat = "jawaban tanpa audio"; continue
            except urllib.error.HTTPError as e:
                galat = f"{e.code} {e.read().decode(errors='ignore')[:600]}"
                if e.code == 429 and ("PerDay" in galat or "per day" in galat.lower()): break
                if e.code not in (429, 500, 503): raise SystemExit(f"Gemini menolak: {galat}")
                time.sleep(22 if e.code == 429 else 4)
    raise KuotaHabis(galat)
