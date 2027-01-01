"""Pekerja animasi: mengambil tugas dari Studio, menjalankan agent dan render, lalu melaporkan kemajuannya.
Dua antrean berjalan terpisah: menulis naskah (ringan) dan membuat video (berat, satu per satu)."""
import json, os, shutil, signal, subprocess, sys, threading, time, traceback, urllib.error, urllib.request
from pathlib import Path
from . import campur, naskah, otak, retensi, suara, t4, tonton, video
from .agen import Catatan
from .jalan import simpan

SINI, HASIL = Path(__file__).parent.parent, Path.home() / "produksi/hasil"
STUDIO = os.environ.get("STUDIO_URL", "http://127.0.0.1:8090")
TOKEN = os.environ.get("PABRIK_TOKEN") or next(b.split("=", 1)[1] for b in (Path.home() / "apps/berl-studio/.env").read_text().splitlines() if b.startswith("PABRIK_TOKEN="))


def studio(jalur, data=None):
    r = urllib.request.Request(f"{STUDIO}/api/pabrik/{jalur}", json.dumps(data or {}).encode(), {"content-type": "application/json", "x-pabrik": TOKEN})
    with urllib.request.urlopen(r, timeout=30) as x: return json.load(x)



SEWA, DIKABARI = t4.Sewa(), {}


def telegram(kunci, teks):
    """Kabar singkat ke pemilik, paling banyak sekali sehari untuk hal yang sama."""
    if DIKABARI.get(kunci) == time.strftime("%F"): return
    DIKABARI[kunci] = time.strftime("%F"); e = dict(b.split("=", 1) for b in (Path.home() / "apps/berl-studio/.env").read_text().splitlines() if "=" in b)
    try: urllib.request.urlopen(urllib.request.Request(f"https://api.telegram.org/bot{e['TELEGRAM_BOT_TOKEN']}/sendMessage", json.dumps({"chat_id": e["TELEGRAM_CHAT_ID"], "text": teks}).encode(), {"content-type": "application/json"}), timeout=20)
    except Exception as x: print("telegram gagal:", type(x).__name__, flush=True)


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
    if t.get("revisi"): return revisi_naskah(t, P, kabar)
    produk = (t.get("produk") or {}).get("nama", "")
    for f in P.glob("*"):  # Naskah ditulis ulang dari awal, jadi sisa percobaan lama tidak boleh ikut terpakai.
        shutil.rmtree(f) if f.is_dir() else f.unlink()
    catat = Catatan(P, kabar); (P / "mulai").write_text(str(time.time()))
    bahan = simpan(P / "riset.txt", catat("Riset", "Agent Riset", lambda: naskah.riset(t["topik"], t["arahan"])))
    n = catat("Menulis naskah", "Agent Copywriter", lambda: naskah.tulis(t["topik"], t["mode"], bahan, arahan_lengkap(t), produk))
    kirim_naskah(t, P, kabar, catat, n, bahan, produk)


def arahan_lengkap(t):
    """Arahan untuk video ini ditambah catatan pemilik dari video sebelumnya, supaya kesalahannya tidak berulang."""
    lalu = "\n".join(f"- {x}" for x in t.get("masukan") or [])
    return t["arahan"] + (f"\nCatatan pemilik di video sebelumnya. Ambil yang berlaku umum, abaikan yang khusus video itu:\n{lalu}" if lalu else "")


def revisi_naskah(t, P, kabar):
    """Memperbaiki naskah yang sudah ada sesuai catatan pemilik, tanpa riset ulang."""
    produk, catat = (t.get("produk") or {}).get("nama", ""), Catatan(P, kabar); bahan = (P / "riset.txt").read_text() if (P / "riset.txt").exists() else ""
    (P / "waktu.jsonl").unlink(missing_ok=True)
    n = catat("Merevisi naskah", "Agent Copywriter", lambda: naskah.perbaiki(t["naskah"], [f"Permintaan pemilik, wajib dituruti: {t['revisi']['catatan']}"], t["mode"], bahan, arahan_lengkap(t), produk))
    kirim_naskah(t, P, kabar, catat, n, bahan, produk)


