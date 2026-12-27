// Panggung edukasi kulit. Naskah dan lama suara menentukan panjang tiap adegan, jadi topik lain cukup mengganti naskahnya.
import * as T from "three";
import { RoomEnvironment } from "./three/RoomEnvironment.js";
import { buatTokoh, bahan, EMAS, tanpaMerek } from "./tokoh.js";

const W = 720, H = 1280, LW = 1080, LH = 1920;
const [data, kejadian] = await Promise.all(["../data.json", "kejadian.json"].map((u) => fetch(u).then((r) => r.json())));
await Promise.all([400, 600, 700].map((b) => document.fonts.load(`${b} 40px Outfit`)));
if (data.mode === "edukasi") tanpaMerek();
const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(W, H); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NeutralToneMapping;
const s = new T.Scene();
s.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.75;
const lampu = new T.DirectionalLight("#fff1e2", 2.4); lampu.position.set(-4, 9, 7); lampu.castShadow = true; lampu.shadow.mapSize.set(1024, 1024); lampu.shadow.normalBias = 0.04;
Object.assign(lampu.shadow.camera, { left: -4, right: 4, top: 6, bottom: -3 }); s.add(lampu);
const latar = document.createElement("canvas"); latar.width = 4; latar.height = 256;
const lk = latar.getContext("2d"), gr = lk.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#ffd9df"); gr.addColorStop(0.6, "#ffe9e0"); gr.addColorStop(1, "#ffe3d3"); lk.fillStyle = gr; lk.fillRect(0, 0, 4, 256);
s.background = new T.CanvasTexture(latar); s.background.colorSpace = T.SRGBColorSpace;

const taruh = (g, m, induk = s, bayang = true) => { const o = new T.Mesh(g, m); o.castShadow = bayang; o.receiveShadow = true; induk.add(o); return o; };
const WARNA_KULIT = new T.Color("#f3bf9e"), kulit = taruh(new T.SphereGeometry(16, 64, 28, 0, Math.PI * 2, 0, 0.6), bahan("#f3bf9e", { roughness: 0.62 }), s, false); kulit.position.y = -16;
// Pori kecil supaya permukaannya terbaca sebagai kulit, bukan lantai.
const pori = new T.InstancedMesh(new T.CircleGeometry(0.035, 12), new T.MeshStandardMaterial({ color: "#e0a280", roughness: 0.9 }), 170), m4 = new T.Matrix4(), q = new T.Quaternion();
for (let i = 0; i < 170; i++) { const a = i * 2.399, d = 0.33 * Math.sqrt(i), n = new T.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d); n.y = Math.sqrt(256 - d * d) - 16 + 0.004; q.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(n.x, n.y + 16, n.z).normalize()); m4.compose(n, q, new T.Vector3(1, 1, 1).multiplyScalar(0.6 + ((i * 7) % 5) / 6)); pori.setMatrixAt(i, m4); }
pori.receiveShadow = true; s.add(pori);
const tanah = (x, z = 0) => Math.sqrt(256 - x * x - z * z) - 16;

const flek = [0, 1, 2, 3, 4].map(() => buatTokoh({ badan: "flek", pipi: "#c9704a" }));
const surya = buatTokoh({ badan: "matahari", pipi: "#ff8a4c" }), toner = buatTokoh({ badan: "botol" }), wash = buatTokoh({ badan: "tube", pipi: "#e8705f" }), krim = buatTokoh({ badan: "krim", pipi: "#e8705f" });
const tabir = buatTokoh({ badan: "sunscreen" });
const semua = [...flek, surya, toner, wash, krim, tabir]; semua.forEach((x) => s.add(x.akar));

