"""Menyusun suara, efek, dan musik. Efek dari sfx-kit (CC0). Musiknya disusun di sini lalu dimainkan FluidSynth dengan FluidR3 (MIT)."""
import json, struct, subprocess, zlib
from pathlib import Path
import numpy as np

SR, ASET, SF2 = 48000, Path(__file__).parent.parent / "aset", "/usr/share/sounds/sf2/FluidR3_GM.sf2"
KATALOG = {s["id"]: s for s in json.loads((ASET / "sounds.json").read_text())["sounds"]}
GERAK = {"muncul": [("transform-stretch", 0, .5), ("pop-large-in", .12, .9)], "jatuh": [("faller-1s-soft", .36, .5, "akhir"), ("impact-heavy-soft", .38, 1)], "masuk_kiri": [("swish-medium", .1, .6), ("move-bounce", .1, .3)], "masuk_kanan": [("swish-medium", .1, .6), ("move-bounce", .1, .3)],
    "kabur_kiri": [("transform-stretch", .05, .5), ("zip-out-hard", .3, .9)], "kabur_kanan": [("transform-stretch", .05, .5), ("zip-out-hard", .3, .9)], "lompat": [("move-spring", .1, .6)], "girang": [("move-spring", .1, .45), ("pop-medium-in", .68, .5), ("pop-medium-in", 1.26, .5)], "kaget": [("pop-medium-in", 0, .6), ("move-spring", .04, .5)],
    "geleng": [("swish-soft", .1, .7), ("swish-soft", .32, .7), ("swish-soft", .54, .6)], "angguk": [("pop-small-in", .15, .6), ("pop-small-in", .57, .6)], "lambai": [("swish-soft", .15, .5)], "tunjuk_kiri": [("swish-medium", .08, .6)], "tunjuk_kanan": [("swish-medium", .08, .6)], "tunjuk_atas": [("pop-medium-in", .1, .7)], "tunjuk_depan": [("swish-medium", .08, .6)],
    "tolak": [("whoosh-medium-soft", .1, .7)], "tepuk": [("pop-small-in", .15, .5), ("pop-small-in", .4, .5), ("pop-small-in", .65, .5)], "pikir": [("notification-message-in-soft", .2, .35)], "menari": [("pop-medium-bubble", .2, .5), ("pop-medium-bubble", .78, .5)], "gemetar": [("props-zip", 0, .25)], "serang": [("reverse-whoosh-short-soft", .26, .6, "akhir"), ("impact-medium-firm", .33, 1)], "terpental": [("impact-heavy-firm", .02, 1), ("zip-out-medium", .15, .9)],
    "menyusut": [("transform-shrink", 0, .8)], "membesar": [("transform-inflate", 0, .7)], "memudar": [("faller-2s-soft", 0, .4), ("transform-shrink", .5, .5)], "hilang": [("appear-poof", .15, .8)], "mendekat": [("whoosh-medium-soft", .3, .6)]}
BENDA = {"sinar": [("shimmer-", .1, .5), ("whoosh-slow-soft", .3, .5)], "perisai": [("transform-grow", .05, .6), ("foley-glass-touch", .3, .5)], "busa": [("pop-small-bubble", .1, .6), ("pop-medium-bubble", .45, .5), ("pop-small-bubble", .8, .5), ("pop-large-bubble", 1.2, .35)], "kilau": [("shimmer-", .05, .8)], "hati": [("pop-medium-in", .1, .6), ("notification-message-in-soft", .3, .4)], "silang": [("impact-medium-soft", .05, .8), ("notification-error-soft", .1, .55)], "centang": [("notification-success-bubble", .05, .7)],
    "tanda_tanya": [("notification-failure-wobble", .1, .5)], "papan": [("whoosh-fast-soft", .1, .7), ("props-page-turn", .5, .5)], "jari": [("transform-stretch", .3, .8), ("appear-burst", 1.1, .8)], "tetes": [("props-drip", .2, .5), ("props-splash", .9, .35)], "oles": [("foley-fabric-slide", .15, .7), ("transform-stretch", .3, .25)],
    "koper": [("impact-light-firm", .1, .7), ("foley-wood-slide", .15, .4)], "lemon": [("pop-medium-bubble", .05, .7)], "payung": [("transform-inflate", .02, .5), ("pop-large-in", .12, .7)], "kacamata": [("zip-in-medium", .2, .6), ("shimmer-", .3, .4)]}


