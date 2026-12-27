// Tempat kejadian. Bagian "jauh" dirender terpisah lalu diburamkan, jadi tokohnya selalu menonjol.
import * as T from "three";
import { vinil, doff, emas, jala, profil, membulat, lengkung, kanvas, acak } from "./bahan.js";

const kotak = (w, h, d, r = 0.08) => { const s = new T.Shape(), x = -w / 2 + r, y = -h / 2 + r, a = w - 2 * r, b = h - 2 * r; s.moveTo(x, y - r); s.lineTo(x + a, y - r); s.quadraticCurveTo(x + a + r, y - r, x + a + r, y); s.lineTo(x + a + r, y + b); s.quadraticCurveTo(x + a + r, y + b + r, x + a, y + b + r); s.lineTo(x, y + b + r); s.quadraticCurveTo(x - r, y + b + r, x - r, y + b); s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r); const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.01, d - 2 * r * 0.6), bevelEnabled: true, bevelSize: r * 0.6, bevelThickness: r * 0.6, bevelSegments: 2, curveSegments: 5 }); g.translate(0, 0, -d / 2 + r * 0.6); g.scale((w) / (w + r * 1.2), h / (h + r * 1.2), 1); return g; };
export { kotak };
// Pinggir lantai memudar ke latar, jadi tidak ada garis tajam di belakang tokoh.
function pudarJauh(m, dari, ke) {
  const lama = m.onBeforeCompile; m.transparent = true;
  m.onBeforeCompile = (s, r) => { lama?.(s, r); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vJauh;").replace("#include <project_vertex>", "#include <project_vertex>\nvJauh = -(modelMatrix * vec4(transformed, 1.0)).z;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vJauh;").replace("#include <opaque_fragment>", `#include <opaque_fragment>\ngl_FragColor.a *= 1.0 - smoothstep(${dari.toFixed(2)}, ${ke.toFixed(2)}, vJauh);`); };
  const k = m.customProgramCacheKey?.() ?? ""; m.customProgramCacheKey = () => `${k}pudar${dari}-${ke}`; return m;
}
const langit = (warna) => kanvas(8, 512, (k, w, h) => { const g = k.createLinearGradient(0, 0, 0, h); warna.forEach((c, i) => g.addColorStop(i / (warna.length - 1), c)); k.fillStyle = g; k.fillRect(0, 0, w, h); });
function bokeh(g, n, warna, benih, z = -9) { for (let i = 0; i < n; i++) { const m = new T.Mesh(new T.CircleGeometry(0.25 + acak(i + benih) * 0.55, 32), new T.MeshBasicMaterial({ color: warna[i % warna.length], transparent: true, opacity: 0.16 + acak(i * 3 + benih) * 0.22, depthWrite: false })); m.position.set((acak(i * 7 + benih) - 0.5) * 10, acak(i * 5 + benih) * 9 - 0.5, z + acak(i) * 2); g.add(m); } }
const bintilKulit = (() => { let t; return () => (t ??= (() => { const x = kanvas(512, 512, (k) => { k.fillStyle = "#808080"; k.fillRect(0, 0, 512, 512); for (let i = 0; i < 2600; i++) { const a = acak(i) * 512, b = acak(i + 9000) * 512, r = 2 + acak(i + 500) * 7; k.fillStyle = `rgba(${acak(i + 77) > 0.45 ? "255,255,255" : "0,0,0"},0.09)`; for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { k.beginPath(); k.arc(a + dx, b + dy, r, 0, 7); k.fill(); } } }); x.wrapS = x.wrapT = T.RepeatWrapping; x.repeat.set(5, 5); x.colorSpace = T.NoColorSpace; return x; })()); })();

function lantaiKulit(g, warna, pori) {
  const geo = new T.PlaneGeometry(24, 24, 72, 72); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, 4.5); const p = geo.attributes.position;
  const tinggi = (x, z) => -0.028 * Math.min(9, x * x) - 0.02 * Math.min(0, z) ** 2 * 0.6 - 0.012 * Math.min(1.5, z) ** 2 + 0.05 * Math.sin(x * 1.7 + z * 0.9) * Math.cos(z * 1.3);
  for (let i = 0; i < p.count; i++) p.setY(i, tinggi(p.getX(i), p.getZ(i))); geo.computeVertexNormals();
  const l = jala(geo, pudarJauh(doff(warna, { roughness: 0.46, bumpMap: bintilKulit(), bumpScale: 1.6, tembus: 0.24 }), 2.2, 5.4), false); g.add(l);
  const n = 90, lubang = new T.InstancedMesh(new T.CircleGeometry(0.045, 10), pudarJauh(doff(pori, { roughness: 1 }), 1.5, 4), n), cincin = new T.InstancedMesh(new T.TorusGeometry(0.055, 0.016, 5, 14), pudarJauh(vinil(warna), 1.5, 4), n), m = new T.Matrix4(), q = new T.Quaternion();
  for (let i = 0; i < n; i++) { const a = i * 2.399 + 0.7, d = 0.5 + 0.52 * Math.sqrt(i), x = Math.cos(a) * d, z = Math.sin(a) * d * 0.85, s = 0.65 + acak(i) * 0.7; const N = new T.Vector3(tinggi(x - 0.05, z) - tinggi(x + 0.05, z), 0.1, tinggi(x, z - 0.05) - tinggi(x, z + 0.05)).normalize(); q.setFromUnitVectors(new T.Vector3(0, 0, 1), N); m.compose(new T.Vector3(x, tinggi(x, z) + 0.006, z), q, new T.Vector3(s, s, s)); lubang.setMatrixAt(i, m); cincin.setMatrixAt(i, m); }
  lubang.receiveShadow = cincin.receiveShadow = true; g.add(lubang, cincin);
  const rambut = new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(0, 0, 0), new T.Vector3(0.02, 0.4, 0), new T.Vector3(0.26, 0.72, 0)), 12, 0.012, 6), hitam = vinil("#5a3426"); // Rambut halus memberi skala: ini permukaan kulit, bukan lantai.
  for (const [x, z, s, r] of [[-2.3, -0.6, 1, 0.3], [2.35, -0.9, 0.9, 2.6], [-1.55, -2.1, 0.8, 0.1], [1.5, -2.3, 1.05, 2.9], [2.0, 1.2, 0.7, 2.2], [-2.0, 1.4, 0.75, 0.6]]) { const h = jala(rambut, hitam); h.position.set(x, tinggi(x, z), z); h.rotation.y = r; h.scale.setScalar(s); g.add(h); }
  return tinggi;
}
function kulit(warna = {}) {
  const g = new T.Group(), jauh = new T.Group(), w = { kulit: "#f5bd9d", pori: "#d9906f", langit: ["#ffb9b4", "#ffd3c4", "#ffe9d6"], bukit: "#f2ad8f", ...warna }, tinggi = lantaiKulit(g, w.kulit, w.pori);
  jauh.background = langit(w.langit); for (const [x, y, z, r] of [[-4.6, -3.2, -8, 4.1], [4.4, -3.9, -9, 4.7], [0.4, -5.4, -11, 6]]) { const b = new T.Mesh(new T.SphereGeometry(r, 40, 28), vinil(w.bukit)); b.position.set(x, y, z); jauh.add(b); } bokeh(jauh, 16, ["#ffffff", "#ffd9b8", "#ffc1c9"], 3);
  return { dekat: g, jauh, tinggi, tepi: "#ffeadd" };
}
const datar = () => 0;
function meja(warna) { const l = jala(new T.PlaneGeometry(40, 24), pudarJauh(doff(warna, { roughness: 0.3 }), 2.6, 3.4), false); l.rotation.x = -Math.PI / 2; l.position.z = 8.5; return l; }
const daun = (g, x, y, z, n, s = 1) => { const pot = jala(profil(lengkung([[0, 0], [0.42, 0.02], [0.55, 0.7], [0.5, 0.78], [0, 0.78]])), vinil("#ffffff")); pot.position.set(x, y, z); pot.scale.setScalar(s); g.add(pot); for (let i = 0; i < n; i++) { const d = jala(new T.SphereGeometry(0.5, 20, 12), vinil(i % 2 ? "#5fb07a" : "#7cc68d")), a = (i / n) * 6.28; d.scale.set(0.22 * s, 0.75 * s, 0.07 * s); d.position.set(x + Math.cos(a) * 0.34 * s, y + (1.15 + acak(i) * 0.3) * s, z + Math.sin(a) * 0.2 * s); d.rotation.set(Math.sin(a) * 0.4, a, -Math.cos(a) * 0.6); g.add(d); } };

