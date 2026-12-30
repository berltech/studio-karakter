// Benda dan efek bantu. Tiap benda menerima detik sejak muncul, lalu mengatur dirinya sendiri.
import * as T from "three";
import { vinil, doff, emas, jala, kanvas, pegas, getar, halus, acak, campur, jepit } from "./bahan.js";
import { kotak } from "./tempat.js";
const bening = (warna, o) => new T.MeshPhysicalMaterial({ color: warna, roughness: 0.05, clearcoat: 1, transparent: true, opacity: o, depthWrite: false });
// Tulisan panjang dipecah sampai tiga baris, lalu dipilih pembagian yang hurufnya paling besar dan tetap muat.
const teksur = (teks, warna = "#2a1620") => kanvas(512, 300, (k) => {
  const kata = teks.split(/\s+/), muat = (baris) => { let u = 190; for (; u > 20; u -= 6) { k.font = `800 ${u}px Outfit`; if (u * 1.08 * baris.length <= 250 && baris.every((b) => k.measureText(b).width <= 460)) break; } return { baris, u }; };
  const bagi = (n) => { const h = []; const jalan = (dari, sisa, ada) => { if (sisa === 1) return h.push([...ada, kata.slice(dari).join(" ")]); for (let i = dari + 1; i <= kata.length - sisa + 1; i++) jalan(i, sisa - 1, [...ada, kata.slice(dari, i).join(" ")]); }; jalan(0, n, []); return h; };
  const { baris, u } = [1, 2, 3].filter((n) => n <= kata.length).flatMap(bagi).map(muat).reduce((a, b) => (b.u > a.u ? b : a));
  k.textAlign = "center"; k.textBaseline = "middle"; k.fillStyle = warna; k.font = `800 ${u}px Outfit`; baris.forEach((b, i) => k.fillText(b, 256, 156 + (i - (baris.length - 1) / 2) * u * 1.08));
});