const cahaya = [-0.9, 0, 0.9].map((k) => { const c = new T.Mesh(new T.CylinderGeometry(0.16, 0.34, 1, 24, 1, true), new T.MeshBasicMaterial({ color: "#ffd75e", transparent: true, opacity: 0.4, side: T.DoubleSide, depthWrite: false })); c.userData.k = k; s.add(c); return c; });
function sorot(c, dari, ke, kuat) { const a = new T.Vector3(...dari), b = new T.Vector3(...ke); c.visible = kuat > 0.01; c.position.copy(a).lerp(b, 0.5); c.scale.set(1, a.distanceTo(b), 1); c.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), b.sub(a).normalize()); c.material.opacity = 0.42 * kuat; }
const payung = new T.Group(); s.add(payung);
for (let i = 0; i < 8; i++) { const p = taruh(new T.SphereGeometry(1.25, 10, 18, (i / 8) * Math.PI * 2, Math.PI / 4, 0, 1.15), bahan(i % 2 ? "#ffffff" : "#ee7fa2", { side: T.DoubleSide, roughness: 0.6 }), payung); p.scale.y = 0.75; p.position.y = 0.55; }
taruh(new T.CylinderGeometry(0.035, 0.035, 2.1, 14), bahan("#f0c56c", EMAS), payung).position.y = 0.4;
const jerawat = new T.Group(); s.add(jerawat);
const benjol = taruh(new T.SphereGeometry(0.62, 40, 28), bahan("#ee8d84", { roughness: 0.4 }), jerawat), pucuk = taruh(new T.SphereGeometry(0.2, 28, 20), bahan("#fff3d6", { roughness: 0.3 }), jerawat); benjol.scale.y = 0.75; pucuk.position.y = 0.43;
const jari = [-1, 1].map((k) => { const g = new T.Group(); s.add(g); taruh(new T.CapsuleGeometry(0.3, 1.9, 10, 28), bahan("#f7cdb2", { roughness: 0.6 }), g); const kuku = taruh(new T.SphereGeometry(0.2, 24, 18), bahan("#f7a3b4", { roughness: 0.2 }), g); kuku.scale.set(0.85, 1.25, 0.35); kuku.position.set(0, -0.98, 0.25); g.userData.k = k; return g; });
const silang = new T.Group(); s.add(silang); for (const k of [-1, 1]) taruh(new T.CapsuleGeometry(0.13, 2.1, 8, 20), bahan("#e5383b", { roughness: 0.35 }), silang, false).rotation.z = k * 0.78;
const kalender = new T.Group(); s.add(kalender);
taruh(new T.BoxGeometry(2, 1.9, 0.16), bahan("#ffffff", { roughness: 0.6 }), kalender); const pita = taruh(new T.BoxGeometry(2.02, 0.46, 0.2), bahan("#ee7fa2"), kalender); pita.position.y = 0.74;
for (const x of [-0.55, 0.55]) taruh(new T.TorusGeometry(0.11, 0.032, 12, 28), bahan("#f0c56c", EMAS), kalender).position.set(x, 0.98, 0.05);
const lembar = [1, 4, 8, 12].map((n) => { const c = document.createElement("canvas"); c.width = 512; c.height = 484; const k = c.getContext("2d"); k.textAlign = "center"; k.fillStyle = "#fff"; k.font = "600 62px Outfit"; k.fillText("MINGGU", 256, 82); k.fillStyle = "#2a1620"; k.font = "700 250px Outfit"; k.fillText(n, 256, 380); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; });
const muka = new T.Mesh(new T.PlaneGeometry(2, 1.9), new T.MeshBasicMaterial({ transparent: true, map: lembar[0] })); muka.position.z = 0.115; kalender.add(muka);
const percik = Array.from({ length: 14 }, (_, i) => taruh(new T.SphereGeometry(0.05 + (i % 3) * 0.02, 14, 10), bahan(["#ffd75e", "#ee7fa2", "#ffffff"][i % 3]), s, false));

const halus = (a, b, t) => T.MathUtils.smoothstep(t, a, b);
const lenting = (t, a, d = 0.55) => { const u = (t - a) / d; return u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2; };
const loncat = (t, a, d = 0.5, h = 0.35) => (t > a && t < a + d ? Math.sin(((t - a) / d) * Math.PI) * h : 0);
const getar = (t, a) => (t < a ? 0 : Math.exp(-(t - a) * 5) * Math.sin((t - a) * 17));
const kedip = (t, k = 0) => Math.max(0, 1 - Math.abs(((t + k) % 2.7) - 1.3) / 0.09);
const letup = (t, a, x, y, z = 0.6) => percik.forEach((p, i) => { const u = (t - a) / 0.7; if (u <= 0 || u >= 1) return; const g = (i / 14) * Math.PI * 2; p.visible = true; p.position.set(x + Math.cos(g) * u * 1.3, y + Math.sin(g) * u * 1.1 - u * u * 0.5, z); p.scale.setScalar(1 - u); });

