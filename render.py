"""Merender adegan bingkai demi bingkai di Chromium tanpa layar. Waktu ditentukan kode, jadi hasilnya selalu sama.
Pakai: python render.py HALAMAN.html [--lihat detik,detik]"""
import asyncio, base64, functools, http.server, subprocess, sys, threading, time
from pathlib import Path
from playwright.async_api import async_playwright

FPS, PEKERJA, SINI = 24, int(__import__("os").environ.get("PEKERJA", 6)), Path(__file__).parent
HAL = sys.argv[1]


class Diam(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


async def main():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Diam, directory=SINI)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    lihat = [float(x) for x in sys.argv[sys.argv.index("--lihat") + 1].split(",")] if "--lihat" in sys.argv else None
    global PEKERJA; PEKERJA = min(PEKERJA, len(lihat)) if lihat else PEKERJA
    tmp = Path("/tmp/bingkai"); tmp.mkdir(exist_ok=True); mulai = time.time()
    antre = [[i] for i in range(len(lihat))] if lihat else [range(i, i + FPS) for i in range(0, 7200, FPS)]
    async with async_playwright() as p:
        async def kerja(k):
            b = await p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-accelerated-2d-canvas", "--disable-gpu-compositing", "--disable-gpu-rasterization"]); g = await b.new_page(viewport={"width": 1080, "height": 1920})
            g.on("pageerror", lambda e: print("GALAT", e)); g.on("console", lambda m: print(m.text[:300]) if m.type == "error" else None)
            await g.goto(f"http://127.0.0.1:{srv.server_port}/web/{HAL}"); await g.wait_for_function("window.siap", timeout=90000)
            await g.evaluate("bingkai(0)"); mulai_bingkai = time.time()
            waktu = lihat or [i / FPS for i in range(round(await g.evaluate("DURASI") * FPS))]
            # Tiap pekerja mengambil satu detik penuh, jadi adegan yang berat terbagi rata dan panggung tidak dibangun berulang.
            jumlah = 0
            while antre and (lihat or antre[0][0] < len(waktu)):
                for i in antre.pop(0):
                    if i < len(waktu): (tmp / f"{i:05}.jpg").write_bytes(base64.b64decode((await g.evaluate("t => bingkai(t)", waktu[i])).split(",")[1])); jumlah += 1
            print(f"pekerja {k}: {(time.time() - mulai_bingkai) / max(1, jumlah):.1f} detik per bingkai"); await b.close(); return len(waktu)
        n = (await asyncio.gather(*[kerja(k) for k in range(PEKERJA)]))[0]
    print(f"{n} bingkai dalam {time.time() - mulai:.0f} detik")
asyncio.run(main())
