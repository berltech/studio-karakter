"""Render dan pencocokan teks di mesin T4 Google Colab. Mesin selalu dimatikan, juga kalau ada yang gagal."""
import json, os, subprocess, tarfile, tempfile, threading, time
from datetime import date
from pathlib import Path
from . import campur, suara

SINI, COLAB = Path(__file__).parent.parent, str(Path.home() / "services/colab/colab")


class Ditolak(Exception): """Mesin tidak tersedia. Pemanggil boleh kembali ke VPS."""


SIAP = r'''
import os, subprocess, time
from concurrent.futures import ThreadPoolExecutor
t = time.time()
def r(c):
    p = subprocess.run(c, shell=True, capture_output=True, text=True)
    if p.returncode: raise RuntimeError(c[:80] + (p.stdout + p.stderr)[-500:])
def peramban(): r("pip install -q playwright==1.55.0 && playwright install --with-deps chromium")
def telinga(): r("pip install -q faster-whisper==1.2.1 'av<16' nvidia-cublas-cu12 'nvidia-cudnn-cu12==9.*' && python3 -c \"from faster_whisper import WhisperModel; WhisperModel('small', device='cuda', compute_type='int8_float16', download_root='/content/model')\"")
def egl():
    os.makedirs("/usr/share/glvnd/egl_vendor.d", exist_ok=True); open("/usr/share/glvnd/egl_vendor.d/10_nvidia.json", "w").write('{"file_format_version":"1.0.0","ICD":{"library_path":"libEGL_nvidia.so.0"}}')
    r("mkdir -p /content/k && tar xzf /content/web.tgz -C /content/k")
egl()
with ThreadPoolExecutor(2) as e:
    kerja = [e.submit(peramban), e.submit(telinga)]
    while not all(k.done() for k in kerja): time.sleep(5); print("menyiapkan", round(time.time() - t), flush=True)
    for k in kerja: k.result()
print("BERES")
'''
DENGAR = r'''
import subprocess
r = subprocess.run("mkdir -p /content/NAMA && tar xzf /content/NAMA-suara.tgz -C /content/NAMA && LD_LIBRARY_PATH=$(python3 -c 'import nvidia.cublas.lib as a, nvidia.cudnn.lib as b; print(list(a.__path__)[0], list(b.__path__)[0], sep=chr(58))'):/usr/lib64-nvidia:$LD_LIBRARY_PATH python3 /content/k/dengar.py /content/NAMA cuda && cd /content/NAMA && tar cf /content/NAMA-kata.tar req-*.json", shell=True, capture_output=True, text=True)
print((r.stdout + r.stderr)[-600:] if r.returncode else "BERES")
'''
RENDER = r'''
import os, shutil, subprocess, time
d, b = "/content/NAMA", "/content/NAMA-bingkai"; t = time.time(); shutil.rmtree(b, ignore_errors=True); os.makedirs(b)
r = subprocess.run(f"mkdir -p {d} && tar xf {d}-film.tar -C {d} && cp {d}/data.json /content/k/data.json", shell=True, capture_output=True, text=True); assert not r.returncode, r.stderr
p = subprocess.Popen(["python3", "/content/k/render.py", "film/film.html"], env={**os.environ, "PEKERJA": "3", "GPU": "1", "BINGKAI": b, "LD_LIBRARY_PATH": "/usr/lib64-nvidia"}, stdout=open(d + "/log", "w"), stderr=subprocess.STDOUT)
while p.poll() is None: time.sleep(4); print("bingkai", len(os.listdir(b)), flush=True)
n = len(os.listdir(b)); catatan = open(d + "/log").read(); assert not p.returncode and "GALAT" not in catatan and abs(n - PERLU) <= 1, f"{n} dari PERLU bingkai " + catatan[-500:]
assert "NVIDIA" in catatan, "render tidak memakai GPU: " + catatan[:300]
print("WAKTU render", round(time.time() - t, 1), flush=True); t = time.time()
p = subprocess.Popen(f"ffmpeg -v error -y -framerate 24 -i {b}/%05d.jpg -i {d}/campur.wav -map 0:v -map 1:a -c:v h264_nvenc -preset p5 -rc vbr -cq 19 -b:v 0 -pix_fmt yuv420p -r 24 -c:a aac -b:a 192k -shortest -movflags +faststart {d}/video.mp4", shell=True, stderr=open(d + "/gabung", "w"))
while p.poll() is None: time.sleep(3); print("menggabung", round(time.time() - t), flush=True)
assert not p.returncode, open(d + "/gabung").read()[-500:]
print("WAKTU gabung", round(time.time() - t, 1)); print("BERES")
'''


