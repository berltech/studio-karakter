"""Dari topik menjadi naskah yang lolos Checker, lalu menjadi susunan adegan dari Sutradara."""
import json, re
from . import kamus as K, retensi
from .agen import ambil_json, panggil

MODE = {"edukasi": "Ini edukasi murni. Jangan menyebut merek, nama produk, atau ajakan membeli, termasuk di caption dan hashtag. Tokoh sunscreen, wash, toner, dan krim boleh ada, tapi hanya sebagai jenis produk umum.",
        "tapin": "Edukasi dengan produk disebut SATU kali saja, sekitar detik 10 sampai 16, sebagai jalan keluar masalahnya. Jangan sebelum detik 10, dan jangan di adegan terakhir. Klaimnya harus persis sesuai catatan produk itu di vault, folder Produk/PK."}
# Aturan pemilik 30 Des 2026: TikTok sensitif soal topik ini, jadi kata-kata ini tidak boleh muncul di mana pun untuk Manjacare.
TABU = {"manjacare": re.compile(r"miss[\s_-]*v\b|kewanitaan|vagina|(?:area|daerah|bagian)\s+(?:femin\w*|intim|sensitif)|areakewanitaan|areaintim|feminine\s*wash|femininewash", re.I)}
UCAP = re.compile(r"<[^>]+>")


def bersih(t): return re.sub(r"\s+", " ", UCAP.sub(" ", t)).strip()


def jual(mode, produk):
    if mode != "tapin" or not produk: return ""
    return (f"\nProduk yang dijual di video ini HANYA: {produk}. Baca catatannya di vault. Jangan menyebut atau mengarang produk lain. Boleh disebut dengan nama pendeknya. "
            "Di layar, produknya tampil dengan kemasan asli dan tidak bicara, jadi jangan menulis ucapan untuknya. Tokoh wash, toner, krim, dan sunscreen adalah jenis umum tanpa merek, jangan dipakai mewakili produk ini.")


def aturan(mode, arahan="", produk=""):
    b = retensi.baca()["batas"]
    return f"""Video animasi 3D vertikal untuk TikTok, {round(b["kata"][0] / 2.2)} sampai {round(b["kata"][1] / 2.2)} detik. Tokohnya lucu dan hidup, seperti film kartun pendek, bukan iklan dan bukan pelajaran sekolah.

{MODE[mode]}{jual(mode, produk)}

{retensi.untuk_naskah()}
10 detik pertama
- Ucapan pertama paling banyak {b["pembuka"]} kata, langsung di tengah kejadian, dan kata kuncinya di depan. Judul paling banyak {b["judul"]} kata.
- Adegan pertama berisi sedikitnya dua ucapan dari dua pihak berbeda, supaya ada adu mulut sebelum detik 4.
- "kejadian" adegan pertama harus berupa gerakan besar yang terlihat sejak bingkai pertama, bukan tokoh diam.
- Antara detik 5 dan 9 ada kejutan kedua atau pertanyaan yang belum dijawab, supaya orang menunggu jawabannya.
- Tulis lima calon ucapan pertama dengan rumus berbeda dari Keahlian TikTok/28 rumus hook, nilai dengan nilai_hook, lalu pakai yang terbaik. Nama rumusnya ditulis di "rumus_hook".

Isi
- Total {b["kata"][0]} sampai {b["kata"][1]} kata yang diucapkan, {b["adegan"][0]} sampai {b["adegan"][1]} adegan, tiap adegan 1 sampai 3 ucapan, tiap ucapan paling banyak 16 kata.
- Tokohnya NGOMONG SENDIRI. Narator hanya menyambung cerita, paling banyak setengah dari semua ucapan. Selain narator, pakai paling banyak dua tokoh yang bicara.
- Adegan pertama langsung konflik atau pengakuan lucu dari tokoh masalah, tanpa salam dan tanpa perkenalan "Halo, aku Si ...".
- Ada cerita: tokoh masalah berulah, penonton tahu penyebabnya, ada salah kaprah yang dibantah, lalu jalan keluarnya, lalu penutup yang lucu dan memancing komentar lewat pertanyaan yang gampang dijawab.
- Yang bisa terlihat hanya tokoh dari daftar dan benda ini: {', '.join(K.BENDA)}. Jangan menulis kejadian yang butuh benda lain atau orang sungguhan.
- Satu video satu pesan, satu tips saja. Faktanya dari bahan riset.
- Bahasa ngobrol sehari-hari, kata orang awam. Kaget boleh "?!". Jangan pola tanya lalu nasihat, jangan "Tahukah kamu", jangan tiga hal berjejer di tiap kalimat. Tanpa emoji dan tanpa tanda pisah panjang.
- Jangan menjanjikan hasil instan, hilang total, atau menyembuhkan. Jangan menakut-nakuti atau merendahkan warna kulit. Jangan membawa saran dokter soal jeda pemakaian.

Cara menulis suara
- "gaya" adalah arahan akting singkat untuk ucapan itu, misalnya "panik, napas pendek" atau "jahil sambil menahan tawa".
- Suara spontan ditulis di dalam teks dengan tanda kurung siku, paling banyak satu per ucapan dan hanya kalau pas: <chuckle>, <gasp>, <sigh>, <laugh>, <short pause>.
- Tulis singkatan seperti yang biasa tampil di layar, misalnya "vitamin C" dan "SPF 30". Angka lain ditulis dengan kata.
{f'Arahan khusus pemilik: {arahan}' if arahan else ''}
Tokoh yang tersedia:
{K.daftar(K.TOKOH)}
Narator ditulis "narator"."""