// Sifat si Flek: nyengir jahil, atau panik saat mulai kalah. pudar 0 sampai 1 menyatu ke warna kulit.
const cokelat = new T.Color("#8f5636");
function pasangFlek(i, t, o) {
  const f = flek[i], { x, z = 0, muncul = 0, besar = 1, panik = 0, pudar = 0, ...lain } = o, m = lenting(t, muncul);
  f.akar.visible = m > 0.01; if (m <= 0.01) return;
  f.badan.bahan.color.copy(cokelat).lerp(WARNA_KULIT, pudar);
  f.pose({ x, z, y: tanah(x, z) - (1 - m) * 1.1 * besar, besar: besar * (0.6 + 0.4 * m), gepeng: getar(t, muncul + 0.3) * 0.7 + Math.sin(t * 6 + i) * 0.05, miring: Math.sin(t * 3 + i * 2) * 0.07 + (panik ? Math.sin(t * 38) * 0.03 : 0), marah: panik ? -0.6 : 0.85, alis: panik ? 1 : 0,
    lihat: [Math.sin(t * 1.7 + i) * 0.5, 0.1], kedip: kedip(t, i * 0.8), mulutBuka: panik ? 0.55 : 0, mulutLebar: panik ? 0.9 : 1.55, senyum: 1.15, kiri: panik ? [-0.2, 0.55, 0.2] : [-0.3, 0.12 + Math.sin(t * 7 + i) * 0.1, 0.25], kanan: panik ? [0.2, 0.55, 0.2] : [0.3, 0.12 + Math.cos(t * 7 + i) * 0.1, 0.25], ...lain });
}
function pasangSurya(t, x, y, o = {}) { surya.akar.visible = true; surya.badan.sinar.rotation.z = t * 0.5; surya.pose({ x, y: y + Math.sin(t * 2.2) * 0.06, z: -0.8, besar: 0.95, senyum: 1.1, mulutBuka: 0.55 + Math.sin(t * 9) * 0.15, mulutLebar: 1.4, lihat: [0.4, -0.7], kedip: kedip(t, 0.5), alis: 0.4, ...o }); }
const ceria = (t, k = 0) => ({ kedip: kedip(t, k), mulutBuka: 0.5 + Math.sin(t * 8 + k) * 0.2, mulutLebar: 1.2, alis: 0.5, gepeng: Math.sin(t * 6 + k) * 0.05 });
const lambai = (t, k = 0) => [0.42 + Math.sin(t * 9 + k) * 0.1, 0.55, 0.2];

