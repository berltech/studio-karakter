"""Persiapan bersama untuk tes A, B, dan C: riset, naskah, cek, adegan, dan VO. Semua tahap dicatat waktunya."""
import json, sys, time
from pathlib import Path
sys.path.insert(0, str(Path.home() / "apps/studio-karakter"))
from pabrik import jalan, suara
from pabrik.agen import Catatan
V = {"uji-v1": ("Kenapa skincare harus dipakai urut", "edukasi", ""), "uji-v2": ("Sunscreen perlu diulang atau tidak", "tapin", "Tap in Hey Nuna UV Day Care Sunscreen")}
for nama, (topik, mode, arahan) in V.items():
    P = jalan.SINI / "proyek" / nama; t = time.time()
    try:
        n = jalan.buat(P, topik, mode, arahan, "naskah", lambda s: print(time.strftime("%H:%M:%S"), nama, s, flush=True))
        if not (P / "peta.json").exists(): Catatan(P)("Merekam suara", "Gemini TTS", lambda: suara.rekam(n, P))
        print("SIAP", nama, round(time.time() - t), "detik |", n["judul"], flush=True)
    except BaseException as e: print("GAGAL", nama, type(e).__name__, str(e)[:300], flush=True)
print("PERSIAPAN SELESAI", flush=True)
