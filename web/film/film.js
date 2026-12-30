// Memutar satu film dari data.json: adegan, ucapan, gerak, kamera, dan teks. Waktu semuanya sudah dihitung di Python.
import * as T from "three";
import { lingkungan, seragam, halus, pegas, jepit, campur, acak, kanvas } from "./bahan.js";
import { buatTokoh, pakaiProduk, tanpaMerek } from "./tokoh.js";
import { buatTempat } from "./tempat.js";
import { EMOSI, GERAK, mulutPada } from "./gerak.js";
import { BENDA, DIPEGANG } from "./benda.js";

const LW = 1080, LH = 1920, RP = 0.75, // Tokoh dirender 810x1440 lalu diperbesar. Teks tetap digambar penuh, jadi tetap tajam.
   data = await fetch("../../data.json").then((r) => r.json());
await Promise.all([600, 700, 800].map((b) => document.fonts.load(`${b} 40px Outfit`)));
// Hanya tokoh "produk" yang bermerek. Sabun, toner, krim, dan sunscreen lain tampil polos supaya tidak dikira produknya.
if (data.produk) await pakaiProduk(data.produk);
if (data.produk || data.mode === "edukasi") tanpaMerek();
const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(RP); r.setSize(LW, LH); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.04;
const kanvasBaru = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
const [keluar, k2] = kanvasBaru(LW, LH), [kabur, kk] = kanvasBaru(270, 480), [pijar, kp] = kanvasBaru(270, 480); document.body.append(keluar); k2.imageSmoothingQuality = "high";
const ENV = lingkungan(r), bayang = kanvas(128, 128, (k) => { const g = k.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, "rgba(90,30,20,.62)"); g.addColorStop(0.55, "rgba(90,30,20,.26)"); g.addColorStop(1, "rgba(90,30,20,0)"); k.fillStyle = g; k.fillRect(0, 0, 128, 128); });
const X = { kiri: -1.05, tengah: 0, kanan: 1.05 };

// Panggung dibuat sekali per adegan, tepat sebelum dipakai.
const siapkan = (a) => {
  const depan = new T.Scene(), jauh = new T.Scene(), tp = buatTempat(a.tempat); depan.add(tp.dekat); jauh.add(tp.jauh); jauh.background = tp.jauh.background;
  for (const s of [depan, jauh]) { s.environment = ENV; s.environmentIntensity = tp.malam ? 0.42 : 0.62; }
  const l = new T.DirectionalLight(tp.kunci ?? "#fff1e2", 2.15 * (tp.redup ?? 1)); l.position.set(-4.5, 9, 6.5); l.castShadow = true; l.shadow.mapSize.set(1536, 1536); l.shadow.radius = 6; l.shadow.normalBias = 0.03; Object.assign(l.shadow.camera, { left: -5, right: 5, top: 6, bottom: -4, near: 1, far: 26 }); depan.add(l);
  const l2 = new T.DirectionalLight(l.color, l.intensity); l2.position.copy(l.position); jauh.add(l2); const belakang = new T.DirectionalLight(tp.tepi, tp.malam ? 1.5 : 0.9); belakang.position.set(5, 5, -7); depan.add(belakang);
  const n = a.tokoh.length, tokoh = {};
  a.tokoh.forEach((d, i) => {
    const k = buatTokoh(d.nama), minggir = k.melayang && (a.aksi ?? []).some((e) => e.benda === "papan"), skala = (d.besar ?? 1) * (k.tinggi > 2.6 && d.nama !== "produk" ? 0.78 : 1) * (minggir ? 0.72 : 1), x = minggir ? (d.posisi >= 0 ? 1.3 : -1.3) : d.posisi === undefined ? [0, -0.75, -1.15][Math.min(n, 3) - 1] + i * [0, 1.5, 1.15][Math.min(n, 3) - 1] : (X[d.posisi] ?? d.posisi), darat = a.tokoh.filter((q) => !["matahari", "awan"].includes(q.nama)).length, z = k.melayang ? -0.9 : (d.depan ?? (darat > 2 && Math.abs(x) < 0.4 ? 0.75 : 0));
    const b = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: bayang, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -400 })); b.rotation.x = -Math.PI / 2; b.renderOrder = 1; depan.add(k.akar, b);
    const gerak = (a.aksi ?? []).filter((e) => e.tokoh === d.nama).sort((p, q) => p.t - q.t); tokoh[d.nama] = { ...d, k, x, z, skala, b, gerak, i, dasar: k.melayang ? 2.15 : null, posisiKini: { x, y: 0, z, besar: skala, tinggi: k.tinggi } };
  });
  // Tokoh di lantai yang terlalu rapat digeser menjauh sama rata, supaya muka dan badannya tidak saling menutupi.
  const lantai = Object.values(tokoh).filter((d) => !d.k.melayang).sort((p, q) => p.x - q.x);
  for (let putaran = 0; putaran < 6; putaran++) for (let i = 1; i < lantai.length; i++) { const p = lantai[i - 1], q = lantai[i], perlu = (p.k.setengah * p.skala + q.k.setengah * q.skala) * (Math.abs(p.z - q.z) > 0.5 ? 0.62 : 1) + 0.1, kurang = perlu - (q.x - p.x); if (kurang > 0.01) { p.x -= kurang / 2; q.x += kurang / 2; } }
  for (const d of lantai) d.posisiKini.x = d.x;
  const benda = (a.aksi ?? []).filter((e) => e.benda).map((e) => { const g = new T.Group(); depan.add(g); return { ...e, g, jalan: BENDA[e.benda](g, e.teks) }; });
  return { a, depan, jauh, tp, tokoh, benda };
};
let kini = null; const panggung = (a) => { if (kini?.a !== a) kini = siapkan(a); return kini; };

