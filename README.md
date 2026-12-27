# Studio Karakter

Pabrik video animasi 3D untuk Studio Konten (halaman Animasi, http://100.74.58.107:8090/#/animasi).

## Alur
topik -> Agent Riset -> Agent Copywriter -> Agent Checker -> ditinjau pemilik -> Agent Sutradara -> suara Gemini -> waktu tiap kata (Whisper) -> musik dan efek -> render three.js -> Agent Pengamat -> halaman Hasil

- `pabrik/pekerja.py` jalan sebagai layanan `studio-animasi`. Log: `journalctl -u studio-animasi -f`
- `pabrik/kamus.py` daftar tokoh, suara, tempat, gerak, emosi, dan benda. Harus sama dengan `web/film/*.js`, cek dengan `python3 uji/cek_kamus.py`
- `web/film/` mesin gambarnya. Lihat beberapa detik saja: `DATA=proyek/NAMA/data.json ./jalan.sh film/film.html --lihat 1,5,9`
- Satu video tanpa Studio: `python3 -m pabrik.jalan proyek/NAMA "topik" edukasi`
- Kunci suara: `GEMINI_API_KEY` di `~/.config/berl/api.env`

## Bahan dari luar
- three.js (MIT), Outfit (OFL), efek suara wyzowl/sfx-kit (CC0), suara instrumen FluidR3 (MIT)
- Aturan gerak dan kamera dipelajari dari fahniazz/shorts-studio-skills (MIT)
- Musik disusun di `pabrik/campur.py`, jadi tidak memakai lagu orang lain
