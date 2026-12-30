"""Tes A (VPS penuh), B (satu T4, lalu video kedua antre di mesin yang sama), dan C (dua T4 bersamaan). Dijalankan bergantian."""
import json, shutil, subprocess, sys, threading, time
from pathlib import Path
sys.path.insert(0, str(Path.home() / "apps/studio-karakter"))
from pabrik import campur, suara, t4, video
D, H = t4.SINI / "proyek", {}
CATAT = Path(__file__).with_name("hasil.json")
def kabar(*a): print(time.strftime("%H:%M:%S"), *a, flush=True)
def simpan(k, v): H[k] = v; CATAT.write_text(json.dumps(H, ensure_ascii=False, indent=1)); kabar(k, json.dumps(v, ensure_ascii=False)[:900])
def salin(dari, ke):
    P = D / ke; shutil.rmtree(P, ignore_errors=True); P.mkdir()
    for f in [D / dari / x for x in ("naskah.json", "susunan.json", "peta.json")] + list((D / dari).glob("req-*.wav")): shutil.copy(f, P)
    return P, *(json.loads((P / f).read_text()) for f in ("naskah.json", "susunan.json"))
def saldo(): return subprocess.run([t4.COLAB, "usage"], capture_output=True, text=True).stdout.split("\n")[:2]
def aman(nama, kerja):
    try: kerja()
    except BaseException as e: simpan(nama + " GAGAL", f"{type(e).__name__}: {str(e)[-500:]}")

def a():
    P, n, s = salin("uji-v1", "uji-a"); w, awal = [], time.time()
    def c(nama, f): t = time.time(); h = f(); w.append([nama, round(time.time() - t, 1)]); return h
    c("Cocokkan teks dengan suara", lambda: suara.dengarkan(P)); data, vo = suara.susun(n, s, P); c("Musik dan efek suara", lambda: campur.campur(data, vo, P))
    c("Render gambar", lambda: video.render(P, data)); c("Gabung video dan suara", lambda: video.gabung(P)); simpan("A", dict(tahap=w, total=round(time.time() - awal), lama=data["lama"]))

def b():
    awal, s0 = time.time(), saldo(); m = t4.Mesin("uji-b")
    with m:
        tarif = saldo(); P, n, s = salin("uji-v1", "uji-b"); d = m.video(n, s, P); satu = round(time.time() - awal); i = len(m.waktu)
        simpan("B", dict(tahap=m.waktu[:i], total=satu, lama=d["lama"], saldo_awal=s0, tarif=tarif))
        P, n, s = salin("uji-v2", "uji-b2"); d = m.video(n, s, P)
        simpan("B2", dict(tahap=m.waktu[i:], total_dua=round(time.time() - awal), tambahan=round(time.time() - awal) - satu, lama=d["lama"]))
    simpan("B hidup", dict(detik=round(time.time() - awal), saldo=saldo()))

def c():
    awal, s0, hasil = time.time(), saldo(), {}
    def satu(nama, dari):
        m = t4.Mesin(nama)
        try:
            with m: P, n, s = salin(dari, nama); m.video(n, s, P)
            hasil[nama] = dict(tahap=m.waktu, selesai=round(time.time() - awal))
        except BaseException as e: hasil[nama] = dict(gagal=f"{type(e).__name__}: {str(e)[-300:]}", tahap=m.waktu, selesai=round(time.time() - awal))
    T = [threading.Thread(target=satu, args=x) for x in (("uji-c1", "uji-v1"), ("uji-c2", "uji-v2"))]; [x.start() for x in T]; time.sleep(60); tarif = saldo(); [x.join() for x in T]
    simpan("C", dict(hasil=hasil, total=round(time.time() - awal), saldo_awal=s0, tarif=tarif, saldo_akhir=saldo()))

for nama in sys.argv[1:]: kabar("mulai", nama); aman(nama.upper(), dict(a=a, b=b, c=c)[nama])
kabar("TES SELESAI")