// Tanda silang dan centang menempel di pojok atas papan kalau ada, supaya tulisannya tetap terbaca, atau di samping atas tokohnya, supaya mukanya tidak tertutup.
const tempatTanda = (g, p) => { if (p.papan) { const x = p.x ?? 0; g.position.set(x + (x > 0 ? -1.08 : 1.08), 3.2, -0.55); return 0.36; } if (!p.tokoh) { g.position.set(0, p.pusat + 0.2, 2); return 1; } const a = p.pada(p.tokoh), kanan = a.x > 0.2 ? -1 : 1; g.position.set(a.x + kanan * 0.85 * a.besar, a.y + a.tinggi * a.besar * 0.98, a.z + 0.7); return 0.5; };
const digenggam = (g, y, z = 0) => (u, p) => { const t = p.badan.tanganKanan; if (!t) return; if (g.parent !== t) t.add(g); g.rotation.set(0, 0, -t.rotation.z); g.position.set(Math.sin(t.rotation.z) * y, Math.cos(t.rotation.z) * y, z); g.scale.setScalar(Math.max(0.001, pegas(u, 8, 14))); };
// Setiap pembuat menerima panggung { pada(nama): posisi dan ukuran tokoh, tinggi(x, z) }.
export const BENDA = {
  sinar(g) {
    const pudarSinar = kanvas(4, 128, (k) => { const w = k.createLinearGradient(0, 0, 0, 128); w.addColorStop(0, "#fff"); w.addColorStop(0.55, "#888"); w.addColorStop(1, "#000"); k.fillStyle = w; k.fillRect(0, 0, 4, 128); });
    const c = [-1, 0, 1].map((k) => { const m = new T.Mesh(new T.CylinderGeometry(0.14, 0.42, 1, 28, 1, true), new T.MeshBasicMaterial({ color: "#ffe08a", transparent: true, opacity: 0.4, depthWrite: false, blending: T.AdditiveBlending, alphaMap: pudarSinar })); m.renderOrder = 8; g.add(m); return m; });
    return (u, p) => { const a = p.pada("matahari"), b = p.tahan?.(); c.forEach((m, i) => { const dari = new T.Vector3(a.x + (i - 1) * 0.3, a.y + 0.25 * a.besar, a.z - 0.9), ke = b ? new T.Vector3(b.x + (i - 1) * 0.55, b.y + 1.9 * b.besar, b.z + 0.4) : new T.Vector3((i - 1) * 1.05 - a.x * 0.25, 0, 1.0); const ujung = dari.clone().lerp(ke, halus(i * 0.06, 0.3 + i * 0.06, u)); m.position.copy(dari).lerp(ujung, 0.5); m.scale.set(1, Math.max(0.01, dari.distanceTo(ujung)), 1); m.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), ujung.sub(dari).normalize()); m.material.opacity = 0.34 + Math.sin(u * 8 + i * 2) * 0.1; }); };
  },
  perisai(g) {
    const m = new T.Mesh(new T.SphereGeometry(1, 48, 32), bening("#bfe6ff", 0.24)), r = new T.Mesh(new T.TorusGeometry(1, 0.022, 10, 72), new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85 })); g.add(m, r);
    return (u, p) => { const a = p.pada(p.tokoh), s = Math.max(0.001, pegas(u, 6, 12)) * Math.max(1.05, a.tinggi * a.besar * 0.6); for (const x of [m, r]) { x.position.set(a.x, a.y + a.tinggi * a.besar * 0.48, a.z); x.scale.setScalar(s); } m.material.opacity = 0.2 + 0.1 * Math.exp(-((u % 0.9) * 6)); };
  },
  busa(g) {
    const b = Array.from({ length: 30 }, (_, i) => { const m = new T.Mesh(new T.SphereGeometry(0.1 + acak(i) * 0.2, 24, 18), bening(["#ffffff", "#e6f7ff", "#fff0f7"][i % 3], 0.55)); g.add(m); return m; });
    return (u, p) => { const a = p.tokoh ? p.pada(p.tokoh) : { x: 0, y: 0, z: 0.4, besar: 1, tinggi: 1.6 }; b.forEach((m, i) => { const w = (u * 0.42 + acak(i + 3)) % 1, s = Math.sin(w * Math.PI); const sisi = i % 2 ? 1 : -1, jauh = 0.55 + acak(i + 40) * 0.75, tengah = i % 5 === 0; m.position.set(a.x + (tengah ? (acak(i + 40) - 0.5) * 1.1 : sisi * jauh) + Math.sin(u * 2 + i) * 0.08, a.y + (tengah ? 0.1 + w * 0.35 : w * 2.7), a.z + (tengah ? 0.75 : 0.1 + acak(i + 9) * 0.5)); m.scale.setScalar(Math.max(0.001, s * jepit(u * 3, 0, 1))); }); };
  },
  kilau(g) {
    const s = new T.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = i % 2 ? 0.22 : 1; s[i ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r); } const geo = new T.ShapeGeometry(s);
    const k = Array.from({ length: 16 }, (_, i) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: ["#ffffff", "#ffe27a", "#ffc4da"][i % 3], transparent: true, side: T.DoubleSide, toneMapped: false, depthWrite: false })); m.renderOrder = 9; g.add(m); return m; });
    return (u, p) => { const a = p.tokoh ? p.pada(p.tokoh) : { x: 0, y: 0.2, z: 0.6, besar: 1.2, tinggi: 2 }; k.forEach((m, i) => { const w = (u * 0.8 + acak(i)) % 1, t = (i / 16) * 6.28; m.position.set(a.x + Math.cos(t) * (0.9 + acak(i + 5) * 0.8) * a.besar, a.y + a.tinggi * a.besar * 0.5 + Math.sin(t) * (0.9 + acak(i + 8) * 0.5) * a.besar, a.z + 0.7); m.rotation.z = u * 0.7 + i; m.scale.setScalar(Math.max(0.001, Math.sin(w * Math.PI) * (0.1 + acak(i + 2) * 0.13) * jepit(u * 5, 0, 1))); }); };
  },
  hati(g) {
    const s = new T.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.9, 0.1, -0.55, 0.75, 0, 0.32); s.bezierCurveTo(0.55, 0.75, 0.9, 0.1, 0, -0.5); const geo = new T.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 5 }), m = vinil("#ff5f86");
    const h = Array.from({ length: 7 }, () => { const x = jala(geo, m, false); g.add(x); return x; });
    return (u, p) => { const a = p.pada(p.tokoh); h.forEach((x, i) => { const w = (u * 0.55 + i / 7) % 1; x.position.set(a.x + Math.sin(i * 2.4 + u) * 0.9, a.y + a.tinggi * a.besar * 0.7 + w * 1.7, a.z + 0.4); x.rotation.y = Math.sin(u * 2 + i) * 0.5; x.scale.setScalar(Math.max(0.001, Math.sin(w * Math.PI) * 0.3 * jepit(u * 4, 0, 1))); }); };
  },
  silang(g) { const m = vinil("#ec3340"), a = [-1, 1].map((s) => { const x = jala(new T.CapsuleGeometry(0.16, 1.5, 10, 24), m, false); x.rotation.z = s * 0.785; g.add(x); return x; }); void a; return (u, p) => { const besar = tempatTanda(g, p); g.rotation.z = getar(u - 0.12, 6, 19) * 0.22; g.scale.setScalar(Math.max(0.001, pegas(u, 8, 14)) * besar); }; },
  centang(g) { const m = vinil("#38b569"), a = jala(new T.CapsuleGeometry(0.16, 0.55, 10, 24), m, false), b = jala(new T.CapsuleGeometry(0.16, 1.3, 10, 24), m, false); a.position.set(-0.5, -0.24, 0); a.rotation.z = 0.785; b.position.set(0.22, 0.05, 0); b.rotation.z = -0.68; g.add(a, b); return (u, p) => { const besar = tempatTanda(g, p); g.rotation.z = getar(u - 0.12, 6, 19) * 0.2; g.scale.setScalar(Math.max(0.001, pegas(u, 8, 14)) * besar); }; },
  tanda_tanya(g) { const m = vinil("#ffb52e"), k = [-0.8, 0, 0.8].map((x, i) => { const h = new T.Group(), a = jala(new T.TorusGeometry(0.2, 0.075, 14, 30, Math.PI * 1.35), m, false), b = jala(new T.CapsuleGeometry(0.075, 0.12, 8, 16), m, false), c = jala(new T.SphereGeometry(0.09, 20, 16), m, false); a.rotation.z = -Math.PI * 0.42; b.position.set(0.02, -0.28, 0); c.position.set(0.02, -0.52, 0); h.add(a, b, c); h.userData = { x, i }; g.add(h); return h; }); return (u, p) => { const a = p.pada(p.tokoh); k.forEach((h) => { const { x, i } = h.userData; h.position.set(a.x + x * 0.95, a.y + a.tinggi * a.besar + 0.55 + (i === 1 ? 0.3 : 0) + Math.sin(u * 4 + i) * 0.06, a.z); h.rotation.z = -x * 0.3 + Math.sin(u * 5 + i) * 0.08; h.scale.setScalar(Math.max(0.001, pegas(u - i * 0.1, 7, 14))); }); }; },
  papan(g, teks) {
    const isi = String(teks ?? "").split("|").map((x) => teksur(x.trim())), b = jala(kotak(2.1, 1.5, 0.2, 0.18), vinil("#ffffff")), atas = jala(kotak(2.12, 0.34, 0.24, 0.1), vinil("#ef7fa0")), muka = new T.Mesh(new T.PlaneGeometry(1.95, 1.14), new T.MeshBasicMaterial({ transparent: true, map: isi[0] })); atas.position.y = 0.6; muka.position.set(0, -0.12, 0.13); g.add(b, atas, muka); for (const x of [-0.6, 0.6]) { const c = jala(new T.TorusGeometry(0.1, 0.03, 12, 26), emas()); c.position.set(x, 0.78, 0.04); g.add(c); }
    return (u, p) => { const n = Math.min(isi.length - 1, Math.floor(u / Math.max(0.45, p.lama / isi.length))), w = u - n * Math.max(0.45, p.lama / isi.length); muka.material.map = isi[n]; g.position.set(p.x ?? 0, 2.55, -0.9); g.rotation.y = 0.1; g.scale.setScalar(Math.max(0.001, pegas(u, 7, 13)) * (1.05 + 0.1 * Math.exp(-w * 9))); };
  },
  jari(g) {
    const j = [-1, 1].map((k) => { const h = new T.Group(), a = jala(new T.CapsuleGeometry(0.34, 2.2, 14, 32), vinil("#f3bd9c")), b = jala(new T.SphereGeometry(0.24, 28, 20), vinil("#f58aa4", { roughness: 0.12 })); b.scale.set(0.85, 1.25, 0.35); b.position.set(0, -1.15, 0.27); h.add(a, b); h.userData.k = k; g.add(h); return h; });
    return (u, p) => { const a = p.pada(p.tokoh), t = halus(0, 0.5, u) - 0.75 * halus(1.1, 1.5, u); j.forEach((h) => { const k = h.userData.k; h.position.set(a.x + k * (2.9 - t * 1.25), a.y + 1.75 * a.besar + Math.sin(u * 30) * 0.02 * t, a.z + 0.2); h.rotation.z = -k * 0.98; }); };
  },
  tetes(g) {
    const b = Array.from({ length: 22 }, (_, i) => { const m = jala(new T.SphereGeometry(0.1, 18, 14), bening("#7fd0ff", 0.85), false); g.add(m); return m; });
    return (u) => b.forEach((m, i) => { const w = (u * 1.05 + acak(i)) % 1; m.position.set((acak(i + 20) - 0.5) * 4, 4.6 - w * 4.7, (acak(i + 50) - 0.3) * 1.8); m.scale.set(0.8, 1.5, 0.8); m.visible = u > acak(i) * 0.5; });
  },
  oles(g, warna) {
    const garis = new T.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => new T.Vector3(campur(-1.7, 1.7, i / 12), 0, 1.25 + (i % 2 ? 0.2 : -0.2)))), geo = new T.TubeGeometry(garis, 200, 0.17, 16), m = jala(geo, vinil(warna || "#fffaf2", { roughness: 0.22 })), n = geo.index.count; g.add(m); g.position.y = 0.03; m.scale.y = 0.55;
    return (u) => geo.setDrawRange(0, Math.floor((n * halus(0, 0.9, u)) / 96) * 96);
  },
  // Benda yang dipegang ikut tangan kanan, tapi selalu tegak.
  koper(g) { const m = vinil("#e8743b"), b = jala(kotak(0.62, 0.46, 0.22, 0.09), m), t = jala(new T.TorusGeometry(0.1, 0.028, 10, 24, Math.PI), vinil("#7a3a1c")); t.position.y = 0.25; g.add(b, t); for (const x of [-0.17, 0.17]) { const s = jala(kotak(0.07, 0.48, 0.24, 0.03), vinil("#7a3a1c")); s.position.x = x; g.add(s); } return digenggam(g, -0.34); },
  lemon(g) { const l = jala(new T.SphereGeometry(0.27, 32, 22, 0, Math.PI * 2, 0, Math.PI / 2), vinil("#ffd92e")), d = new T.Mesh(new T.CircleGeometry(0.27, 40), new T.MeshStandardMaterial({ roughness: 0.35, map: kanvas(256, 256, (k) => { k.fillStyle = "#fff6c4"; k.fillRect(0, 0, 256, 256); k.fillStyle = "#ffe14a"; for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; k.beginPath(); k.moveTo(128 + Math.cos(a) * 14, 128 + Math.sin(a) * 14); k.arc(128, 128, 106, a - 0.33, a + 0.33); k.closePath(); k.fill(); } }) })); l.rotation.x = -Math.PI / 2; g.add(l, d); return digenggam(g, 0.2, 0.12); },
  payung(g) { for (let i = 0; i < 8; i++) { const x = jala(new T.SphereGeometry(0.95, 10, 14, (i / 8) * Math.PI * 2, Math.PI / 4, 0, 1.15), vinil(i % 2 ? "#ffffff" : "#ee7fa2", { side: T.DoubleSide })); x.scale.y = 0.75; x.position.y = 0.85; g.add(x); } const b = jala(new T.CylinderGeometry(0.03, 0.03, 1.75, 12), emas()); b.position.y = 0.68; g.add(b); return digenggam(g, 0); },
  kacamata(g) {
    const m = vinil("#17131a", { roughness: 0.12 }), k = [-1, 1].map((s) => { const x = jala(kotak(0.4, 0.3, 0.07, 0.12), m, false); x.position.x = s * 0.225; g.add(x); return x; }), j = jala(new T.CapsuleGeometry(0.025, 0.1, 6, 12), m, false); j.rotation.z = Math.PI / 2; g.add(j); void k;
    return (u, p) => { if (g.parent !== p.badan.wajah) p.badan.wajah.add(g); const s = pegas(u, 7, 14); g.position.set(0, 0.1 + (1 - s) * 0.7, p.badan.mukaDi(0.22, 0.1) + 0.13); g.rotation.x = -0.05; g.scale.setScalar(1.12); };
  },
};
// Posisi tangan kanan saat memegang tiap benda.
export const DIPEGANG = { koper: [0.36, -0.3, 0.3], lemon: [0.34, 0.42, 0.3], payung: [0.26, 0.2, 0.42] };
export const DAFTAR_BENDA = Object.keys(BENDA);
