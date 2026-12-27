// Satu kerangka untuk semua tokoh: wajah, tangan, dan kaki selalu sama. Yang berbeda hanya badannya.
import * as T from "three";

// Bahan standar jauh lebih ringan di CPU daripada bahan fisik, dan bedanya hampir tidak terlihat.
export const bahan = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.4, ...o });
export const EMAS = { metalness: 0.5, roughness: 0.25 };
const jala = (g, m, bayang = true) => { const x = new T.Mesh(g, m); x.castShadow = bayang; x.receiveShadow = true; return x; };

function profil(titik, seg = 48) { return new T.LatheGeometry(titik.map(([r, y]) => new T.Vector2(r, y)), seg); }
function membulat(r, h, b, n = 10) {
  const p = [[0.001, 0]];
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; p.push([r - b + Math.sin(a) * b, b - Math.cos(a) * b]); }
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; p.push([r - b + Math.cos(a) * b, h - b + Math.sin(a) * b]); }
  p.push([0.001, h]);
  return p;
}

// Label dipotong dari foto kemasan asli, lalu ditempel mengikuti lengkung badan produk.
const NAMA_LABEL = ["wash", "toner", "logo", "logo-emas", "hns", "krim"], LABEL = {};
await Promise.all(NAMA_LABEL.map(async (n) => { const t = await new T.TextureLoader().loadAsync(`label/${n}.png`); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; LABEL[n] = t; }));
let berlabel = true;
export const tanpaMerek = () => { berlabel = false; };
function tempel(g, nama, lebar, y, permukaan, x = 0, sifat = {}) {
  if (!berlabel) return;
  const t = LABEL[nama], tinggi = (lebar * t.image.height) / t.image.width, geo = new T.PlaneGeometry(lebar, tinggi, 20, 8), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, permukaan(p.getX(i) + x, p.getY(i) + y) + 0.008);
  geo.computeVertexNormals(); const m = new T.Mesh(geo, new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, depthWrite: false, ...sifat })); m.position.set(x, y, 0); m.renderOrder = 4; g.add(m); return m;
}
const EMAS_TUA = { metalness: 0.62, roughness: 0.3 };

// Tube seperti kemasan asli: bulat di dekat tutup, lalu melebar dan pipih sampai segelnya.
function tube(g, { bawah, atas, h, tutupH, tutupR, warna, sifat, warnaTutup, wajahDi }) {
  const u = (y) => T.MathUtils.clamp((y - tutupH) / h, 0, 1), a = (y) => T.MathUtils.lerp(bawah, atas, u(y) ** 0.85), b = (y) => T.MathUtils.lerp(bawah, 0.035, T.MathUtils.smoothstep(u(y), 0.02, 1) ** 1.35);
  const geo = new T.CylinderGeometry(1, 1, h, 72, 40, true), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + h / 2 + tutupH; p.setX(i, p.getX(i) * a(y)); p.setZ(i, p.getZ(i) * b(y)); }
  geo.computeVertexNormals(); const badan = jala(geo, bahan(warna, { ...sifat, side: T.DoubleSide })); badan.position.y = tutupH + h / 2; g.add(badan);
  const segel = new T.Group(); segel.position.y = tutupH + h; g.add(segel);
  for (let i = 0; i < 26; i++) { const s = jala(new T.CapsuleGeometry(0.021, 0.13, 3, 8), bahan(warna, sifat), false); s.position.x = ((i + 0.5) / 26 - 0.5) * atas * 2; s.scale.set((atas * 2) / 26 / 0.04, 1, 1.5); segel.add(s); }
  g.add(jala(profil(membulat(tutupR, tutupH + 0.02, 0.05)), bahan(warnaTutup, EMAS_TUA)));
  const permukaan = (x, y) => b(y) * Math.sqrt(Math.max(0, 1 - (x / a(y)) ** 2));
  return { permukaan, segel, r: bawah * 1.02, wajahY: wajahDi, bahuY: wajahDi - 0.25, kedalaman: (y) => b(y), condong: -0.1, isi() {} };
}
// Penampang kotak membulat untuk jar krim.
function kotakBulat(titik, n = 3.4) {
  const geo = profil(titik, 96), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), t = Math.atan2(z, x), f = (Math.abs(Math.cos(t)) ** n + Math.abs(Math.sin(t)) ** n) ** (-1 / n); p.setX(i, x * f); p.setZ(i, z * f); }
  geo.computeVertexNormals(); return geo;
}

