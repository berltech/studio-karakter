// Perasaan dan gerakan berupa angka terhadap waktu. Tokoh mana pun bisa memakainya.
import { pegas, getar, halus, jepit, campur } from "./bahan.js";

export const EMOSI = {
  netral: { tutup: 0.05, senyum: 0.5, alis: 0, alisMiring: 0, kiri: [-0.3, -0.36, 0.12], kanan: [0.3, -0.36, 0.12] },
  senang: { tutup: 0.02, tutupBawah: 0.32, senyum: 1.05, lebar: 1.2, alis: 0.55, kiri: [-0.38, -0.12, 0.25], kanan: [0.38, -0.12, 0.25] },
  licik: { tutup: 0.36, tutupMiring: 0.7, senyum: 1, lebar: 1.4, alis: 0.1, alisMiring: 0.75, kiri: [0.12, -0.02, 0.55], kanan: [-0.12, 0.04, 0.55], tangan: 0.6 },
  marah: { tutup: 0.3, tutupMiring: 0.95, senyum: -0.9, lebar: 1.05, alis: -0.3, alisMiring: 1, kiri: [-0.36, -0.2, 0.2], kanan: [0.36, -0.2, 0.2], tangan: 1 },
  takut: { tutup: 0, tutupMiring: -0.6, senyum: -0.8, lebar: 0.9, alis: 0.7, alisMiring: -0.8, mataBesar: 1.13, kiri: [0.04, 0.12, 0.5], kanan: [-0.04, 0.12, 0.5], tangan: 0.5, gemetar: 1 },
  sedih: { tutup: 0.3, tutupMiring: -0.85, senyum: -0.9, lebar: 0.85, alis: 0.2, alisMiring: -0.9, kiri: [-0.2, -0.42, 0.12], kanan: [0.2, -0.42, 0.12], lentur: 0.02, gepeng: 0.1 },
  kaget: { tutup: 0, senyum: 0, buka: 0.75, bulat: 0.9, alis: 1.1, alisMiring: -0.15, mataBesar: 1.2, kiri: [-0.42, 0.25, 0.2], kanan: [0.42, 0.25, 0.2], tangan: 0 },
  bangga: { tutup: 0.3, senyum: 1, lebar: 1.1, alis: 0.35, alisMiring: 0.2, kiri: [-0.2, -0.24, 0.26], kanan: [0.2, -0.24, 0.26], tangan: 1, gepeng: -0.06 },
  bingung: { tutup: 0.12, senyum: -0.35, lebar: 0.75, alis: 0.45, alisMiring: -0.35, kiri: [-0.26, -0.36, 0.15], kanan: [0.04, 0.2, 0.5], tangan: 0.6, miring: 0.09 },
  lelah: { tutup: 0.44, tutupMiring: -0.35, senyum: -0.45, lebar: 0.8, alis: 0, alisMiring: -0.4, kiri: [-0.14, -0.48, 0.1], kanan: [0.14, -0.48, 0.1], gepeng: 0.14 },
};
const loncat = (u, tinggi, lama = 0.42) => { const p = u - 0.12; const naik = p > 0 && p < lama ? Math.sin((p / lama) * Math.PI) * tinggi : 0; const gep = u < 0.12 ? (u / 0.12) * 0.42 : p < lama ? campur(0.42, -0.24, halus(0, 0.08, p)) * (1 - halus(lama * 0.4, lama, p)) : getar(p - lama, 7, 20) * 0.5; return { lompat: naik, gepeng: gep }; };
const redam = (u, masuk, tahan, keluar) => halus(0, masuk, u) * (1 - halus(tahan, tahan + keluar, u));

