"""Meminta model Gemini mendengar atau menonton berkas, lalu memberi penilaian. Dipakai untuk memeriksa hal yang tidak bisa diukur skrip."""
import base64, json, mimetypes, sys, time, urllib.error, urllib.request
from gemini_suara import kunci
MODEL = ["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash", "gemini-flash-latest", "gemini-3.5-flash", "gemini-2.5-flash"]


def nilai(berkas, perintah, skema=None, model=MODEL, batas=150):
    bagian = [{"inline_data": {"mime_type": mimetypes.guess_type(b)[0] or "audio/wav", "data": base64.b64encode(open(b, "rb").read()).decode()}} for b in berkas] + [{"text": perintah}]
    badan = json.dumps({"contents": [{"parts": bagian}], "generationConfig": {"response_mime_type": "application/json", **({"response_schema": skema} if skema else {})}}).encode()
    for m in model:
        for coba in range(2):
            try:
                r = json.load(urllib.request.urlopen(urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent", badan, {"content-type": "application/json", "x-goog-api-key": kunci()}), timeout=batas))
                return m, json.loads("".join(p.get("text", "") for p in r["candidates"][0]["content"]["parts"] if not p.get("thought")))
            except urllib.error.HTTPError as e:
                galat = f"{m} {e.code} {e.read().decode(errors='ignore')[:220]}"; time.sleep(3)
                if e.code != 503: break
            except (KeyError, ValueError) as e: galat = f"{m} {type(e).__name__}"
            except (TimeoutError, urllib.error.URLError) as e: galat = f"{m} {type(e).__name__}"; break
    raise SystemExit(f"Tidak ada model yang bisa menilai: {galat}")


if __name__ == "__main__": print(json.dumps(nilai(sys.argv[2:], sys.argv[1]), ensure_ascii=False, indent=1))
