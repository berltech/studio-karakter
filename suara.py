"""Mengubah naskah menjadi suara per adegan, lengkap dengan waktu tiap kata. Dijalankan di container python."""
import asyncio, json, subprocess, sys
from pathlib import Path
import edge_tts

P, SUARA = Path(sys.argv[1]), sys.argv[2] if len(sys.argv) > 2 else "id-ID-GadisNeural"


async def satu(a):
    mp3, kata = b"", []
    async for c in edge_tts.Communicate(a["suara"], SUARA, rate="+14%", pitch="+6Hz", boundary="WordBoundary").stream():
        if c["type"] == "audio": mp3 += c["data"]
        elif c["type"] == "WordBoundary": kata.append([round(c["offset"] / 1e7, 3), round((c["offset"] + c["duration"]) / 1e7, 3), c["text"]])
    (P / f"vo-{a['id']}.mp3").write_bytes(mp3)
    return a["id"], kata


async def main():
    n = json.loads((P / "naskah.json").read_text())
    (P / "kata.json").write_text(json.dumps(dict(await asyncio.gather(*[satu(a) for a in n["adegan"]])), ensure_ascii=False))
asyncio.run(main())
