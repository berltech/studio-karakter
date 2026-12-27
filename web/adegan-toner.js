// Cerita: isi si Toner tiba-tiba berkurang, dan pelakunya ketahuan ada di sebelahnya.
import * as T from "three";
import { RoomEnvironment } from "./three/RoomEnvironment.js";
import { buatTokoh, EMAS } from "./tokoh.js";

const W = 720, H = 1280, DURASI = 9;
await document.fonts.load("600 40px Outfit");
const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(W, H); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.02;
document.body.append(r.domElement);
const s = new T.Scene(); s.background = new T.Color("#f7cfd8");
s.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.8;
const matahari = new T.DirectionalLight("#fff1e2", 2.5); matahari.position.set(-4, 8, 6); matahari.castShadow = true; matahari.shadow.mapSize.set(1024, 1024); matahari.shadow.radius = 7; matahari.shadow.normalBias = 0.03;
Object.assign(matahari.shadow.camera, { left: -5, right: 5, top: 7, bottom: -2 }); s.add(matahari);
const isi = new T.DirectionalLight("#ffd3e0", 0.7); isi.position.set(5, 3, 4); s.add(isi);

const taruh = (g, m, x, y, z, bayang = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = bayang; o.receiveShadow = true; s.add(o); return o; };
const polos = (c, o = {}) => new T.MeshPhysicalMaterial({ color: c, roughness: 0.7, ...o });
taruh(new T.PlaneGeometry(30, 20), polos("#f4b9c7", { roughness: 0.95 }), 0, 6, -3.2, false);
taruh(new T.BoxGeometry(30, 0.4, 8), polos("#fff7f3", { roughness: 0.25, clearcoat: 0.6 }), 0, -0.2, 0, false);
taruh(new T.CylinderGeometry(1.75, 1.75, 0.06, 80), polos("#fbe4ea", { roughness: 0.12, metalness: 0.3 }), 0.2, 3.35, -3.1).rotation.x = Math.PI / 2;
taruh(new T.TorusGeometry(1.8, 0.11, 24, 90), polos("#f0c56c", EMAS), 0.2, 3.35, -3.05);
for (const [x, z, u] of [[-1.9, 0.9, 0.17], [-1.58, 1.15, 0.12], [1.95, 1.2, 0.15], [2.2, 0.8, 0.2], [0.1, 1.5, 0.09]]) taruh(new T.SphereGeometry(u, 32, 24), polos("#fffaf5", { roughness: 0.2, clearcoat: 1, sheen: 1 }), x, u, z);
for (let i = 0; i < 3; i++) taruh(new T.CapsuleGeometry(0.2, 1.1, 8, 24), polos(["#ffffff", "#f7d9e0", "#ffffff"][i], { roughness: 1 }), 2.3, 0.2 + i * 0.36, -1.5).rotation.z = Math.PI / 2;

const toner = buatTokoh({ badan: "botol", warnaIsi: "#8ecbe6" }), wash = buatTokoh({ badan: "tube", pipi: "#e8705f" });
s.add(toner.akar, wash.akar);
const kapas = new T.Mesh(new T.CylinderGeometry(1.75, 1.75, 0.5, 40), polos("#ffffff", { roughness: 1 })); kapas.rotation.x = 1.25; kapas.position.set(0.3, 0.9, 0.9); kapas.castShadow = true; wash.tangan[0].add(kapas);
const tetes = [0, 1, 2].map(() => { const t = new T.Mesh(new T.SphereGeometry(0.05, 20, 16), polos("#8fd3f2", { roughness: 0.05, clearcoat: 1 })); s.add(t); return t; });

const halus = (a, b, t) => T.MathUtils.smoothstep(t, a, b);
const pegas = (t, a, k = 9, w = 16) => (t < a ? 0 : Math.exp(-(t - a) * k * 0.5) * Math.sin((t - a) * w));
// Kunci gerak: [detik, nilai]. Di antaranya digerakkan dengan halus.
function kunci(t, d) {
  if (t <= d[0][0]) return d[0][1];
  for (let i = 1; i < d.length; i++) if (t <= d[i][0]) { const u = halus(d[i - 1][0], d[i][0], t), a = d[i - 1][1], b = d[i][1]; return Array.isArray(a) ? a.map((v, k) => v + (b[k] - v) * u) : a + (b - a) * u; }
  return d.at(-1)[1];
}
const kedip = (t, ...w) => Math.max(...w.map((x) => Math.max(0, 1 - Math.abs(t - x) / 0.09)));

