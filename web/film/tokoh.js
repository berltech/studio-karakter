// Semua tokoh memakai wajah, tangan, dan cara melentur yang sama. Yang berbeda hanya badan dan warnanya.
import * as T from "three";
import { vinil, doff, emas, jala, profil, membulat, lengkung, kanvas, jepit, campur, acak } from "./bahan.js";

const NAMA_LABEL = ["wash", "toner", "logo", "logo-emas", "hns", "krim"], LABEL = {};
await Promise.all(NAMA_LABEL.map(async (n) => { const t = await new T.TextureLoader().loadAsync(`../label/${n}.png`); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; LABEL[n] = t; }));
let berlabel = true;
export const tanpaMerek = () => { berlabel = false; };
// Produk yang dijual di video ini. Bentuk 3D-nya dibuat dari garis luar foto asli, jadi kemasannya selalu benar.
let PRODUK = null;
export async function pakaiProduk(p) {
  PRODUK = { ...p }; if (p.model) return;
  const im = new Image(); im.src = p.foto; await im.decode();
  const W = im.width, H = im.height, c = document.createElement("canvas"); c.width = W; c.height = H; const k = c.getContext("2d", { willReadFrequently: true }); k.drawImage(im, 0, 0);
  const d = k.getImageData(0, 0, W, H).data, baris = [], isi = (x, y) => d[(y * W + x) * 4 + 3] > 140, N = 110;
  for (let i = 0; i <= N; i++) { const y = Math.min(H - 1, Math.round((i / N) * (H - 1))); let a = 0, b = W - 1; while (a < W && !isi(a, y)) a++; while (b > a && !isi(b, y)) b--; baris.push(a < b ? [a + 1.2, b - 1.2] : null); }
  const pertama = baris.findIndex(Boolean), terakhir = baris.findLastIndex(Boolean); for (let i = 0; i <= N; i++) baris[i] ??= baris[Math.max(pertama, Math.min(terakhir, i < pertama ? pertama : i - 1))];
  const peta = new T.Texture(im); peta.colorSpace = T.SRGBColorSpace; peta.anisotropy = 8; peta.needsUpdate = true;
  // Warna kelopak mata diambil dari bagian kemasan tempat wajahnya berada.
  let R = 0, G = 0, B = 0, n = 0; for (let y = Math.floor(H * 0.66); y < H * 0.86; y += 3) for (let x = Math.floor(W * 0.3); x < W * 0.7; x += 3) { const q = (y * W + x) * 4; if (d[q + 3] > 200) { R += d[q]; G += d[q + 1]; B += d[q + 2]; n++; } }
  Object.assign(PRODUK, { W, H, baris, N, peta, warna: n ? `rgb(${Math.round(R / n)},${Math.round(G / n)},${Math.round(B / n)})` : "#f7e9ef" });
}

function tempel(g, nama, lebar, y, muka, sifat = {}) {
  if (!berlabel) return;
  const t = LABEL[nama], tinggi = (lebar * t.image.height) / t.image.width, geo = new T.PlaneGeometry(lebar, tinggi, 20, 8), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, muka(p.getX(i), p.getY(i) + y) + 0.008);
  geo.computeVertexNormals(); const m = new T.Mesh(geo, new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, depthWrite: false, ...sifat })); m.position.y = y; m.renderOrder = 4; g.add(m);
}
function tube(g, { bawah, atas, h, tutupH, tutupR, warna, sifat, tutup, wajahDi }) {
  const u = (y) => jepit((y - tutupH) / h, 0, 1), a = (y) => campur(bawah, atas, u(y) ** 0.85), b = (y) => campur(bawah, 0.05, T.MathUtils.smoothstep(u(y), 0.02, 1) ** 1.35);
  const geo = new T.CylinderGeometry(1, 1, h, 56, 26, true), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + h / 2 + tutupH; p.setX(i, p.getX(i) * a(y)); p.setZ(i, p.getZ(i) * b(y)); }
  geo.computeVertexNormals(); const badan = jala(geo, vinil(warna, { ...sifat, side: T.DoubleSide })); badan.position.y = tutupH + h / 2; g.add(badan);
  const alur = new T.CapsuleGeometry(0.021, 0.13, 3, 8), bahanAlur = vinil(warna, sifat);
  for (let i = 0; i < 26; i++) { const s = jala(alur, bahanAlur, false); s.position.set(((i + 0.5) / 26 - 0.5) * atas * 2, tutupH + h, 0); s.scale.set((atas * 2) / 26 / 0.04, 1, 2); g.add(s); }
  g.add(jala(profil(membulat(tutupR, tutupH + 0.02, 0.06)), tutup));
  const muka = (x, y) => b(y) * Math.sqrt(Math.max(0, 1 - (x / a(y)) ** 2));
  return { muka, r: (y) => a(y), wajahY: wajahDi, bahuY: wajahDi - 0.3, condong: -0.09, tinggi: tutupH + h };
}
function kotakBulat(titik, n = 3.4) {
  const geo = profil(titik, 96), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), t = Math.atan2(z, x), f = (Math.abs(Math.cos(t)) ** n + Math.abs(Math.sin(t)) ** n) ** (-1 / n); p.setX(i, x * f); p.setZ(i, z * f); }
  geo.computeVertexNormals(); return geo;
}
const bola = (r, y, sx = 1, sy = 1, sz = 1) => ({ muka: (x, yy) => { const k = 1 - (x / (r * sx)) ** 2 - ((yy - y) / (r * sy)) ** 2; return r * sz * Math.sqrt(Math.max(0, k)); }, r: () => r * sx });
// Badan putar dari garis profil, dengan permukaan depan yang bisa dihitung untuk menempelkan wajah.
function putaran(g, titik, m, pipih = 1) {
  const garis = lengkung(titik, 48), x = jala(profil(garis, 48), m); x.scale.z = pipih; g.add(x);
  const r = (y) => { for (let i = 1; i < garis.length; i++) if (garis[i][1] >= y) { const [r0, y0] = garis[i - 1], [r1, y1] = garis[i]; return campur(r0, r1, (y - y0) / Math.max(1e-5, y1 - y0)); } return 0; };
  return { mesh: x, r, muka: (px, y) => pipih * Math.sqrt(Math.max(0, r(y) ** 2 - px * px)) };
}
function bintik(g, daftar, warna, muka) { for (const [x, y, u] of daftar) { const t = jala(new T.SphereGeometry(u, 18, 12), vinil(warna), false); t.position.set(x, y, muka(x, y) - u * 0.25); t.scale.z = 0.45; g.add(t); } }