def kirim_naskah(t, P, kabar, catat, n, bahan, produk):
    for putaran in range(3):
        n["produk"] = t.get("produk"); g = naskah.periksa_naskah(n); nilai = catat("Memeriksa naskah", "Agent Checker", lambda: naskah.periksa(n, t["mode"], bahan, produk))
        if nilai["lolos"] and not g: break
        if putaran == 2:
            if g: raise RuntimeError("Naskah belum sesuai setelah tiga kali: " + "; ".join(g[:3]))
            break
        n = catat("Merevisi naskah", "Agent Copywriter", lambda: naskah.perbaiki(n, g + nilai["temuan"], t["mode"], bahan, arahan_lengkap(t), produk))
    uji = retensi.baca().get("uji") or {}; n["uji"] = dict(rumus=str(n.get("rumus_hook", ""))[:80], yang_diuji=uji.get("yang_diuji", ""))
    n["mode"], n["checker"] = t["mode"], nilai; n["caption"] = " ".join([n.get("caption", "").strip(), *n.get("hashtag", [])]).strip(); n["hashtag"] = []
    if t.get("revisi") is None: simpan(P / "naskah.json", n)  # Saat revisi, naskah lama disimpan supaya hanya kalimat yang berubah yang direkam ulang.
    studio("naskah", dict(id=t["id"], naskah=n, waktu=kabar.waktu()))


def buat(t, P, kabar):
    catat, n, lama = Catatan(P, kabar), t["naskah"], P / "naskah.json"; n["produk"] = t.get("produk"); revisi = t.get("revisi") or {}
    if (P / "video.mp4").exists(): (P / "waktu.jsonl").unlink(missing_ok=True)
    sebelum = json.loads(lama.read_text()) if lama.exists() else {}; susunan_lama = json.loads((P / "susunan.json").read_text()) if (P / "susunan.json").exists() else None
    # Produk yang berganti atau catatan soal gambar berarti adegannya disusun ulang. Suaranya tetap dipakai.
    if sebelum.get("produk") != n["produk"] or revisi.get("bagian") == "gambar": (P / "susunan.json").unlink(missing_ok=True)
    # Naskah yang disunting pemilik membatalkan suara dan gambar lama. Kalau sama, tahap yang sudah jadi dipakai lagi.
    ubah = suara.beda(json.loads(lama.read_text()), n) if lama.exists() and (P / "peta.json").exists() else None
    if ubah: catat("Merekam ulang kalimat yang berubah", "Gemini TTS", lambda: suara.rekam_ulang(n, P, ubah))
    elif ubah is None:
        for f in [*P.glob("req-*"), P / "susunan.json", P / "peta.json"]: f.unlink(missing_ok=True)
    simpan(lama, n); f = P / "susunan.json"
    s = json.loads(f.read_text()) if f.exists() else simpan(f, catat("Menyusun adegan", "Agent Sutradara", lambda: naskah.sutradarai(n, revisi.get("catatan", ""), susunan_lama if revisi.get("bagian") == "gambar" else None)))
    SEWA.mulai()  # Setelah adegan jadi, supaya mesin tidak menyala sia-sia saat agent sedang kena limit.
    if not (P / "peta.json").exists(): catat("Merekam suara", "Gemini TTS", lambda: suara.rekam(n, P))
    mesin = catat("Menunggu mesin T4", "Google Colab", SEWA.ambil)
    def di_t4(kerja):
        """Mencoba di T4. Kalau gagal, mesinnya ditutup dan sisa pekerjaan pindah ke VPS."""
        nonlocal mesin
        if not mesin: return False
        try: kerja(mesin); return True
        except Exception as e: SEWA.rusak(e); mesin = None; return False
    if not all((P / f"{p['berkas']}.json").exists() for p in json.loads((P / "peta.json").read_text())):
        di_t4(lambda m: catat("Mencari waktu tiap kata", "T4", lambda: m.dengarkan(P))) or catat("Mencari waktu tiap kata", "VPS", lambda: suara.dengarkan(P))
    data, vo = suara.susun(n, s, P); catat("Musik dan efek suara", "Skrip", lambda: campur.campur(data, vo, P))
    def render(): shutil.rmtree(P / "bingkai", ignore_errors=True); kabar.bingkai = round(data["lama"] * 24); video.render(P, data); kabar.bingkai = 0
    def maju(b):
        if b.startswith("bingkai "): kabar.persen = min(99, round(100 * int(b.split()[1]) / (data["lama"] * 24)))
    if not di_t4(lambda m: catat("Render dan gabung video", "T4", lambda: m.render(P, data, maju))):
        telegram("vps", f"T4 tidak bisa dipakai ({SEWA.sebab}). Video animasi tetap dibuat di VPS, tapi lebih lama, sekitar 15 sampai 30 menit.")
        catat("Render gambar", "VPS", render); catat("Menggabungkan video", "VPS", lambda: video.gabung(P))
    SEWA.pakai = time.time()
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


