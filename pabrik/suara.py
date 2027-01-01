"""Naskah menjadi suara Gemini, lalu tiap kata dicari waktunya supaya mulut, teks, dan gerak pas."""
import difflib, json, re, subprocess, sys, wave
from pathlib import Path
import numpy as np
from . import kamus as K
from .naskah import bersih

SINI = Path(__file__).parent.parent; sys.path.insert(0, str(SINI))
from gemini_suara import bicara  # noqa: E402

SR, JEDA = 24000, 0.22
polos = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())


def baca(f):
    with wave.open(str(f)) as w: assert w.getframerate() == SR and w.getnchannels() == 1, "bentuk wav berubah"; return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768


def arahan(u):
    s = u["siapa"]; dasar = "Narator perempuan muda Jakarta, lagi cerita ke teman dekat sambil ketawa kecil, spontan, bukan membaca naskah" if s == "narator" else f"Pengisi suara tokoh kartun komedi yang aktingnya lepas dan berlebihan, {K.TOKOH[s][2]}, logat Jakarta santai, spontan, bukan membaca naskah"
    return f"{dasar}. {u.get('gaya', '')}"
suara_untuk = lambda s: K.NARATOR if s == "narator" else K.TOKOH[s][1]


def beda(lama, baru):
    """Ucapan yang kalimatnya berubah, atau None kalau susunan bicaranya sudah lain sehingga harus direkam dari awal."""
    a, b = lama["adegan"], baru["adegan"]
    if [[u["siapa"] for u in x["ucapan"]] for x in a] != [[u["siapa"] for u in x["ucapan"]] for x in b]: return None
    d = [(i, j) for i, (x, y) in enumerate(zip(a, b)) for j, (u, v) in enumerate(zip(x["ucapan"], y["ucapan"])) if u["teks"] != v["teks"]]
    return d if len(d) <= 5 else None


def rekam_ulang(n, P, daftar):
    """Hanya kalimat yang berubah yang direkam lagi, dikelompokkan dua suara per permintaan supaya hemat kuota. Entri belakangan di peta menggantikan yang lama."""
    peta = json.loads((P / "peta.json").read_text()); nomor = 1 + max(int(p["berkas"][4:]) for p in peta); siapa = list(dict.fromkeys(n["adegan"][i]["ucapan"][j]["siapa"] for i, j in daftar))
    for k in range(0, len(siapa), 2):
        orang = siapa[k:k + 2]; bagian = [(i, j, n["adegan"][i]["ucapan"][j]) for i, j in daftar if n["adegan"][i]["ucapan"][j]["siapa"] in orang]
        wav, model = bicara([(u["siapa"], u["teks"], arahan(u)) for *_, u in bagian], {s: suara_untuk(s) for s in orang})
        (P / f"req-{nomor}.wav").write_bytes(wav); peta.append(dict(berkas=f"req-{nomor}", bagian=[[i, j] for i, j, _ in bagian], model=model)); nomor += 1
    (P / "peta.json").write_text(json.dumps(peta))


def rekam(n, P):
    """Narator dan tokoh pertama satu permintaan supaya obrolannya nyambung. Tokoh kedua permintaan sendiri."""
    semua = [(i, j, u) for i, a in enumerate(n["adegan"]) for j, u in enumerate(a["ucapan"])]
    urut = list(dict.fromkeys(u["siapa"] for *_, u in semua)); utama = [s for s in urut if s != "narator"]
    grup = [["narator", *utama[:1]], utama[1:]] if "narator" in urut else [utama[:2]]
    peta = []
    for k, orang in enumerate(g for g in grup if g):
        bagian = [(i, j, u) for i, j, u in semua if u["siapa"] in orang]
        if not bagian: continue
        wav, model = bicara([(u["siapa"], u["teks"], arahan(u)) for *_, u in bagian], {s: suara_untuk(s) for s in orang})
        (P / f"req-{k}.wav").write_bytes(wav); peta.append(dict(berkas=f"req-{k}", bagian=[[i, j] for i, j, _ in bagian], model=model))
    (P / "peta.json").write_text(json.dumps(peta)); return peta


def dengarkan(P):
    subprocess.run(["sudo", "docker", "run", "--rm", "--init", "--cpus", "7", "-u", "1000:1000", "-v", f"{P.resolve()}:/p", "-v", f"{SINI}/pabrik:/s:ro", "studio-suara", "python", "/s/dengar.py", "/p"], check=True, capture_output=True, timeout=600)