const ANGKA = ["tutup", "tutupMiring", "tutupBawah", "alis", "alisMiring", "senyum", "lebar", "buka", "bulat", "mataBesar", "gepeng", "lentur", "miring"], ASAL = { tutup: 0.12, senyum: 0.8, lebar: 1, mataBesar: 1 };
function dasar(d, t) {
  const o = { x: d.x, z: d.z, y: 0, lompat: 0, gepeng: 0, miring: 0, putar: 0, lentur: 0, langkah: 0, kali: 1, pucat: 0, lihatX: 0, lihatY: 0 };
  const e = d.gerak.filter((g) => g.gerak && t >= g.t), awal = d.gerak.find((g) => ["muncul", "jatuh", "masuk_kiri", "masuk_kanan"].includes(g.gerak)); if (awal && t < awal.t) return null;
  let tangan = null, tunjuk = 0, bukaTangan = 0;
  for (const g of e) for (const [k, n] of Object.entries(GERAK[g.gerak](t - g.t))) { if (k === "kali") o.kali *= n; else if (k === "arah") { if (n[2] > 0.01) tangan = n; } else if (k === "tunjuk") tunjuk = n || tunjuk; else if (k === "buka_tangan") bukaTangan = Math.max(bukaTangan, n); else o[k] += n; }
  return { ...o, tangan, tunjuk, bukaTangan };
}
function perasaan(d, t) {
  const s = [{ t: -9, emosi: d.emosi ?? "netral" }, ...d.gerak.filter((g) => g.emosi && t >= g.t)], b = EMOSI[s.at(-1).emosi], a = EMOSI[s.at(-2)?.emosi ?? s.at(-1).emosi], u = halus(0, 0.16, t - s.at(-1).t), o = {};
  for (const k of ANGKA) o[k] = campur(a[k] ?? ASAL[k] ?? 0, b[k] ?? ASAL[k] ?? 0, u);
  o.kiri = a.kiri.map((v, i) => campur(v, b.kiri[i], u)); o.kanan = a.kanan.map((v, i) => campur(v, b.kanan[i], u)); o.tangan = b.tangan ?? 0.25; o.gemetar = (b.gemetar ?? 0) * u; o.ganti = t - s.at(-1).t; return o;
}
const kedip = (t, n) => { const p = 2.1 + acak(n) * 1.3, u = (t + acak(n + 3) * p) % p; return Math.max(0, 1 - Math.abs(u - 0.09) / 0.085); };

