// Las Termópilas, agosto del 480 a. C.: un paso estrecho entre el acantilado y el mar, el muro de los focidios, la
// falange griega delante y el ejército persa, que llena el paso y no termina nunca. Un solo mundo three.js que
// historia.ts posa en cada fotograma. Montado con las piezas de la skill shorts-animados-3d (plantilla de Alejandro:
// tarjetas de personajes, multitudes instanciadas, tinta, brasas; MIT, ver LICENSE). El mundo y la historia son nuestros.
import * as THREE from "three";
import { Pen, bodyFront, Outfit, Expr, SKINS, WG, chariotFront } from "./toon";
import { Pool, Actor, Fx, Stage, tier, tierW, light2D, blob, BODY, WIDE } from "./troop";
import { Crowd, atlas } from "./crowd";
import { NOINK } from "./ink";
import { LIGHTS, LOOK, LightPreset, WorldLook } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { cloudHD, rep, ctex } from "./paint";

export type V3 = [number, number, number];
export type Luz = "dia" | "tarde" | "batalla";
export type Estado = {
  cam: { pos: V3; look: V3; fov: number; roll: number };
  luz: Luz;
  /** reloj del mundo en segundos (pasos, banderas, humo); va más despacio en la cámara lenta */
  t: number;
  /** z del frente persa (los griegos aguantan en z = 8) */
  frente: number;
  inmortales: boolean;
  /** 0-1: la primera fila griega alza las lanzas y grita */
  grito: number;
  /** 1 = los aliados siguen detrás del muro; 0 = ya se han ido */
  aliados: number;
  /** cuántos caídos hay en el paso (0-1) */
  caidos: number;
  /** 0-1: la columna de antorchas persas sube por el sendero de la montaña */
  sendero: number;
  xerxes: boolean;
  /** se dibujan la falange y Leónidas (no cuando la cámara está entre ellos y Jerjes) */
  griegos: boolean;
  flota: boolean;
};

// ---------------- luces: verano griego, atardecer y batalla con humo ----------------
const DIA: LightPreset = { ...LIGHTS.day, el: 40, lit: [1.62, 1.48, 1.24], charTint: [1.0, 0.95, 0.88], fog: "#c9d4e2" };
const TARDE: LightPreset = { ...LIGHTS.golden, el: 9 };
const BATALLA: LightPreset = { ...LIGHTS.golden, el: 26, lit: [1.38, 0.98, 0.66], shade: [0.2, 0.18, 0.28], lift: [0.05, 0.05, 0.1],
  charTint: [1.0, 0.86, 0.72], fog: "#b48a6a", sunCol: "#ffc68a", sunI: 3.2, sky: "#e0b090", ground: "#6a5048", hemiI: 0.5, actorShadow: false };
const LK: Record<Luz, { L: LightPreset; K: WorldLook }> = {
  dia: { L: DIA, K: { ...LOOK.day, sky: { c: ["#d4dcea", "#b4cbe8", "#86ace0", "#5f90d6", "#3f74c4"], e: [0, 3, 8, 16, 40] } } },
  tarde: { L: TARDE, K: LOOK.golden },
  batalla: { L: BATALLA, K: { ...LOOK.golden, sky: { c: ["#cf9a6e", "#c0835c", "#a3684c", "#7a4e44", "#4e3a3e"], e: [0, 4, 10, 20, 40] }, sat: 0.82 } },
};

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const smooth = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
const lam = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const LIGHT = -2.1;

// ---------------- el sitio ----------------
export const PIE = -7;   // pie del acantilado
export const ORILLA = 7; // la orilla del mar
export const FRENTE_GR = 8; // primera fila griega
/** altura del acantilado (x < PIE): sube muy rápido, con barrancos */
const monte = (x: number, z: number) => {
  const d = PIE - x;
  if (d <= 0) return 0;
  const base = Math.min(170, d * 2.4 + d * d * 0.012);
  return base * (0.85 + 0.15 * Math.sin(z * 0.045 + d * 0.03)) + 3 * Math.sin(z * 0.21) * Math.min(1, d / 6);
};
/** el sendero de Anopea: sube por la ladera y baja por detrás de los griegos (en la ladera, x entre -40 y -26) */
export const senderoEn = (u: number): V3 => {
  const z = 260 - u * 380, x = -32 + 6 * Math.sin(u * 9);
  return [x, monte(x, z) + 0.2, z];
};