def cocokkan(teks, dengar):
    """Memasangkan kata naskah dengan kata yang terdengar. Kata yang tidak ketemu mengisi celah di antara tetangganya."""
    a, b, w = [polos(x) for x in teks], [polos(x[2]) for x in dengar], [None] * len(teks)
    D = np.zeros((len(a) + 1, len(b) + 1)); D[:, 0] = np.arange(len(a) + 1); D[0] = np.arange(len(b) + 1); mirip = {}
    for i, x in enumerate(a):
        for j, y in enumerate(b): mirip[i, j] = 1 - difflib.SequenceMatcher(None, x, y).ratio(); D[i + 1, j + 1] = min(D[i, j] + mirip[i, j] * 1.7, D[i, j + 1] + 0.95, D[i + 1, j] + 0.95)
    i, j = len(a), len(b)
    while i and j:
        if D[i, j] == D[i - 1, j - 1] + mirip[i - 1, j - 1] * 1.7: w[i - 1] = dengar[j - 1][:2] if mirip[i - 1, j - 1] < 0.7 else None; i -= 1; j -= 1
        elif D[i, j] == D[i - 1, j] + 0.95: i -= 1
        else: j -= 1
    cocok = sum(x is not None for x in w) / max(1, len(w)); k = 0
    while k < len(w):
        if w[k]: k += 1; continue
        e = k
        while e < len(w) and not w[e]: e += 1
        a0 = w[k - 1][1] if k else (max(0, w[e][0] - 0.28 * (e - k)) if e < len(w) else 0); b0 = w[e][0] if e < len(w) else a0 + 0.28 * (e - k); b0 = max(b0, a0 + 0.06 * (e - k))
        for q in range(k, e): w[q] = [a0 + (b0 - a0) * (q - k) / (e - k), a0 + (b0 - a0) * (q - k + 1) / (e - k)]
        k = e
    return w, cocok