const ADEGAN = {
  kaget(t, D) {
    const k = kejadian.kaget.map((x) => x[0] * D);
    pasangFlek(0, t, { x: 0, muncul: k[0], besar: 1.6 }); pasangFlek(1, t, { x: -1.0, z: 1.3, muncul: k[1], besar: 0.8 }); pasangFlek(2, t, { x: 1.0, z: 1.3, muncul: k[2], besar: 0.85 });
    return [0, 0.75, T.MathUtils.lerp(13.4, 12.2, halus(0, D, t))];
  },
  matahari(t, D) {
    const k = kejadian.matahari.map((x) => x[0] * D), masuk = lenting(t, 0, 0.8);
    pasangSurya(t, -0.7, 4.6 - masuk * 3);
    cahaya.forEach((c, i) => sorot(c, [-0.6 + i * 0.12, 1.7, -0.7], [-0.9 + i * 0.95, 0, 0.7], halus(0.5, 1.1, t) * (0.75 + Math.sin(t * 7 + i * 2) * 0.25)));
    pasangFlek(0, t, { x: -0.1, z: 0.7, muncul: -1, besar: 0.95 }); pasangFlek(1, t, { x: 1.15, z: 0.4, muncul: k[1], besar: 0.85 }); pasangFlek(2, t, { x: -1.2, z: 1, muncul: k[2], besar: 0.75 }); pasangFlek(3, t, { x: 0.75, z: 1.7, muncul: k[3], besar: 0.65 });
    return [0, 1.2, 13.6];
  },
  larangan(t, D) {
    const [pecah, jadi, x] = kejadian.larangan.map((v) => v[0] * D), tekan = halus(0.2, pecah, t), lepas = halus(pecah + 0.05, pecah + 0.5, t);
    jerawat.visible = t < jadi + 0.1; jerawat.position.set(0, tanah(0), 0); jerawat.scale.set(1.5 - tekan * 0.35, 1.5 + tekan * 0.4 - lepas * 1.6 > 0.05 ? 1.5 + tekan * 0.4 - lepas * 1.6 : 0.05, 1.5);
    jari.forEach((g) => { g.visible = true; const k = g.userData.k; g.position.set(k * (2.2 - tekan * 0.95 + lepas * 1.9), 1.75 + Math.sin(t * 12) * 0.03 * tekan, 0.25); g.rotation.z = k * -0.95; });
    letup(t, pecah, 0, 1.3); pasangFlek(0, t, { x: 0, muncul: jadi, besar: 1.7 });
    const m = lenting(t, x, 0.45); silang.visible = m > 0.01; silang.position.set(0, 1.45, 1.9); silang.scale.setScalar(Math.max(0.01, m * 1.05)); silang.rotation.z = getar(t, x + 0.3) * 0.2;
    return [0, 0.8, 12.6];
  },
  tabir(t, D) {
    const datang = halus(0, 0.32 * D, t), buka = lenting(t, kejadian.tabir[1][0] * D, 0.6), x = 3.2 - datang * 2.55;
    pasangSurya(t, -0.95, 1.95, buka > 0.5 ? { mulutBuka: 0.25, mulutLebar: 0.7, marah: 0.5 } : {});
    tabir.akar.visible = true; tabir.pose({ x, y: tanah(x), besar: 0.92, ...ceria(t), lompat: Math.abs(Math.sin(t * 9)) * 0.12 * (1 - datang), kiri: [-0.42, -0.1, 0.5], kanan: [0.35, -0.3, 0.2], lihat: [-0.6, 0.2], putar: -0.15 });
    payung.visible = true; payung.position.set(x - 1.12, 1.0, 0.55); payung.rotation.z = 0.3; payung.scale.set(0.12 + buka * 0.88, 1, 0.12 + buka * 0.88);
    cahaya.forEach((c, i) => { const ujung = [-1.35 + i * 0.95, 0, 0.7], tahan = [-1.05 + i * 0.4, 1.95 + (i === 1 ? 0.12 : 0), 0.3]; sorot(c, [-0.85 + i * 0.12, 2.3, -0.7], ujung.map((v, j) => v + (tahan[j] - v) * Math.min(1, buka)), 0.8); });
    pasangFlek(0, t, { x: -1.0, z: 1.4, muncul: -1, besar: 0.85, ...(buka > 0.5 ? { marah: 1, senyum: -1, mulutLebar: 1.1, lihat: [0.7, 0.6] } : {}) });
    return [0, 1.2, 13.6];
  },
  rutin(t, D) {
    const k = kejadian.rutin.map((v) => v[0] * D), kecil = halus(k[3], D, t);
    [[wash, -1.18, 0.78], [toner, 0, 0.8], [krim, 1.18, 0.95]].forEach(([a, x, b], i) => { const m = lenting(t, k[i], 0.5); a.akar.visible = m > 0.01; a.pose({ x, y: tanah(x, -0.5), z: -0.5, besar: b * Math.max(0.05, m), ...ceria(t, i), lompat: loncat(t, k[3] + i * 0.18), lihat: [-x * 0.4, -0.8], kiri: [-0.3, -0.2 + Math.sin(t * 6 + i) * 0.12, 0.35], kanan: [0.3, -0.2 - Math.sin(t * 6 + i) * 0.12, 0.35] }); });
    pasangFlek(0, t, { x: 0.05, z: 2.5, muncul: -1, besar: 0.78 - kecil * 0.28, panik: t > k[2] ? 1 : 0, pudar: kecil * 0.35, lihat: [Math.sin(t * 5) * 0.8, 0.7] });
    return [0, 0.9, 13.8];
  },
  sabar(t, D) {
    const k = kejadian.sabar.map((v) => v[0] * D), n = Math.max(0, k.filter((v) => t >= v).length - 1), u = halus(0.1 * D, 0.95 * D, t);
    kalender.visible = true; kalender.position.set(-0.42, 1.35, -0.5); kalender.rotation.set(0, 0.16, Math.sin(t * 2) * 0.02); const g = Math.min(...k.map((v) => (t >= v ? t - v : 9))); kalender.scale.setScalar(1.0 + 0.1 * Math.exp(-g * 8)); muka.material.map = lembar[n];
    pasangFlek(0, t, { x: 0.85, z: 1.3, muncul: -1, besar: 1.0 - u * 0.55, pudar: 0.3 + u * 0.55, panik: 1, mulutBuka: 0.2, lihat: [-0.9, 0.5] });
    return [0, 0.85, 12.6];
  },
  tutup(t, D) {
    const m = lenting(t, 0.02, 0.6);
    [[wash, -1.28, 0.7, -0.9], [tabir, -0.45, 0.72, -0.5], [toner, 0.42, 0.72, -0.5], [krim, 1.15, 0.72, 0.5]].forEach(([a, x, b, z], i) => { a.akar.visible = true; a.pose({ x, z, y: tanah(x, z), besar: b * Math.max(0.05, m), ...ceria(t, i), lompat: loncat((t + i * 0.12) % 1.3, 0.1, 0.45, 0.22), kanan: lambai(t, i), kiri: [-0.32, -0.3, 0.15] }); });
    letup(t, kejadian.tutup[1][0] * D, 0, 2.4, 1); pasangFlek(0, t, { x: 0.1, z: 2.3, muncul: -1, besar: 0.32, pudar: 0.72, panik: 1, mulutBuka: 0.15 });
    return [0, 0.95, 14.2];
  },
};