BENTUK = '{"judul": "teks kotak putih di detik pertama, pendek, bikin penasaran", "rumus_hook": "nama rumus", "adegan": [{"kejadian": "satu kalimat: apa yang terlihat", "kotak": "teks kotak putih maksimal 5 kata, atau kosong", "ucapan": [{"siapa": "narator atau nama tokoh", "teks": "...", "gaya": "..."}]}], "caption": "...", "hashtag": ["#..."]}'


def periksa_naskah(n):
    g, adegan, b = [], n.get("adegan") or [], retensi.baca()["batas"]
    if not b["adegan"][0] <= len(adegan) <= b["adegan"][1] + 1: g.append(f"jumlah adegan {len(adegan)}, seharusnya {b['adegan'][0]} sampai {b['adegan'][1]}")
    semua = [u for a in adegan for u in a.get("ucapan") or []]
    if any(not a.get("ucapan") for a in adegan): g.append("ada adegan tanpa ucapan")
    kata = sum(len(bersih(u["teks"]).split()) for u in semua)
    if not b["kata"][0] - 4 <= kata <= b["kata"][1] + 6: g.append(f"total {kata} kata, seharusnya {b['kata'][0]} sampai {b['kata'][1]}")
    awal = (adegan[0].get("ucapan") or []) if adegan else []
    if awal and len(bersih(awal[0]["teks"]).split()) > b["pembuka"] + 1: g.append(f"ucapan pertama terlalu panjang, paling banyak {b['pembuka']} kata")
    if len({u["siapa"] for u in awal}) < 2: g.append("adegan pertama harus berisi ucapan dari dua pihak berbeda")
    asing = {u["siapa"] for u in semua} - set(K.TOKOH) - {"narator"}
    if asing: g.append(f"tokoh tidak dikenal: {', '.join(sorted(asing))}")
    if len({u["siapa"] for u in semua} - {"narator"}) > 2: g.append("lebih dari dua tokoh yang bicara selain narator")
    if (p := (n.get("produk") or {}).get("nama")) and not any(w in bersih(u["teks"]).lower() for u in semua for w in K.khas(p)): g.append(f"produk {p} belum disebut di ucapan")
    seluruh = " | ".join([n.get("judul", ""), n.get("caption", ""), *n.get("hashtag", []), *[a.get("kotak") or "" for a in adegan], *[bersih(u["teks"]) for u in semua]])
    for nama, pola in TABU.items():
        if nama in f"{(n.get('produk') or {}).get('nama', '')} {seluruh}".lower() and (m := pola.search(seluruh)): g.append(f'kata "{m[0]}" dilarang pemilik untuk {nama.title()}, pakai kiasan seperti si tembem, dan sebut produknya cukup {nama.title()}')
    for u in semua:
        if len(bersih(u["teks"]).split()) > 18: g.append(f"ucapan terlalu panjang: {bersih(u['teks'])[:50]}")
        if "—" in u["teks"] or "–" in u["teks"]: g.append("ada tanda pisah panjang")
    if len(n.get("judul", "").split()) > b["judul"] + 1 or not n.get("judul"): g.append(f"judul kosong atau lebih dari {b['judul']} kata")
    if p and adegan:
        tempat = [i for i, a in enumerate(adegan) if any(w in bersih(u["teks"]).lower() for u in a.get("ucapan") or [] for w in K.khas(p))]; sebelum = sum(len(bersih(u["teks"]).split()) for a in adegan[:tempat[0]] for u in a.get("ucapan") or []) if tempat else 99
        if tempat and sebelum < 16: g.append("produk muncul terlalu cepat, seharusnya setelah detik 10")
        if tempat and tempat[0] == len(adegan) - 1: g.append("produk baru muncul di adegan terakhir, majukan satu adegan")
    return g