const BADAN = {
  botol(g, { warnaIsi = "#dfe7ee" } = {}) {
    const r = 0.56, h = 2.2;
    const cair = jala(profil(membulat(r - 0.06, 1, 0.08)), new T.MeshStandardMaterial({ color: warnaIsi, roughness: 0.25, transparent: true, opacity: 0.9 }), false); cair.position.y = 0.07; g.add(cair);
    const kaca = jala(profil(membulat(r, h, 0.09)), new T.MeshStandardMaterial({ color: "#f6f8fb", roughness: 0.35, transparent: true, opacity: 0.55, depthWrite: false })); kaca.renderOrder = 2; g.add(kaca);
    const tutup = jala(profil(membulat(0.53, 0.82, 0.05)), bahan("#e2bd62", EMAS_TUA)); tutup.position.y = h + 0.02; g.add(tutup);
    const muka = (x) => Math.sqrt(Math.max(0, r * r - x * x)); tempel(g, "logo", 0.62, 1.96, muka); tempel(g, "toner", 0.66, 1.4, muka);
    return { r, wajahY: 0.52, bahuY: 0.5, wajahBesar: 0.88, kedalaman: () => r, isi: (v) => { cair.scale.y = Math.max(0.02, v * (h - 0.14)); } };
  },
  tube(g) {
    const t = tube(g, { bawah: 0.55, atas: 0.8, h: 2.45, tutupH: 0.32, tutupR: 0.54, warna: "#e3ae4b", sifat: { metalness: 0.35, roughness: 0.42 }, warnaTutup: "#d9a94c", wajahDi: 0.84 });
    const hitam = new T.MeshStandardMaterial({ color: "#17131a", roughness: 0.5, envMapIntensity: 0.35 });
    // Strip digambar rapat ke badan yang melengkung, jadi dibagi menjadi beberapa ruas mendatar.
    const ruas = new T.PlaneGeometry(0.34, 0.8, 8, 24), q = ruas.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i), bawah = Math.max(0, -0.23 - y), x = Math.sign(q.getX(i)) * Math.min(Math.abs(q.getX(i)), Math.sqrt(Math.max(0, 0.0289 - bawah * bawah))); q.setX(i, x); q.setZ(i, t.permukaan(x, y + 2.35) + 0.01); } ruas.computeVertexNormals();
    const strip = jala(ruas, hitam, false); strip.position.y = 2.35; g.add(strip); const atas = jala(new T.BoxGeometry(0.34, 0.2, 0.09), hitam, false); atas.position.y = 2.77; g.add(atas);
    tempel(g, "logo-emas", 0.2, 2.37, (x, y) => t.permukaan(x, y) + 0.008, 0, { metalness: 0.4, roughness: 0.3 }); tempel(g, "wash", 0.76, 1.52, t.permukaan);
    return { ...t, wajahBesar: 0.88 };
  },
  sunscreen(g) {
    const t = tube(g, { bawah: 0.47, atas: 0.64, h: 2.3, tutupH: 0.62, tutupR: 0.4, warna: "#fffdf8", sifat: { metalness: 0, roughness: 0.38 }, warnaTutup: "#d8ab45", wajahDi: 1.12 });
    tempel(g, "logo", 0.44, 2.52, t.permukaan); tempel(g, "hns", 0.62, 1.96, t.permukaan);
    return { ...t, wajahBesar: 0.8 };
  },
  krim(g) {
    const r = 0.74;
    const dalam = jala(kotakBulat([[0.001, 0.2], [0.42, 0.2], [0.55, 0.32], [0.6, 0.6], [0.6, 1.0]]), bahan("#dca13d", { metalness: 0.4, roughness: 0.35 }), false); g.add(dalam);
    const luar = jala(kotakBulat(membulat(r, 1.02, 0.12)), new T.MeshStandardMaterial({ color: "#fff8ee", roughness: 0.08, transparent: true, opacity: 0.32, depthWrite: false })); luar.renderOrder = 2; g.add(luar);
    const cincin = jala(kotakBulat(membulat(r + 0.012, 0.09, 0.02)), bahan("#ffe08a", { metalness: 0.85, roughness: 0.12 })); cincin.position.y = 1.01; g.add(cincin);
    const tutup = jala(kotakBulat(membulat(r + 0.005, 0.4, 0.05)), bahan("#d9a545", { metalness: 0.5, roughness: 0.36 })); tutup.position.y = 1.1; g.add(tutup);
    const kaca = jala(kotakBulat(membulat(r + 0.012, 0.07, 0.02)), bahan("#8a5a2a", { metalness: 0.2, roughness: 0.08 })); kaca.position.y = 1.47; g.add(kaca);
    const muka = (x) => r * Math.max(0, 1 - Math.abs(x / r) ** 3.4) ** (1 / 3.4); tempel(g, "krim", 1.02, 0.24, muka, 0, { color: "#8f8a84", roughness: 0.4 });
    return { r, wajahY: 0.7, bahuY: 0.45, wajahBesar: 0.9, kedalaman: () => r, isi() {} };
  },
  flek(g) {
    const geo = new T.IcosahedronGeometry(0.6, 14), p = geo.attributes.position, v = new T.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.y, v.x), n = 1 + 0.07 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 3 + v.z * 4); p.setXYZ(i, v.x * n * 1.08, v.y * n * 0.92, v.z * 0.8); }
    geo.computeVertexNormals();
    const m = bahan("#8f5636", { roughness: 0.55 }), badan = jala(geo, m); badan.position.y = 0.5; g.add(badan);
    for (const [x, y, u] of [[-0.42, 0.72, 0.06], [0.46, 0.4, 0.075], [0.36, 0.83, 0.045], [-0.44, 0.3, 0.05]]) { const t = jala(new T.SphereGeometry(u, 16, 12), bahan("#6e3d24", { roughness: 0.6 }), false); t.position.set(x, y, 0.3); t.scale.z = 0.4; g.add(t); }
    return { r: 0.56, wajahY: 0.55, bahuY: 0.42, kedalaman: () => 0.47, isi() {}, bahan: m, kaki: false };
  },
  matahari(g) {
    const badan = jala(new T.SphereGeometry(0.72, 48, 36), bahan("#ffc93c", { roughness: 0.5, emissive: "#ff9d1c", emissiveIntensity: 0.35 }), false); badan.position.y = 0.75; g.add(badan);
    const sinar = new T.Group(); sinar.position.y = 0.75; g.add(sinar);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, k = jala(new T.CapsuleGeometry(0.075, i % 2 ? 0.16 : 0.28, 6, 14), bahan("#ffab2e", { emissive: "#ff8a00", emissiveIntensity: 0.3 }), false); k.position.set(Math.cos(a) * 1.0, Math.sin(a) * 1.0, -0.1); k.rotation.z = a - Math.PI / 2; sinar.add(k); }
    return { r: 0.7, wajahY: 0.8, bahuY: 0.55, kedalaman: () => 0.7, isi() {}, sinar, kaki: false, lengan: false };
  },
};