const BADAN = {
  produk(g) {
    if (PRODUK?.model) { const lama = berlabel; berlabel = true; try { return { ...BADAN[PRODUK.model](g), polos: true }; } finally { berlabel = lama; } }
    const { W, H, baris, N, peta, warna } = PRODUK, rangkaian = W / H > 1.15, s = Math.min(2.75 / H, (rangkaian ? 2.7 : 1.9) / W), M = 56, titik = [], uv = [], idx = [], tebal = rangkaian ? 0.3 : 0.62;
    const px = (x) => (x - W / 2) * s, py = (i) => (1 - i / N) * H * s;
    baris.forEach(([a, b], i) => { const cx = (px(a) + px(b)) / 2, r = (px(b) - px(a)) / 2; for (let j = 0; j <= M; j++) { const t = (j / M) * Math.PI * 2, x = cx + r * Math.sin(t); titik.push(x, py(i), Math.cos(t) * r * tebal); uv.push((x / s + W / 2) / W, 1 - i / N); } });
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(titik, 3)); geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    g.add(jala(geo, new T.MeshPhysicalMaterial({ map: peta, emissiveMap: peta, emissive: "#ffffff", emissiveIntensity: 0.22, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, alphaTest: 0.4, side: T.DoubleSide })));
    const di = (y) => baris[jepit(Math.round((1 - y / (H * s)) * N), 0, N)], r = (y) => (px(di(y)[1]) - px(di(y)[0])) / 2, tengah = (y) => (px(di(y)[1]) + px(di(y)[0])) / 2;
    const muka = (x, y) => { const q = r(y); return tebal * Math.sqrt(Math.max(0, q * q - (x - tengah(y)) ** 2)); }, tinggi = H * s, wajahY = Math.max(0.44, tinggi * 0.22);
    return { muka, r, wajahY, bahuY: wajahY - 0.12, tinggi, wajahBesar: jepit(r(wajahY) / 0.62, 0.62, 0.92), warna, polos: true };
  },
  flek(g) {
    const m = vinil("#8a4a2c", { roughness: 0.3 }), b = putaran(g, [[0.0, 0], [0.6, 0.02], [0.74, 0.28], [0.66, 0.68], [0.42, 1.0], [0.16, 1.17], [0, 1.2]], m, 0.86);
    bintik(g, [[-0.5, 0.3, 0.085], [0.52, 0.5, 0.07], [0.42, 0.2, 0.055], [-0.4, 0.86, 0.05], [0.3, 0.95, 0.06]], "#5f2d18", b.muka);
    const ikal = jala(new T.TorusGeometry(0.11, 0.05, 12, 26, Math.PI * 1.45), m); ikal.position.set(0.09, 1.24, 0); ikal.rotation.z = 0.5; g.add(ikal);
    return { ...b, bahanUtama: m, warna: "#8a4a2c", wajahY: 0.62, bahuY: 0.42, kulit: "#8a4a2c", kaki: "#5f2d18", tinggi: 1.2, pipi: "#d9714f" };
  },
  jerawat(g) {
    const m = vinil("#ec6a68", { roughness: 0.34 }), b = putaran(g, [[0, 0], [0.7, 0.02], [0.82, 0.3], [0.7, 0.72], [0.4, 1.0], [0, 1.08]], m, 0.88);
    const pucuk = jala(new T.SphereGeometry(0.27, 36, 24), vinil("#fff0c9", { roughness: 0.22 })); pucuk.position.y = 1.02; pucuk.scale.set(1, 0.82, 0.95); g.add(pucuk);
    return { ...b, bahanUtama: m, warna: "#ec6a68", wajahY: 0.58, bahuY: 0.4, kulit: "#ec6a68", kaki: "#c9474c", tinggi: 1.25, pipi: "#ff9c86" };
  },
  minyak(g) {
    const m = vinil("#f3b52c", { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, tembus: 0.3 }), b = putaran(g, [[0, 0], [0.48, 0.04], [0.68, 0.42], [0.52, 0.85], [0.2, 1.28], [0.05, 1.5], [0, 1.54]], m, 0.92);
    return { ...b, bahanUtama: m, warna: "#f3b52c", wajahY: 0.56, bahuY: 0.38, kulit: "#f3b52c", kaki: "#d9932a", tinggi: 1.54, pipi: "#ff9a4d" };
  },
  air(g) {
    const m = vinil("#5bb8f0", { roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, tembus: 0.32 }), b = putaran(g, [[0, 0], [0.48, 0.04], [0.68, 0.42], [0.52, 0.85], [0.2, 1.28], [0.05, 1.5], [0, 1.54]], m, 0.92);
    return { ...b, bahanUtama: m, warna: "#5bb8f0", wajahY: 0.56, bahuY: 0.38, kulit: "#5bb8f0", kaki: "#3b93d4", tinggi: 1.54, pipi: "#ff9fc0" };
  },
  kuman(g) {
    const m = vinil("#7cc152", { roughness: 0.32 }), b = putaran(g, [[0, 0.02], [0.45, 0.08], [0.68, 0.5], [0.6, 0.9], [0.32, 1.16], [0, 1.22]], m, 0.92);
    for (let i = 0; i < 9; i++) { const a = -0.25 + (i / 8) * (Math.PI + 0.5), r = 0.7, t = jala(new T.CapsuleGeometry(0.06, 0.14, 6, 14), m), u = jala(new T.SphereGeometry(0.1, 18, 14), m); const x = Math.cos(a) * r, y = 0.6 + Math.sin(a) * r * 0.92; t.position.set(x, y, -0.05); t.rotation.z = a - Math.PI / 2; u.position.set(Math.cos(a) * (r + 0.17), 0.6 + Math.sin(a) * (r + 0.17) * 0.92, -0.05); g.add(t, u); }
    bintik(g, [[-0.4, 0.95, 0.07], [0.45, 0.35, 0.08], [-0.48, 0.32, 0.055]], "#4f9438", b.muka);
    return { ...b, bahanUtama: m, warna: "#7cc152", wajahY: 0.62, bahuY: 0.4, kulit: "#7cc152", kaki: "#4f9438", tinggi: 1.4, pipi: "#ffb05c", gigi: true };
  },
  debu(g) {
    const m = doff("#a79a94", { roughness: 0.95 }), p = bola(0.62, 0.62, 1, 0.95, 0.88), inti = jala(new T.SphereGeometry(0.6, 36, 26), m); inti.position.y = 0.62; inti.scale.set(1, 0.95, 0.88); g.add(inti);
    const geo = new T.SphereGeometry(0.17, 12, 9);
    for (let i = 0; i < 58; i++) { const y = 1 - (i / 57) * 2, a = i * 2.4, r = Math.sqrt(1 - y * y), x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > 0.42 && Math.abs(x) < 0.75 && y > -0.62 && y < 0.62) continue; const s = jala(geo, m, false); s.position.set(x * 0.58, 0.62 + y * 0.56, z * 0.5); s.scale.setScalar(0.75 + acak(i) * 0.6); g.add(s); }
    return { ...p, bahanUtama: m, warna: "#a79a94", wajahY: 0.64, bahuY: 0.45, kulit: "#8d807b", kaki: "#776a66", tinggi: 1.25, pipi: "#d99a8c" };
  },
  kulit(g) {
    const m = vinil("#f6c3a4", { roughness: 0.46, clearcoat: 0.45, tembus: 0.22 }), pita = [["#e88f80", 0.0, 0.34], ["#f2a792", 0.3, 0.3], ["#f6c3a4", 0.56, 0.98]];
    for (const [w, y, h] of pita) { const x = jala(kotakBulat(membulat(0.76, h, 0.11)), w === "#f6c3a4" ? m : vinil(w, { roughness: 0.45 })); x.position.y = y; x.scale.z = 0.74; g.add(x); }
    const muka = (x) => 0.76 * 0.74 * Math.max(0, 1 - Math.abs(x / 0.76) ** 3.4) ** (1 / 3.4);
    return { muka, r: () => 0.76, bahanUtama: m, warna: "#f6c3a4", wajahY: 1.02, bahuY: 0.62, kulit: "#f6c3a4", kaki: "#e88f80", tinggi: 1.55, pipi: "#ff8f8a", bola: true };
  },
  vitaminc(g) {
    const m = vinil("#ff9626", { roughness: 0.34, tembus: 0.24 }), p = bola(0.68, 0.68, 1, 0.95, 0.92), x = jala(new T.SphereGeometry(0.68, 48, 36), m); x.position.y = 0.68; x.scale.set(1, 0.95, 0.92); g.add(x);
    const tangkai = jala(new T.CapsuleGeometry(0.045, 0.16, 6, 12), doff("#7a5230")); tangkai.position.y = 1.38; g.add(tangkai);
    for (const s of [-1, 1]) { const d = jala(new T.SphereGeometry(0.26, 24, 14), vinil("#62b048")); d.scale.set(1, 0.18, 0.5); d.position.set(s * 0.24, 1.42, 0); d.rotation.z = s * 0.45; g.add(d); }
    return { ...p, bahanUtama: m, warna: "#ff9626", wajahY: 0.7, bahuY: 0.48, kulit: "#ff9626", kaki: "#e37412", tinggi: 1.55, pipi: "#ff6f4d" };
  },
  niacinamide(g) {
    const m = vinil("#8f9bf2", { roughness: 0.2, clearcoat: 1, tembus: 0.26 }), b = putaran(g, [[0, 0], [0.44, 0.03], [0.6, 0.3], [0.6, 0.95], [0.44, 1.26], [0, 1.34]], m, 0.92);
    const pita = jala(new T.TorusGeometry(0.605, 0.045, 14, 60), vinil("#ffffff")); pita.rotation.x = Math.PI / 2; pita.position.y = 0.24; pita.scale.y = 0.92; g.add(pita);
    for (const [x, y, u] of [[-0.3, 1.5, 0.13], [0.02, 1.66, 0.16], [0.32, 1.48, 0.12]]) { const s = jala(new T.SphereGeometry(u, 24, 18), vinil("#c5ccff", { roughness: 0.12 })); s.position.set(x, y, 0); g.add(s); const t = jala(new T.CylinderGeometry(0.028, 0.028, 0.3, 10), vinil("#ffffff")); t.position.set(x * 0.8, y - 0.17, 0); t.rotation.z = -x; g.add(t); }
    return { ...b, bahanUtama: m, warna: "#8f9bf2", wajahY: 0.76, bahuY: 0.5, kulit: "#8f9bf2", kaki: "#6b77d6", tinggi: 1.8, pipi: "#ff9fd0" };
  },
  awan(g) {
    const m = doff("#ffffff", { roughness: 0.85, tepi: 0.1 }), p = bola(0.6, 0.6, 1.05, 0.9, 0.85);
    for (const [x, y, r] of [[0, 0.62, 0.6], [-0.62, 0.45, 0.42], [0.64, 0.46, 0.44], [-0.32, 0.95, 0.4], [0.36, 0.98, 0.36], [1.0, 0.34, 0.27], [-1.0, 0.33, 0.25]]) { const s = jala(new T.SphereGeometry(r, 32, 24), m); s.position.set(x, y, -0.05); s.scale.z = 0.85; g.add(s); }
    return { ...p, bahanUtama: m, warna: "#ffffff", wajahY: 0.6, bahuY: 0.4, kulit: "#ffffff", tinggi: 1.35, pipi: "#ffb3c4", lengan: false };
  },
  matahari(g) {
    const m = vinil("#ffc531", { roughness: 0.4, emissive: "#ff9a14", emissiveIntensity: 0.32 }), p = bola(0.74, 0.78, 1, 1, 0.92), x = jala(new T.SphereGeometry(0.74, 48, 36), m, false); x.position.y = 0.78; x.scale.z = 0.92; g.add(x);
    const sinar = new T.Group(); sinar.position.set(0, 0.78, -0.12); g.add(sinar); sinar.userData.kaku = true;
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, k = jala(new T.CapsuleGeometry(0.075, i % 2 ? 0.13 : 0.3, 8, 16), vinil("#ff9d1f", { emissive: "#ff8200", emissiveIntensity: 0.3 }), false); k.position.set(Math.cos(a) * 1.03, Math.sin(a) * 1.03, 0); k.rotation.z = a - Math.PI / 2; sinar.add(k); }
    return { ...p, bahanUtama: m, warna: "#ffc531", wajahY: 0.8, bahuY: 0.5, kulit: "#ffc531", tinggi: 1.8, pipi: "#ff7d3c", sinar, melayang: true };
  },
  toner(g) {
    const r = 0.56, h = 2.0;
    const cair = jala(profil(membulat(r - 0.06, h - 0.14, 0.08)), vinil(berlabel ? "#e8eef3" : "#bfe3f4", { roughness: 0.2 }), false); cair.position.y = 0.07; g.add(cair);
    const kaca = jala(profil(membulat(r, h, 0.1)), new T.MeshPhysicalMaterial({ color: "#f8fbfd", roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true, opacity: 0.42, depthWrite: false })); kaca.renderOrder = 2; g.add(kaca);
    const tutup = jala(profil(membulat(0.53, 0.72, 0.06)), emas()); tutup.position.y = h + 0.02; g.add(tutup);
    const muka = (x) => Math.sqrt(Math.max(0, r * r - x * x)); tempel(g, "logo", 0.56, 1.82, muka); tempel(g, "toner", 0.58, 1.4, muka);
    return { muka, r: () => r, wajahY: 0.54, bahuY: 0.36, tinggi: 2.74, wajahBesar: 0.86, warna: "#e8eef3" };
  },
  wash(g) {
    const t = tube(g, { bawah: 0.55, atas: 0.8, h: 2.45, tutupH: 0.32, tutupR: 0.54, warna: berlabel ? "#f2bd5b" : "#8fd0c4", sifat: { metalness: berlabel ? 0.18 : 0, roughness: 0.34 }, tutup: berlabel ? emas("#f0bd5c") : vinil("#ffffff"), wajahDi: 0.86 });
    if (berlabel) {
      const hitam = vinil("#17131a", { roughness: 0.4 }), ruas = new T.PlaneGeometry(0.34, 0.8, 8, 24), q = ruas.attributes.position;
      for (let i = 0; i < q.count; i++) { const y = q.getY(i), bawah = Math.max(0, -0.23 - y), x = Math.sign(q.getX(i)) * Math.min(Math.abs(q.getX(i)), Math.sqrt(Math.max(0, 0.0289 - bawah * bawah))); q.setX(i, x); q.setZ(i, t.muka(x, y + 2.35) + 0.01); }
      ruas.computeVertexNormals(); const strip = jala(ruas, hitam, false); strip.position.y = 2.35; g.add(strip); const atas = jala(new T.BoxGeometry(0.34, 0.2, 0.12), hitam, false); atas.position.y = 2.77; g.add(atas);
      tempel(g, "logo-emas", 0.2, 2.37, (x, y) => t.muka(x, y) + 0.008, { metalness: 0.4, roughness: 0.3 }); tempel(g, "wash", 0.76, 1.68, t.muka);
    }
    return { ...t, wajahBesar: 0.9, warna: "#e6b04c", pipi: "#e8705f" };
  },
  sunscreen(g) {
    const t = tube(g, { bawah: 0.5, atas: 0.68, h: 2.1, tutupH: 0.5, tutupR: 0.42, warna: "#fffdf8", sifat: { roughness: 0.3 }, tutup: berlabel ? emas("#f0c062") : vinil("#ffb03a"), wajahDi: 1.06 });
    tempel(g, "logo", 0.44, 2.28, t.muka); tempel(g, "hns", 0.6, 1.86, t.muka);
    return { ...t, wajahBesar: 0.86, warna: "#fffdf8" };
  },
  krim(g) {
    const r = 0.78;
    const dalam = jala(kotakBulat([[0, 0.14], [0.45, 0.14], [0.6, 0.28], [0.65, 0.6], [0.65, 1.02]]), vinil(berlabel ? "#dca13d" : "#ffd9e2", { metalness: berlabel ? 0.4 : 0, roughness: 0.3 }), false); g.add(dalam);
    const luar = jala(kotakBulat(membulat(r, 1.06, 0.13)), new T.MeshPhysicalMaterial({ color: "#fff8ee", roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.26, depthWrite: false })); luar.renderOrder = 2; g.add(luar);
    const cincin = jala(kotakBulat(membulat(r + 0.012, 0.09, 0.02)), emas("#ffe08a", { roughness: 0.12 })); cincin.position.y = 1.05; g.add(cincin);
    const tutup = jala(kotakBulat(membulat(r + 0.005, 0.42, 0.07)), berlabel ? emas("#efbb5a") : vinil("#ffffff")); tutup.position.y = 1.14; g.add(tutup);
    const muka = (x) => r * Math.max(0, 1 - Math.abs(x / r) ** 3.4) ** (1 / 3.4); tempel(g, "krim", 1.02, 0.2, muka, { color: "#8f8a84", roughness: 0.4 });
    return { muka, r: () => r, wajahY: 0.76, bahuY: 0.42, tinggi: 1.6, wajahBesar: 0.92, warna: "#dca13d", pipi: "#e8705f", kotak: true };
  },
};
export const DAFTAR_TOKOH = Object.keys(BADAN);