def riset(topik, arahan=""):
    return panggil("riset", f"Ini permintaan khusus pemilik, bukan tugas harian. Jangan menyimpan ide. Teliti dari web untuk video edukasi TikTok: {topik}. {arahan}\n"
                   "Balas maksimal 7 butir fakta singkat yang disepakati sumber kesehatan kulit terpercaya, masing-masing dengan link sumbernya, lalu 2 salah kaprah yang paling sering dipercaya orang Indonesia.")


def ide(tema, mode, sudah, produk=""):
    """Usulan topik untuk satu tema. Tokoh yang tidak dikenal mesin film dibuang."""
    cari = retensi.dicari(tema)
    d = ambil_json(panggil("riset", f"Ini permintaan khusus pemilik, bukan tugas harian. Jangan menyimpan ide lewat alat. {'Yang dicari orang di TikTok soal ini, sebagai data: ' + '; '.join(cari) + '. ' if cari else ''}Baca juga Konten/Hasil retensi di vault, dan pilih topik yang mirip dengan video yang detik 10-nya tinggi. Usulkan 8 topik video animasi edukasi TikTok untuk tema: {tema}.\n"
        f"{f'Topiknya harus bisa disambung wajar ke produk ini di akhir: {produk}. Baca catatannya di vault, folder Produk/PK.' if mode == 'tapin' else 'Topiknya murni edukasi, tanpa merek dan tanpa produk.'}\n"
        "Baca dulu Konten/Catatan pemilik, Konten/Aturan konten, Konten/Naskah animasi, Konten/Gaya copy, dan folder Pelajaran di vault. Cek web seperlunya untuk salah kaprah yang memang dipercaya orang Indonesia.\n"
        "Tiap topik berisi satu kejadian atau salah kaprah yang spesifik, 5 sampai 14 kata, dan bisa dijadikan cerita lucu antar tokoh. Delapan topiknya harus benar-benar berbeda. Faktanya harus benar.\n"
        f"Tokoh yang tersedia:\n{K.daftar(K.TOKOH)}\n\nTopik yang sudah pernah dibuat, jangan diulang:\n" + ("\n".join(f"- {t}" for t in sudah) or "- belum ada") +
        '\n\nBalas HANYA JSON: {"ide": [{"topik": "...", "alasan": "satu kalimat pendek kenapa orang berhenti scroll", "tokoh": ["satu atau dua nama tokoh dari daftar"]}]}'))
    hasil = [dict(topik=re.sub(r"\s+", " ", str(x["topik"])).strip()[:300], alasan=re.sub(r"\s+", " ", str(x.get("alasan", ""))).strip()[:300], tokoh=[t for t in x.get("tokoh") or [] if t in K.TOKOH][:2]) for x in d.get("ide") or [] if len(str(x.get("topik", "")).strip()) >= 8]
    if not hasil: raise ValueError("tidak ada topik di jawabannya")
    return hasil[:12]


def tulis(topik, mode, bahan, arahan="", produk=""):
    minta = f"Permintaan khusus pemilik di luar antrean. Jangan menyimpan naskah lewat alat. Tulis naskah: {topik}.\nBaca dulu Konten/Catatan pemilik, Konten/Aturan konten, Konten/Gaya copy, Konten/Naskah animasi, dan folder Pelajaran di vault.\n\n{aturan(mode, arahan, produk)}\n\nBahan riset:\n{bahan}\n\nBalas HANYA JSON berbentuk: {BENTUK}"
    n = ambil_json(panggil("copywriter", minta))
    if g := periksa_naskah(n): n = perbaiki(n, g, mode, bahan, arahan, produk)
    return n


def perbaiki(n, temuan, mode, bahan, arahan="", produk=""):
    return ambil_json(panggil("copywriter", f"Perbaiki naskah animasi ini sesuai temuan, tanpa membuatnya kaku. Jangan menyimpan lewat alat.\n\nTemuan:\n{json.dumps(temuan, ensure_ascii=False)}\n\n{aturan(mode, arahan, produk)}\n\nNaskah:\n{json.dumps(n, ensure_ascii=False)}\n\nBahan riset:\n{bahan}\n\nBalas HANYA JSON lengkap berbentuk: {BENTUK}"))


