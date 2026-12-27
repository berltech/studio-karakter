"""Nama di pabrik/kamus.py harus sama persis dengan yang dikenal mesin film."""
import re, sys
from pathlib import Path
S = Path(__file__).parent.parent; sys.path.insert(0, str(S))
from pabrik import kamus as K
def kunci(f, nama):
    s = (S / "web/film" / f).read_text(); i = s.index(f"const {nama} = {{"); isi = s[i:]; isi = isi[:re.search(r"^\};", isi, re.M).start()]
    return set(re.findall(r"^  (\w+)(?:\(|:)", isi, re.M))
for f, js, py in (("tokoh.js", "BADAN", K.TOKOH), ("tempat.js", "TEMPAT", K.TEMPAT), ("gerak.js", "GERAK", K.GERAK), ("gerak.js", "EMOSI", K.EMOSI), ("benda.js", "BENDA", K.BENDA)):
    a = kunci(f, js); assert a == set(py), (js, a ^ set(py)); print(js, len(a), "cocok")
