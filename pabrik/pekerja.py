"""Pekerja animasi: mengambil tugas dari Studio, menjalankan agent dan render, lalu melaporkan kemajuannya.
Dua antrean berjalan terpisah: menulis naskah (ringan) dan membuat video (berat, satu per satu)."""
import json, os, shutil, subprocess, threading, time, traceback, urllib.error, urllib.request
from pathlib import Path
from . import campur, naskah, suara, tonton, video
from .agen import Catatan
from .jalan import simpan

SINI, HASIL = Path(__file__).parent.parent, Path.home() / "produksi/hasil"
STUDIO = os.environ.get("STUDIO_URL", "http://127.0.0.1:8090")
TOKEN = os.environ.get("PABRIK_TOKEN") or next(b.split("=", 1)[1] for b in (Path.home() / "apps/berl-studio/.env").read_text().splitlines() if b.startswith("PABRIK_TOKEN="))


def studio(jalur, data=None):
    r = urllib.request.Request(f"{STUDIO}/api/pabrik/{jalur}", json.dumps(data or {}).encode(), {"content-type": "application/json", "x-pabrik": TOKEN})
    with urllib.request.urlopen(r, timeout=30) as x: return json.load(x)



class Kabar:
    """Mengirim tahap dan persen tiap beberapa detik, supaya layar Studio tahu pekerjanya masih hidup."""
    def __init__(self, tugas, P): self.id, self.P, self.tahap, self.persen, self.hidup, self.bingkai = tugas["id"], P, "", 0, True, 0; threading.Thread(target=self.jalan, daemon=True).start()
    def waktu(self): f = self.P / "waktu.jsonl"; return [json.loads(b) for b in f.read_text().splitlines()] if f.exists() else []
    def kirim(self):
        if self.bingkai: self.persen = min(99, round(100 * len(list((self.P / "bingkai").glob("*.jpg"))) / self.bingkai))
        try: studio("lapor", dict(id=self.id, tahap=self.tahap, persen=self.persen, waktu=self.waktu()))
        except (urllib.error.URLError, TimeoutError): pass
    def jalan(self):
        while self.hidup: time.sleep(12); self.hidup and self.kirim()
    def __call__(self, tahap): self.tahap, self.persen, self.bingkai = tahap, 0, 0; self.kirim()


def tulis(t, P, kabar):
    for f in P.glob("*"):  # Naskah ditulis ulang dari awal, jadi sisa percobaan lama tidak boleh ikut terpakai.
        shutil.rmtree(f) if f.is_dir() else f.unlink()
    catat = Catatan(P, kabar); (P / "mulai").write_text(str(time.time()))
    bahan = simpan(P / "riset.txt", catat("Riset", "Agent Riset", lambda: naskah.riset(t["topik"], t["arahan"])))
    n = catat("Menulis naskah", "Agent Copywriter", lambda: naskah.tulis(t["topik"], t["mode"], bahan, t["arahan"]))
    for putaran in range(3):
        g = naskah.periksa_naskah(n); nilai = catat("Memeriksa naskah", "Agent Checker", lambda: naskah.periksa(n, t["mode"], bahan))
        if nilai["lolos"] and not g: break
        if putaran == 2:
            if g: raise RuntimeError("Naskah belum sesuai setelah tiga kali: " + "; ".join(g[:3]))
            break
        n = catat("Merevisi naskah", "Agent Copywriter", lambda: naskah.perbaiki(n, g + nilai["temuan"], t["mode"], bahan, t["arahan"]))
    n["mode"], n["checker"] = t["mode"], nilai; n["caption"] = " ".join([n.get("caption", "").strip(), *n.get("hashtag", [])]).strip(); n["hashtag"] = []
    simpan(P / "naskah.json", n); studio("naskah", dict(id=t["id"], naskah=n, waktu=kabar.waktu()))


def buat(t, P, kabar):
    catat, n, lama = Catatan(P, kabar), t["naskah"], P / "naskah.json"
    # Naskah yang disunting pemilik membatalkan suara dan gambar lama. Kalau sama, tahap yang sudah jadi dipakai lagi.
    if not lama.exists() or json.loads(lama.read_text())["adegan"] != n["adegan"]:
        for f in [*P.glob("req-*"), P / "susunan.json", P / "peta.json"]: f.unlink(missing_ok=True)
    simpan(lama, n); f = P / "susunan.json"
    s = json.loads(f.read_text()) if f.exists() else simpan(f, catat("Menyusun adegan", "Agent Sutradara", lambda: naskah.sutradarai(n)))
    if not (P / "peta.json").exists(): catat("Merekam suara", "Gemini TTS", lambda: suara.rekam(n, P))
    if not all((P / f"{p['berkas']}.json").exists() for p in json.loads((P / "peta.json").read_text())): catat("Mencari waktu tiap kata", "Whisper", lambda: suara.dengarkan(P))
    data, vo = suara.susun(n, s, P); catat("Musik dan efek suara", "Skrip", lambda: campur.campur(data, vo, P))
    def render(): shutil.rmtree(P / "bingkai", ignore_errors=True); kabar.bingkai = round(data["lama"] * 24); video.render(P, data); kabar.bingkai = 0
    catat("Render gambar", "VPS", render); catat("Menggabungkan video", "VPS", lambda: video.gabung(P))
    # Penilaian ini hanya catatan tambahan. Kalau modelnya sedang sibuk, videonya tetap dikirim.
    try: tinjauan = catat("Menonton hasil", "Agent Pengamat", lambda: tonton.tonton(P, n)); simpan(P / "tonton.json", tinjauan)
    except (Exception, SystemExit) as e: print("pengamat dilewati:", pesan(e), flush=True); tinjauan = None
    folder = HASIL / t["akun"]; folder.mkdir(parents=True, exist_ok=True); nama = f"animasi-{t['id']}.mp4"; shutil.copy(P / "video.mp4", folder / nama)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "1.6", "-i", str(P / "video.mp4"), "-frames:v", "1", "-vf", "scale=540:-1", str(folder / nama.replace(".mp4", ".jpg"))], check=True)
    studio("video", dict(id=t["id"], file=f"{t['akun']}/{nama}", durasi=data["lama"], tinjauan=tinjauan if isinstance(tinjauan, dict) else None, waktu=kabar.waktu()))


def pesan(e):
    s = str(e)
    if type(e).__name__ == "KuotaHabis": return "Kuota gratis suara Gemini hari ini habis. Klik Coba lagi setelah jam 15.00 WIB, bagian yang sudah jadi tidak diulang."
    if "GEMINI_API_KEY" in s or "Gemini menolak" in s: return s[:300]
    return (s or type(e).__name__)[:400]


def antrean(jenis, kerja):
    while True:
        try: t = studio(f"ambil?jenis={jenis}")
        except Exception as e: print(jenis, "Studio belum bisa dihubungi:", type(e).__name__, flush=True); time.sleep(20); continue
        if not t: time.sleep(5); continue
        P = SINI / "proyek" / f"animasi-{t['id']}"; P.mkdir(parents=True, exist_ok=True); kabar = Kabar(t, P)
        print(jenis, t["id"], "mulai", flush=True)
        try: kerja(t, P, kabar); print(jenis, t["id"], "selesai", flush=True)
        except (Exception, SystemExit) as e:
            traceback.print_exc(); kabar.hidup = False
            try: studio("gagal", dict(id=t["id"], pesan=pesan(e)))
            except Exception: pass
        finally: kabar.hidup = False


if __name__ == "__main__":
    threading.Thread(target=antrean, args=("naskah", tulis), daemon=True).start(); antrean("video", buat)