def kuota_habis(t, kabar):
    """Kuota suara habis bukan kegagalan. Videonya kembali ke antrean dan dicoba lagi tiap jam sampai kuotanya terisi."""
    kabar.hidup = False; SEWA.tutup(); studio("tunda", dict(id=t["id"], pesan="Menunggu kuota suara Gemini terisi lagi, biasanya jam 15.00 WIB. Lanjut sendiri, tidak perlu diklik."))
    telegram("kuota", "Kuota suara Gemini hari ini habis. Video animasi yang tersisa menunggu dan lanjut sendiri setelah kuotanya terisi, biasanya jam 15.00 WIB.")


def limit_claude(t, kabar):
    """Batas pemakaian Claude juga bukan kegagalan. Dicoba lagi tiap 20 menit dari tahap yang belum selesai."""
    kabar.hidup = False; SEWA.tutup(); studio("tunda", dict(id=t["id"], pesan="Menunggu batas pemakaian Claude terbuka lagi. Lanjut sendiri, tidak perlu diklik."))
    telegram("limit", "Akun Claude untuk agent sedang kena batas pemakaian. Video animasi yang tersisa menunggu dan lanjut sendiri setelah batasnya terbuka.")


def belajar():
    """Memeriksa alasan baru dari pemilik tiap menit, lalu memperbarui catatan otak di Obsidian."""
    while True:
        try:
            r = urllib.request.Request(f"{STUDIO}/api/pabrik/masukan", headers={"x-pabrik": TOKEN})
            with urllib.request.urlopen(r, timeout=30) as x: daftar = json.load(x)
            if otak.perbarui(daftar): print("otak diperbarui dari", len(daftar), "catatan", flush=True)
            time.sleep(60)
        except (Exception, SystemExit) as e: print("otak gagal:", type(e).__name__, str(e)[:200], flush=True); time.sleep(300)


def belajar_retensi():
    """Tiap tiga jam: ambil retensi semua akun TikTok yang tersambung, simpan di Studio, lalu perbarui resep naskah."""
    while True:
        rows = []
        for a in retensi.akun():
            try: rows += retensi.ambil(a)
            except retensi.PerluMasuk: telegram(f"masuk-{a}", f"Sambungan TikTok @{a} perlu login ulang. Jalankan di terminal VPS: ~/agents/evaluator/sambung-tiktok {a}")
            except Exception as e: print("retensi", a, "gagal:", type(e).__name__, str(e)[:200], flush=True)
        try:
            if rows:
                cocok = studio("retensi", dict(video=rows)); r = retensi.perbarui(cocok["rows"]); studio("resep", retensi.baca())
                if r: print("resep diperbarui dari", r["video"], "video, detik 10:", r["kini"], flush=True)
            time.sleep(3 * 3600)
        except (Exception, SystemExit) as e: print("belajar retensi gagal:", type(e).__name__, str(e)[:300], flush=True); time.sleep(1200)


def lapor_mesin():
    """Sisa unit Colab untuk layar Studio. Saat T4 menyala diperbarui lebih sering."""
    while True:
        try: studio("mesin", dict(saldo=SEWA.saldo(), menyala=bool(SEWA.mesin), hari_ini=round(SEWA.terpakai(), 2)))
        except Exception as e: print("status mesin gagal:", type(e).__name__, flush=True)
        time.sleep(90 if SEWA.mesin else 300)


