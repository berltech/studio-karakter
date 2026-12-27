"""Menjalankan satu video dari topik sampai jadi. Tahap yang sudah selesai tidak diulang.
Pakai: python3 -m pabrik.jalan proyek/NAMA "topik" edukasi|tapin [--sampai naskah|suara|video] [--arahan "..."]"""
import argparse, json, time
from pathlib import Path
from . import naskah, suara
from .agen import Catatan

SINI = Path(__file__).parent.parent


def simpan(f, d): f.write_text(json.dumps(d, ensure_ascii=False, indent=1) if not isinstance(d, str) else d); return d


def buat(P, topik, mode, arahan="", sampai="video", lapor=print):
    P.mkdir(parents=True, exist_ok=True); catat = Catatan(P, lapor); mulai = P / "mulai"
    if not mulai.exists(): mulai.write_text(str(time.time()))
    bahan = (P / "riset.txt").read_text() if (P / "riset.txt").exists() else simpan(P / "riset.txt", catat("Riset", "Agent Riset", lambda: naskah.riset(topik, arahan)))
    if (P / "naskah.json").exists(): n = json.loads((P / "naskah.json").read_text())
    else:
        n = catat("Menulis naskah", "Agent Copywriter", lambda: naskah.tulis(topik, mode, bahan, arahan))
        for putaran in range(3):
            g = naskah.periksa_naskah(n); nilai = catat("Memeriksa naskah", "Agent Checker", lambda: naskah.periksa(n, mode, bahan)); simpan(P / f"checker-{putaran + 1}.json", {**nilai, "bentuk": g})
            if nilai["lolos"] and not g: break
            if putaran == 2:
                if g: raise RuntimeError("Naskah belum sesuai: " + "; ".join(g[:3]))
                break
            simpan(P / f"naskah-{putaran + 1}.json", n); n = catat("Merevisi naskah", "Agent Copywriter", lambda: naskah.perbaiki(n, g + nilai["temuan"], mode, bahan, arahan))
        n["mode"], n["topik"], n["checker"] = mode, topik, nilai; simpan(P / "naskah.json", n)
    s = json.loads((P / "susunan.json").read_text()) if (P / "susunan.json").exists() else simpan(P / "susunan.json", catat("Menyusun adegan", "Agent Sutradara", lambda: naskah.sutradarai(n)))
    if sampai == "naskah": return n
    if not (P / "peta.json").exists(): catat("Merekam suara", "Gemini TTS", lambda: suara.rekam(n, P))
    if not all((P / f"{p['berkas']}.json").exists() for p in json.loads((P / "peta.json").read_text())): catat("Mencari waktu tiap kata", "Whisper di VPS", lambda: suara.dengarkan(P))
    from . import campur, video
    data, vo = suara.susun(n, s, P)
    if not (P / "campur.wav").exists(): catat("Musik dan efek suara", "Skrip", lambda: campur.campur(data, vo, P))
    if sampai == "suara": return n
    if not (P / "video.mp4").exists(): catat("Render gambar", "VPS", lambda: video.render(P, data)); catat("Gabung video dan suara", "VPS", lambda: video.gabung(P))
    (P / "selesai").write_text(str(time.time())); return n


if __name__ == "__main__":
    a = argparse.ArgumentParser(); a.add_argument("folder", type=Path); a.add_argument("topik"); a.add_argument("mode", choices=list(naskah.MODE)); a.add_argument("--sampai", default="video"); a.add_argument("--arahan", default=""); x = a.parse_args()
    buat(x.folder, x.topik, x.mode, x.arahan, x.sampai, lambda t: print(time.strftime("%H:%M:%S"), t, flush=True))
