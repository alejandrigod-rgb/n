// Boston, 15 de enero de 1919: el muelle del North End con el tanque de melaza, la calle con el tren elevado, los
// edificios de ladrillo, la gente y la ola. Un solo mundo three.js que historia.ts posa en cada fotograma.
// Montado con las piezas del estilo de la skill shorts-animados-3d (sombreado de dos tonos, texturas pintadas, tinta,
// tarjetas de personajes; MIT, ver LICENSE). El mundo, el tanque, la ola y la historia son nuestros.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { staticFile } from "remotion";
import { ctex, rep, cobbleHD, facadeHD, stoneHD, roofHD, cloudHD, waterNear } from "./paint";
import { Pen, bodyFront, bodySide, townsfolk, fxContact, Outfit, Expr } from "./toon";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx } from "./actores";

export type V3 = [number, number, number];
export const TANQUE: V3 = [0, 0, -16];
export const R_TANQUE = 11.5;
export const H_TANQUE = 15;
const N_PANEL = 28;

export type ExprNyxar = "normal" | "feliz" | "sorprendido" | "enfadado" | "pensativo" | "guino" | "triste";
export type Estado = {
  cam: { pos: V3; look: V3; fov: number; roll: number };
  /** 0 = tanque gris azulado con goteras, 1 = pintado de marrón entero */
  pintura: number;
  /** segundos desde que revienta (negativo = aún entero) */
  ola: number;
  /** temblor y grietas antes de reventar (0-1) */
  grietas: number;
  /** 0-1: la melaza se enfría (escarcha, gente atrapada) */
  frio: number;
  gente: "pasea" | "huye" | "atrapada" | "nadie";
  nyxar: null | { pos: V3; expr: ExprNyxar; boca: boolean; ojos: boolean; escala: number; espejo?: boolean };
};

// ---------------- ayudas ----------------
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const smooth = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const mats = new Map<string, THREE.Material>();
const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial(make())); mats.set(key, m); }
  return m;
};
const caja = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
};
const suelo = (x0: number, x1: number, z0: number, z1: number, y: number, ru: number, rv: number) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
  g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ru, uv.getY(i) * rv);
  return g;
};
class Lote {
  private g = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material) {
    const x = geo.index ? geo.toNonIndexed() : geo;
    if (!x.attributes.uv) x.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2));
    for (const k of Object.keys(x.attributes)) if (!["position", "normal", "uv"].includes(k)) x.deleteAttribute(k);
    const l = this.g.get(mat); if (l) l.push(x); else this.g.set(mat, [x]);
  }
  build(parent: THREE.Object3D) {
    for (const [mat, list] of this.g) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
  }
}