def periksa(n, mode, bahan, produk=""):
    return ambil_json(panggil("checker", "Permintaan khusus pemilik di luar antrean. Jangan memakai alat beri_hasil. Periksa naskah animasi ini: fakta terhadap bahan riset, klaim terhadap catatan brand, dan bahasanya. "
        "Baca Konten/Catatan pemilik, Konten/Aturan konten, dan Konten/Gaya copy. Naskah yang melanggar catatan pemilik tidak lolos. Nilai juga: apakah pembukanya bikin berhenti scroll, apakah terdengar seperti orang ngobrol, dan apakah ceritanya lucu.\n"
        f'Balas HANYA JSON: {{"lolos": true atau false, "nilai_hook": 1-10, "nilai_bahasa": 1-10, "temuan": ["..."]}}. False kalau ada fakta atau klaim yang salah, atau salah satu nilai di bawah 7.\n\n{aturan(mode, "", produk)}\n\nBahan riset:\n{bahan}\n\nNaskah:\n{json.dumps(n, ensure_ascii=False)}'))


def periksa_susunan(n, s):
    g, adegan = [], s.get("adegan") or []; produk = (n.get("produk") or {}).get("nama"); KENAL = K.tokoh(produk)
    if len(adegan) != len(n["adegan"]): return [f"harus ada {len(n['adegan'])} adegan, ada {len(adegan)}"]
    if adegan and not str((adegan[0].get("bidikan") or [""])[0]).startswith("dekat") and n["adegan"][0]["ucapan"][0]["siapa"] != "narator": g.append("adegan 1: bidikan pertama harus dekat ke tokoh yang bicara")
    if adegan and not any(e.get("ucapan", 0) == 0 and not e.get("kata") and ((e.get("gerak") and e["gerak"] not in K.MASUK) or e.get("benda")) for e in adegan[0].get("aksi") or []): g.append("adegan 1: harus ada aksi besar sejak bingkai pertama, yaitu ucapan 0 dengan kata kosong, berupa gerak atau benda")
    for i, (a, b) in enumerate(zip(n["adegan"], adegan), 1):
        nama = [t.get("nama") for t in b.get("tokoh") or []]; di = f"adegan {i}: "
        if b.get("tempat") not in K.TEMPAT: g.append(di + f"tempat {b.get('tempat')} tidak dikenal")
        if not 1 <= len(nama) <= 3 or len(set(nama)) != len(nama): g.append(di + "harus ada 1 sampai 3 tokoh berbeda")
        g += [di + f"tokoh {x} tidak dikenal" for x in nama if x not in KENAL]
        if produk and any(w in bersih(u["teks"]).lower() for u in a["ucapan"] for w in K.khas(produk)) and "produk" not in nama: g.append(di + "produknya disebut, jadi tokoh produk harus tampil di adegan ini")
        g += [di + f"{u['siapa']} bicara tapi tidak ada di adegan" for u in a["ucapan"] if u["siapa"] not in ("narator", *nama)]
        if len(b.get("bidikan") or []) != len(a["ucapan"]): g.append(di + "jumlah bidikan harus sama dengan jumlah ucapan")
        for x in b.get("bidikan") or []:
            j, _, t = str(x).partition(":")
            if j not in ("semua", "sedang", "dekat") or (j != "semua" and t not in nama): g.append(di + f"bidikan {x} tidak dikenal")
        for t in b.get("tokoh") or []:
            if t.get("emosi", "netral") not in K.EMOSI: g.append(di + f"emosi {t['emosi']} tidak dikenal")
            if not isinstance(t.get("posisi", 0), (int, float)) or abs(t.get("posisi", 0)) > 1.3: g.append(di + "posisi harus angka -1.2 sampai 1.2")
        for e in b.get("aksi") or []:
            if not isinstance(e.get("ucapan", 0), int) or not 0 <= e.get("ucapan", 0) < len(a["ucapan"]): g.append(di + "nomor ucapan pada aksi di luar jangkauan")
            if e.get("gerak") and e["gerak"] not in K.GERAK: g.append(di + f"gerak {e['gerak']} tidak dikenal")
            if e.get("emosi") and e["emosi"] not in K.EMOSI: g.append(di + f"emosi {e['emosi']} tidak dikenal")
            if e.get("benda") and e["benda"] not in K.BENDA: g.append(di + f"benda {e['benda']} tidak dikenal")
            if (e.get("tokoh") or not e.get("benda") or e["benda"] in K.BUTUH_TOKOH) and e.get("tokoh") not in nama: g.append(di + f"aksi memakai tokoh {e.get('tokoh')} yang tidak ada di adegan")
            if e.get("benda") == "sinar" and "matahari" not in nama: g.append(di + "sinar perlu tokoh matahari")
            if e.get("benda") == "papan" and not e.get("teks"): g.append(di + "papan perlu teks")
        for t in nama:
            pergi = [e for e in b.get("aksi") or [] if e.get("tokoh") == t and e.get("gerak") in K.KELUAR]
            if pergi and any(u["siapa"] == t for u in a["ucapan"][pergi[0].get("ucapan", 0) + 1:]): g.append(di + f"{t} sudah pergi tapi masih bicara")
    return g