const kam = new T.PerspectiveCamera(27, W / H, 0.1, 80), keluar = document.createElement("canvas"); keluar.width = LW; keluar.height = LH; document.body.append(keluar);
const k2 = keluar.getContext("2d"); k2.imageSmoothingQuality = "high";
let mulai = 0; const urutan = data.adegan.map((a) => { const x = { ...a, mulai }; mulai += a.lama; return x; }); const DURASI = mulai;

function pecah(teks, maks) { const b = [""]; for (const w of teks.split(/\s+/)) { const c = `${b.at(-1)} ${w}`.trim(); if (k2.measureText(c).width > maks && b.at(-1)) b.push(w); else b[b.length - 1] = c; } return b; }
function kotakJudul(teks, t) {
  const m = lenting(t, 0.05, 0.4); if (m < 0.02) return;
  k2.save(); k2.font = "600 68px Outfit"; k2.textAlign = "center"; k2.textBaseline = "middle"; const b = pecah(teks, 760), w = Math.max(...b.map((x) => k2.measureText(x).width)) + 84, h = b.length * 84 + 44;
  k2.translate(LW / 2, 290); k2.scale(m, m); k2.fillStyle = "#fff"; k2.beginPath(); k2.roundRect(-w / 2, -h / 2, w, h, 26); k2.fill(); k2.fillStyle = "#181014"; b.forEach((x, i) => k2.fillText(x, 0, (i - (b.length - 1) / 2) * 84 + 3)); k2.restore();
}
// Teks ucapan muncul per potongan pendek. Kata yang sedang diucapkan diberi warna.
function ucapan(a, t) {
  const kel = []; for (const w of a.kata) { const g = kel.at(-1); if (g && g.length < 4 && g.map((x) => x[2]).join(" ").length + w[2].length < 21 && w[0] - g.at(-1)[1] < 0.35) g.push(w); else kel.push([w]); }
  const i = kel.findIndex((g, n) => t >= g[0][0] - 0.05 && t < (kel[n + 1]?.[0][0] ?? g.at(-1)[1] + 0.4) - 0.05); if (i < 0) return;
  k2.save(); k2.font = "700 76px Outfit"; k2.textBaseline = "middle"; k2.lineJoin = "round"; k2.lineWidth = 20; k2.strokeStyle = "#1d1015";
  const g = kel[i], sp = k2.measureText(" ").width, lebar = g.reduce((n, w) => n + k2.measureText(w[2]).width, sp * (g.length - 1)), u = Math.min(1, 880 / lebar); k2.translate(LW / 2, 1590); k2.scale(u, u); let x = -lebar / 2;
  for (const w of g) { k2.strokeText(w[2], x, 0); x += k2.measureText(w[2]).width + sp; } x = -lebar / 2;
  for (const w of g) { k2.fillStyle = t >= w[0] - 0.03 && t < w[1] + 0.06 ? "#ffd75e" : "#fff"; k2.fillText(w[2], x, 0); x += k2.measureText(w[2]).width + sp; }
  k2.restore();
}
function gambar(t) {
  const a = urutan.findLast((x) => t >= x.mulai) ?? urutan[0], u = t - a.mulai;
  semua.forEach((x) => { x.akar.visible = false; }); [...cahaya, ...jari, ...percik, payung, jerawat, silang, kalender].forEach((x) => { x.visible = false; });
  const [x, y, z] = ADEGAN[a.id](u, a.lama), masuk = Math.exp(-u * 9) * 0.5; kam.position.set(x, y + 1.0, z + masuk); kam.lookAt(x, y + 0.12, 0); r.render(s, kam);
  k2.drawImage(r.domElement, 0, 0, LW, LH); kotakJudul(a.teks, u); ucapan(a, u - data.jeda);
}
window.DURASI = DURASI; window.bingkai = (t) => { gambar(t); return keluar.toDataURL("image/jpeg", 0.93); }; window.siap = true;
