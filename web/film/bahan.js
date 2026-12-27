// Bahan mengilap seperti mainan vinil, cahaya studio, dan alat kecil yang dipakai semua berkas film.
import * as T from "three";

export const seragam = { uTepi: { value: new T.Color("#fff0e4") } };
// Pinggiran terang dan bayangan yang tetap berwarna membuat plastik terasa lembut, bukan abu-abu.
function lembut(m, tepi = 0.32, tembus = 0.16) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uTepi = seragam.uTepi;
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uTepi;").replace("#include <opaque_fragment>", `
      float nv = saturate(dot(normalize(vViewPosition), normal));
      outgoingLight += diffuseColor.rgb * diffuseColor.rgb * ${tembus.toFixed(3)} + uTepi * pow(1.0 - nv, 3.0) * ${tepi.toFixed(3)} * (0.35 + 0.65 * diffuseColor.rgb);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `lembut${tepi}-${tembus}`; return m;
}
export const vinil = (color, o = {}) => { const { tepi, tembus, ...lain } = o; return lembut(new T.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.75, clearcoatRoughness: 0.16, ...lain }), tepi, tembus); };
export const doff = (color, o = {}) => { const { tepi = 0.2, tembus = 0.14, ...lain } = o; return lembut(new T.MeshStandardMaterial({ color, roughness: 0.7, ...lain }), tepi, tembus); };
// Lantai memenuhi setengah layar, jadi memakai bahan paling ringan. Cahaya ruangnya diganti pancaran warna sendiri.
export const lantaiRingan = (color, o = {}) => lembut(new T.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.36, ...o }), 0.16, 0.14);
export const emas = (color = "#f3c264", o = {}) => lembut(new T.MeshPhysicalMaterial({ color, metalness: 0.45, roughness: 0.28, clearcoat: 0.5, ...o }), 0.3, 0.3);

export function jala(g, m, bayang = true) { const x = new T.Mesh(g, m); x.castShadow = bayang; x.receiveShadow = true; return x; }
export const profil = (titik, seg = 56) => new T.LatheGeometry(titik.map(([r, y]) => new T.Vector2(Math.max(0.0005, r), y)), seg);
export function membulat(r, h, b, n = 10) {
  const p = [[0, 0]];
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; p.push([r - b + Math.sin(a) * b, b - Math.cos(a) * b]); }
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; p.push([r - b + Math.cos(a) * b, h - b + Math.sin(a) * b]); }
  p.push([0, h]); return p;
}
// Garis profil halus dari beberapa titik saja.
export const lengkung = (titik, n = 40) => new T.SplineCurve(titik.map(([x, y]) => new T.Vector2(x, y))).getPoints(n).map((p) => [Math.max(0, p.x), p.y]);

export const jepit = T.MathUtils.clamp, campur = T.MathUtils.lerp;
export const halus = (a, b, t) => T.MathUtils.smootherstep(t, a, b);
export const pegas = (u, kuat = 7, cepat = 15) => (u <= 0 ? 0 : 1 - Math.exp(-u * kuat) * Math.cos(u * cepat));
export const getar = (u, kuat = 5, cepat = 17) => (u < 0 ? 0 : Math.exp(-u * kuat) * Math.sin(u * cepat));
export const acak = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// Ruang studio dengan beberapa lampu lembut. Pantulannya yang membuat permukaan terlihat mengilap.
export function lingkungan(r, { atas = "#fff6ee", bawah = "#f2b8a4", kunci = 9 } = {}) {
  const s = new T.Scene(), kubah = new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.ShaderMaterial({ side: T.BackSide, uniforms: { a: { value: new T.Color(atas) }, b: { value: new T.Color(bawah) } }, vertexShader: "varying float y; void main(){ y = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying float y; uniform vec3 a, b; void main(){ gl_FragColor = vec4(mix(b, a, smoothstep(-0.7, 0.7, y)) * 0.62, 1.0); }" })); s.add(kubah);
  const lampu = (w, h, x, y, z, k, warna = "#ffffff") => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(warna).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  lampu(7, 5, -7, 9, 7, kunci); lampu(2.2, 10, 11, 3, 3, kunci * 0.55, "#ffe6d6"); lampu(9, 2.4, 0, 6, -11, kunci * 0.6); lampu(3, 3, 3, 12, 5, kunci * 0.4);
  const p = new T.PMREMGenerator(r), t = p.fromScene(s, 0.02).texture; p.dispose(); return t;
}
export function kanvas(w, h, gambar) { const c = document.createElement("canvas"); c.width = w; c.height = h; gambar(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