CONTOH = '{"adegan": [{"tempat": "kulit", "tokoh": [{"nama": "flek", "posisi": 0.5, "emosi": "licik"}, {"nama": "kulit", "posisi": -0.6, "emosi": "sedih"}], "bidikan": ["dekat:flek", "semua"], "aksi": [{"ucapan": 0, "kata": "", "tokoh": "flek", "gerak": "muncul"}, {"ucapan": 1, "kata": "matahari", "tokoh": "kulit", "gerak": "kaget", "emosi": "takut"}, {"ucapan": 1, "kata": "berkilau", "benda": "kilau", "tokoh": "kulit"}]}]}'


def sutradarai(n, catatan="", lama=None):
    produk = (n.get("produk") or {}).get("nama")
    naskah = {"judul": n["judul"], "adegan": [{"no": i + 1, "kejadian": a.get("kejadian", ""), "ucapan": [{"no": j, "siapa": u["siapa"], "teks": bersih(u["teks"]), "gaya": u.get("gaya", "")} for j, u in enumerate(a["ucapan"])]} for i, a in enumerate(n["adegan"])]}
    minta = f"""Susun adegan untuk naskah ini. Baca dulu Konten/Catatan pemilik di vault, terutama soal animasi dan gambar.

{retensi.untuk_naskah()}Di adegan 1, sejak bingkai pertama (ucapan 0, kata kosong) sudah ada gerakan besar atau benda yang bergerak. Bidikannya berganti di tiap ucapan. Muka dan label produk tidak boleh tertutup benda.

Tempat:
{K.daftar(K.TEMPAT)}
Tokoh:
{K.daftar(K.tokoh(produk))}
Gerak:
{K.daftar(K.GERAK)}
Emosi: {', '.join(K.EMOSI)}
Benda:
{K.daftar(K.BENDA)}

Aturan bentuk
- Jumlah dan urutan adegan sama persis dengan naskah. Jangan menulis ulang ucapannya.
- posisi: angka dari -1.2 (kiri) sampai 1.2 (kanan). Tokoh yang berdampingan berjarak paling sedikit 1.1. Kalau sendirian, 0. matahari dan awan otomatis di atas, posisinya tetap diisi.
- bidikan: satu per ucapan, berurutan. "semua", "sedang:nama", atau "dekat:nama". Jangan dekat ke tokoh yang belum masuk.
- aksi: "ucapan" nomor ucapan mulai dari 0, "kata" satu kata dari ucapan itu yang memicunya, kosong berarti di awal ucapan. Isi "gerak", "emosi", atau keduanya untuk tokoh, atau "benda". 2 sampai 5 aksi per adegan.
- Tokoh yang tidak punya gerak muncul, jatuh, atau masuk dianggap sudah ada sejak awal adegan. Di adegan pertama, bidikan pertamanya harus "dekat" ke tokoh yang bicara, dan tokoh itu sudah ada sejak awal, tanpa gerak masuk.
{f"- Produk yang dijual: {produk}. Tampilkan tokoh produk di adegan yang menyebutnya, di posisi yang jelas, dan jangan di adegan awal. Bidikan boleh dekat:produk. Jangan memakai wash, toner, krim, atau sunscreen untuk mewakilinya." if produk else ""}
- Pakai juga benda yang dipegang (koper, lemon, payung, kacamata) kalau membuat adegannya lebih lucu.

{f"Ini revisi video yang sudah jadi. Catatan pemilik, wajib dituruti: {catatan}. Bagian yang tidak dikeluhkan dipertahankan." if catatan else ""}
{f"Susunan sebelumnya: {json.dumps(lama, ensure_ascii=False)}" if lama else ""}
Balas HANYA JSON seperti contoh ini: {CONTOH}

Naskah:
{json.dumps(naskah, ensure_ascii=False, indent=1)}"""
    s = ambil_json(panggil("sutradara", minta))
    for _ in range(2):
        g = periksa_susunan(n, s)
        if not g: return s
        s = ambil_json(panggil("sutradara", f"{minta}\n\nJawabanmu sebelumnya:\n{json.dumps(s, ensure_ascii=False)}\n\nMasih salah di sini, perbaiki dan kirim lagi JSON lengkapnya:\n" + "\n".join(g)))
    if g := periksa_susunan(n, s): raise RuntimeError("Susunan adegan masih salah: " + "; ".join(g[:4]))
    return s