function mainkan(p, t, ucapan, tAdegan) {
  for (const d of Object.values(p.tokoh)) {
    const o = dasar(d, t); d.k.akar.visible = d.b.visible = !!o; if (!o) continue;
    const e = perasaan(d, t), bicara = ucapan && ucapan.siapa === d.nama, s = tAdegan + d.i * 1.7, lalu = dasar(d, t - 0.05) ?? o, vx = (o.x - lalu.x) / 0.05, vy = (o.y + o.lompat - lalu.y - lalu.lompat) / 0.05;
    let { buka, lebar, bulat } = e; const lagi = bicara && t < ucapan.akhir + 0.1; if (lagi) { const m = mulutPada(ucapan.kata, t); buka = m[0]; lebar = campur(1, e.lebar, 0.45) * m[1]; bulat = m[2]; }
    const tekan = lagi ? buka : 0, napas = Math.sin(s * 2.6) * 0.022, goyang = Math.sin(s * 1.9) * 0.022;
    const lawan = ucapan && ucapan.siapa !== "narator" && !bicara ? p.tokoh[ucapan.siapa] : null, lihatDasar = lawan ? [jepit((lawan.posisiKini.x - o.x) * 0.55, -0.9, 0.9), 0.05] : [Math.sin(Math.floor(s * 0.7) * 2.3) * 0.16, Math.sin(Math.floor(s * 0.55) * 1.7) * 0.1];
    const besar = d.skala * o.kali, y = (d.dasar ?? p.tp.tinggi(o.x, o.z)) + o.y + (d.dasar ? Math.sin(s * 1.8) * 0.08 : 0);
    // Tangan sedikit tertinggal dari badan, dan ikut berayun saat tokohnya bicara.
    const pegang = p.benda.find((b) => b.tokoh === d.nama && DIPEGANG[b.benda] && t >= b.t), lengan = (sisi, awalan) => { const asal = sisi && pegang ? awalan.map((v, i) => campur(v, DIPEGANG[pegang.benda][i], halus(0, 0.2, t - pegang.t))) : awalan; const tuj = sisi && pegang ? null : o.tangan?.[sisi], f = tuj ? o.tangan[2] : 0, g = sisi ? 1 : -1, ayun = lagi && !tuj ? Math.sin(s * 7 + sisi * 2) * 0.09 : 0, ikut = [-vx * 0.022 + g * napas * 0.8, -vy * 0.035 + ayun + napas, ayun * 0.6]; return asal.map((v, i) => campur(v, tuj?.[i] ?? v, f) + jepit(ikut[i], -0.25, 0.25)); };
    const kd = Math.max(kedip(s, d.i), e.ganti > 0 && e.ganti < 0.16 && t > 0.3 ? 1 - Math.abs(e.ganti - 0.08) / 0.08 : 0);
    d.k.pose({ x: o.x + (e.gemetar ? Math.sin(s * 58) * 0.012 : 0), y, z: o.z, besar, putar: o.putar + (lawan ? jepit((lawan.posisiKini.x - o.x) * 0.16, -0.3, 0.3) : 0), miring: o.miring + e.miring + goyang, lompat: Math.max(0, o.lompat) + tekan * 0.035, gepeng: jepit(o.gepeng + e.gepeng + napas - tekan * 0.075 - jepit(vy * 0.02, -0.12, 0.12), -0.5, 0.75), lentur: jepit((o.lentur + e.lentur + goyang * 0.5 - vx * 0.012) * (d.k.tinggi > 2.6 ? 0.45 : 1), -0.13, 0.13),
      lihat: [lihatDasar[0] + o.lihatX, lihatDasar[1] + o.lihatY], tutup: Math.max(e.tutup, kd), tutupMiring: e.tutupMiring * (1 - kd), tutupBawah: e.tutupBawah, alis: e.alis + tekan * 0.25, alisMiring: e.alisMiring, senyum: e.senyum, buka, lebar, bulat, mataBesar: e.mataBesar, kiri: lengan(0, e.kiri), kanan: lengan(1, e.kanan), tangan: o.tunjuk ? "tunjuk" : campur(e.tangan, 0, o.bukaTangan), langkah: o.langkah, pucat: o.pucat, sinar: s * 0.45 });
    const tanah = p.tp.tinggi(o.x, o.z), naik = Math.max(0, o.lompat + o.y); d.b.position.set(o.x, tanah + 0.03, o.z + 0.05); d.b.scale.setScalar(Math.max(0.001, d.k.setengah * 2.7 * besar * (1 + naik * 0.25))); d.b.material.opacity = d.dasar ? 0 : 0.85 / (1 + naik * 2.2);
    d.posisiKini = { x: o.x, y, z: o.z, besar, tinggi: d.k.tinggi };
  }
}