def muat(args): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", *args, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(float)
def tambah(ke, x, t, g=1.0):
    i = int(t * SR); x = x[max(0, -i):]; i = max(0, i); n = min(len(x), len(ke) - i)
    if n > 0: ke[i:i + n] += x[:n] * g


SFX = {}
def efek(ke, nama, t, g, titik="sinkron"):
    s = KATALOG.get(nama) or next(v for k, v in sorted(KATALOG.items()) if k.startswith(nama)); x = SFX.setdefault(s["id"], None)
    if x is None: x = SFX[s["id"]] = muat(["-i", str(ASET / s["file"])])
    tambah(ke, x, t - (len(x) / SR if titik == "akhir" else (s.get("sync") or {}).get("at", 0)), g)


# Musik: tiap bagian punya suasana. Tokoh masalah mengendap-endap di nada minor, akhirnya pindah ke mayor.
SUASANA = {"jahil": dict(akor=[(57, 60, 64), (57, 60, 64), (53, 57, 60), (52, 56, 59)], pola=[0, None, 1, 2, None, 1, 2, None], alat=45, pukul="tipis"), "tegang": dict(akor=[(57, 60, 64), (56, 59, 62), (53, 57, 60), (52, 56, 59)], pola=[0, 1, 2, 1, 0, 1, 2, 1], alat=45, pukul="jalan"),
           "terang": dict(akor=[(60, 64, 67), (55, 59, 62), (57, 60, 64), (53, 57, 60)], pola=[0, 2, 1, 2, 0, 2, 1, 2], alat=12, pukul="jalan"), "ceria": dict(akor=[(60, 64, 67), (65, 69, 72), (57, 60, 64), (55, 59, 62)], pola=[0, 1, 2, 1, 2, 1, 0, 2], alat=12, pukul="penuh")}


def suasana(a, i, n):
    if i >= n - 1 or a["tempat"] == "kulit_cerah": return "ceria"
    emosi = [t.get("emosi") for t in a["tokoh"]] + [e.get("emosi") for e in a["aksi"]]
    if "licik" in emosi and i < n * 0.45: return "jahil"
    return "tegang" if i < n * 0.55 else "terang"


