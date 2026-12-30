"""Memanggil agent Hermes satu per satu, mencatat lama kerjanya, dan membaca jawaban JSON-nya."""
import collections, json, re, subprocess, threading, time

# Tiap agent mengerjakan satu tugas dalam satu waktu. Beberapa naskah bisa berjalan bersamaan asal agentnya berbeda.
SATU = collections.defaultdict(threading.Lock)


class AgentLimit(RuntimeError):
    """Akun Claude di 9router sedang kena batas pemakaian. Pekerjaannya ditunda, bukan digagalkan."""


def kena_limit(agent):
    """Hermes tidak mencetak sebabnya, jadi dibaca dari catatan agent selama panggilan terakhir."""
    r = subprocess.run(["sudo", "docker", "exec", f"agent-{agent}", "sh", "-c", "find /opt/data/logs -name agent.log -mmin -10 -exec tail -n 40 {} +"], capture_output=True, text=True, timeout=30)
    return "rate_limit_error" in r.stdout


def panggil(agent, teks, batas=420):
    with SATU[agent]: r = subprocess.run(["sudo", "docker", "exec", f"agent-{agent}", "timeout", str(batas), "hermes", "-z", teks], capture_output=True, text=True, timeout=batas + 30)
    if r.returncode or not r.stdout.strip():
        if kena_limit(agent): raise AgentLimit(f"Akun Claude untuk agent {agent} sedang kena batas pemakaian.")
        raise RuntimeError(f"Agent {agent} tidak menjawab. {(r.stderr or r.stdout)[-300:]}")
    return r.stdout


def ambil_json(s):
    m = re.search(r"\{.*\}", s, re.S)
    if not m: raise ValueError("jawabannya bukan JSON")
    return json.loads(m[0])


class Catatan:
    """Setiap tahap ditulis ke waktu.jsonl dan dilaporkan lewat fungsi lapor."""
    def __init__(self, folder, lapor=print): self.f, self.lapor = folder / "waktu.jsonl", lapor
    def __call__(self, nama, oleh, kerja):
        self.lapor(nama); t = time.time(); hasil = kerja(); d = round(time.time() - t, 1)
        with self.f.open("a") as f: f.write(json.dumps({"tahap": nama, "oleh": oleh, "detik": d}, ensure_ascii=False) + "\n")
        return hasil