const kam = new T.PerspectiveCamera(27, LW / LH, 0.1, 80), TANG = Math.tan((27 / 2) * Math.PI / 180);
// Jarak kamera dihitung dari lebar dan tinggi tokoh yang harus terlihat, bukan dikira-kira.
function bingkaiUntuk(p, b, n) {
  const semua = Object.values(p.tokoh), [jenis, nama] = (b ?? "semua").split(":"), fokus = jenis !== "semua" && p.tokoh[nama] ? [p.tokoh[nama]] : semua, dekat = jenis === "dekat" && fokus.length === 1 && nama !== "produk";
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  for (const d of fokus) { const s = d.skala * (d.gerak.some((g) => g.gerak === "membesar") ? 1.3 : 1), h = d.k.setengah * s + (dekat ? 0.12 : 0.42), y = d.dasar ?? 0; if (d.k.melayang && fokus.length > 1) { y1 = Math.max(y1, y + d.k.tinggi * s * 0.92); continue; } x0 = Math.min(x0, d.x - h); x1 = Math.max(x1, d.x + h); y0 = Math.min(y0, dekat ? y + d.k.wajahY * s - 0.62 * s : y); y1 = Math.max(y1, dekat ? y + d.k.wajahY * s + 0.72 * s : y + d.k.tinggi * s); }
  if (jenis === "semua" && p.benda.some((e) => e.benda === "papan")) y1 = Math.max(y1, 3.5);
  const lebar = (x1 - x0) / 2, tinggi = (y1 - y0) / 2, jarak = Math.max(lebar / (TANG * 0.5625 * 0.97), (dekat ? tinggi / 0.52 : (y1 - y0) / 0.9) / TANG, dekat ? 4.4 : 6.6), z = fokus.reduce((a, d) => a + d.z, 0) / fokus.length;
  const sudut = [[0, 0.1], [-0.16, 0.05], [0.15, 0.16], [0.06, -0.01], [-0.08, 0.2]][n % 5]; return { x: (x0 + x1) / 2, y: dekat ? y1 - TANG * jarak * 0.56 : y0 + TANG * jarak * 0.31, z, jarak, sasaran: b ?? "semua", putar: sudut[0], naik: sudut[1] + 0.03 };
}
const bidikanKe = (a, t) => Math.max(0, a.ucapan.findLastIndex((x) => t >= x.mulai - 0.12));
function arahkan(p, a, t) {
  const u = a.ucapan, i = bidikanKe(a, t), kiniB = bingkaiUntuk(p, u[i].bidikan, a.no + i), sejak = t - (i ? u[i].mulai - 0.12 : 0); let c = kiniB;
  // Perpindahan kecil digeser halus, perpindahan besar langsung dipotong.
  if (i && sejak < 0.6) { const l = bingkaiUntuk(p, u[i - 1].bidikan, a.no + i - 1), beda = Math.abs(Math.log(l.jarak / c.jarak)) + Math.abs(l.x - c.x) * 0.3; if (beda < 0.32 && (l.sasaran === c.sasaran || c.sasaran === "semua" || l.sasaran === "semua")) { const f = halus(0, 0.6, sejak); c = Object.fromEntries(["x", "y", "z", "jarak", "putar", "naik"].map((k) => [k, campur(l[k], kiniB[k], f)])); } }
  const tekan = (a.aksi ?? []).filter((e) => ["jatuh", "serang", "silang", "kaget"].includes(e.gerak ?? e.benda)).reduce((s, e) => { const w = t - e.t - (e.gerak === "jatuh" ? 0.38 : e.gerak === "serang" ? 0.3 : 0.05); return s + (w > 0 && w < 0.35 ? Math.exp(-w * 11) * Math.cos(w * 95) : 0); }, 0);
  const j = c.jarak * (1 - Math.min(0.085, sejak * 0.022)) * (1 - 0.1 * Math.exp(-t * 9)); kam.position.set(c.x + Math.sin(c.putar) * j, c.y + Math.sin(c.naik) * j + tekan * 0.05, c.z + Math.cos(c.putar) * Math.cos(c.naik) * j); kam.lookAt(c.x, c.y + tekan * 0.03, c.z); kam.rotateZ(tekan * 0.006);
}

