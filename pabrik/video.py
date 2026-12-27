"""Merender gambar, menggabungkannya dengan suara, lalu memeriksa hasilnya."""
import json, os, shutil, subprocess
from pathlib import Path

SINI = Path(__file__).parent.parent


def render(P, data):
    b = P / "bingkai"; b.mkdir(exist_ok=True)
    r = subprocess.run(["./jalan.sh", "film/film.html"], cwd=SINI, env={**os.environ, "HASIL": str(b.resolve()), "DATA": str((P / "data.json").resolve())}, capture_output=True, text=True)
    (P / "render.log").write_text(r.stdout + r.stderr); ada = len(list(b.glob("*.jpg"))); perlu = round(data["lama"] * 24)
    if "GALAT" in r.stdout or abs(ada - perlu) > 1: raise RuntimeError(f"Render berhenti di {ada} dari {perlu} bingkai. {r.stdout[-300:]}")


def gabung(P):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", "24", "-i", str(P / "bingkai/%05d.jpg"), "-i", str(P / "campur.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-r", "24", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(P / "video.tmp.mp4")], check=True)
    os.replace(P / "video.tmp.mp4", P / "video.mp4"); shutil.rmtree(P / "bingkai")