// ---------------- la gente ----------------
const GR_SKIN = [SKINS[0], SKINS[1], SKINS[2], SKINS[1]];
/** hoplita: casco de bronce con penacho, túnica roja o crema, escudo redondo de bronce y lanza */
const hoplita = (v: number): Outfit => ({
  jacket: v % 3 === 2 ? "#efe3c8" : "#a8262c", pants: "#c98f3e", boots: "#6b4a2a", hat: "greek", spear: true, shield: v % 4 === 3 ? "#b8322f" : "#c98f3e",
  cape: v % 2 ? "#8e1f26" : undefined, skin: GR_SKIN[v % 4], beard: v % 3 === 0 ? "#3a2a1e" : undefined,
});
const LEONIDAS: Outfit = { jacket: "#a8262c", pants: "#c98f3e", boots: "#6b4a2a", hat: "greek_gold", cape: "#b0262c", spear: true, shield: "#e9b949", skin: SKINS[1], beard: "#2a1d16", buttons: "#e8c45a" };
const PERS_COL = ["#6a3a96", "#d9a441", "#2f6fae", "#c0503a", "#3f8a5a", "#efe3c8"];
const persa = (v: number): Outfit => ({
  jacket: PERS_COL[v % 6], pants: v % 2 ? "#e8dcc0" : "#7a5a3a", boots: "#4a3426", hat: "persian", cap: ["#efe3c8", "#e8c45a", "#d9c27a"][v % 3], spear: true,
  skin: [SKINS[1], SKINS[3], SKINS[2]][v % 3], beard: "#2a1d16", shield: v % 3 === 0 ? "#b89a5a" : undefined,
});
/** los Inmortales: túnicas blancas y doradas, tiara dorada */
const inmortal = (v: number): Outfit => ({ ...persa(v), jacket: v % 2 ? "#f1e6cc" : "#e2b84a", pants: "#efe3c8", cap: "#e8c45a", shield: "#d9c27a" });
const XERXES: Outfit = { jacket: "#5b2a86", pants: "#e8c45a", boots: "#3a2a20", hat: "crown", beard: "#1a1410", skin: SKINS[2], buttons: "#e8c45a", cape: "#a8262c" };
export const XERXES_EN = { x: 0.5, z: 12.5 };

/** la falange: 12 filas de ancho que llenan el paso, 6 de fondo */
const FALANGE = (() => {
  const out: { x: number; z: number; v: number; i: number; fila: number }[] = [];
  let i = 0;
  for (let r = 0; r < 6; r++) for (let c = 0; c < 12; c++) {
    const x = PIE + 1.2 + c * 1.12 + (hh(i, 1) - 0.5) * 0.2;
    if (Math.abs(x - 0.6) < 0.7 && r === 0) { i++; continue; } // el hueco de Leónidas
    out.push({ x, z: FRENTE_GR - 0.4 - r * 1.15 + (hh(i, 2) - 0.5) * 0.2, v: (i * 7 + (i >> 3)) % 12, i, fila: r }); i++;
  }
  return out;
})();
const grid = (x0: number, x1: number, z0: number, z1: number, step: number, seed: number) => {
  const out: { x: number; z: number }[] = [];
  let i = 0;
  for (let z = z0; z <= z1; z += step) for (let x = x0; x <= x1; x += step) {
    out.push({ x: x + (hh(i, seed) - 0.5) * step * 0.6, z: z + (hh(i, seed + 1) - 0.5) * step * 0.6 }); i++;
  }
  return out;
};
/** primeras filas persas como tarjetas (las de los planos de cerca) */
const PERSAS_CERCA = grid(PIE + 1, ORILLA - 1, 0, 9, 1.25, 7).map((p, i) => ({ ...p, v: (i * 5 + 3) % 12, i }));
const CAIDOS = Array.from({ length: 60 }, (_, k) => ({ x: PIE + 1 + hh(k, 70) * 12, z: FRENTE_GR + 1.6 + hh(k, 71) * 16, rot: hh(k, 72) * 6.28, v: k, orden: hh(k, 73) }));
const FLECHAS = Array.from({ length: 160 }, (_, k) => ({ x: PIE + 0.6 + hh(k, 60) * 13, z: -6 + hh(k, 61) * 30, i: k, lean: (hh(k, 64) < 0.5 ? -1 : 1) * (0.25 + hh(k, 66) * 0.5), fire: hh(k, 65) < 0.35 }));
const HUMO = [[-3, 22], [4, 40], [-2, 70], [3, 110], [-4, 150], [2, 210], [12, -12]].map(([x, z], i) => ({ x, z, i }));
const BARCOS = Array.from({ length: 11 }, (_, k) => ({ x: 140 + (k % 4) * 38 + hh(k, 90) * 20, z: 60 + Math.floor(k / 4) * 55 + hh(k, 91) * 30, v: k }));