let mulai = 0; const urutan = data.adegan.map((a, no) => { const x = { ...a, no, mulai }; mulai += a.lama; return x; }); const DURASI = mulai;
function pecah(teks, maks) { const b = [""]; for (const w of teks.split(/\s+/)) { const c = `${b.at(-1)} ${w}`.trim(); if (k2.measureText(c).width > maks && b.at(-1)) b.push(w); else b[b.length - 1] = c; } return b; }
function kotakTeks(teks, t, lama) {
  const m = pegas(t - 0.05, 9, 15) * (1 - halus(lama - 0.12, lama, t)); if (m < 0.02) return;
  k2.save(); k2.font = "700 70px Outfit"; k2.textAlign = "center"; k2.textBaseline = "middle"; const b = pecah(teks, 740), w = Math.max(...b.map((x) => k2.measureText(x).width)) + 88, h = b.length * 86 + 46;
  k2.translate(LW / 2, 300); k2.scale(m, m); k2.shadowColor = "rgba(70,20,20,.22)"; k2.shadowBlur = 34; k2.shadowOffsetY = 12; k2.fillStyle = "#fff"; k2.beginPath(); k2.roundRect(-w / 2, -h / 2, w, h, 28); k2.fill(); k2.shadowColor = "transparent"; k2.fillStyle = "#1b1014"; b.forEach((x, i) => k2.fillText(x, 0, (i - (b.length - 1) / 2) * 86 + 4)); k2.restore();
}
const WARNA = { narator: "#ffd84f", produk: "#ffd9e6", flek: "#ffb27a", jerawat: "#ff9c97", minyak: "#ffe066", kuman: "#b9f08a", debu: "#e6d9d2", air: "#9adcff", kulit: "#ffcdb0", vitaminc: "#ffb562", niacinamide: "#c3caff", matahari: "#ffe066" };
function takarir(u, t) {
  const kel = (u.kelompok ??= (() => { const o = []; for (const w of u.kata) { const g = o.at(-1); if (g && g.at(-1)[2] === "B") g.push(w); else if (g && g.length < 4 && g.map((x) => x[2]).join(" ").length + w[2].length < 20 && w[0] - g.at(-1)[1] < 0.3 && !/[.!?]$/.test(g.at(-1)[2])) g.push(w); else o.push([w]); } return o; })());
  const i = kel.findIndex((g, n) => t >= g[0][0] - 0.05 && t < Math.min((kel[n + 1]?.[0][0] ?? 1e9) - 0.05, g.at(-1)[1] + 0.35)); if (i < 0) return;
  k2.save(); k2.font = "800 84px Outfit"; k2.textBaseline = "middle"; k2.lineJoin = "round"; k2.strokeStyle = "#1d1015"; const g = kel[i], sp = k2.measureText(" ").width * 1.3, lebar = g.reduce((n, w) => n + k2.measureText(w[2]).width, sp * (g.length - 1)), s = Math.min(1, 850 / lebar) * (0.9 + 0.1 * pegas(t - g[0][0] + 0.05, 14, 16)); k2.translate(LW / 2 - 20, 1400); k2.scale(s, s);
  for (const lapis of [0, 1]) { let x = -lebar / 2; for (const w of g) { const l = k2.measureText(w[2]).width, aktif = t >= w[0] - 0.03 && t < w[1] + 0.05; k2.save(); k2.translate(x + l / 2, 0); if (aktif) k2.scale(1.07, 1.07); if (lapis) { k2.fillStyle = aktif ? WARNA[u.siapa] ?? "#ffd84f" : "#fff"; k2.fillText(w[2], -l / 2, 0); } else { k2.lineWidth = 24; k2.strokeText(w[2], -l / 2, 0); } k2.restore(); x += l + sp; } }
  k2.restore();
}
const vin = k2.createRadialGradient(LW / 2, LH * 0.46, LH * 0.3, LW / 2, LH * 0.46, LH * 0.68); vin.addColorStop(0, "rgba(80,20,20,0)"); vin.addColorStop(1, "rgba(70,15,25,.2)");