const kam = new T.PerspectiveCamera(27, W / H, 0.1, 60);
function gambar(t) {
  const napas = Math.sin(t * 5.2) * 0.12, kaget = 3.15;
  toner.pose({
    x: -0.88, putar: kunci(t, [[0, 0.12], [4.5, 0.12], [5, 0.75], [9, 0.75]]), isi: kunci(t, [[0, 0.88], [1.1, 0.88], [2.7, 0.2], [9, 0.2]]) + Math.sin(t * 9) * 0.006,
    lompat: t > kaget && t < kaget + 0.55 ? Math.sin(((t - kaget) / 0.55) * Math.PI) * 0.3 : 0,
    gepeng: napas * 0.35 + (t > kaget - 0.2 && t < kaget ? 0.7 * halus(kaget - 0.2, kaget, t) : 0) - (t > kaget && t < kaget + 0.3 ? 0.55 : 0) + pegas(t, kaget + 0.55) * 0.8 + pegas(t, 5) * 0.25,
    miring: kunci(t, [[0, 0.03], [0.6, -0.05], [1.2, 0.04], [1.8, 0], [4.9, 0], [5.4, -0.07], [9, -0.07]]),
    lihat: kunci(t, [[0, [0, 0.1]], [1.5, [0, 0.1]], [1.75, [0, -1]], [2.95, [0, -1]], [3.15, [0, 0.1]], [4.3, [0, 0]], [4.6, [1, 0]], [9, [1, 0.05]]]),
    kedip: kedip(t, 0.7, 2.3, 5.9, 7.7), mataBesar: kunci(t, [[0, 1], [3.05, 1], [3.2, 1.28], [4.3, 1.2], [4.8, 1], [9, 1]]),
    alis: kunci(t, [[0, 0.3], [1.7, 0.6], [3.1, 0.6], [3.2, 1.5], [4.4, 1.2], [4.9, 0], [9, 0]]), marah: kunci(t, [[0, 0], [4.6, 0], [5, 1], [9, 1]]),
    mulutBuka: kunci(t, [[0, 0.35], [0.4, 0.75], [0.8, 0.3], [1.2, 0.6], [1.6, 0], [3.1, 0], [3.2, 1.35], [4.3, 1.1], [4.7, 0], [9, 0]]), senyum: kunci(t, [[0, 1], [1.7, 0.4], [2.2, -0.6], [9, -1]]),
    kiri: kunci(t, [[0, [-0.32, -0.35, 0.1]], [1.7, [-0.32, -0.35, 0.1]], [2.2, [-0.05, -0.4, 0.55]], [3.1, [-0.05, -0.4, 0.55]], [3.3, [-0.38, 0.75, 0.15]], [4.4, [-0.36, 0.6, 0.15]], [5, [-0.05, -0.5, 0.35]], [9, [-0.05, -0.5, 0.35]]]),
    kanan: kunci(t, [[0, [0.35, 0.35, 0.2]], [0.35, [0.5, 0.45, 0.2]], [0.7, [0.32, 0.45, 0.2]], [1.05, [0.5, 0.45, 0.2]], [1.7, [0.32, -0.35, 0.1]], [2.2, [0.05, -0.4, 0.55]], [3.1, [0.05, -0.4, 0.55]], [3.3, [0.38, 0.75, 0.15]], [4.4, [0.36, 0.6, 0.15]], [5, [0.05, -0.5, 0.35]], [9, [0.05, -0.5, 0.35]]]),
  });
  const curi = t < 5.1;
  wash.pose({
    x: kunci(t, [[0, 1.02], [6.9, 1.02], [9, 1.2]]), putar: kunci(t, [[0, 0.15], [5.2, 0.15], [5.6, -0.3], [9, -0.12]]),
    gepeng: Math.sin(t * 5.2 + 1.4) * 0.05 + pegas(t, 5.3) * 0.5, lompat: t > 5.15 && t < 5.45 ? Math.sin(((t - 5.15) / 0.3) * Math.PI) * 0.18 : 0,
    miring: curi ? Math.sin(t * 3.4) * 0.05 : Math.sin(t * 34) * 0.008,
    lihat: kunci(t, [[0, [0.9, 0.8]], [5, [0.9, 0.8]], [5.2, [-1, 0]], [6.2, [-1, 0]], [6.5, [0.9, 0.3]], [7.2, [0.9, 0.3]], [7.4, [-0.9, 0]], [9, [-0.9, 0]]]),
    kedip: kedip(t, 1.4, 4.1, 5.8, 6.35, 7.3, 8.2), mataBesar: kunci(t, [[0, 0.95], [5.1, 0.95], [5.25, 1.25], [6.2, 1.1], [9, 1.05]]), alis: kunci(t, [[0, 0.8], [5.1, 0.8], [5.3, 1.6], [9, 1.2]]),
    mulutBuka: curi ? 0.32 + Math.sin(t * 11) * 0.06 : 0, mulutLebar: curi ? 0.42 : kunci(t, [[5.1, 0.6], [5.7, 1.5], [9, 1.5]]), senyum: kunci(t, [[5.1, -0.5], [5.8, 0.55], [9, 0.55]]),
    kiri: kunci(t, [[0, [-0.12, 0.1, 0.5]], [5.7, [-0.12, 0.1, 0.5]], [6.8, [-0.2, -0.35, -0.55]], [9, [-0.2, -0.35, -0.55]]]),
    kanan: kunci(t, [[0, [0.25, -0.5, 0.1]], [6.9, [0.25, -0.5, 0.1]], [7.3, [0.3, 0.6, 0.2]], [7.55, [0.42, 0.6, 0.2]], [7.8, [0.24, 0.6, 0.2]], [8.05, [0.42, 0.6, 0.2]], [8.3, [0.24, 0.6, 0.2]], [8.6, [0.36, 0.6, 0.2]]]),
  });
  tetes.forEach((d, i) => { const u = ((t - 5.5 - i * 0.45) % 1.35) / 1.35; d.visible = t > 5.5 + i * 0.45; d.position.set(1.02 + [0.75, -0.62, 0.7][i], 2.75 - u * 0.9, 0.35); d.scale.set(1, 1.45, 1).multiplyScalar(Math.min(1, u * 6) * (1 - halus(0.8, 1, u))); });
  const [kx, ky, kz] = kunci(t, [[0, [-0.8, 2.3, 12.2]], [3, [-0.86, 2.2, 11]], [3.2, [-0.88, 2.45, 9.9]], [4.35, [-0.88, 2.45, 10.1]], [5, [0.08, 2.45, 14.6]], [9, [0.1, 2.35, 13.6]]]);
  const goyang = pegas(t, kaget, 8, 45) * 0.05;
  kam.position.set(kx + goyang, ky + 0.25, kz); kam.lookAt(kx + goyang, ky, 0);
  r.render(s, kam);
}
window.DURASI = DURASI; window.gambar = gambar;
window.bingkai = (t) => { gambar(t); return r.domElement.toDataURL("image/jpeg", 0.95); };
window.siap = true;