// ---------------- dibujos propios ----------------
const llama = (p: Pen, v: number, cx: number, by: number, s: number) => {
  const j = [0, 1, 2].map((k) => Math.sin(v * 2.1 + k * 1.7) * 0.18);
  p.poly([[cx - 26 * s, by], [cx - 30 * s, by - 50 * s], [cx - 8 * s, by - (110 + 30 * j[0]) * s], [cx + 6 * s, by - 60 * s], [cx + 18 * s, by - (95 + 30 * j[1]) * s], [cx + 30 * s, by - 40 * s], [cx + 26 * s, by]], "#ff7a1a", 0);
  p.poly([[cx - 14 * s, by], [cx - 14 * s, by - 40 * s], [cx, by - (75 + 25 * j[2]) * s], [cx + 14 * s, by - 38 * s], [cx + 14 * s, by]], "#ffd84a", 0);
};
const flechaDraw = (fuego: boolean, v: number) => (p: Pen) => {
  p.band([[64, 256], [64, 70]], "#3a2618", 4, 1.5, "butt");
  for (const s of [-1, 1]) p.poly([[64, 70], [64 + s * 16, 52], [64 + s * 16, 92], [64, 104]], fuego ? "#2a201c" : "#e9e2d0", 2);
  if (fuego) llama(p, v, 64, 236, 0.5);
};
const humoDraw = (p: Pen) => {
  const g = p.g;
  for (const [x, y, r, a, c] of [[128, 140, 110, 0.62, "58,48,48"], [96, 120, 70, 0.45, "84,72,70"], [160, 110, 76, 0.45, "70,60,60"], [128, 90, 60, 0.4, "104,92,88"]] as const) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(0.6, `rgba(${c},${a * 0.6})`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  }
};
/** antorcha: un palo con una llama (tarjeta 128 x 256) */
const antorchaDraw = (v: number) => (p: Pen) => { p.band([[64, 256], [64, 150]], "#4a3020", 6, 2, "butt"); llama(p, v, 64, 160, 0.9); };
/** trirreme de lado (tarjeta ancha 2000 x 1400, línea de flotación en WG - 300) */
const trirremeDraw = (v: number) => (p: Pen) => {
  const G = WG - 300, vela = ["#efe3c8", "#d9a441", "#c0503a"][v % 3];
  p.band([[1000, G - 120], [1000, G - 900]], "#5a3a22", 18, 4);
  p.poly([[700, G - 860], [1300, G - 860], [1330, G - 360], [670, G - 360]], vela, 10);
  p.band([[690, G - 610], [1310, G - 610]], "#8e1f26", 26, 2);
  for (let k = 0; k < 16; k++) { const x = 420 + k * 72; p.band([[x, G - 40], [x - 70, G + 150]], "#3a2618", 9, 2); }
  p.poly([[260, G - 160], [1680, G - 160], [1800, G - 300], [1760, G - 40], [1560, G + 30], [430, G + 30], [300, G - 40], [180, G - 90]], "#3a2416", 12);
  p.band([[300, G - 110], [1700, G - 110]], "#c98f3e", 14, 2);
  p.ell(1680, G - 70, 26, 18, "#f7f3ea", 6); p.dot(1680, G - 70, 9, "#141018");
};