const TEMPAT = {
  kulit: () => kulit(),
  kulit_terik: () => ({ ...kulit({ langit: ["#ff9d4f", "#ffc36b", "#ffe6a8"], bukit: "#f0a16f", kulit: "#f3b189" }), tepi: "#fff0c8", kunci: "#ffd9a0" }),
  kulit_malam: () => ({ ...kulit({ langit: ["#2c2a6b", "#5a4a9c", "#a983c4"], bukit: "#8a6bb0", kulit: "#d9a3a8", pori: "#a86f80" }), tepi: "#cfc4ff", kunci: "#cdd0ff", redup: 0.72, malam: true }),
  kulit_cerah: () => ({ ...kulit({ langit: ["#ffc4dc", "#ffe0ea", "#fff6ef"], bukit: "#ffc9b2", kulit: "#fbd0b4", pori: "#ecae92" }), tepi: "#ffffff", kilau: true }),
  wastafel() {
    const g = new T.Group(), jauh = new T.Group(); g.add(meja("#ffffff")); jauh.background = langit(["#a9dcd8", "#c8ebe6", "#dff5f0"]);
    const ubin = new T.InstancedMesh(kotak(1.3, 1.3, 0.2, 0.12), vinil("#c5e9e4", { roughness: 0.2 }), 110), m = new T.Matrix4(); for (let i = 0; i < 110; i++) ubin.setMatrixAt(i, m.makeTranslation(((i % 10) - 4.5) * 1.38, Math.floor(i / 10) * 1.38 - 2.4, -5)); jauh.add(ubin);
    const cermin = jala(new T.CylinderGeometry(1.75, 1.75, 0.12, 64), vinil("#eefaff", { roughness: 0.05 })), bingkai = jala(new T.TorusGeometry(1.78, 0.13, 16, 72), emas()); cermin.rotation.x = Math.PI / 2; cermin.position.set(-0.5, 4.1, -4.4); bingkai.position.copy(cermin.position); jauh.add(cermin, bingkai);
    const kran = jala(new T.TubeGeometry(new T.CatmullRomCurve3([[2.4, 0, -3.4], [2.4, 1.7, -3.4], [2.1, 2.25, -3.2], [1.5, 2.1, -3], [1.45, 1.75, -3]].map((v) => new T.Vector3(...v))), 40, 0.17, 16), emas()); jauh.add(kran); daun(jauh, -3, 0, -3.6, 9, 1.2);
    return { dekat: g, jauh, tinggi: datar, tepi: "#f2fffd", busa: true };
  },
  meja_rias() {
    const g = new T.Group(), jauh = new T.Group(); g.add(meja("#f6cdbb")); jauh.background = langit(["#ffd7dd", "#ffe5e0", "#fff0e6"]);
    const dinding = new T.Mesh(new T.PlaneGeometry(30, 20), doff("#fbd3d6")); dinding.position.set(0, 3, -6); jauh.add(dinding);
    const jendela = jala(kotak(3.2, 4.4, 0.2, 0.3), new T.MeshBasicMaterial({ color: "#fffbe8" })); jendela.position.set(-1.7, 4.2, -5.7); jauh.add(jendela); for (const [w, h, x, y] of [[0.14, 4.3, -1.7, 4.2], [3.1, 0.14, -1.7, 4.3]]) { const k = jala(kotak(w, h, 0.2, 0.05), vinil("#ffffff")); k.position.set(x, y, -5.55); jauh.add(k); }
    const lampu = jala(profil(lengkung([[0, 2.2], [0.85, 1.5], [0.8, 1.42], [0, 1.42]])), doff("#ffe9b8", { emissive: "#ffdf9a", emissiveIntensity: 0.6 })), tiang = jala(profil([[0, 0], [0.45, 0], [0.45, 0.1], [0.06, 0.16], [0.06, 1.5]]), emas()); lampu.position.set(2.9, 0.2, -4); tiang.position.set(2.9, 0, -4); jauh.add(lampu, tiang); daun(jauh, -3.3, 0, -3.8, 9, 1.1);
    [["#ef9fb3", 1.6], ["#ffffff", 1.45], ["#e7b14f", 1.3]].forEach(([w, l], i) => { const b = jala(kotak(l, 0.3, 1, 0.06), vinil(w)); b.position.set(1.2, 0.15 + i * 0.31, -4.2); b.rotation.y = i * 0.12; jauh.add(b); });
    return { dekat: g, jauh, tinggi: datar, tepi: "#fff3ec", kunci: "#fff0d8" };
  },
  luar() {
    const g = new T.Group(), jauh = new T.Group(); g.add(meja("#f3d9a8")); jauh.background = langit(["#4fb4f0", "#8fd3fa", "#d8f2ff"]);
    for (const [x, y, z, r, w] of [[-5, -4.2, -8, 5.2, "#8ccf6e"], [5, -4.8, -9, 5.8, "#79c25f"], [0, -7, -12, 8.4, "#a3dc84"]]) { const b = new T.Mesh(new T.SphereGeometry(r, 40, 28), doff(w)); b.position.set(x, y, z); jauh.add(b); }
    for (const [x, y, s] of [[-2.8, 6.4, 1], [2.9, 7.4, 0.8], [0.5, 8.6, 0.6]]) for (const [dx, dy, r] of [[0, 0, 0.8], [-0.8, -0.15, 0.55], [0.85, -0.12, 0.6], [0.3, 0.4, 0.55]]) { const a = new T.Mesh(new T.SphereGeometry(r * s, 24, 18), doff("#ffffff")); a.position.set(x + dx * s, y + dy * s, -9); jauh.add(a); }
    for (const [x, z, s] of [[-3.4, -5, 1], [3.6, -5.5, 1.2]]) { const b = jala(new T.CylinderGeometry(0.14 * s, 0.2 * s, 1.6 * s, 14), doff("#9a6a44")); b.position.set(x, 0.6, z); jauh.add(b); for (const [dx, dy, r] of [[0, 2.1, 0.9], [-0.55, 1.7, 0.65], [0.55, 1.75, 0.6]]) { const d = jala(new T.SphereGeometry(r * s, 24, 18), doff("#5fae55")); d.position.set(x + dx * s, dy * s, z); jauh.add(d); } }
    return { dekat: g, jauh, tinggi: datar, tepi: "#fffbe0", kunci: "#fff3cf" };
  },
  polos: () => { const g = new T.Group(), jauh = new T.Group(); g.add(meja("#ffc9d6")); jauh.background = langit(["#ff9fb8", "#ffc0cd", "#ffdbe0"]); bokeh(jauh, 18, ["#ffffff", "#ffe2a8"], 11); return { dekat: g, jauh, tinggi: datar, tepi: "#fff2f4" }; },
};
export const DAFTAR_TEMPAT = Object.keys(TEMPAT);
export const buatTempat = (n) => TEMPAT[n]();