// Tiap gerakan menerima detik sejak dimulai. "tangan2" berisi [kiri, kanan, seberapa kuat].
export const GERAK = {
  muncul: (u) => ({ kali: Math.max(0.001, pegas(u, 7.5, 13)), y: -0.7 * Math.exp(-u * 10), gepeng: getar(u - 0.1, 6, 18) * 0.35 }),
  jatuh: (u) => { const p = jepit(u / 0.38, 0, 1); return { y: 6 * (1 - p * p), gepeng: p < 1 ? -0.3 : getar(u - 0.38, 6, 18) * 0.75, arah: [[-0.4, 0.5, 0.1], [0.4, 0.5, 0.1], p < 1 ? 1 : 1 - halus(0.38, 0.8, u)] }; },
  masuk_kiri: (u) => { const p = halus(0, 0.85, u); return { x: -4.2 * (1 - p), langkah: p < 0.99 ? u * 17 : 0, putar: 0.75 * (1 - halus(0.6, 0.95, u)), lompat: p < 0.99 ? Math.abs(Math.sin(u * 17)) * 0.07 : 0 }; },
  masuk_kanan: (u) => { const k = GERAK.masuk_kiri(u); return { ...k, x: -k.x, putar: -k.putar }; },
  kabur_kiri: (u) => { const p = Math.max(0, u - 0.28) / 0.6; return { x: (u < 0.28 ? 0.18 * halus(0, 0.28, u) : 0.18 - 5 * p * p), langkah: u * 26, putar: -1.05 * halus(0.1, 0.3, u), lentur: u < 0.28 ? 0.05 : 0, lompat: Math.abs(Math.sin(u * 26)) * 0.09, arah: [[-0.35, 0.45, 0.2], [0.35, 0.45, 0.2], halus(0, 0.2, u)] }; },
  kabur_kanan: (u) => { const k = GERAK.kabur_kiri(u); return { ...k, x: -k.x, putar: -k.putar, lentur: -k.lentur }; },
  lompat: (u) => loncat(u, 0.6),
  girang: (u) => { const f = redam(u, 0.12, 1.7, 0.3), k = loncat(u % 0.58, 0.38, 0.36); return { lompat: k.lompat * f, gepeng: k.gepeng * f * 0.8, miring: Math.sin(u * 10.8) * 0.07 * f, arah: [[-0.36, 0.55 + Math.sin(u * 21) * 0.08, 0.15], [0.36, 0.55 - Math.sin(u * 21) * 0.08, 0.15], f] }; },
  kaget: (u) => ({ ...loncat(u, 0.34, 0.3), gepeng: -0.3 * redam(u, 0.07, 0.3, 0.35), arah: [[-0.45, 0.42, 0.2], [0.45, 0.42, 0.2], redam(u, 0.08, 0.9, 0.35)] }),
  geleng: (u) => { const f = redam(u, 0.1, 0.85, 0.25); return { putar: Math.sin(u * 15) * 0.42 * f, lentur: Math.sin(u * 15 - 0.6) * 0.025 * f }; },
  angguk: (u) => { const f = redam(u, 0.1, 0.8, 0.25); return { gepeng: (0.5 - 0.5 * Math.cos(u * 15)) * 0.24 * f, lihatY: -Math.sin(u * 15) * 0.4 * f }; },
  lambai: (u) => { const f = redam(u, 0.18, 1.7, 0.3); return { arah: [null, [0.44 + Math.sin(u * 15) * 0.13, 0.5, 0.18], f], buka_tangan: f, miring: Math.sin(u * 7.5) * 0.05 * f }; },
  tunjuk_kiri: (u) => { const f = redam(u, 0.13, 1.4, 0.3); return { arah: [[-0.62, 0.12, 0.2], null, f], tunjuk: f > 0.4 ? -1 : 0, miring: 0.09 * f, lihatX: -0.8 * f }; },
  tunjuk_kanan: (u) => { const f = redam(u, 0.13, 1.4, 0.3); return { arah: [null, [0.62, 0.12, 0.2], f], tunjuk: f > 0.4 ? 1 : 0, miring: -0.09 * f, lihatX: 0.8 * f }; },
  tunjuk_atas: (u) => { const f = redam(u, 0.13, 1.4, 0.3); return { arah: [null, [0.3, 0.66, 0.2], f], tunjuk: f > 0.4 ? 1 : 0, lompat: 0.05 * f, gepeng: -0.08 * f }; },
  tunjuk_depan: (u) => { const f = redam(u, 0.13, 1.4, 0.3); return { arah: [null, [0.05, 0.1, 0.85], f], tunjuk: f > 0.4 ? 1 : 0, gepeng: -0.05 * f }; },
  tolak: (u) => { const f = redam(u, 0.12, 1.3, 0.3); return { arah: [[-0.1, 0.16, 0.8], [0.1, 0.16, 0.8], f], buka_tangan: f, lentur: 0.02 * f, putar: Math.sin(u * 13) * 0.12 * f }; },
  tepuk: (u) => { const f = redam(u, 0.12, 1.4, 0.3), j = 0.14 + Math.abs(Math.sin(u * 13)) * 0.22; return { arah: [[0.36 - j, 0.12, 0.6], [-0.36 + j, 0.12, 0.6], f], gepeng: Math.sin(u * 26) * 0.03 * f }; },
  pikir: (u) => { const f = redam(u, 0.2, 1.8, 0.35); return { arah: [null, [-0.16, 0.1, 0.56], f], miring: 0.1 * f, lihatY: 0.7 * f, lihatX: -0.4 * f }; },
  menari: (u) => { const f = redam(u, 0.2, 2.6, 0.35), s = Math.sin(u * 10.8); return { miring: s * 0.13 * f, x: s * 0.12 * f, lompat: Math.abs(s) * 0.1 * f, lentur: Math.sin(u * 10.8 - 0.7) * 0.05 * f, arah: [[-0.42, 0.18 + s * 0.35, 0.2], [0.42, 0.18 - s * 0.35, 0.2], f] }; },
  gemetar: (u) => { const f = redam(u, 0.1, 1.5, 0.3); return { x: Math.sin(u * 62) * 0.03 * f, miring: Math.sin(u * 48) * 0.025 * f }; },
  serang: (u) => { const a = redam(u, 0.22, 0.24, 0.08), b = redam(u - 0.26, 0.09, 0.4, 0.35); return { z: -0.2 * a + 0.9 * b, gepeng: 0.25 * a - 0.2 * b, arah: [[-0.2, 0.3, 0.7], [0.2, 0.3, 0.7], Math.max(a, b)] }; },
  terpental: (u) => { const p = Math.max(0, u); return { x: 4.6 * p * 1.25, y: Math.max(-0.2, 3.1 * p * 1.4 - 3.4 * p * p), miring: -p * 9, arah: [[-0.4, 0.4, 0.1], [0.4, 0.4, 0.1], 1] }; },
  menyusut: (u) => ({ kali: campur(1, 0.52, pegas(u, 5, 11)), gepeng: getar(u, 5, 18) * 0.2 }),
  membesar: (u) => ({ kali: campur(1, 1.38, pegas(u, 5, 11)), gepeng: getar(u, 5, 18) * -0.25 }),
  memudar: (u) => ({ kali: campur(1, 0.62, halus(0, 1.6, u)), pucat: 0.72 * halus(0, 1.6, u), gepeng: 0.14 * halus(0, 1.4, u) }),
  hilang: (u) => ({ kali: Math.max(0.001, u < 0.12 ? 1 + u * 1.2 : 1.14 * (1 - halus(0.12, 0.36, u))) }),
  mendekat: (u) => ({ z: 1.0 * halus(0, 0.6, u), langkah: u < 0.6 ? u * 15 : 0 }),
};
export const DAFTAR_GERAK = Object.keys(GERAK), DAFTAR_EMOSI = Object.keys(EMOSI);