// ---------------- texturas pintadas propias ----------------
/** chapa del tanque: placas remachadas, en gris azulado */
const chapaTex = (base: string, oscuro: string) => ctex("chapa" + base, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.04})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + r() * 60, 20 + r() * 40, 0, 0, 7); g.fill(); }
  g.strokeStyle = oscuro; g.lineWidth = 5;
  for (const y of [0, 128, 256, 384]) { g.beginPath(); g.moveTo(0, y + 2); g.lineTo(512, y + 2); g.stroke(); }
  g.beginPath(); g.moveTo(2, 0); g.lineTo(2, 512); g.stroke();
  g.fillStyle = oscuro;
  for (const y of [0, 128, 256, 384]) for (let x = 10; x < 512; x += 22) { g.beginPath(); g.arc(x, y + 14, 3.2, 0, 7); g.fill(); }
  for (let y = 10; y < 512; y += 22) { g.beginPath(); g.arc(14, y, 3.2, 0, 7); g.fill(); }
});
/** chorretones de melaza que salen por las juntas (capa encima de la chapa) */
const goterasTex = () => ctex("goteras", 512, 512, (g, r) => {
  g.clearRect(0, 0, 512, 512);
  for (let i = 0; i < 9; i++) {
    const x = 20 + r() * 470, y0 = [0, 128, 256, 384][Math.floor(r() * 4)] + 4, len = 60 + r() * 220, w = 6 + r() * 8;
    g.fillStyle = "#3a1d0b";
    g.beginPath(); g.moveTo(x - w / 2, y0); g.bezierCurveTo(x - w / 2, y0 + len * 0.6, x - w * 0.3, y0 + len, x, y0 + len);
    g.bezierCurveTo(x + w * 0.3, y0 + len, x + w / 2, y0 + len * 0.6, x + w / 2, y0); g.closePath(); g.fill();
    g.beginPath(); g.arc(x, y0 + len, w * 0.65, 0, 7); g.fill();
    g.fillStyle = "rgba(255,210,150,0.35)"; g.fillRect(x - w * 0.25, y0 + 6, 2, len * 0.7);
  }
});
const madera = () => ctex("maderaM", 256, 256, (g, r) => {
  g.fillStyle = "#9a6a43"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) { g.fillStyle = `rgba(60,35,20,${0.15 + r() * 0.15})`; g.fillRect(0, y, 256, 3); }
  for (let i = 0; i < 50; i++) { g.fillStyle = "rgba(255,230,190,0.08)"; g.fillRect(r() * 256, r() * 256, 40 + r() * 60, 2); }
});
const escarchaTex = () => ctex("escarcha", 512, 512, (g, r) => {
  g.clearRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(235,245,255,${0.15 + r() * 0.3})`;
    const x = r() * 512, y = r() * 512, s = 1 + r() * 2.5;
    g.beginPath(); g.moveTo(x - s, y); g.lineTo(x + s, y); g.moveTo(x, y - s); g.lineTo(x, y + s);
    g.strokeStyle = g.fillStyle; g.lineWidth = 1.4; g.stroke();
  }
});

/** la melaza: marrón casi negro con vetas ámbar que bajan y un brillo cerca de la cresta (v = 0 detrás, 1 en el pie) */
const melazaTex = () => ctex("melazaOla", 512, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "#3a1806"); gr.addColorStop(0.35, "#4a2008"); gr.addColorStop(0.45, "#8a4614"); gr.addColorStop(0.52, "#4f230a");
  gr.addColorStop(0.75, "#3a1806"); gr.addColorStop(1, "#2a1104");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) {
    const x = r() * 512, w = 2 + r() * 6, y0 = r() * 512, len = 80 + r() * 300;
    g.fillStyle = `rgba(${150 + r() * 60},${80 + r() * 40},${30 + r() * 20},${0.25 + r() * 0.35})`;
    g.beginPath(); g.ellipse(x, y0, w, len / 2, 0, 0, 7); g.fill();
  }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(255,220,170,0.25)"; g.beginPath(); g.ellipse(r() * 512, 215 + r() * 40, 6 + r() * 20, 2 + r() * 3, 0, 0, 7); g.fill(); }
});

// ---------------- Nyxar: sprites del canal como tarjeta iluminada ----------------
const EXPRS: ExprNyxar[] = ["normal", "feliz", "sorprendido", "enfadado", "pensativo", "guino", "triste"];
let kitP: Promise<Record<string, THREE.Texture>> | null = null;
export const cargarNyxar = () => {
  if (!kitP) {
    const loader = new THREE.TextureLoader();
    const claves = EXPRS.flatMap((e) => ["callado", "hablando"].flatMap((b) => ["abiertos", "cerrados"].map((o) => `${e}-${b}-ojos-${o}`)));
    kitP = Promise.all(claves.map((k) => loader.loadAsync(staticFile(`melaza/nyxar/${k}.png`)).then((t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return [k, t] as const;
    }))).then((l) => Object.fromEntries(l));
  }
  return kitP;
};
// el sprite mide 702 x 941 px y los pies están en y = 901: la tarjeta va con los pies en el origen
const NYX_H = 1.55;
const NYX_GEO = (() => {
  const h = NYX_H * (941 / 885), w = h * (702 / 941);
  const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2 - h * (40 / 941), 0); return g;
})();

// ---------------- la gente de 1919 ----------------
const ROPA: Outfit[] = [0, 1, 2, 3, 4, 5, 6, 7].map((v) => {
  const o = townsfolk(v);
  const abrigo = ["#4a4f63", "#6b4a3a", "#3f5a4a", "#7a3b3b", "#555a66", "#4b3f63", "#6a5a3a", "#3b4a63"][v];
  if (v % 2) return { ...o, jacket: abrigo, hat: "bonnet", dress: ["#5a6a8a", "#7a4a5a", "#6a7a5a", "#8a6a4a"][v % 4] };
  return { ...o, jacket: abrigo, hat: v % 4 === 0 ? "cap" : "hair", cap: "#3a3a44", hair: ["#3a2a1e", "#6a4a2a", "#2a2220"][v % 3], moustache: v % 3 === 0 ? "#3a2a1e" : undefined };
});
type Persona = { i: number; x: number; z: number; dir: number; vel: number; fase: number };
const GENTE: Persona[] = Array.from({ length: 22 }, (_, i) => ({
  i, x: -70 + hh(i, 1) * 140, z: 1.5 + hh(i, 2) * 9.5, dir: hh(i, 3) > 0.5 ? 1 : -1, vel: 0.9 + hh(i, 4) * 0.6, fase: hh(i, 5),
}));
const HUYEN: [number, number][] = [[22, 0.6], [25, 2.4], [27.5, 4.2], [19, 3.2], [16, 1.0]];
const ATRAPADOS: [number, number][] = [[18.5, 1.2], [14.5, 3.2], [11, 0.4], [20.5, 4.2], [8.5, 4.6], [16.5, 5.4], [5.5, 2.0]];
const tier = (d: number): [number, number, number] => d < 4 ? [1080, 1800, 1.8] : d < 12 ? [480, 800, 0.8] : [240, 400, 0.4];
const q = (v: number, n = 12) => Math.round(v * n) / n;

// ---------------- la ola ----------------
const NA = 120, NP = 12;
/** perfil de la ola (radio relativo al frente, altura) de atrás hacia delante: lomo, cresta, rizo y pie */
const perfil = (h: number, lomo: number): [number, number][] => [
  [-lomo, 0.55], [-lomo * 0.6, 0.6 + h * 0.18], [-lomo * 0.3, h * 0.55], [-4, h * 0.88], [-1.8, h], [-0.2, h * 0.98],
  [0.9, h * 0.86], [1.5, h * 0.66], [1.1, h * 0.5], [0.6, h * 0.38], [1.4, h * 0.16], [2.2, 0.02],
];
/** radio del frente y altura de la cresta s segundos después de reventar (~15 m/s al principio, frena al extenderse) */
export const frenteOla = (s: number) => {
  const r = R_TANQUE + 40 * (1 - Math.exp(-s / 2.7));
  // sale casi a la altura del tanque, se queda en ~9,5 m mientras cruza la calle y luego se aplana
  const h = s < 0.5 ? 14 - 4.5 * (s / 0.5) : Math.max(0.8, 9.5 - Math.max(0, s - 3) * 1.6);
  return { r, h };
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private nyx: Actor;
  private nyxTex: Record<string, THREE.Texture>;
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private clouds: THREE.Mesh[] = [];
  private paneles: { m: THREE.Mesh; a: number; mat: THREE.MeshLambertMaterial }[] = [];
  private goteras: THREE.Mesh;
  private techo: THREE.Mesh;
  private olaGeo: THREE.BufferGeometry; private ola: THREE.Mesh;
  private charco: THREE.Mesh; private escarcha: THREE.Mesh;
  private melazaMat: THREE.MeshPhongMaterial; private melazaTex: THREE.CanvasTexture;
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private sph = new THREE.Sphere(); private v = new THREE.Vector3();

  constructor(nyx: Record<string, THREE.Texture>) {
    this.nyxTex = nyx;
    const R = this.root;
    // ---- cielo (5 tonos por elevación, como la plantilla) ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);
    const cm = [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3, d = 600 + (i % 3) * 60, w = 140 + (i % 4) * 30;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cm[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.position.set(Math.cos(a) * d, 110 + (i % 4) * 40, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- suelo, muelle, agua, edificios, tren elevado (lote estático) ----
    const b = new Lote();
    const M = {
      adoquin: lam("adoquin", () => ({ map: cobbleHD() })),
      muelle: lam("muelleM", () => ({ map: rep(madera(), 1, 1) })),
      piedra: lam("piedraM", () => ({ map: stoneHD("piedraM", ["#c9bcaa", "#bfb19f", "#d1c5b4", "#b8aa97"], "#958776") })),
      acera: lam("acera", () => ({ map: stoneHD("acera", ["#d8cdbb", "#cfc3b0", "#e0d6c6", "#c7bba8"], "#a39584") })),
      hierro: twoTone(new THREE.MeshPhongMaterial({ color: "#3d4a52", specular: "#7a8a8a", shininess: 50 }), 0.15),
      madera: lam("maderaCaja", () => ({ map: madera() })),
      barril: lam("barril", () => ({ color: "#8a5a34" })),
      tejado: lam("tejado", () => ({ map: roofHD("#5a5560", true) })),
      cornisa: lam("cornisa", () => ({ color: "#d9cbb4" })),
    };
    b.add(suelo(-200, 200, -6, 12, 0, 60, 4), M.adoquin);              // la calle (Commercial Street)
    b.add(suelo(-200, 200, 12, 15, 0.12, 60, 1), M.acera);              // acera delante de los edificios
    b.add(suelo(-200, 200, -40, -6, 0.02, 60, 6), M.adoquin);           // el solar del tanque
    b.add(caja(-200, 0, -6.3, 200, 0.14, -6), M.piedra);                // bordillo
    b.add(caja(-200, -2.2, -46, 200, 0.05, -40), M.muelle);              // el muelle de madera
    for (let x = -196; x <= 196; x += 4) b.add(caja(x - 0.25, -4, -46.4, x + 0.25, 0.3, -45.9), M.madera); // pilotes
    // edificios de ladrillo de 3-5 plantas a lo largo de la calle
    let x = -150, i = 0;
    while (x < 150) {
      const w = 9 + hh(i, 7) * 8, h = 10 + Math.floor(hh(i, 8) * 3) * 3.3, d = 14;
      const tex = facadeHD(`ed${i % 6}_${Math.round(w)}_${Math.round(h)}`, w, h, { wall: "#b8664a", shutter: "#2f4a3a", door: true, brick: i % 3 !== 2 });
      const frente = lam(`edF${i % 6}_${Math.round(w)}_${Math.round(h)}`, () => ({ map: tex }));
      const lado = lam("edLado", () => ({ color: "#a65a40" }));
      const fg = new THREE.PlaneGeometry(w, h); fg.rotateY(Math.PI); fg.translate(x + w / 2, h / 2, 14.98);
      b.add(fg, frente);
      b.add(caja(x + 0.05, 0, 15.05, x + w - 0.05, h, 15 + d), lado);
      b.add(caja(x - 0.1, h, 14.7, x + w + 0.1, h + 0.6, 15 + d), M.cornisa);
      if (hh(i, 9) > 0.5) b.add(caja(x + w * 0.3, h + 0.6, 18, x + w * 0.3 + 1, h + 3, 19), lam("chimenea", () => ({ color: "#8a4a36" })));
      x += w + 0.15; i++;
    }
    // edificios bajos al otro lado (almacenes del puerto), lejos del tanque
    for (const [x0, x1, h] of [[-120, -62, 8], [40, 95, 9], [100, 150, 7]] as const) {
      const tex = facadeHD(`alm${x0}`, x1 - x0, h, { wall: "#9a7a5a", shutter: "#4a3a2a", door: true, brick: true });
      const fg = new THREE.PlaneGeometry(x1 - x0, h); fg.rotateY(0); fg.translate((x0 + x1) / 2, h / 2, -9.98);
      b.add(fg, lam(`almF${x0}`, () => ({ map: tex })));
      b.add(caja(x0, 0, -36, x1, h, -10.02), lam("almLado", () => ({ color: "#8a6a4a" })));
      const techo = new THREE.BoxGeometry(x1 - x0 + 0.6, 0.5, 27); techo.translate((x0 + x1) / 2, h + 0.25, -23);
      b.add(techo, M.tejado);
    }
    // el tren elevado (Atlantic Avenue): tablero de hierro sobre columnas
    b.add(caja(-200, 5.4, 6.2, 200, 6.1, 9.8), M.hierro);
    b.add(caja(-200, 6.1, 6.4, 200, 6.6, 6.6), M.hierro);
    b.add(caja(-200, 6.1, 9.4, 200, 6.6, 9.6), M.hierro);
    for (let cx = -196; cx <= 196; cx += 10) for (const cz of [6.5, 9.5]) b.add(caja(cx - 0.22, 0, cz - 0.22, cx + 0.22, 5.4, cz + 0.22), M.hierro);
    // barriles y cajas junto al tanque
    for (let k = 0; k < 14; k++) {
      const bx = -30 + hh(k, 11) * 18, bz = -4.5 - hh(k, 12) * 3;
      const cil = new THREE.CylinderGeometry(0.38, 0.38, 0.95, 12); cil.translate(bx, 0.48 + (k % 5 === 0 ? 0.95 : 0), bz);
      b.add(cil, M.barril);
    }
    for (let k = 0; k < 6; k++) { const cx = 18 + k * 1.4; b.add(caja(cx, 0, -5, cx + 1.2, 1.1, -3.8), M.madera); }
    // farolas
    for (let fx = -60; fx <= 60; fx += 20) {
      b.add(caja(fx - 0.08, 0, 12.4, fx + 0.08, 4.2, 12.56), M.hierro);
      b.add(caja(fx - 0.28, 4.2, 12.2, fx + 0.28, 4.8, 12.76), lam("farol", () => ({ color: "#e8dcae" })));
    }
    b.build(R);

    // agua del puerto
    const wn = waterNear(); wn.colorSpace = THREE.SRGBColorSpace;
    const agua = new THREE.Mesh(suelo(-400, 400, -400, -46, -1.2, 40, 18),
      new THREE.MeshLambertMaterial({ color: untone("#3d7fa0"), map: rep(wn, 40, 18) }));
    agua.receiveShadow = true; R.add(agua);

    // ---- el tanque: paneles verticales que pueden salir volando ----
    const gris = chapaTex("#8f9cab", "#5d6876"), marron = chapaTex("#4e2c18", "#2c170b");
    for (let k = 0; k < N_PANEL; k++) {
      const a0 = (k / N_PANEL) * Math.PI * 2, a1 = ((k + 1) / N_PANEL) * Math.PI * 2;
      const g = new THREE.CylinderGeometry(R_TANQUE, R_TANQUE, H_TANQUE, 4, 1, true, a0, a1 - a0);
      // centro del panel en el origen local para poder girarlo al volar
      const am = (a0 + a1) / 2, cx = Math.sin(am) * R_TANQUE, cz = Math.cos(am) * R_TANQUE;
      g.translate(-cx, H_TANQUE / 2, -cz);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * 1.0, uv.getY(j) * 1.4);
      const mat = twoTone(new THREE.MeshLambertMaterial({ map: rep(gris, 1, 1), side: THREE.DoubleSide }));
      (mat.userData as { gris: THREE.Texture; marron: THREE.Texture }).gris = mat.map!;
      (mat.userData as { gris: THREE.Texture; marron: THREE.Texture }).marron = rep(marron, 1, 1);
      const m = new THREE.Mesh(g, mat);
      m.position.set(TANQUE[0] + cx, TANQUE[1], TANQUE[2] + cz);
      m.castShadow = true; m.receiveShadow = true;
      this.paneles.push({ m, a: am, mat }); R.add(m);
    }
    const gt = goterasTex();
    const goG = new THREE.CylinderGeometry(R_TANQUE + 0.04, R_TANQUE + 0.04, H_TANQUE, 64, 1, true);
    goG.translate(TANQUE[0], H_TANQUE / 2, TANQUE[2]);
    this.goteras = new THREE.Mesh(goG, new THREE.MeshLambertMaterial({ map: rep(gt, 14, 1), transparent: true, depthWrite: false }));
    this.goteras.layers.set(NOINK); R.add(this.goteras);
    const tg = new THREE.ConeGeometry(R_TANQUE + 0.3, 2.4, 48, 1); tg.translate(TANQUE[0], H_TANQUE + 1.2, TANQUE[2]);
    this.techo = new THREE.Mesh(tg, twoTone(new THREE.MeshLambertMaterial({ color: "#7d8996" })));
    this.techo.castShadow = true; R.add(this.techo);

    // ---- la melaza: ola (malla que se rehace cada fotograma), charco y escarcha ----
    this.melazaTex = melazaTex(); this.melazaTex.wrapS = this.melazaTex.wrapT = THREE.RepeatWrapping;
    this.melazaMat = new THREE.MeshPhongMaterial({ color: "#8a8a8a", map: this.melazaTex, emissive: "#140802", specular: "#6a4a30", shininess: 40, side: THREE.DoubleSide });
    this.olaGeo = new THREE.BufferGeometry();
    this.olaGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NA * NP * 3), 3));
    const idx: number[] = [];
    for (let a = 0; a < NA - 1; a++) for (let p = 0; p < NP - 1; p++) {
      const i0 = a * NP + p, i1 = (a + 1) * NP + p;
      idx.push(i0, i1, i1 + 1, i0, i1 + 1, i0 + 1);
    }
    this.olaGeo.setIndex(idx);
    const uvs = new Float32Array(NA * NP * 2);
    for (let a = 0; a < NA; a++) for (let p = 0; p < NP; p++) { uvs[(a * NP + p) * 2] = (a / (NA - 1)) * 30; uvs[(a * NP + p) * 2 + 1] = p / (NP - 1); }
    this.olaGeo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    this.ola = new THREE.Mesh(this.olaGeo, this.melazaMat);
    this.ola.frustumCulled = false; this.ola.castShadow = true; this.ola.receiveShadow = true; this.ola.visible = false;
    R.add(this.ola);
    this.charco = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2), this.melazaMat);
    this.charco.receiveShadow = true; this.charco.visible = false; R.add(this.charco);
    const et = escarchaTex();
    this.escarcha = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: rep(et, 14, 14), transparent: true, depthWrite: false, opacity: 0 }));
    this.escarcha.layers.set(NOINK); this.escarcha.visible = false; R.add(this.escarcha);

    this.nyx = new Actor(R, NYX_GEO);
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  /** posa el mundo para el estado dado; t = segundos globales (para el viento, la gente y los parpadeos) */
  update(e: Estado, t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const L = LIGHTS.day, K = LOOK.day;
    // ---- cámara ----
    const c = e.cam;
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.15; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const foco = V(...c.look), dist = cam.position.distanceTo(foco);
    // ---- luz: sol de invierno, bajo y a un lado, fijo en el mundo (enero en Boston a mediodía: ~25 grados) ----
    const sunDir = V(0.55, 0.42, 0.72).normalize();
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.2 + 10, 16, 90);
    this.sun.position.copy(foco).addScaledVector(sunDir, 220); this.sun.target.position.copy(foco);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    // el frío enfría los colores: sombras más azules
    const fr = e.frio;
    TONE.uLitCol.value.set(L.lit[0] * (1 - 0.12 * fr), L.lit[1] * (1 - 0.04 * fr), L.lit[2] * (1 + 0.1 * fr));
    TONE.uShadeCol.value.set(L.shade[0] * (1 - 0.2 * fr), L.shade[1], L.shade[2] * (1 + 0.25 * fr));
    TONE.uShadeLift.value.set(...L.lift); TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat * (1 - 0.25 * fr);
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- cielo de invierno algo más pálido, niebla del color del horizonte ----
    const su = this.skyMat.uniforms;
    const cielo = ["#c4d4e6", "#adc6e4", "#86abdc", "#6a97d4", "#4f80c4"];
    cielo.forEach((h, i) => untone(h, su["c" + i].value));
    const ee = [0, 3, 8, 16, 40].map((d) => THREE.MathUtils.degToRad(d));
    su.e.value.set(ee[1], ee[2], ee[3], ee[4]);
    this.sky.position.copy(cam.position);
    untone("#c4d4e6", this.fog.color); this.fog.near = 40; this.fog.far = 420;
    scene.fog = this.fog; scene.background = null;
    for (const m of this.clouds) { m.lookAt(cam.position.x, m.position.y, cam.position.z); m.position.x += 0; }

    // ---- tanque: pintura, grietas y reventón ----
    const pint = e.pintura;
    for (const p of this.paneles) {
      // la pintura recorre el tanque panel a panel (de la cara que mira a la calle hacia atrás)
      const orden = Math.abs(Math.atan2(Math.sin(p.a), Math.cos(p.a))) / Math.PI;
      const u = smooth((pint * 1.25 - orden * 0.25 - 0) * 1);
      const ud = p.mat.userData as { gris: THREE.Texture; marron: THREE.Texture };
      const want = u > 0.5 ? ud.marron : ud.gris;
      if (p.mat.map !== want) { p.mat.map = want; p.mat.needsUpdate = true; }
      const am = p.a, cx = Math.sin(am) * R_TANQUE, cz = Math.cos(am) * R_TANQUE;
      // la cara que da a la calle (+z) sale volando; la de atrás se queda abierta y torcida
      const delante = Math.cos(am); // 1 = hacia la calle
      if (e.ola > 0) {
        const s = e.ola, vuela = delante > -0.2;
        const v0 = vuela ? 6 + 6 * (delante + 0.2) : 1.0;
        const dx = Math.sin(am), dz = Math.cos(am);
        const d = v0 * (1 - Math.exp(-s / 0.7));
        // la placa vuela un poco y cae tumbada sobre la melaza (gira sobre su borde de abajo)
        const giro = vuela ? Math.min(1.52, s * 1.3) : 0.12;
        const salto = vuela ? Math.max(0, 3.2 * s - 6 * s * s) : 0;
        p.m.position.set(TANQUE[0] + cx + dx * d, TANQUE[1] + salto, TANQUE[2] + cz + dz * d);
        p.m.rotation.set(-dz * giro, 0, dx * giro);
      } else {
        const tiembla = e.grietas * 0.05 * Math.sin(t * 61 + am * 9);
        // las placas se abomban hacia fuera antes de reventar
        const bomb = 1 + e.grietas * 0.035 * Math.max(0, delante);
        p.m.position.set(TANQUE[0] + cx * bomb + tiembla, TANQUE[1], TANQUE[2] + cz * bomb);
        p.m.rotation.set(0, 0, 0);
      }
    }
    this.techo.visible = e.ola < 1.1;
    if (e.ola > 0) {
      const s = e.ola;
      this.techo.position.set(0, -smooth(s / 1.4) * (H_TANQUE + 4), smooth(s / 1.4) * 3);
      this.techo.rotation.set(smooth(s / 1.4) * 0.35, 0, smooth(s / 1.4) * -0.2);
    } else { this.techo.position.set(0, 0, 0); this.techo.rotation.set(0, 0, 0); }
    const gm = this.goteras.material as THREE.MeshLambertMaterial;
    gm.opacity = Math.max(0, 1 - pint * 1.4);
    this.goteras.visible = e.ola <= 0 && gm.opacity > 0.01;

    // ---- la ola ----
    if (e.ola > 0) {
      const { r, h } = frenteOla(e.ola);
      const lomo = Math.min(r - 1, 6 + e.ola * 6);
      const pf = perfil(h, lomo);
      const pos = this.olaGeo.attributes.position.array as Float32Array;
      for (let a = 0; a < NA; a++) {
        const th = (a / (NA - 1)) * Math.PI * 2;
        // la ola es más alta hacia la calle y la cresta ondula un poco
        const k = 0.55 + 0.45 * Math.max(0, Math.cos(th)) + 0.08 * Math.sin(th * 7 + e.ola * 3);
        const rr = r * (0.85 + 0.15 * Math.max(0, Math.cos(th)));
        for (let p = 0; p < NP; p++) {
          const [dr, y] = pf[p], o = (a * NP + p) * 3, rad = Math.max(0.3, rr + dr);
          pos[o] = TANQUE[0] + Math.sin(th) * rad; pos[o + 1] = y * (p === 0 || p === NP - 1 ? 1 : k); pos[o + 2] = TANQUE[2] + Math.cos(th) * rad;
        }
      }
      this.olaGeo.attributes.position.needsUpdate = true;
      this.olaGeo.computeVertexNormals();
      this.melazaTex.offset.set(Math.sin(e.ola * 0.7) * 0.05, -e.ola * 0.35 * (1 - fr));
      this.ola.visible = true;
      const rc = Math.max(0.5, r - lomo * 0.5);
      this.charco.visible = true; this.charco.scale.set(rc * 1.02, 1, rc); this.charco.position.set(TANQUE[0], 0.5, TANQUE[2]);
      // cuando el frente ya ha llegado lejos la ola se queda como una capa espesa que lo cubre todo
      const fin = smooth((e.ola - 5) / 3);
      if (fin > 0) {
        this.charco.scale.set(r + 1.5 * fin, 1, r + 1.5 * fin);
        this.charco.position.y = 0.5 + 0.25 * fin;
      }
      const em = this.escarcha.material as THREE.MeshBasicMaterial;
      em.opacity = 0.4 * e.frio; this.escarcha.visible = e.frio > 0.01;
      this.escarcha.scale.copy(this.charco.scale); this.escarcha.position.set(TANQUE[0], this.charco.position.y + 0.03, TANQUE[2]);
    } else { this.ola.visible = false; this.charco.visible = false; this.escarcha.visible = false; }
    // la melaza se vuelve más mate y oscura al enfriarse
    this.melazaMat.shininess = 40 - 20 * fr; this.melazaMat.specular.set(fr > 0.5 ? "#504840" : "#6a4a30");

    // ---- gente ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0; const usados: Actor[] = []; let fi = 0; const fusados: Fx[] = [];
    const ponFx = (key: string, x: number, y: number, z: number, w: number, h: number, draw: (p: Pen) => void, rot = 0) => {
      const f = this.fx(fi++); f.r = this.pool.req(key, 128, 128, 1, draw); f.use(false);
      f.mesh.visible = true; f.mesh.position.set(x, y, z); f.mesh.rotation.set(-Math.PI / 2, 0, rot); f.mesh.scale.set(w, h, 1); fusados.push(f);
    };
    if (e.gente !== "nadie") for (const g of GENTE) {
      let x = g.x, z = g.z, modo: "stroll" | "stand" | "fall" = "stroll", expr: Expr = "neutral", hundido = 0, lado = true, mirror = g.dir < 0;
      const tl = t;
      if (e.gente === "pasea") {
        x = ((g.x + g.dir * g.vel * tl + 90) % 180 + 180) % 180 - 90;
      } else if (e.gente === "huye") {
        const s = Math.max(0, e.ola);
        const huir = Math.sign(g.x - TANQUE[0]) || 1;
        x = g.x + huir * Math.min(s * 4.5, 30); mirror = huir < 0; expr = "shock";
        const { r } = frenteOla(s);
        const dc = Math.hypot(x - TANQUE[0], z - TANQUE[2]);
        if (dc < r) { hundido = Math.min(1, (r - dc) / 3) * 0.7; modo = "fall"; lado = false; }
      } else {
        // atrapados: quietos, la melaza les llega por la cintura
        x = g.x; modo = "stand"; lado = false; expr = g.i % 3 ? "pained" : "nervous";
        const dc = Math.hypot(x - TANQUE[0], z - TANQUE[2]);
        hundido = dc < frenteOla(e.ola).r + 1 ? 0.1 : 0;
      }
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(x, 1, z), 2))) continue;
      if (Math.hypot(cam.position.x - x, cam.position.z - z) < 5) continue;
      const d = cam.position.distanceTo(this.v.set(x, 1.2, z));
      const [w, h, k] = tier(d);
      const fase = q((g.fase + tl * g.vel * 1.1) % 1);
      const okey = `p${g.i % 8}`;
      const so = { phase: fase, expr, mode: "march" as const, stride: g.vel * 0.9, seed: (g.i % 7) + 1 };
      const fo = { phase: fase, expr, mode: modo, seed: (g.i % 7) + 1, blink: false };
      const key = lado && modo === "stroll" ? `S|${okey}|${JSON.stringify(so)}` : `F|${okey}|${JSON.stringify(fo)}`;
      const a = this.actor(ai++);
      a.tex = null;
      a.r = this.pool.req(key, w, h, k, (p) => (lado && modo === "stroll" ? bodySide(p, ROPA[g.i % 8], so) : bodyFront(p, ROPA[g.i % 8], fo)));
      a.mesh.visible = true;
      a.mesh.position.set(x, -hundido * 1.6 + (hundido > 0 ? 0.5 : 0), z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), 0);
      a.mesh.scale.set(mirror ? -1 : 1, 1, 1);
      usados.push(a);
      if (hundido === 0) ponFx("blob|contact", x, 0.03, z, 0.6, 0.45, (p) => fxContact(p, "#3a3550"));
    }
    // grupos puestos a mano delante de las cámaras: los que corren delante de la ola y los atrapados hasta la cintura
    const extra: { x: number; z: number; y: number; i: number; expr: Expr; mode: "march" | "stand"; fase: number }[] = [];
    if (e.gente === "huye" && e.ola > 0) for (const [k, [x0, z0]] of HUYEN.entries())
      extra.push({ x: x0 + 3.2 * e.ola, z: z0, y: 0, i: 10 + k, expr: "shock", mode: "march", fase: q((t * 2.2 + k * 0.23) % 1) });
    if (e.gente === "atrapada") for (const [k, [x0, z0]] of ATRAPADOS.entries())
      extra.push({ x: x0, z: z0, y: -0.15, i: 3 + k, expr: k % 2 ? "pained" : "nervous", mode: "stand", fase: 0 });
    for (const g of extra) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(g.x, 1, g.z), 2))) continue;
      if (Math.hypot(cam.position.x - g.x, cam.position.z - g.z) < 3.5) continue;
      const d = cam.position.distanceTo(this.v.set(g.x, 1.2, g.z));
      const [w, h, k] = tier(d);
      const fo = { phase: g.fase, expr: g.expr, mode: g.mode, seed: (g.i % 7) + 1, blink: false, wave: g.mode === "stand" ? 1 : undefined };
      const a = this.actor(ai++);
      a.tex = null;
      a.r = this.pool.req(`X|p${g.i % 8}|${JSON.stringify(fo)}`, w, h, k, (p) => bodyFront(p, ROPA[g.i % 8], fo));
      a.mesh.visible = true; a.mesh.position.set(g.x, g.y, g.z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - g.x, cam.position.z - g.z), 0); a.mesh.scale.set(1, 1, 1);
      usados.push(a);
      if (g.y === 0) ponFx("blob|contact", g.x, 0.03, g.z, 0.6, 0.45, (p) => fxContact(p, "#3a3550"));
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;

    // ---- Nyxar ----
    if (e.nyxar) {
      const n = e.nyxar;
      const tex = this.nyxTex[`${n.expr}-${n.boca ? "hablando" : "callado"}-ojos-${n.ojos ? "abiertos" : "cerrados"}`];
      this.nyx.tex = tex; this.nyx.r = null;
      this.nyx.mesh.visible = true;
      this.nyx.mesh.position.set(...n.pos);
      this.nyx.mesh.rotation.set(0, Math.atan2(cam.position.x - n.pos[0], cam.position.z - n.pos[2]), 0);
      this.nyx.mesh.scale.set(n.espejo ? -n.escala : n.escala, n.escala, n.escala);
      if (n.pos[1] < 0.6) ponFx("blob|contact", n.pos[0], Math.max(0.03, n.pos[1] + 0.03), n.pos[2], 1.0 * n.escala, 0.7 * n.escala, (p) => fxContact(p, "#3a3550"));
    } else this.nyx.mesh.visible = false;

    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of usados) a.bind();
    this.nyx.bind();
    for (const f of fusados) f.bind();
    void right;
    return foco;
  }
}