// Iris dan pupil digambar sekali, lalu dipakai semua mata.
const IRIS = {};
const iris = (w) => (IRIS[w] ??= kanvas(256, 256, (k) => {
  k.fillStyle = "#1a0d10"; k.beginPath(); k.arc(128, 128, 126, 0, 7); k.fill();
  const g = k.createRadialGradient(128, 170, 10, 128, 128, 112); g.addColorStop(0, w); g.addColorStop(1, "#3a1b14"); k.fillStyle = g; k.beginPath(); k.arc(128, 128, 108, 0, 7); k.fill();
  k.fillStyle = "#0d0608"; k.beginPath(); k.arc(128, 122, 64, 0, 7); k.fill();
}));

// Mulut digambar ulang tiap bingkai: bentuk, gigi, dan lidahnya mengikuti ucapan serta perasaan.
function gambarMulut(k, { buka, lebar, senyum, bulat, gigi }) {
  const W = 320, H = 256; k.clearRect(0, 0, W, H); k.save(); k.translate(W / 2, H / 2); k.lineJoin = k.lineCap = "round";
  const w = campur(62 * lebar, 34, bulat), h = buka * campur(76, 62, bulat), s = senyum * 30 * (1 - bulat * 0.7);
  if (h < 5) { k.lineWidth = 13; k.strokeStyle = "#3a0f18"; k.beginPath(); k.moveTo(-w, -s * 0.55); k.quadraticCurveTo(0, s * 1.15, w, -s * 0.55); k.stroke(); k.restore(); return; }
  const bentuk = () => { k.beginPath(); k.moveTo(-w, -s * 0.5); k.bezierCurveTo(-w * 0.55, -h * 0.5 - s * 0.1, w * 0.55, -h * 0.5 - s * 0.1, w, -s * 0.5); k.bezierCurveTo(w * 1.02, h * 0.75 + s * 0.6, -w * 1.02, h * 0.75 + s * 0.6, -w, -s * 0.5); k.closePath(); };
  bentuk(); k.fillStyle = "#4d0d1c"; k.fill(); k.save(); bentuk(); k.clip();
  k.fillStyle = "#ef6b86"; k.beginPath(); k.ellipse(0, h * 0.62 + s * 0.35, w * 0.62, h * 0.36, 0, 0, 7); k.fill();
  if (gigi > 0.05) { k.fillStyle = "#fffaf4"; k.beginPath(); k.roundRect(-w * 0.72, -h * 0.62 - 20, w * 1.44, 20 + h * 0.36 * gigi + 6, 12); k.fill(); }
  k.restore(); bentuk(); k.lineWidth = 8; k.strokeStyle = "#3a0f18"; k.stroke(); k.restore();
}

