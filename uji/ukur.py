import sys, asyncio, functools, http.server, threading, time
from playwright.async_api import async_playwright
class D(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
K="alat.semua(m=>{m.needsUpdate=true});"
UJI={"baru":"","ulang":"1"}
async def main():
    s=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(D,directory="/k")); threading.Thread(target=s.serve_forever,daemon=True).start()
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]+sys.argv[1:]); g=await b.new_page()
        await g.goto(f"http://127.0.0.1:{s.server_port}/web/film/film.html"); await g.wait_for_function("window.siap",timeout=60000); await g.evaluate("bingkai(21)")
        for n,k in UJI.items():
            if k: await g.evaluate("k=>{eval(k)}",k)
            await g.evaluate("bingkai(21.4)"); t=time.time()
            for i in range(2): await g.evaluate("t=>bingkai(t)",21.5+i/24)
            print(f"{n}: {(time.time()-t)/2:.2f}",flush=True)
        await b.close()
asyncio.run(main())
