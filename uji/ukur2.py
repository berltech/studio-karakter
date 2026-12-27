import asyncio, functools, http.server, threading, sys
from playwright.async_api import async_playwright
class D(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
JS="""()=>{const a=alat,o={},gl=a.r.getContext(),px=new Uint8Array(4),n=4;const uk=(k,f)=>{const t=performance.now();for(let i=0;i<n;i++)f();a.k2.getImageData(0,0,1,1);o[k]=Math.round((performance.now()-t)/n)};
uk('hitung', ()=>{});
uk('jauh kecil',()=>{a.r.setViewport(0,0,270,480);a.r.setScissor(0,0,270,480);a.r.setScissorTest(true);a.r.render(a.kini.jauh,a.kam);gl.readPixels(0,0,1,1,6408,5121,px)});
uk('blur kecil',()=>{a.kk.filter='blur(3.2px)';a.kk.drawImage(a.r.domElement,0,1440,270,480,0,0,270,480);a.kk.filter='none';a.kk.getImageData(0,0,1,1)});
uk('depan',()=>{a.r.setScissorTest(false);a.r.setViewport(0,0,1080,1920);a.r.clear();a.r.render(a.kini.depan,a.kam);gl.readPixels(0,0,1,1,6408,5121,px)});
uk('salin kabur',()=>a.k2.drawImage(a.kabur,-8,-14,1096,1948)); uk('salin gl',()=>a.k2.drawImage(a.r.domElement,0,0));
uk('pijar',()=>{a.kp.filter='brightness(.72) contrast(2.6) blur(6px)';a.kp.drawImage(a.keluar,0,0,270,480);a.kp.filter='none';a.kp.getImageData(0,0,1,1)});
uk('screen',()=>{a.k2.globalCompositeOperation='screen';a.k2.drawImage(a.pijar,0,0,1080,1920);a.k2.globalCompositeOperation='source-over'});
uk('vinyet',()=>{a.k2.fillStyle=a.vin;a.k2.fillRect(0,0,1080,1920)}); uk('jpeg',()=>a.keluar.toDataURL('image/jpeg',.94)); return JSON.stringify(o)}"""
async def main():
    s=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(D,directory="/k")); threading.Thread(target=s.serve_forever,daemon=True).start()
    async with async_playwright() as p:
        for q in ["","?polos"]:
            b=await p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]); g=await b.new_page()
            await g.goto(f"http://127.0.0.1:{s.server_port}/web/film/film.html{q}"); await g.wait_for_function("window.siap",timeout=60000); await g.evaluate("bingkai(9)")
            print(q or "msaa", await g.evaluate(JS),flush=True); await b.close()
asyncio.run(main())