const sikat = new T.SphereGeometry(1, 24, 16), kelopakGeo = new T.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
export function buatTokoh(nama) {
  const akar = new T.Group(), tubuh = new T.Group(); akar.add(tubuh);
  const b = BADAN[nama](tubuh), warnaKulit = b.kulit ?? "#fff3ea", hitam = vinil("#2a1218", { roughness: 0.3 });
  const wajah = new T.Group(); wajah.position.set(0, b.wajahY, 0); wajah.userData.kaku = true; wajah.visible = !b.polos; tubuh.add(wajah); // Produk tanpa wajah, supaya labelnya tidak tertutup.
  const W = b.wajahBesar ?? 1, muka = (x, y) => b.muka(x * W, b.wajahY + y * W) / W; wajah.scale.setScalar(W);
  const kelopakBahan = b.bahanUtama ?? vinil(b.warna);
  const mata = [-1, 1].map((s) => {
    const x = s * 0.225, m = new T.Group(); m.position.set(x, 0.1, muka(x, 0.1) - 0.045); m.rotation.set(b.condong ?? 0, s * (b.kotak || b.bola ? 0.1 : 0.24), 0); wajah.add(m);
    const putih = new T.Mesh(sikat, vinil("#ffffff", { roughness: 0.12, tepi: 0 })); putih.scale.set(0.19, 0.225, 0.115); m.add(putih);
    const manik = new T.Mesh(new T.SphereGeometry(1, 32, 20, 0, Math.PI * 2, 0, 0.98), new T.MeshPhysicalMaterial({ map: null, roughness: 0.1, clearcoat: 1 }));
    // Manik memakai proyeksi datar dari depan, supaya gambar irisnya tidak melengkung.
    const q = manik.geometry.attributes, uv = q.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + (q.position.getX(i) / 0.83) * 0.5, 0.5 - (q.position.getZ(i) / 0.83) * 0.5);
    manik.material.map = iris(nama === "kuman" ? "#c5502e" : "#a45a34"); const poros = new T.Group(); poros.scale.set(0.19, 0.225, 0.115); manik.rotation.x = Math.PI / 2; manik.scale.setScalar(1.05); poros.add(manik); m.add(poros);
    const kilau = [[-0.05, 0.07, 0.042], [0.045, -0.055, 0.02]].map(([kx, ky, u]) => { const k = new T.Mesh(sikat, new T.MeshBasicMaterial({ color: "#fff", toneMapped: false })); k.scale.set(u, u * 1.15, 0.012); k.userData.p = [kx, ky]; m.add(k); return k; });
    // Skala ada di induknya, jadi kelopak tetap sebesar bola mata ke mana pun ia berputar.
    const [atas, bawah] = [0, 1].map(() => { const g = new T.Group(), k = new T.Mesh(kelopakGeo, kelopakBahan); g.scale.set(0.209, 0.246, 0.156); g.add(k); m.add(g); return k; });
    const alis = jala(new T.CapsuleGeometry(0.034, 0.2, 8, 16), hitam, false); wajah.add(alis);
    return { m, poros, atas, bawah, alis, kilau, s };
  });
  const pipiBahan = new T.MeshStandardMaterial({ color: b.pipi ?? "#f48aa0", roughness: 0.8, transparent: true, opacity: 0.6, depthWrite: false, alphaMap: kanvas(64, 64, (k) => { const g = k.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, "#fff"); g.addColorStop(0.55, "#999"); g.addColorStop(1, "#000"); k.fillStyle = g; k.fillRect(0, 0, 64, 64); }) });
  const lekuk = (w, h, x, y, n = 14, lebih = 0.012) => { const geo = new T.PlaneGeometry(w, h, n, n), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, muka(p.getX(i) + x, p.getY(i) + y) + lebih); geo.computeVertexNormals(); return geo; };
  for (const s of [-1, 1]) { const x = s * 0.4, p = new T.Mesh(lekuk(0.26, 0.19, x, -0.1), pipiBahan); p.position.set(x, -0.1, 0); p.renderOrder = 5; wajah.add(p); }
  const cm = document.createElement("canvas"); cm.width = 320; cm.height = 256; const km = cm.getContext("2d"), tm = new T.CanvasTexture(cm); tm.colorSpace = T.SRGBColorSpace; tm.anisotropy = 8;
  const mulut = new T.Mesh(lekuk(0.62, 0.496, 0, -0.215, 12, 0.02), new T.MeshStandardMaterial({ map: tm, transparent: true, roughness: 0.35, depthWrite: false })); mulut.position.y = -0.215; mulut.renderOrder = 6; wajah.add(mulut);

  const kulitBahan = b.kulit ? kelopakBahan : vinil("#fff3ea", { roughness: 0.5, clearcoat: 0.3 }), sepatu = vinil(b.kaki ?? "#f08aa4", { roughness: 0.3 });
  const berlengan = b.lengan !== false, berkaki = !b.melayang && nama !== "awan";
  const lengan = (berlengan ? [-1, 1] : []).map((s) => {
    const batang = jala(new T.BufferGeometry(), kulitBahan), tangan = new T.Group(); tubuh.add(batang, tangan); batang.userData.bebas = tangan.userData.bebas = true;
    const telapak = jala(sikat, kulitBahan); telapak.scale.set(0.125, 0.135, 0.085); tangan.add(telapak);
    const jari = [-0.075, 0, 0.075].map((x) => { const p = new T.Group(); p.position.set(x, 0.08, 0); const j = jala(new T.CapsuleGeometry(0.041, 0.1, 4, 10), kulitBahan, false); j.position.y = 0.07; p.add(j); p.rotation.z = -x * 3.2; tangan.add(p); return p; });
    const jempol = jala(new T.CapsuleGeometry(0.043, 0.08, 4, 10), kulitBahan, false); jempol.position.set(-s * 0.125, 0.02, 0.03); jempol.rotation.z = s * 0.95; tangan.add(jempol);
    return { batang, tangan, jari, s };
  });
  const kaki = (berkaki ? [-1, 1] : []).map((s) => { const batang = jala(new T.CapsuleGeometry(0.08, 0.24, 6, 16), kulitBahan), p = jala(sikat, sepatu); p.scale.set(0.16, 0.11, 0.23); akar.add(batang, p); return { batang, p, s }; });
  const KAKI = berkaki ? 0.34 : 0;

  // Simpan bentuk asal supaya badan bisa melentur tanpa merusak geometri.
  const lentur = []; tubuh.updateMatrixWorld(true);
  for (const x of tubuh.children) {
    if (x.userData.bebas) continue;
    if (x.isMesh && !x.userData.kaku && x.geometry.attributes.position.count > 200) { x.geometry = x.geometry.clone(); lentur.push({ x, asal: x.geometry.attributes.position.array.slice() }); }
    else lentur.push({ x, p: x.position.clone(), r: x.rotation.z });
  }
  let lenturLama = 0;
  function lenturkan(k) {
    if (Math.abs(k - lenturLama) < 0.0008) return; lenturLama = k;
    for (const l of lentur) {
      if (!l.asal) { l.x.position.x = l.p.x + k * l.p.y ** 2; l.x.rotation.z = l.r - Math.atan(2 * k * l.p.y); continue; }
      const a = l.x.geometry.attributes.position, o = l.asal, y0 = l.x.position.y, sy = l.x.scale.y, sx = l.x.scale.x;
      for (let i = 0; i < a.count; i++) { const y = o[i * 3 + 1] * sy + y0; a.array[i * 3] = o[i * 3] + (k * y * y) / sx; }
      a.needsUpdate = true;
    }
  }
  const A = new T.Vector3(), C = new T.Vector3(), S = new T.Vector3();
  function pose(o) {
    const { x = 0, y = 0, z = 0, besar = 1, putar = 0, miring = 0, lompat = 0, gepeng = 0, lentur: lk = 0, lihat = [0, 0], mataBesar = 1, tutup = 0.12, tutupMiring = 0, tutupBawah = 0, alis = 0, alisMiring = 0, buka = 0, lebar = 1, senyum = 0.8, bulat = 0, gigi = 0.6, kiri = [-0.32, -0.34, 0.12], kanan = [0.32, -0.34, 0.12], tangan = 0.25, langkah = 0, pucat = 0 } = o;
    akar.position.set(x, y, z); akar.scale.setScalar(besar); akar.rotation.set(0, putar, 0);
    tubuh.position.y = KAKI + lompat - Math.max(0, gepeng) * KAKI * 0.35; tubuh.rotation.z = miring; tubuh.scale.set(1 + gepeng * 0.22, 1 - gepeng * 0.24, 1 + gepeng * 0.22);
    lenturkan(lk); if (b.sinar) b.sinar.rotation.z = o.sinar ?? 0;
    for (const e of mata) {
      e.m.scale.set(mataBesar, mataBesar, 1); const lx = jepit(lihat[0], -1, 1), ly = jepit(lihat[1], -1, 1);
      e.poros.rotation.set(-ly * 0.5, lx * 0.55, 0); for (const k of e.kilau) k.position.set(k.userData.p[0] + lx * 0.045, k.userData.p[1] + ly * 0.05, 0.128 - Math.abs(lx) * 0.012);
      const t = jepit(tutup, 0, 1), a = campur(-0.62, 1.42, t); e.atas.rotation.set(a, 0, 0, "ZXY"); e.atas.rotation.z = e.s * tutupMiring * 0.5; e.kilau[0].visible = t < 0.27; e.kilau[1].visible = t < 0.62; e.bawah.rotation.set(Math.PI - campur(-0.62, 0.55, jepit(Math.max(tutupBawah, t > 0.92 ? 1 : 0), 0, 1)), 0, 0); e.atas.visible = t > 0.02; e.bawah.visible = tutupBawah > 0.02 || t > 0.92;
      const ax = e.s * 0.23, ay = 0.4 + alis * 0.1 - Math.max(0, tutupMiring) * 0.05; e.alis.position.set(ax, ay * (0.75 + 0.25 * mataBesar), muka(ax, ay) + 0.05); e.alis.rotation.set(0, 0, Math.PI / 2 + e.s * alisMiring * 0.62);
    }
    gambarMulut(km, { buka, lebar, senyum, bulat, gigi: b.gigi ? 1 : gigi }); tm.needsUpdate = true;
    for (const l of lengan) {
      const d = l.s < 0 ? kiri : kanan, y0 = b.bahuY, r = b.r(y0) * 0.93, geser = lk * y0 * y0; A.set(l.s * r + geser, y0, 0.06); C.copy(A).add(S.set(...d));
      const siku = A.clone().lerp(C, 0.5).add(S.set(l.s * 0.14, -0.1, 0.03)), kurva = new T.QuadraticBezierCurve3(A.clone(), siku, C.clone());
      l.batang.geometry.dispose(); l.batang.geometry = new T.TubeGeometry(kurva, 12, 0.07, 10); l.tangan.position.copy(C);
      const arah = kurva.getTangent(1); l.tangan.rotation.set(0, 0, Math.atan2(arah.y, arah.x) - Math.PI / 2); l.jari.forEach((j, i) => { const tunjuk = tangan === "tunjuk" ? (i === 1 ? 0 : 2.2) : tangan * 1.9; j.rotation.x = tunjuk; });
    }
    for (const k of kaki) { const a = Math.sin(langkah + (k.s > 0 ? Math.PI : 0)), naik = lompat * 0.82 + (langkah ? Math.max(0, a) * 0.16 : 0), maju = langkah ? Math.cos(langkah + (k.s > 0 ? Math.PI : 0)) * 0.16 : 0; k.batang.position.set(k.s * 0.23, 0.24 + naik, maju * 0.5); k.p.position.set(k.s * 0.24, 0.1 + naik, 0.07 + maju); }
    if (b.bahanUtama && b.warna && nama === "flek") b.bahanUtama.color.set(b.warna).lerp(new T.Color("#f3bf9e"), pucat);
  }
  pose({});
  return { nama, akar, pose, wajah, tanganKanan: lengan[1]?.tangan, mukaDi: muka, tinggi: (b.tinggi ?? 1.5) + KAKI, wajahY: b.wajahY + KAKI, setengah: Math.max(...[0.3, 0.6, 1].map((k) => b.r(k * (b.tinggi ?? 1.5)) || 0)), melayang: b.melayang || nama === "awan" };
}