let latarKini = "";
function gambar(tt) {
  const a = urutan.findLast((x) => tt >= x.mulai) ?? urutan[0], t = tt - a.mulai, p = panggung(a), ucapan = a.ucapan.findLast((u) => t >= u.mulai - 0.05); seragam.uTepi.value.set(p.tp.tepi);
  mainkan(p, t, ucapan, t + a.no * 3); arahkan(p, a, t);
  // Saat kamera ke satu tokoh, yang lain disembunyikan supaya tidak ada badan yang terpotong di pinggir layar.
  const [jenis, sasaran] = (a.ucapan[bidikanKe(a, t)].bidikan ?? "semua").split(":"), sendiri = jenis !== "semua" && p.tokoh[sasaran]; if (sendiri) for (const d of Object.values(p.tokoh)) if (d.nama !== sasaran) d.k.akar.visible = d.b.visible = false;
  const tahan = p.benda.find((b) => b.benda === "perisai" && t > b.t + 0.15), pg = { pada: (n) => p.tokoh[n]?.posisiKini ?? { x: 0, y: 0, z: 0, besar: 1, tinggi: 1.6 }, pusat: 1.0, tahan: () => (tahan ? pg.pada(tahan.tokoh) : null) };
  // Papan bergeser ke sisi yang tidak ditempati matahari atau awan.
  const diLangit = Object.values(p.tokoh).find((d) => d.k.melayang), langitX = diLangit ? (diLangit.x >= 0 ? -0.62 : 0.62) : 0;
  for (const b of p.benda) { const u = t - b.t; b.g.visible = u >= 0 && u < (b.lama ?? 99) && !(b.benda === "silang" && p.benda.some((q) => q.benda === "centang" && q.t > b.t && t >= q.t)) && !(sendiri && (b.benda === "papan" || (b.benda === "sinar" ? sasaran !== "matahari" : b.tokoh && b.tokoh !== sasaran))); if (b.g.visible) b.jalan(u, Object.assign(pg, { tokoh: b.tokoh, badan: p.tokoh[b.tokoh]?.k, papan: p.benda.some((q) => q.benda === "papan" && t >= q.t), lama: b.lama ?? a.lama - b.t, x: langitX })); }
  // Latar digambar kecil lalu diburamkan. Jauh lebih murah daripada lensa sungguhan.
  // Kamera hanya merayap, jadi latar yang buram cukup diperbarui enam kali per detik atau saat bidikan berganti.
  const kunci = `${a.no}-${bidikanKe(a, t)}-${Math.floor(tt * 6 + 1e-6)}`;
  if (kunci !== latarKini) { latarKini = kunci; r.setViewport(0, 0, 270, 480); r.setScissor(0, 0, 270, 480); r.setScissorTest(true); r.render(p.jauh, kam); kk.filter = "blur(3.2px)"; kk.drawImage(r.domElement, 0, (LH - 480) * RP, 270 * RP, 480 * RP, 0, 0, 270, 480); kk.filter = "none"; }
  r.setScissorTest(false); r.setViewport(0, 0, LW, LH); r.setClearColor(0, 0); r.clear(); r.render(p.depan, kam);
  k2.globalCompositeOperation = "source-over"; k2.drawImage(kabur, -8, -14, LW + 16, LH + 28); k2.drawImage(r.domElement, 0, 0, LW, LH);
  kp.filter = "brightness(.72) contrast(2.6) blur(6px)"; kp.drawImage(keluar, 0, 0, 270, 480); kp.filter = "none"; k2.globalCompositeOperation = "screen"; k2.globalAlpha = p.tp.kilau ? 0.24 : 0.16; k2.drawImage(pijar, 0, 0, LW, LH); k2.globalAlpha = 1; k2.globalCompositeOperation = "source-over"; k2.fillStyle = vin; k2.fillRect(0, 0, LW, LH);
  if (a.kotak && !(p.benda.some((b) => b.benda === "papan" && b.g.visible))) kotakTeks(a.kotak, t, a.lama); if (ucapan) takarir(ucapan, t);
}
window.DURASI = DURASI; window.bingkai = (t) => { gambar(t); return keluar.toDataURL("image/jpeg", 0.94); }; window.siap = true;
window.alat = { r, get kini() { return kini; }, kam, semua: (f) => { for (const s of [kini.depan, kini.jauh]) s.traverse((o) => { if (o.material) f(o.material, o); }); } }; // Untuk uji/ukur.py
