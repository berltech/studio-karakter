"""Daftar tokoh, tempat, gerak, dan benda yang dikenal mesin film, berikut suaranya. Isinya harus sama dengan web/film/*.js."""
TOKOH = {
    "flek": ("Si Flek: gundukan cokelat mengilap, jahil. Bisa memudar", "Puck", "jahil dan usil"),
    "jerawat": ("Si Jerawat: benjolan merah berpucuk putih, pemarah", "Fenrir", "galak tapi lucu"),
    "minyak": ("Si Minyak: tetesan emas licin, sok akrab", "Sadachbia", "licin dan sok akrab"),
    "kuman": ("Si Kuman: bulat hijau bertanduk banyak, nakal", "Algenib", "serak dan nakal"),
    "debu": ("Si Debu: gumpalan abu-abu, malas. Bisa mewakili polusi, komedo, atau sel kulit mati", "Umbriel", "malas dan ngantuk"),
    "air": ("Si Air: tetesan biru, segar. Mewakili kelembapan", "Achernar", "lembut dan segar"),
    "kulit": ("Si Kulit: potongan kulit berlapis, polos dan sering jadi korban. Tokoh yang dibela penonton", "Autonoe", "polos dan imut"),
    "vitaminc": ("Si Vitamin C: jeruk ceria", "Laomedeia", "ceria dan semangat"),
    "niacinamide": ("Si Niacinamide: botol ungu, pintar", "Aoede", "tenang dan pintar"),
    "matahari": ("Si Matahari: melayang di langit, terlalu semangat", "Charon", "besar dan terlalu semangat"),
    "awan": ("Si Awan: melayang di langit, kalem", "Vindemiatrix", "kalem"),
    "sunscreen": ("Si Sunscreen: tube putih, pelindung yang percaya diri", "Callirrhoe", "percaya diri dan hangat"),
    "wash": ("Si Sabun Muka: tube, rajin", "Pulcherrima", "rajin dan lincah"),
    "toner": ("Si Toner: botol tinggi, anggun", "Despina", "halus dan ramah"),
    "krim": ("Si Krim: jar pelembap, keibuan", "Sulafat", "hangat dan menenangkan"),
}
NARATOR = "Leda"
PRODUK = {"sunscreen", "wash", "toner", "krim"}
# Kemasan yang sudah punya model 3D sendiri. Produk lain dibentuk otomatis dari fotonya.
MODEL = {"pk-04-019.png": "wash", "pk-05-022.png": "toner", "pk-07-028.png": "krim", "pk-21-090.png": "sunscreen"}
UMUM = set("b erl feminine wash facial serum cream krim series day night care sunscreen intense moisturizing toner treatment oil control acne spot very berry advance lip balm body lotion soap powder brightening lightening moisturizer satu set dengan pouch tas dus botol terbuka tertutup travel size barrier essence mist gel cleanser secret glow active".split())


def tokoh(produk=None):
    """Daftar tokoh untuk satu video. Produk yang dijual tampil sebagai tokoh diam bernama "produk"."""
    return {**TOKOH, "produk": (f"{produk}, tampil dengan kemasan aslinya. Tidak punya wajah dan tidak bicara, tapi bisa bergerak", "", "")} if produk else TOKOH


def khas(produk):
    """Kata yang menandai produk ini di ucapan, misalnya Manjacare."""
    kata = [w for w in "".join(c if c.isalnum() else " " for c in produk.lower()).split() if len(w) > 2]
    return [w for w in kata if w not in UMUM] or kata
TEMPAT = {"kulit": "permukaan kulit wajah, siang, tempat paling umum", "kulit_terik": "permukaan kulit di bawah matahari terik", "kulit_malam": "permukaan kulit malam hari", "kulit_cerah": "permukaan kulit yang sudah cerah dan sehat, untuk akhir bahagia",
          "wastafel": "wastafel kamar mandi, untuk cuci muka dan rutinitas", "meja_rias": "meja rias di kamar", "luar": "luar ruangan, langit biru dan bukit", "polos": "latar merah muda polos, untuk penjelasan atau ajakan"}
GERAK = {"muncul": "keluar dari bawah", "jatuh": "mendarat dari atas", "masuk_kiri": "berlari masuk dari kiri", "masuk_kanan": "berlari masuk dari kanan", "kabur_kiri": "lari keluar ke kiri", "kabur_kanan": "lari keluar ke kanan",
         "lompat": "", "girang": "melompat-lompat sambil angkat tangan", "kaget": "terlonjak", "geleng": "", "angguk": "", "lambai": "", "tunjuk_kiri": "", "tunjuk_kanan": "", "tunjuk_atas": "", "tunjuk_depan": "menunjuk penonton", "tolak": "dua tangan menahan ke depan",
         "tepuk": "tepuk tangan", "pikir": "tangan di dagu", "menari": "", "gemetar": "", "serang": "menerjang ke depan", "terpental": "terlempar keluar layar", "menyusut": "mengecil terus", "membesar": "membesar terus", "memudar": "mengecil dan pudar, cocok untuk flek", "hilang": "lenyap", "mendekat": "maju ke kamera"}
MASUK = {"muncul", "jatuh", "masuk_kiri", "masuk_kanan"}
KELUAR = {"kabur_kiri", "kabur_kanan", "terpental", "hilang"}
EMOSI = ["netral", "senang", "licik", "marah", "takut", "sedih", "kaget", "bangga", "bingung", "lelah"]
BENDA = {"sinar": "sinar matahari menyorot ke bawah, perlu tokoh matahari", "perisai": "kubah pelindung di sekeliling satu tokoh, menahan sinar", "busa": "gelembung sabun", "kilau": "bintang berkilau di sekeliling tokoh", "hati": "hati melayang di atas tokoh", "silang": "tanda silang merah besar",
         "centang": "tanda centang hijau besar", "tanda_tanya": "tanda tanya di atas tokoh", "papan": "papan kalender dengan teks. Isi teks, pisahkan halaman yang berganti dengan |, misalnya 'Minggu 1|Minggu 4|Minggu 8'", "jari": "dua jari memencet satu tokoh", "tetes": "tetesan air turun", "oles": "olesan krim di lantai",
         "koper": "koper kecil yang dibawa satu tokoh, untuk datang atau pindah", "lemon": "potongan lemon yang diangkat satu tokoh", "payung": "payung yang dipegang satu tokoh", "kacamata": "kacamata hitam di muka satu tokoh, untuk gaya santai atau berjemur"}
BUTUH_TOKOH = {"perisai", "hati", "tanda_tanya", "jari", "koper", "lemon", "payung", "kacamata"}


def daftar(d): return "\n".join(f"- {k}" + (f": {v[0] if isinstance(v, tuple) else v}" if (v[0] if isinstance(v, tuple) else v) else "") for k, v in d.items())