def musik(data, P):
    benih = zlib.crc32(data["judul"].encode()); rng = np.random.default_rng(benih); bpm = [112, 118, 124][benih % 3]; geser = [-2, 0, 2, 3][benih // 7 % 4]; ketuk = 60 / bpm; T = 480; ev = []
    nada = lambda ch, p, t, d, v: ev.extend([(int(t / ketuk * T), 0x90 | ch, p, int(np.clip(v + rng.integers(-6, 7), 20, 120))), (int((t + d) / ketuk * T), 0x80 | ch, p, 0)])
    n = len(data["adegan"]); t, b = 0.0, 0; bagian = [(a["mulai"], a["mulai"] + a["lama"], SUASANA[suasana(a, i, n)]) for i, a in enumerate(data["adegan"])]
    while t < data["lama"] - 0.3:
        s = next((x for m0, m1, x in bagian if m0 <= t + 0.12 < m1), bagian[-1][2]); akor = [p + geser for p in s["akor"][b // 8 % 4]]; k = b % 8; ayun = 0.05 * ketuk if k % 2 else 0; q = s["pola"][k]; ch = 0 if s["alat"] == 45 else 1
        if q is not None: nada(ch, akor[q] + 12, t + ayun, ketuk * .4, 88 if k % 4 == 0 else 72)
        if k in (0, 4) or (k == 7 and s["pukul"] == "penuh"): nada(2, akor[0] - 24 if k != 4 else akor[2] - 24, t, ketuk * .8, 92)
        if s["pukul"] == "penuh" and k in (0, 3, 6): nada(3, akor[(k // 3 + b // 8) % 3] + 24, t, ketuk, 58)
        if s["alat"] == 45 and b // 8 % 2 and k in (5, 6, 7): nada(4, akor[[2, 1, 0][k - 5]] + 12, t, ketuk * .4, 62)
        if k in (2, 6): nada(9, 37 if s["pukul"] != "penuh" else 39, t, .1, 62 if s["pukul"] != "tipis" else 44)
        if s["pukul"] != "tipis" and k in (0, 4, 5): nada(9, 36, t, .1, 82 if k != 5 else 58)
        nada(9, 70, t + ayun, .08, 50 if k % 2 else 34) if s["pukul"] != "tipis" else None
        t += ketuk / 2; b += 1
    akhir = data["lama"] - 0.75; [nada(1, p + geser, akhir, .7, 90) for p in (60, 64, 67, 72)]; nada(3, 84 + geser, akhir, 1, 80)
    def panjang(x):
        o = [x & 127]
        while x := x >> 7: o.insert(0, x & 127 | 128)
        return bytes(o)
    trek = b"\0\xff\x51\x03" + struct.pack(">I", int(ketuk * 1e6))[1:] + b"".join(bytes([0, 0xC0 | c, p]) for c, p in ((0, 45), (1, 12), (2, 32), (3, 9), (4, 71))); lalu = 0
    for w, st, a, v in sorted(ev, key=lambda e: (e[0], e[1] & 0x10)): trek += panjang(w - lalu) + bytes([st, a, v]); lalu = w
    trek += b"\0\xff\x2f\0"; mid = P / "musik.mid"; mid.write_bytes(b"MThd" + struct.pack(">IHHH", 6, 0, 1, T) + b"MTrk" + struct.pack(">I", len(trek)) + trek)
    subprocess.run(["fluidsynth", "-ni", "-g", "0.7", "-r", str(SR), "-F", str(P / "musik.wav"), SF2, str(mid)], check=True, capture_output=True); return muat(["-i", str(P / "musik.wav")])


def campur(data, vo, P):
    N = int(data["lama"] * SR); suara, sfx, m = np.zeros(N), np.zeros(N), np.zeros(N)
    for t, x in vo: tambah(suara, np.interp(np.arange(int(len(x) * SR / 24000)) * 24000 / SR, np.arange(len(x)), x), t)
    for i, a in enumerate(data["adegan"]):
        if i: efek(sfx, "whoosh-fast-medium", a["mulai"] + .02, .5)
        if a["kotak"]: efek(sfx, "pop-large-in", a["mulai"] + .1, .6)
        for e in a["aksi"]:
            for nama, d, g, *k in (GERAK.get(e.get("gerak"), []) + BENDA.get(e.get("benda"), [])): efek(sfx, nama, a["mulai"] + e["t"] + d, g, *k)
    x = musik(data, P); m[:min(N, len(x))] = x[:N]
    rms = lambda y: np.sqrt(np.mean(y[np.abs(y) > 1e-4] ** 2)) + 1e-9; suara *= .13 / rms(suara); m *= .05 / rms(m); sfx *= .055 / rms(sfx)
    # Musik mengecil halus saat ada yang bicara, naik lagi di sela-selanya.
    e = np.sqrt(np.convolve(suara[::480] ** 2, np.ones(30) / 30, "same")); ada = np.interp(np.arange(N), np.arange(len(e)) * 480, np.clip(e / .06, 0, 1)); m *= 1 - .6 * ada; sfx *= 1 - .45 * ada; m *= np.clip((N - np.arange(N)) / SR / .25, 0, 1)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", "acompressor=threshold=-18dB:ratio=2.5:attack=8:release=120,loudnorm=I=-14:TP=-1.5:LRA=8", "-ar", str(SR), "-ac", "2", str(P / "campur.wav")], input=(suara + sfx + m).astype(np.float32).tobytes(), check=True)
