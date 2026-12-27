"""Menjalankan agent Hermes berurutan untuk satu video edukasi, dan mencatat lama kerja tiap agent.
Pakai: python3 naskah.py proyek/NAMA "topik" [edukasi|tapin]
edukasi: tanpa merek sama sekali. tapin: produk disebut sekali, sesudah penontonnya dapat ilmunya. """
import json, re, subprocess, sys, time
from pathlib import Path

P, TOPIK, MODE = Path(sys.argv[1]), sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else "tapin"
assert MODE in ("edukasi", "tapin")
PRODUK = {"edukasi": "Ini edukasi murni: jangan menyebut merek, nama produk, atau ajakan membeli, termasuk di caption dan hashtag. ",
          "tapin": "Produk disebut sekali saja di adegan rutin: rangkaian Intense Lightening Series B Erl, dengan klaim sesuai catatan brand. "}[MODE]
ADEGAN = {
    "kaget": "Permukaan kulit wajah. Si Flek, bercak cokelat bandel, muncul dari kulit sambil nyengir.",
    "matahari": "Si Matahari menyinari kulit, lalu Flek bertambah banyak.",
    "larangan": "Jerawat dipencet jari, lalu berubah jadi Flek baru. Ada tanda silang.",
    "tabir": "Si Sunscreen datang membawa payung dan menahan sinar matahari. Flek kesal.",
    "rutin": "Si Facial Wash, si Toner, dan si Krim berbaris memakai skincare, Flek mulai mengecil.",
    "sabar": "Kalender berganti minggu demi minggu, Flek makin pudar.",
    "tutup": "Semua tokoh melambai, kulit terlihat lebih merata.",
}
catat = lambda nama, t: open(P / "waktu.jsonl", "a").write(json.dumps({"tahap": nama, "detik": round(time.time() - t, 1)}) + "\n")


def tanya(agent, tahap, teks):
    t = time.time()
    r = subprocess.run(["sudo", "docker", "exec", f"agent-{agent}", "timeout", "400", "hermes", "-z", teks], capture_output=True, text=True)
    catat(tahap, t)
    (P / f"{tahap.replace(' ', '-').lower()}.txt").write_text(r.stdout + r.stderr)
    return r.stdout


def ambil_json(s):
    return json.loads(re.search(r"\{.*\}", s, re.S)[0])


riset = tanya("riset", "Riset", f"Ini permintaan khusus pemilik, bukan tugas harian. Jangan menyimpan ide. Teliti dari web untuk video edukasi TikTok 30 detik: {TOPIK}. "
    "Balas maksimal 8 butir fakta singkat yang disepakati sumber kesehatan kulit terpercaya, masing-masing dengan link sumbernya, lalu 2 salah kaprah yang paling sering dipercaya orang.")
aturan = ("Video edukasi animasi, narator satu orang, total 65 sampai 80 kata, 7 adegan berurutan. Kalimat pendek yang enak diucapkan. Jangan menjanjikan flek hilang total atau hasil instan, "
    "pakai kata memudar atau tersamarkan. Jangan membawa saran dokter soal jeda pemakaian. " + PRODUK +
    f"Gambar tiap adegan sudah tetap: {json.dumps(ADEGAN, ensure_ascii=False)}. "
    'Balas HANYA JSON: {"judul": "teks layar pembuka maksimal 8 kata", "adegan": [{"id": "kaget", "suara": "...", "teks": "teks layar maksimal 5 kata"}, ...], "caption": "...", "hashtag": ["..."]}. Jangan menyimpan naskah lewat alat.')
naskah = ambil_json(tanya("copywriter", "Copywriter", f"Permintaan khusus pemilik di luar antrean. Tulis naskah: {TOPIK}. Baca dulu Konten/Gaya copy dan Pelajaran di vault. {aturan}\n\nBahan riset:\n{riset}"))
for putaran in (1, 2):
    nilai = ambil_json(tanya("checker", f"Checker {putaran}", "Permintaan khusus pemilik di luar antrean. Periksa naskah ini: fakta, klaim terhadap catatan brand, bahasa, dan aturan di bawah. Jangan memakai alat beri_hasil. "
        f'Balas HANYA JSON: {{"lolos": true atau false, "temuan": ["..."]}}. False hanya untuk masalah penting.\n\nAturan: {aturan}\n\nBahan riset:\n{riset}\n\nNaskah:\n{json.dumps(naskah, ensure_ascii=False)}'))
    if nilai["lolos"] or putaran == 2:
        break
    naskah = ambil_json(tanya("copywriter", "Copywriter revisi", f"Perbaiki naskah ini sesuai temuan Checker. {aturan}\n\nTemuan: {json.dumps(nilai['temuan'], ensure_ascii=False)}\n\nNaskah:\n{json.dumps(naskah, ensure_ascii=False)}\n\nBahan riset:\n{riset}"))
assert [a["id"] for a in naskah["adegan"]] == list(ADEGAN), "urutan adegan berubah"
naskah["checker"], naskah["mode"] = nilai, MODE
(P / "naskah.json").write_text(json.dumps(naskah, ensure_ascii=False, indent=1))
print(json.dumps(naskah, ensure_ascii=False, indent=1)); print(open(P / "waktu.jsonl").read())