// ---------------- brasas (de la plantilla de Alejandro) ----------------
const EMB = { n: 6000, b: 30, h: 9 };
const EMBER_VS = `
attribute vec4 aSeed; uniform float uT; uniform vec3 uCam; uniform float uPx; varying float vA; varying float vHot;
void main() {
  float B = ${EMB.b.toFixed(1)}, H = ${EMB.h.toFixed(1)};
  vec3 p = position;
  p.y = mod(p.y + uT * (0.35 + 0.9 * aSeed.x), H) + uCam.y - 3.0;
  p.x += sin(uT * (0.6 + aSeed.y) + aSeed.z * 30.0) * 0.6 + uT * 0.45;
  p.z += cos(uT * (0.5 + aSeed.z) + aSeed.w * 30.0) * 0.6;
  p.xz = uCam.xz + mod(p.xz - uCam.xz + 0.5 * B, B) - 0.5 * B;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float big = step(0.8, aSeed.w);
  float sz = mix(0.03, 0.06, aSeed.y) + big * 0.1;
  gl_PointSize = clamp(sz * uPx / max(0.1, -mv.z), 2.0, 90.0);
  float life = (p.y - uCam.y + 3.0) / H;
  vA = smoothstep(0.0, 0.06, life) * (1.0 - smoothstep(0.6, 1.0, life)) * (0.6 + 0.4 * sin(uT * (5.0 + 6.0 * aSeed.x) + aSeed.z * 50.0));
  vA *= smoothstep(0.35, 1.0, -mv.z);
  vHot = aSeed.x;
  gl_Position = projectionMatrix * mv;
}`;
const EMBER_FS = `
uniform float uFade; varying float vA; varying float vHot;
void main() {
  vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0;
  if (r > 1.0) discard;
  float core = exp(-r * r * 4.0) + 0.6 * exp(-r * r * 30.0);
  vec3 c = mix(vec3(1.0, 0.32, 0.05), vec3(1.0, 0.72, 0.28), vHot);
  gl_FragColor = vec4(c * core * vA * uFade * 3.4, 1.0);
}`;

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private skyMat: THREE.ShaderMaterial; private sky: THREE.Mesh;
  private fog = new THREE.Fog("#bccbec", 120, 1500);
  private clouds: THREE.Mesh[] = [];
  private host: Crowd; private hostI: Crowd; private aliados: Crowd;
  private embers = { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uPx: { value: 1000 }, uFade: { value: 0 } };
  private agua: THREE.Mesh; private aguaMat: THREE.MeshLambertMaterial;
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private sph = new THREE.Sphere(); private v = new THREE.Vector3();

  constructor() {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(2400, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);
    const cm = [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud));
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + hh(i, 20), d = 700 + hh(i, 21) * 600, w = 160 + hh(i, 23) * 140;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cm[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.position.set(Math.cos(a) * d, 160 + hh(i, 22) * 280, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- el suelo del paso: tierra pisada y piedras ----
    const tierra = ctex("tierraTerm", 512, 512, (g, r) => {
      g.fillStyle = "#b39a74"; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(110,90,66,0.35)" : "rgba(200,184,150,0.3)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 2 + r() * 8, 1 + r() * 4, r() * 3, 0, 6.3); g.fill(); }
      for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(150,140,120,0.9)"; g.strokeStyle = "rgba(60,48,40,0.6)"; g.lineWidth = 2; g.beginPath(); g.ellipse(r() * 512, r() * 512, 4 + r() * 8, 3 + r() * 5, r() * 3, 0, 6.3); g.fill(); g.stroke(); }
    });
    const suelo = new THREE.Mesh(new THREE.PlaneGeometry(ORILLA + 3 - PIE, 2400).rotateX(-Math.PI / 2), lam({ map: rep(tierra, 3, 500) }));
    suelo.position.set((PIE + ORILLA + 3) / 2, 0, 600); suelo.receiveShadow = true; R.add(suelo);
    const arenaT = ctex("arenaTerm", 256, 256, (g, r) => { g.fillStyle = "#e2cc98"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 400; i++) { g.fillStyle = "rgba(160,130,90,0.25)"; g.fillRect(r() * 256, r() * 256, 2, 2); } });
    const arena = new THREE.Mesh(new THREE.PlaneGeometry(14, 2400).rotateX(-Math.PI / 2), lam({ map: rep(arenaT, 2, 300) }));
    arena.position.set(ORILLA + 6, -0.12, 600); arena.rotation.z = 0; arena.receiveShadow = true; R.add(arena);

    // ---- el acantilado: una malla que sube muy rápido desde el pie del paso ----
    const roca = ctex("rocaTerm", 512, 512, (g, r) => {
      g.fillStyle = "#a08c74"; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 140; i++) { const x = r() * 512, y = r() * 512, w = 30 + r() * 90, h = 14 + r() * 40;
        g.fillStyle = ["#93806a", "#ae9a80", "#8a765f", "#b8a68c"][i % 4]; g.strokeStyle = "rgba(50,38,30,0.55)"; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + 4); g.lineTo(x + w - 6, y + h); g.lineTo(x - 4, y + h - 3); g.closePath(); g.fill(); g.stroke(); }
      for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${70 + r() * 30},${100 + r() * 30},${50 + r() * 20},0.8)`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 6 + r() * 14, 4 + r() * 8, 0, 0, 6.3); g.fill(); }
    });
    {
      const NX = 70, NZ = 160, x0 = PIE + 0.2, x1 = -260, z0 = -500, z1 = 1300;
      const geo = new THREE.PlaneGeometry(1, 1, NX, NZ);
      const pos = geo.attributes.position, uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const u = uv.getX(i), w = uv.getY(i);
        const x = x0 + (x1 - x0) * u ** 1.6, z = z0 + (z1 - z0) * w;
        pos.setXYZ(i, x, monte(x - 0.2, z), z);
        uv.setXY(i, (x0 - x) / 9 + monte(x, z) / 9, z / 9);
      }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, lam({ map: rep(roca, 1, 1), side: THREE.DoubleSide }));
      (m.material as THREE.MeshLambertMaterial).map!.wrapS = THREE.RepeatWrapping; (m.material as THREE.MeshLambertMaterial).map!.wrapT = THREE.RepeatWrapping;
      m.castShadow = true; m.receiveShadow = true; R.add(m);
      // matorrales y pinos en la ladera
      const pinoM = lam({ color: "#4f7a3a" }), troncoM = lam({ color: "#6a4a30" });
      for (let k = 0; k < 220; k++) {
        const d = 6 + hh(k, 40) ** 1.5 * 70, z = -200 + hh(k, 41) * 900, x = PIE - d, y = monte(x, z), s = 1.6 + hh(k, 42) * 2.2;
        const c = new THREE.Mesh(new THREE.ConeGeometry(s * 0.55, s * 1.6, 7), pinoM); c.position.set(x, y + s * 0.95, z); c.castShadow = true; R.add(c);
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, s * 0.4, 5), troncoM); tr.position.set(x, y + s * 0.2, z); R.add(tr);
      }
    }
    // ---- el muro de los focidios, a lo ancho del paso, detrás de la falange ----
    {
      const muroT = ctex("muroTerm", 512, 256, (g, r) => {
        g.fillStyle = "#8a7a64"; g.fillRect(0, 0, 512, 256);
        for (let y = 0; y < 256; y += 36) for (let x = -(y % 72); x < 512; x += 64 + r() * 20) {
          g.fillStyle = ["#c2b08e", "#b3a080", "#cdbd9c", "#a8957a"][Math.floor(r() * 4)]; g.strokeStyle = "rgba(50,40,32,0.7)"; g.lineWidth = 3;
          g.beginPath(); g.roundRect(x + 2, y + 2, 60 + r() * 14, 32, 8); g.fill(); g.stroke();
        }
      });
      const mm = lam({ map: rep(muroT, 3, 1) });
      const muro = new THREE.Mesh(new THREE.BoxGeometry(ORILLA - PIE + 2, 1.7, 1.2), mm);
      muro.position.set((PIE + ORILLA) / 2, 0.85, -2.5); muro.castShadow = true; muro.receiveShadow = true; R.add(muro);
      for (let k = 0; k < 9; k++) { const p = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35 + hh(k, 50) * 0.3), mm); p.position.set(PIE + hh(k, 51) * 14, 0.25, -1.4 + hh(k, 52) * 0.8); p.castShadow = true; R.add(p); }
    }
    // ---- el mar ----
    const olas = ctex("marTerm", 512, 512, (g, r) => {
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 160; i++) { const x = r() * 512, y = r() * 512, w = 20 + r() * 60; g.strokeStyle = `rgba(255,255,255,0)`; g.fillStyle = `rgba(${r() < 0.5 ? "190,220,235" : "120,160,190"},0.55)`; g.beginPath(); g.ellipse(x, y, w, 2 + r() * 2, 0, 0, 6.3); g.fill(); }
    });
    this.aguaMat = new THREE.MeshLambertMaterial({ color: untone("#2f86a8"), map: rep(olas, 220, 220) });
    this.agua = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), this.aguaMat);
    this.agua.position.set(ORILLA + 1500, -0.35, 400); this.agua.receiveShadow = true; R.add(this.agua);
    // ---- montañas lejanas, al otro lado del golfo, sin nieve y con bruma ----
    const peakM = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
    const ROCK = new THREE.Color("#7c7480"), HAZE = new THREE.Color("#b8c2d4"), SUNL = new THREE.Vector3(0.55, 0.6, -0.58).normalize(), nv = new THREE.Vector3();
    for (let k = 0; k < 26; k++) {
      const a = -0.9 + (k / 26) * 2.4, d = 1300 + hh(k, 31) * 500, h = 160 + hh(k, 32) * 220, r = h * (0.9 + hh(k, 33) * 0.5);
      const geo = new THREE.ConeGeometry(r, h, 18, 6).toNonIndexed(), pos = geo.attributes.position, col: number[] = [];
      for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), q = Math.atan2(z, x), up = (y + h / 2) / h; const n = 1 + 0.2 * Math.sin(q * 5 + k) * Math.sin(up * 7 + q * 3); pos.setXYZ(i, x * n, y, z * n); }
      geo.computeVertexNormals();
      for (let i = 0; i < pos.count; i += 3) {
        nv.set(geo.attributes.normal.getX(i), geo.attributes.normal.getY(i), geo.attributes.normal.getZ(i));
        const c = ROCK.clone().multiplyScalar(nv.dot(SUNL) > 0.05 ? 1.15 : 0.8).lerp(HAZE, 0.45 + 0.2 * (d - 1300) / 500);
        for (let j = 0; j < 3; j++) col.push(c.r, c.g, c.b);
      }
      geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      const m = new THREE.Mesh(geo, peakM);
      m.position.set(Math.cos(a) * d + 300, h / 2 - 8, Math.sin(a) * d + 300); R.add(m);
    }
    // ---- multitudes instanciadas: el ejército persa que llena el paso y los aliados griegos detrás del muro ----
    const pAt = atlas(Array.from({ length: 12 }, (_, i) => persa(i)), LIGHT);
    const iAt = atlas(Array.from({ length: 8 }, (_, i) => inmortal(i)), LIGHT);
    const gAt = atlas(Array.from({ length: 8 }, (_, i) => hoplita(i)), LIGHT);
    this.host = new Crowd(R, pAt, grid(PIE + 0.8, ORILLA + 4, 22, 1400, 0.78, 40), 1.7);
    this.hostI = new Crowd(R, iAt, grid(PIE + 0.8, ORILLA - 0.5, 10, 22, 0.8, 41), 2.1);
    this.aliados = new Crowd(R, gAt, grid(PIE + 0.8, ORILLA - 0.8, -60, -4, 1.0, 50), 2.3);
    // ---- brasas alrededor de la cámara en la batalla final ----
    {
      const N = EMB.n, pos = new Float32Array(N * 3), sd = new Float32Array(N * 4);
      for (let i = 0; i < N; i++) { pos.set([hh(i, 90) * EMB.b, hh(i, 91) * EMB.h, hh(i, 92) * EMB.b], i * 3); sd.set([hh(i, 93), hh(i, 94), hh(i, 95), hh(i, 96)], i * 4); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("aSeed", new THREE.BufferAttribute(sd, 4));
      const mat = new THREE.ShaderMaterial({ uniforms: this.embers, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: EMBER_VS, fragmentShader: EMBER_FS });
      const pts = new THREE.Points(geo, mat);
      pts.frustumCulled = false; pts.layers.set(NOINK); pts.renderOrder = 5;
      const u = this.embers.uPx;
      pts.onBeforeRender = (r, _s, c) => { const rt = r.getRenderTarget(), h = rt ? rt.height : r.domElement.height; u.value = h / (2 * Math.tan(THREE.MathUtils.degToRad((c as THREE.PerspectiveCamera).fov) / 2)); };
      R.add(pts);
    }
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(e: Estado, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = e.t, { L, K } = LK[e.luz];
    const c = e.cam;
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = c.pos[1] > 30 ? 1 : 0.2; cam.far = 5000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    // sol fijo en el mundo por luz: de día alto por el mar (sureste), al atardecer bajo por el oeste (detrás del monte)
    const az = e.luz === "tarde" ? 0.25 : e.luz === "batalla" ? 0.9 : 0.6, el = THREE.MathUtils.degToRad(L.el);
    const sunDir = V(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).normalize();
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 120);
    this.sun.position.copy(focus).addScaledVector(sunDir, 300); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 700; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce);
    TONE.uSat.value = e.luz === "batalla" ? 0.8 : 0.95;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const ee = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(ee[1], ee[2], ee[3], ee[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color);
    const up = smooth((c.pos[1] - 5) / 300);
    this.fog.near = THREE.MathUtils.lerp(e.luz === "batalla" ? 50 : 90, 400, up); this.fog.far = THREE.MathUtils.lerp(e.luz === "batalla" ? 700 : 1300, 2600, up);
    scene.fog = this.fog; scene.background = null;
    for (const m of this.clouds) m.quaternion.copy(cam.quaternion);
    this.aguaMat.color.copy(untone(e.luz === "tarde" ? "#3a5f86" : e.luz === "batalla" ? "#3e6478" : "#2f86a8"));
    if (this.aguaMat.map) this.aguaMat.map.offset.set(t * 0.004, t * 0.002);
    this.embers.uT.value = t; this.embers.uCam.value.copy(cam.position);
    this.embers.uFade.value = e.luz === "batalla" ? 1 - smooth((c.pos[1] - 8) / 22) : 0;
    // el ejército persa avanza con su frente; los Inmortales van delante solo cuando atacan ellos
    const avance = e.frente - 10;
    this.host.shift.value.set(0, 0, avance + Math.sin(t * 0.8) * 0.15);
    this.hostI.mesh.visible = e.inmortales; this.hostI.shift.value.set(0, 0, avance);
    this.aliados.mesh.visible = e.aliados > 0.01; this.aliados.shift.value.set(0, 0, -(1 - e.aliados) * 70);

    // ---- personajes como tarjetas ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const light = light2D(sunDir, right);
    const st: Stage = { places: [], fx: [] };
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const lidAt = (i: number) => {
      let s = Math.round(-60 * hh(i, 9));
      for (let n = 0; s <= f && n < 80; n++) { const k = f - s; if (k >= 0 && k < 4) return [0.5, 1, 1, 0.5][k]; s += Math.round(15 + 54 * hh(i * 31 + n, 13)); }
      return 0;
    };
    const visible = (x: number, y: number, z: number, r: number) => this.frustum.intersectsSphere(this.sph.set(this.v.set(x, y, z), r));
    const persona = (who: string, o: Outfit, x: number, y: number, z: number, opts: Parameters<typeof bodyFront>[2], i: number, contacto = true) => {
      if (!visible(x, y + 1.1, z, 3.5)) return;
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z));
      if (d < 2.4) return;
      const [w, h, k] = tier(d), near = d < 16;
      const o2 = { ...opts, light, seed: (i * 5 + 3) % 7 + 1, blink: near ? lidAt(i) : 0 };
      if (!near) o2.expr = opts.expr === "shout" ? "shout" : "neutral";
      st.places.push({ key: `${who}|${JSON.stringify(o2)}`, x, y, z, size: [w, h, k], draw: (p) => bodyFront(p, o, o2) });
      if (contacto && d < 60 && e.luz !== "tarde") blob(st, sunDir, x, y, z);
    };
    const ancho = (key: string, x: number, y: number, z: number, scale: number, draw: (p: Pen) => void, mirror = false) => {
      if (!visible(x, y + 1.5 * scale, z, 5 * scale)) return;
      const d = cam.position.distanceTo(this.v.set(x, y + 1.4 * scale, z)) / scale, [w, h, k] = tierW(d);
      st.places.push({ key: `${key}|${w}`, x, y, z, size: [w, h, k], wide: true, scale, mirror, draw });
    };
    const q = (v: number) => Math.round(v * 8) / 8;

    // la falange y Leónidas: la primera fila empuja con las lanzas; con el grito alzan las armas (primero la primera fila)
    if (e.griegos) {
      const empuje = e.frente < FRENTE_GR + 3 ? 1 : 0;
      for (const s of FALANGE) {
        if (e.aliados < 0.5 && s.fila >= 4) continue; // solo quedan los trescientos (menos filas)
        const r0 = s.fila * 0.12 + hh(s.i, 21) * 0.25;
        const alza = q(smooth((e.grito - r0) / 0.35));
        const lanza = empuje && s.fila < 2 ? q(0.5 + 0.5 * Math.sin(t * 5 + s.i)) * 0.6 : 0;
        const ex: Expr = alza > 0.5 ? "shout" : empuje && s.fila === 0 ? "stern" : s.i % 3 === 0 ? "neutral" : "stern";
        persona(`h${s.v}`, hoplita(s.v), s.x, 0, s.z, { mode: "stand", expr: ex, facing: 0, raise: Math.max(alza, lanza) }, s.i + 10);
      }
      persona("leonidas", LEONIDAS, 0.6, 0, FRENTE_GR + 0.2, { mode: "stand", expr: e.grito > 0.3 ? "shout" : "stern", facing: 0, raise: q(smooth(e.grito / 0.4)) }, 1);
    }
    // las primeras filas persas (o los Inmortales) delante de su multitud
    for (const s of PERSAS_CERCA) {
      const z = e.frente + s.z;
      const choca = s.z < 1.5 && e.frente < FRENTE_GR + 3;
      const o = e.inmortales ? inmortal(s.v) : persa(s.v);
      persona(`${e.inmortales ? "i" : "p"}${s.v}`, o, s.x, 0, z + (choca ? Math.sin(t * 4 + s.i) * 0.15 : 0),
        { mode: choca ? "stand" : "march", phase: q((t * 1.05 + s.i * 0.13) % 1), expr: choca ? "shout" : s.i % 4 === 0 ? "stern" : "neutral", facing: 0, lift: 40, raise: choca ? 0.5 : 0 }, s.i + 1000, false);
    }
    // Jerjes en su carro delante de su ejército
    if (e.xerxes) {
      const xo = { expr: "stern" as Expr, light, seed: 6, blink: lidAt(3), look: 0 };
      ancho(`xerxes|${JSON.stringify(xo)}`, XERXES_EN.x, 0, XERXES_EN.z, 1, (p) => chariotFront(p, XERXES, xo));
    }
    // la columna de antorchas por el sendero de la montaña
    if (e.sendero > 0) {
      for (let k = 0; k < 70; k++) {
        const u = e.sendero - k * 0.003;
        if (u < 0 || u > 1) continue;
        const [x, y, z] = senderoEn(u);
        const o = persa(k % 12);
        persona(`ps${k % 12}`, o, x, y, z, { mode: "march", phase: q((t * 1.1 + k * 0.21) % 1), expr: "neutral", facing: 0, lift: 30 }, 2000 + k, false);
        st.fx.push({ key: `antorcha|${(Math.floor(f / 3) + k) % 4}`, cw: 128, ch: 256, draw: antorchaDraw((Math.floor(f / 3) + k) % 4), x: x + 0.35, y: y + 1.5, z, w: 0.45, h: 0.9 });
      }
    }
    // caídos en el paso
    const nCaidos = Math.floor(CAIDOS.length * e.caidos);
    for (const b of CAIDOS.slice(0, nCaidos)) {
      const o = b.v % 4 ? persa(b.v) : hoplita(b.v);
      st.fx.push({ key: `caido|${b.v % 8}`, cw: 300, ch: 500, draw: (p) => { p.g.scale(0.5, 0.5); bodyFront(p, o, { mode: "fall", expr: "dazed", light: LIGHT, seed: (b.v % 7) + 1 }); }, x: b.x, y: 0.03, z: b.z, w: 1.3, h: 2.16, flat: true, rot: b.rot });
    }
    // flechas clavadas (desde el segundo día) y humo (en la batalla final)
    if (e.caidos > 0.3) for (const a of FLECHAS) {
      const da = cam.position.distanceTo(this.v.set(a.x, 0.4, a.z));
      if (da > 40 || da < 2.5) continue;
      const fuego = a.fire && e.luz === "batalla", v = fuego ? (Math.floor(f / 2) + a.i) % 4 : 0;
      st.fx.push({ key: `flecha|${fuego}|${v}`, cw: 128, ch: 256, draw: flechaDraw(fuego, v), x: a.x, y: 0, z: a.z, w: 0.34, h: 0.68, lean: a.lean });
    }
    if (e.luz === "batalla") for (const sm of HUMO) for (let k = 0; k < 6; k++) {
      const u = (t * 0.09 + k / 6 + sm.i * 0.13) % 1, sz = 4 + u * 16;
      if (cam.position.distanceTo(this.v.set(sm.x - u * 6, 2 + u * 34, sm.z + u * 4)) < sz * 1.6) continue;
      st.fx.push({ key: "humo", cw: 256, ch: 256, draw: humoDraw, x: sm.x - u * 6, y: 2 + u * 34, z: sm.z + u * 4, w: sz, h: sz, soft: true });
    }
    // la flota griega en el mar
    if (e.flota) for (const b of BARCOS) {
      const balanceo = Math.sin(t * 1.3 + b.v) * 0.25;
      ancho(`trirreme|${b.v % 3}`, b.x, -0.35 + balanceo * 0.3, b.z + t * 0.6, 4, trirremeDraw(b.v), b.v % 2 === 0);
    }

    let ai = 0;
    for (const p of st.places) {
      const a = this.actor(ai++), [w, h, k] = p.size, s = p.scale ?? 1;
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.geometry = p.wide ? WIDE : BODY;
      a.mesh.visible = true; a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - p.x, cam.position.z - p.z), 0);
      a.mesh.scale.set(p.mirror ? -s : s, s, s);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    for (const p of st.fx) {
      if (!visible(p.x, p.y, p.z, Math.max(p.w, p.h))) continue;
      const fx = this.fx(fi++);
      fx.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      fx.use(!!p.soft); fx.mesh.visible = true; fx.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) fx.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else {
        const yaw = Math.atan2(cam.position.x - p.x, cam.position.z - p.z);
        fx.mesh.rotation.order = "YXZ"; fx.mesh.rotation.set(0, yaw, p.lean ?? 0);
        if (p.soft) fx.mesh.quaternion.copy(cam.quaternion);
        if (p.lean !== undefined) { const hl = p.h / 2, o = -Math.sin(p.lean) * hl; fx.mesh.position.set(p.x + o * Math.cos(yaw), Math.cos(p.lean) * hl, p.z - o * Math.sin(yaw)); }
      }
      fx.mesh.scale.set(p.w, p.h, 1);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (let i = 0; i < ai; i++) this.actors[i].bind();
    for (let i = 0; i < fi; i++) this.fxs[i].bind();
    return focus;
  }
}
