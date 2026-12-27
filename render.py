"""Merender adegan bingkai demi bingkai di Chromium tanpa layar. Waktu ditentukan kode, jadi hasilnya selalu sama.
Pakai: python render.py HALAMAN.html [--lihat detik,detik]"""
import asyncio, base64, functools, http.server, subprocess, sys, threading, time
from pathlib import Path
from playwright.async_api import async_playwright

FPS, PEKERJA, SINI = 24, 6, Path(__file__).parent
HAL = sys.argv[1]


class Diam(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


async def main():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Diam, directory=SINI)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    lihat = [float(x) for x in sys.argv[sys.argv.index("--lihat") + 1].split(",")] if "--lihat" in sys.argv else None
    tmp = Path("/tmp/bingkai"); tmp.mkdir(exist_ok=True); mulai = time.time()
    async with async_playwright() as p:
        async def kerja(k):
            b = await p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); g = await b.new_page(viewport={"width": 720, "height": 1280})
            g.on("pageerror", lambda e: print("GALAT", e)); g.on("console", lambda m: print(m.text[:300]) if m.type == "error" else None)
            await g.goto(f"http://127.0.0.1:{srv.server_port}/web/{HAL}"); await g.wait_for_function("window.siap", timeout=40000)
            await g.evaluate("bingkai(0)"); mulai_bingkai = time.time()
            waktu = lihat or [i / FPS for i in range(round(await g.evaluate("DURASI") * FPS))]
            for i in range(k, len(waktu), PEKERJA): (tmp / f"{i:05}.jpg").write_bytes(base64.b64decode((await g.evaluate("t => bingkai(t)", waktu[i])).split(",")[1]))
            print(f"pekerja {k}: {(time.time() - mulai_bingkai) / max(1, len(range(k, len(waktu), PEKERJA))):.1f} detik per bingkai"); await b.close(); return len(waktu)
        n = (await asyncio.gather(*[kerja(k) for k in range(PEKERJA)]))[0]
    print(f"{n} bingkai dalam {time.time() - mulai:.0f} detik")
asyncio.run(main())
