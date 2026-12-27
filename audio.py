"""Menyusun narator, efek suara, dan musik latar. Musik dan efek dibuat dari nada sendiri, jadi tidak ada hak cipta orang lain.
Pakai: python3 audio.py proyek/NAMA"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

SR, JEDA = 44100, 0.2
P, SINI = Path(sys.argv[1]), Path(__file__).parent
naskah, kata = json.loads((P / "naskah.json").read_text()), json.loads((P / "kata.json").read_text())
kejadian = json.loads((SINI / "web/kejadian.json").read_text())
adegan, mulai = [], 0.0
for a in naskah["adegan"]:
    lama = round(kata[a["id"]][-1][1] + JEDA + (1.3 if a is naskah["adegan"][-1] else 0.5), 3)
    adegan.append({**a, "kata": kata[a["id"]], "lama": lama, "mulai": mulai}); mulai += lama
N = int(mulai * SR) + SR
(SINI / "data.json").write_text(json.dumps({"jeda": JEDA, "mode": naskah.get("mode", "tapin"), "adegan": adegan}, ensure_ascii=False))
rng = np.random.default_rng(7)
w = lambda d: np.arange(int(d * SR)) / SR


def sapu(a, b, d, turun=8):
    t = w(d); return np.sin(2 * np.pi * np.cumsum(a * (b / a) ** (t / d)) / SR) * np.exp(-t * turun)
def desis(d, lebar):
    x = rng.standard_normal(int(d * SR)); return np.convolve(x, np.ones(lebar) / lebar, "same") * np.sin(np.pi * w(d) / d) ** 2
def lonceng(f, d=0.9): t = w(d); return sum(np.sin(2 * np.pi * f * k * t) * g * np.exp(-t * r) for k, g, r in ((1, 1, 5), (2.76, 0.35, 9), (5.4, 0.15, 14)))


EFEK = {"pop": sapu(320, 950, 0.13, 22) * 0.8, "boing": sapu(180, 420, 0.4, 7) * (1 + 0.5 * np.sin(2 * np.pi * 21 * w(0.4))) * 0.55, "wus": desis(0.5, 10) * 1.6, "cepret": np.concatenate([sapu(900, 120, 0.12, 25), desis(0.15, 4) * 0.6]),
        "salah": np.concatenate([np.sign(np.sin(2 * np.pi * 150 * w(0.13))) * 0.22, np.zeros(2600), np.sign(np.sin(2 * np.pi * 118 * w(0.24))) * 0.22]), "ding": lonceng(1318) * 0.42, "klik": sapu(1500, 700, 0.05, 60) * 0.7, "turun": sapu(850, 210, 0.7, 3) * 0.35}
suara, efek, musik = np.zeros(N), np.zeros(N), np.zeros(N)


def tambah(ke, x, t, g=1.0):
    i = int(t * SR); n = min(len(x), N - i)
    if n > 0: ke[i:i + n] += x[:n] * g


for a in adegan:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(P / f"vo-{a['id']}.mp3"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    tambah(suara, np.frombuffer(raw, np.float32)[: int((a["lama"] - JEDA) * SR)], a["mulai"] + JEDA)
    for f, nama in kejadian[a["id"]]: tambah(efek, EFEK[nama], a["mulai"] + f * a["lama"])
    if a["mulai"]: tambah(efek, EFEK["wus"], a["mulai"] - 0.2, 0.35)


def petik(f, d=0.5): t = w(d); return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) * np.exp(-t * 9) + 0.12 * np.sin(8 * np.pi * f * t) * np.exp(-t * 20)) * np.exp(-t * 7) * np.minimum(1, t * 250)
nada, ketuk = lambda m: 440 * 2 ** ((m - 69) / 12), 60 / 112
AKOR, POLA = [(60, 64, 67, 71), (57, 60, 64, 67), (65, 69, 72, 76), (55, 62, 67, 71)], [0, 2, 1, 3, 2, 1, 3, 2]
for b in range(int(mulai / (ketuk / 2)) + 1):
    akor = AKOR[(b // 8) % 4]; t = b * ketuk / 2
    if (b * 5) % 8 < 6: tambah(musik, petik(nada(akor[POLA[b % 8]] + 12)), t, 0.5)
    if b % 8 in (0, 3, 4): tambah(musik, petik(nada(akor[0] - 24), 0.6), t, 0.8)
    if b % 4 == 2: tambah(musik, desis(0.06, 2), t, 0.10)
    if b % 4 == 0: tambah(musik, sapu(140, 48, 0.2, 16), t, 0.55)
# Musik mengecil saat narator bicara.
halus = np.convolve((np.abs(suara) > 0.02).astype(float), np.ones(SR // 4) / (SR // 4), "same")
musik *= 0.16 * (1 - 0.55 * np.minimum(1, halus * 1.6)); akhir = np.clip((mulai - np.arange(N) / SR) / 0.7, 0, 1)
suara *= 0.75 / np.abs(suara).max()
x = ((suara + efek * 0.24 + musik) * akhir)[: int(mulai * SR)]
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", "loudnorm=I=-15:TP=-1.5:LRA=9", "-ar", "44100", str(P / "campur.wav")], input=x.astype(np.float32).tobytes(), check=True)
print(f"{mulai:.2f} detik", [(a["id"], a["lama"]) for a in adegan])