export function buatTokoh({ badan, pipi = "#f08aa8", ...pilihan }) {
  const akar = new T.Group(), tubuh = new T.Group(); akar.add(tubuh);
  const b = BADAN[badan](tubuh, pilihan), wajah = new T.Group(); tubuh.add(wajah);
  wajah.position.set(0, b.wajahY, b.kedalaman(b.wajahY) - 0.02);
  wajah.rotation.x = b.condong ?? 0; wajah.scale.setScalar(b.wajahBesar ?? 1);
  const pipih = b.condong !== undefined;
  const putih = bahan("#ffffff", { roughness: 0.15 }), hitam = bahan("#24141b", { roughness: 0.12 }), bulat = new T.SphereGeometry(1, 28, 18);
  const mata = [-1, 1].map((s) => {
    const m = new T.Group(); m.position.set(s * 0.215, 0.09, -0.02); m.rotation.y = s * 0.2;
    const bola = jala(bulat, putih, false); bola.scale.set(0.175, 0.21, 0.09); m.add(bola);
    const pupil = new T.Group(); m.add(pupil);
    const hit = jala(bulat, hitam, false); hit.scale.set(0.095, 0.118, 0.035); pupil.add(hit);
    for (const [x, y, u] of [[-0.03, 0.045, 0.03], [0.033, -0.035, 0.014]]) { const k = new T.Mesh(bulat, new T.MeshBasicMaterial({ color: "#fff" })); k.scale.set(u, u, 0.01); k.position.set(x, y, 0.034); pupil.add(k); }
    const alis = jala(new T.CapsuleGeometry(0.024, 0.17, 6, 14), hitam, false); alis.rotation.z = Math.PI / 2; wajah.add(alis); wajah.add(m);
    return { m, pupil, alis, s };
  });
  for (const s of [-1, 1]) { const p = new T.Mesh(bulat, new T.MeshStandardMaterial({ color: pipi, roughness: 0.8, transparent: true, opacity: 0.75 })); p.scale.set(0.1, 0.062, badan === "flek" ? 0.05 : 0.02); p.position.set(s * 0.385, -0.13, badan === "flek" ? -0.03 : badan === "krim" ? 0.0 : pipih ? -0.07 : -0.11); p.rotation.y = s * (badan === "krim" ? 0.15 : 0.62); wajah.add(p); }
  const mulut = new T.Group(); mulut.position.set(0, -0.19, pipih ? 0.05 : 0.02); wajah.add(mulut);
  const buka = new T.Mesh(bulat, bahan("#6d1430", { roughness: 0.6 })), lidah = new T.Mesh(bulat, bahan("#ef6f8c")), garis = new T.Mesh(new T.TorusGeometry(0.1, 0.02, 10, 30, Math.PI), hitam);
  mulut.add(buka, lidah, garis);
  const kulit = bahan("#fff4ee", { roughness: 0.6 }), sepatu = bahan("#f0c56c", EMAS);
  const lengan = (b.lengan === false ? [] : [-1, 1]).map((s) => { const t = jala(new T.BufferGeometry(), kulit), tangan = jala(bulat, kulit); tangan.scale.setScalar(0.125); const jempol = jala(bulat, kulit); jempol.scale.setScalar(0.4); jempol.position.set(-s * 0.55, 0.75, 0.3); tangan.add(jempol); tubuh.add(t, tangan); return { t, tangan, s }; });
  const kaki = (b.kaki === false ? [] : [-1, 1]).map((s) => { const t = jala(new T.CapsuleGeometry(0.075, 0.26, 6, 16), kulit), p = jala(bulat, sepatu); akar.add(t, p); return { t, p, s }; });

  // Pose adalah angka biasa, jadi gerakan yang sama bisa dipakai tokoh mana pun.
  function pose(o) {
    const { x = 0, z = 0, lompat = 0, putar = 0, miring = 0, gepeng = 0, lihat = [0, 0], kedip = 0, alis = 0, marah = 0, mulutBuka = 0, senyum = 1, mulutLebar = 1, kiri = [-0.3, -0.45, 0.1], kanan = [0.3, -0.45, 0.1], isi = 0.85, mataBesar = 1, y = 0, besar = 1 } = o;
    akar.position.set(x, y, z); akar.scale.setScalar(besar); akar.rotation.y = putar;
    tubuh.position.y = (kaki.length ? 0.36 : 0) + lompat - gepeng * 0.12; tubuh.rotation.z = miring;
    tubuh.scale.set(1 + gepeng * 0.16, 1 - gepeng * 0.16, 1 + gepeng * 0.16);
    b.isi(isi);
    for (const e of mata) {
      e.m.scale.set(mataBesar, mataBesar * Math.max(0.06, 1 - kedip), 1);
      e.pupil.position.set(lihat[0] * 0.075, lihat[1] * 0.085, 0.083); e.pupil.scale.setScalar(1 / Math.sqrt(mataBesar));
      e.alis.position.set(e.s * 0.215, 0.37 + alis * 0.1 - marah * 0.075, 0.035); e.alis.rotation.z = Math.PI / 2 + e.s * (marah * 0.42 - Math.max(0, -marah) * 0.1 - alis * 0.1);
    }
    const terbuka = mulutBuka > 0.04; buka.visible = lidah.visible = terbuka; garis.visible = !terbuka;
    buka.scale.set(0.115 * mulutLebar, 0.02 + 0.13 * mulutBuka, 0.03); lidah.scale.set(0.07 * mulutLebar, 0.045 * mulutBuka, 0.02); lidah.position.set(0, -0.065 * mulutBuka, 0.018);
    garis.rotation.z = senyum >= 0 ? Math.PI : 0; garis.scale.set(mulutLebar, Math.max(0.12, Math.abs(senyum)), 1); garis.position.y = senyum >= 0 ? 0.04 : -0.05;
    for (const l of lengan) {
      const a = new T.Vector3(l.s * b.r * 0.95, b.bahuY, 0.05), d = l.s < 0 ? kiri : kanan, c = a.clone().add(new T.Vector3(...d));
      const siku = a.clone().lerp(c, 0.5).add(new T.Vector3(l.s * 0.17, -0.06, 0.02));
      l.t.geometry.dispose(); l.t.geometry = new T.TubeGeometry(new T.QuadraticBezierCurve3(a, siku, c), 18, 0.062, 12); l.tangan.position.copy(c);
    }
    for (const k of kaki) { const y = lompat * 0.75; k.t.position.set(k.s * 0.24, 0.24 + y, 0); k.p.position.set(k.s * 0.25, 0.09 + y, 0.08); k.p.scale.set(0.14, 0.09, 0.2); }
  }
  pose({});
  return { akar, pose, badan: b, tangan: lengan.map((l) => l.tangan) };
}