def potong(n, P):
    """Rekaman panjang dipotong per ucapan di titik paling hening. Hasilnya {(adegan, ucapan): (suara, kata)}."""
    hasil, terburuk = {}, 1.0
    for p in json.loads((P / "peta.json").read_text()):
        x, dengar = baca(P / f"{p['berkas']}.wav"), json.loads((P / f"{p['berkas']}.json").read_text()); ucap = [bersih(n["adegan"][i]["ucapan"][j]["teks"]).split() for i, j in p["bagian"]]
        w, cocok = cocokkan([k for u in ucap for k in u], dengar); terburuk = min(terburuk, cocok)
        L = 240; keras = np.array([np.sqrt(np.mean(x[i:i + L] ** 2)) for i in range(0, len(x) - L, L)]); batas, c = [0.0], 0
        for u in ucap[:-1]:
            c += len(u); a, b = w[c - 1][1], max(w[c][0], w[c - 1][1] + 0.05); i0, i1 = int(max(0, a - 0.05) * 100), int((b + 0.02) * 100) + 1; seg = keras[i0:i1]; lebar = max(1, min(8, len(seg)))
            batas.append((i0 + (int(np.argmin(np.convolve(seg, np.ones(lebar) / lebar, "same"))) if len(seg) else 0)) / 100)
        batas.append(len(x) / SR); c = 0; ambang = max(0.004, keras.max() * 0.022)
        for (i, j), u, a, b in zip(p["bagian"], ucap, batas, batas[1:]):
            ks = keras[int(a * 100):int(b * 100)]; isi = np.nonzero(ks > ambang)[0]
            if not len(isi): raise RuntimeError(f"Suara adegan {i + 1} ucapan {j + 1} kosong")
            a2, b2 = a + max(0, isi[0] / 100 - 0.03), min(b, a + isi[-1] / 100 + 0.09); s = x[int(a2 * SR):int(b2 * SR)].copy(); f = min(240, len(s) // 4); s[:f] *= np.linspace(0, 1, f); s[-f:] *= np.linspace(1, 0, f)
            hasil[i, j] = (s, [[round(max(0, p0 - a2), 3), round(min(b2 - a2, max(p1, p0 + 0.05) - a2), 3), k] for (p0, p1), k in zip(w[c:c + len(u)], u)]); c += len(u)
    return hasil, terburuk


def rapatkan(x, kata, cepat):
    """Jeda di tengah ucapan dipotong sampai 0,2 detik, lalu temponya dinaikkan sedikit tanpa mengubah nada."""
    L = 240; diam = np.array([np.sqrt(np.mean(x[i:i + L] ** 2)) for i in range(0, len(x) - L, L)]); diam = diam < max(0.004, diam.max() * 0.03); buang, i = [], 0
    while i < len(diam):
        j = i
        while j < len(diam) and diam[j]: j += 1
        if j - i > 30: buang.append((i / 100 + 0.1, j / 100 - 0.1))
        i = max(j, i + 1)
    geser = lambda t: t - sum(min(max(0, t - a), b - a) for a, b in buang); sisa, lalu = [], 0
    for a, b in [*buang, (len(x) / SR, 0)]:
        y = x[int(lalu * SR):int(a * SR)].copy(); f = min(120, len(y) // 2)
        if f: y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
        sisa.append(y); lalu = b
    y = np.concatenate(sisa); y = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", f"atempo={cepat}", "-f", "f32le", "-"], input=y.astype(np.float32).tobytes(), capture_output=True, check=True).stdout, np.float32)
    return y, [[round(geser(a) / cepat, 3), round(geser(b) / cepat, 3), k] for a, b, k in kata]


def foto_produk(p):
    """Foto asli ikut di dalam data film, jadi render di T4 dan di VPS memakai kemasan yang sama."""
    if m := K.MODEL.get(p["file"]): return dict(nama=p["nama"], model=m)
    import base64, io
    from PIL import Image
    i = Image.open(Path.home() / "produksi/foto" / Path(p["file"]).name).convert("RGBA"); i = i.crop(i.getchannel("A").getbbox()); i.thumbnail((1000, 1100)); b = io.BytesIO(); i.save(b, "PNG")
    return dict(nama=p["nama"], foto="data:image/png;base64," + base64.b64encode(b.getvalue()).decode())


def susun(n, s, P):
    """Menggabungkan naskah, susunan adegan, dan suara menjadi data.json yang diputar mesin film."""
    potongan, cocok = potong(n, P); laju = sum(len(k) for _, k in potongan.values()) / sum(len(x) / SR for x, _ in potongan.values()); cepat = round(min(1.06, max(1.0, 2.6 / laju)), 3)
    potongan = {k: rapatkan(*v, cepat) for k, v in potongan.items()}; film, vo, t0 = [], [], 0.0
    for i, (a, b) in enumerate(zip(n["adegan"], s["adegan"])):
        t, ucapan = 0.2 if i else 0.1, []  # Di awal video tidak boleh ada jeda sunyi.
        for j, u in enumerate(a["ucapan"]):
            x, kata = potongan[i, j]; kata = [[round(p + t, 3), round(q + t, 3), k] for p, q, k in kata]; ucapan.append(dict(siapa=u["siapa"], teks=bersih(u["teks"]), mulai=round(t, 3), akhir=kata[-1][1], kata=kata, bidikan=b["bidikan"][j])); vo.append((t0 + t, x)); t += len(x) / SR + JEDA
        aksi = []
        for e in b.get("aksi") or []:
            u = ucapan[e.get("ucapan", 0)]; cari = polos(e.get("kata") or ""); k = next((q for q in u["kata"] if cari and (polos(q[2]) == cari or polos(q[2]).startswith(cari))), None)
            mulai = k[0] - 0.06 if k else (0.02 if e.get("ucapan", 0) == 0 else u["mulai"] - 0.06)
            aksi.append({**{q: e[q] for q in ("tokoh", "gerak", "emosi", "benda", "teks") if e.get(q)}, "t": round(max(0.02, mulai), 3)})
        # Papan ada di atas tokoh, jadi selama papan tampil kamera harus cukup lebar untuk memuatnya.
        if papan := [e["t"] for e in aksi if e.get("benda") == "papan"]:
            for u in ucapan:
                if u["akhir"] > min(papan): u["bidikan"] = "semua"
        # Sinar tetap menyala kalau perisai datang belakangan; aksi masuk selalu lebih dulu dari aksi lain tokoh yang sama.
        for m in [e for e in aksi if e.get("gerak") in K.MASUK]:
            for e in aksi:
                if e is not m and e.get("tokoh") == m["tokoh"] and e["t"] < m["t"] + 0.35: e["t"] = round(m["t"] + 0.4, 3)
        lama = round(t - JEDA + (1.1 if i == len(n["adegan"]) - 1 else 0.22), 3)
        film.append(dict(tempat=b["tempat"], tokoh=b["tokoh"], kotak=(n["judul"] if i == 0 else a.get("kotak") or ""), ucapan=ucapan, aksi=sorted(aksi, key=lambda e: e["t"]), lama=lama, mulai=round(t0, 3))); t0 += lama
    if n.get("produk"): produk = foto_produk(n["produk"])
    else: produk = None
    data = dict(**({"produk": produk} if produk else {}), mode=n["mode"], judul=n["judul"], cocok=round(cocok, 3), lama=round(t0, 3), adegan=film); (P / "data.json").write_text(json.dumps(data, ensure_ascii=False)); return data, vo