class Mesin:
    def __init__(self, nama="studio", jenis="T4", batas=1500): self.nama, self.jenis, self.batas, self.waktu = nama, jenis, batas, []
    def cli(self, *a, batas=300):
        r = subprocess.run([COLAB, *a], capture_output=True, text=True, timeout=batas, env={**os.environ, "COLAB_CLI_ASSIGN_RETRIES": "1"}); return r.returncode, r.stdout + r.stderr
    def catat(self, tahap, kerja):
        t = time.time(); h = kerja(); self.waktu.append([tahap, round(time.time() - t, 1)]); return h
    def jalankan(self, kode, batas=600, lapor=None):
        with tempfile.NamedTemporaryFile("w", suffix=".py") as f:
            f.write(kode); f.flush(); p = subprocess.Popen([COLAB, "exec", "-s", self.nama, "--timeout", "120", "-f", f.name], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
            henti = threading.Timer(batas, p.kill); henti.start(); s = ""
            try:
                for b in p.stdout: s += b; lapor and lapor(b.strip())
                p.wait()
            finally: henti.cancel(); p.poll() is None and p.kill()
        if "BERES" not in s: raise RuntimeError(f"{self.jenis} gagal: {s[-700:]}")
        return s
    def kirim(self, dari, ke):
        k, s = self.cli("upload", "-s", self.nama, str(dari), ke)
        if k: raise RuntimeError("Kirim file gagal: " + s[-200:])
    def ambil(self, dari, ke):
        k, s = self.cli("download", "-s", self.nama, dari, str(ke))
        if k or not Path(ke).exists(): raise RuntimeError("Ambil file gagal: " + s[-200:])
    def __enter__(self):
        def nyala():
            k, s = self.cli("new", "-s", self.nama, "--gpu", self.jenis, batas=240)
            if f"[{self.nama}]" not in self.cli("sessions")[1]: raise Ditolak(s.strip().splitlines()[-1][:300] if s.strip() else "tanpa keterangan")
        self.catat("Menyalakan mesin", nyala); self.jaga = threading.Timer(self.batas, self.mati); self.jaga.daemon = True; self.jaga.start()
        try: self.catat("Menyiapkan program", self.siapkan)
        except BaseException: self.mati(); raise
        return self
    def siapkan(self):
        with tempfile.TemporaryDirectory() as d:
            f = Path(d) / "web.tgz"
            with tarfile.open(f, "w:gz") as t: t.add(SINI / "web", "web", filter=lambda x: None if x.name == "web/label/asli" else x); t.add(SINI / "render.py", "render.py"); t.add(SINI / "pabrik/dengar.py", "dengar.py")
            self.kirim(f, "/content/web.tgz")
        self.jalankan(SIAP)
    def mati(self): self.cli("stop", "-s", self.nama)
    def __exit__(self, *a): self.jaga.cancel(); self.mati()

    def dengarkan(self, P):
        with tempfile.TemporaryDirectory() as d:
            f = Path(d) / "s.tgz"
            with tarfile.open(f, "w:gz") as t: [t.add(x, x.name) for x in P.glob("req-*.wav")]
            self.kirim(f, f"/content/{P.name}-suara.tgz"); self.jalankan(DENGAR.replace("NAMA", P.name)); self.ambil(f"/content/{P.name}-kata.tar", Path(d) / "k.tar")
            with tarfile.open(Path(d) / "k.tar") as t: t.extractall(P, filter="data")

    def render(self, P, data, lapor=None):
        with tempfile.TemporaryDirectory() as d:
            f = Path(d) / "f.tar"
            with tarfile.open(f, "w") as t: t.add(P / "data.json", "data.json"); t.add(P / "campur.wav", "campur.wav")
            self.catat("Kirim bahan", lambda: self.kirim(f, f"/content/{P.name}-film.tar"))
        s = self.jalankan(RENDER.replace("NAMA", P.name).replace("PERLU", str(round(data["lama"] * 24))), lapor=lapor)
        self.waktu += [[{"render": "Render gambar", "gabung": "Gabung video dan suara"}[b.split()[1]], float(b.split()[2])] for b in s.splitlines() if b.startswith("WAKTU ")]
        self.catat("Unduh video", lambda: self.ambil(f"/content/{P.name}/video.mp4", P / "video.tmp.mp4")); os.chmod(P / "video.tmp.mp4", 0o644); os.replace(P / "video.tmp.mp4", P / "video.mp4")

    def video(self, n, s, P):
        """Dari VO sampai video jadi. Musik dan efek tetap dibuat di VPS."""
        self.catat("Cocokkan teks dengan suara", lambda: self.dengarkan(P)); data, vo = suara.susun(n, s, P)
        self.catat("Musik dan efek suara", lambda: campur.campur(data, vo, P)); self.render(P, data); return data


class Sewa:
    """Satu mesin T4 yang dipakai bergantian oleh semua video di antrean, lalu dimatikan kalau menganggur.
    Kalau T4 tidak bisa dipakai, ambil() mengembalikan None dan pemanggil mengerjakannya di VPS."""
    BUKU, NAMA, GANTI, NGANGGUR = SINI / "hasil/pemakaian-t4.json", "studio", 5400, 60
    TARIF, BATAS_HARI = 1.32, 5.0  # Unit per jam, terukur 30 Des 2026, dan batas unit per hari.

    def __init__(self): self.mesin, self.utas, self.nyala, self.pakai, self.sebab = None, None, 0, 0, ""
    def buku(self): return json.loads(self.BUKU.read_text()) if self.BUKU.exists() else {}
    def terpakai(self): return self.buku().get(str(date.today()), 0) + (self.umur() * self.TARIF / 3600)
    def umur(self): return time.time() - self.nyala if self.mesin else 0

    def mulai(self):
        """Menyalakan mesin di latar, supaya siap saat suaranya selesai direkam."""
        if self.utas and self.utas.is_alive(): return
        if self.mesin and self.umur() > self.GANTI: self.tutup()
        self.pakai = time.time()
        if self.mesin: return
        if self.terpakai() >= self.BATAS_HARI: self.sebab = f"batas {self.BATAS_HARI:g} unit hari ini sudah tercapai"; return
        def nyalakan():
            m = Mesin(self.NAMA, batas=self.GANTI + 1800); self.nyala = time.time()
            try: m.__enter__(); self.mesin, self.sebab = m, ""
            except Ditolak as e: self.sebab = "Google sedang tidak memberi mesin T4"; print("T4 ditolak:", e, flush=True)
            except Exception as e: self.catat(time.time() - self.nyala); self.sebab = "T4 gagal disiapkan"; print("T4 gagal:", type(e).__name__, str(e)[-400:], flush=True)
        self.utas = threading.Thread(target=nyalakan, daemon=True); self.utas.start()

    def ambil(self):
        if self.utas: self.utas.join()
        self.pakai = time.time(); return self.mesin

    def rusak(self, e): print("T4 berhenti di tengah:", type(e).__name__, str(e)[-500:], flush=True); self.sebab = "T4 berhenti di tengah jalan"; self.tutup()
    def catat(self, detik):
        b = self.buku(); h = str(date.today()); b[h] = round(b.get(h, 0) + detik * self.TARIF / 3600, 3); self.BUKU.parent.mkdir(exist_ok=True); self.BUKU.write_text(json.dumps(b, indent=1))
    def rapikan(self):
        if self.mesin and not (self.utas and self.utas.is_alive()) and time.time() - self.pakai > self.NGANGGUR: self.tutup()
    def tutup(self):
        m, self.mesin = self.mesin, None
        if m: self.catat(time.time() - self.nyala); m.__exit__()
    def saldo(self):
        s = subprocess.run([COLAB, "usage"], capture_output=True, text=True, timeout=60).stdout
        return next((float(b.split()[2]) for b in s.splitlines() if b.startswith("Current balance")), None)