// Bahasa Indonesia dibaca hampir sesuai tulisannya, jadi hurufnya cukup untuk menentukan bentuk mulut.
const VOKAL = { a: [0.95, 1.0, 0], i: [0.34, 1.28, 0], e: [0.55, 1.15, 0], o: [0.74, 0.9, 0.8], u: [0.42, 0.8, 1] };
export function mulutPada(kata, t) {
  const satu = (w) => {
    const i = kata.find((k) => w >= k[0] && w < k[1]); if (!i) return [0, 1, 0];
    const h = i[2].toLowerCase().replace(/[^a-z]/g, "") || "a", bobot = [...h].map((c) => (VOKAL[c] ? 2.2 : "mbp".includes(c) ? 1.1 : 0.8)), jumlah = bobot.reduce((a, b) => a + b, 0); let p = ((w - i[0]) / (i[1] - i[0])) * jumlah;
    for (let n = 0; n < h.length; n++) { if (p < bobot[n]) return VOKAL[h[n]] ?? ("mbp".includes(h[n]) ? [0, 1, 0] : "fvw".includes(h[n]) ? [0.12, 0.95, 0.3] : [0.26, 1.05, 0]); p -= bobot[n]; } return [0, 1, 0];
  };
  const s = [-0.045, -0.02, 0, 0.02, 0.045].map((d) => satu(t + d)); return [0, 1, 2].map((k) => s.reduce((a, x) => a + x[k], 0) / 5);
}
