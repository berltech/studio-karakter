"""Agent Pengamat: menonton video jadi lewat Gemini dan mencatat masalah yang terlihat atau terdengar."""
import subprocess, sys
from pathlib import Path

SINI = Path(__file__).parent.parent; sys.path.insert(0, str(SINI))
from telinga import nilai  # noqa: E402

MINTA = """Kamu penonton TikTok Indonesia sekaligus sutradara animasi yang jujur dan teliti. Tonton video animasi pendek ini sampai habis, dengan suaranya.
Judul: {judul}. Jenis: {mode}.
Naskah yang diucapkan, sebagai patokan:
{naskah}

Balas JSON: {{"hook": 1-10, "visual": 1-10, "suara": 1-10, "lucu": 1-10, "jelas": 1-10, "lanjut_nonton": true atau false,
"masalah": [{{"detik": "mm:dd", "apa": "...", "berat": "berat|sedang|ringan"}}], "terbaik": "bagian paling berhasil", "saran": ["maksimal 3 perbaikan yang paling berpengaruh"]}}
Laporkan hanya yang benar-benar kamu lihat atau dengar: tokoh terpotong, teks tertutup, gambar rusak, gerak aneh, suara tidak pas dengan mulut, ucapan salah, efek mengganggu, bagian membosankan. Jangan mengarang masalah."""


def tonton(P, n):
    kecil = P / "kecil.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(P / "video.mp4"), "-vf", "scale=360:-2,fps=10", "-c:v", "libx264", "-crf", "28", "-preset", "fast", "-c:a", "aac", "-b:a", "96k", str(kecil)], check=True)
    teks = "\n".join(f"{u['siapa']}: {u['teks']}" for a in n["adegan"] for u in a["ucapan"])
    try: return nilai([str(kecil)], MINTA.format(judul=n["judul"], mode=n["mode"], naskah=teks), model=["gemini-3.7-flash", "gemini-3.5-flash-lite"], batas=75)[1]
    finally: kecil.unlink(missing_ok=True)