def cari_ide():
    while True:
        try: t = studio("ide/ambil")
        except Exception: time.sleep(20); continue
        if not t: time.sleep(5); continue
        try: studio("ide/selesai", dict(id=t["id"], hasil=naskah.ide(t["tema"], t["mode"], t["sudah"], (t.get("produk") or {}).get("nama", "")))); print("ide", t["id"], "selesai", flush=True)
        except (Exception, SystemExit) as e:
            print("ide", t["id"], "gagal:", pesan(e), flush=True)
            try: studio("ide/gagal", dict(id=t["id"], pesan=pesan(e)))
            except Exception: pass
            time.sleep(10)


AKTIF = set()


def antrean(jenis, kerja):
    jeda = 0
    while True:
        if time.time() < jeda: time.sleep(20); continue
        try: t = studio(f"ambil?jenis={jenis}")
        except Exception as e: print(jenis, "Studio belum bisa dihubungi:", type(e).__name__, flush=True); jenis == "video" and SEWA.rapikan(); time.sleep(20); continue
        if not t:
            if jenis == "video" and SEWA.mesin:
                SEWA.rapikan()
                if not SEWA.mesin and (s := SEWA.saldo()) is not None and s < 20: telegram("saldo", f"Unit Colab tinggal {s:g}. Kalau habis, video animasi otomatis dibuat di VPS.")
            time.sleep(5); continue
        P = SINI / "proyek" / f"animasi-{t['id']}"; P.mkdir(parents=True, exist_ok=True); kabar = Kabar(t, P)
        print(jenis, t["id"], "mulai", flush=True); AKTIF.add(t["id"])
        try: kerja(t, P, kabar); print(jenis, t["id"], "selesai", flush=True)
        except (Exception, SystemExit) as e:
            if type(e).__name__ == "KuotaHabis":
                try: kuota_habis(t, kabar); jeda = time.time() + 3600; print(jenis, t["id"], "menunggu kuota", flush=True); continue
                except Exception as x: print("tunda gagal:", type(x).__name__, flush=True)
            if type(e).__name__ == "AgentLimit":
                try: limit_claude(t, kabar); jeda = time.time() + 1200; print(jenis, t["id"], "menunggu limit Claude", flush=True); continue
                except Exception as x: print("tunda gagal:", type(x).__name__, flush=True)
            traceback.print_exc(); kabar.hidup = False
            try: studio("gagal", dict(id=t["id"], pesan=pesan(e)))
            except Exception: pass
        finally: kabar.hidup = False; AKTIF.discard(t["id"])


if __name__ == "__main__":
    # Mesin yang tertinggal dari pekerja sebelumnya dimatikan dulu, dan mesin yang dipakai ditutup saat layanan berhenti.
    subprocess.run([t4.COLAB, "stop", "-s", t4.Sewa.NAMA], capture_output=True, timeout=90)
    def berhenti(*_):
        """Yang sedang dikerjakan kembali ke antrean. os._exit dipakai karena SystemExit akan tertangkap antrean dan tercatat sebagai kegagalan."""
        for i in list(AKTIF):
            try: studio("tunda", dict(id=i, pesan="Layanan sempat dimulai ulang. Lanjut sendiri."))
            except Exception: pass
        if SEWA.utas: SEWA.utas.join(45)  # Mesin yang sedang dinyalakan ditunggu dulu, supaya tidak tertinggal menyala tanpa pemilik.
        SEWA.tutup(); os._exit(0)
    signal.signal(signal.SIGTERM, berhenti)
    # Dua naskah berjalan bersamaan. Kunci per agent membuat keduanya bergantian seperti ban berjalan.
    for _ in range(2): threading.Thread(target=antrean, args=("naskah", tulis), daemon=True).start()
    threading.Thread(target=belajar, daemon=True).start(); threading.Thread(target=belajar_retensi, daemon=True).start(); threading.Thread(target=lapor_mesin, daemon=True).start(); threading.Thread(target=cari_ide, daemon=True).start(); antrean("video", buat)
