import json, sys, time
from pathlib import Path
sys.path.insert(0, str(Path.home() / "apps/studio-karakter"))
from pabrik import t4
P = t4.SINI / "proyek/uji-coba"; n, s = (json.loads((P / f).read_text()) for f in ("naskah.json", "susunan.json")); t = time.time()
m = t4.Mesin("coba")
try:
    with m: m.video(n, s, P)
    print("JADI", (P / "video.mp4").stat().st_size)
except BaseException as e: print("GAGAL", type(e).__name__, str(e)[-900:])
print(m.waktu, round(time.time() - t)); print("SELESAI")
