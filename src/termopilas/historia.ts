// Qué pasa en cada segundo del short de las Termópilas: cámara, luz, ejércitos, grito y flota, atado a la voz.
// Gramática de cámara de la skill: nunca quieta, deslizamientos suaves, cámara lenta en el momento fuerte.
import { Estado, Luz, V3, FRENTE_GR, XERXES_EN, senderoEn } from "./3d/mundo";
import { IDS, IdEscena, LINEA, S0, enPalabra, FPS_VIDEO } from "./linea";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ss = (x: number) => { const u = clamp01(x); return u * u * u * (u * (u * 6 - 15) + 10); };
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
export const TOTAL_S = LINEA.total / FPS_VIDEO;
const fin = (id: IdEscena) => { const i = IDS.indexOf(id); return i < IDS.length - 1 ? S0[IDS[i + 1]] : TOTAL_S; };

type Llave = { t: number; pos: V3; look: V3; fov: number };
const camara = (ll: Llave[], t: number) => {
  if (t <= ll[0].t) return ll[0];
  for (let i = 1; i < ll.length; i++) if (t <= ll[i].t) {
    const a = ll[i - 1], b = ll[i], u = ss((t - a.t) / Math.max(0.01, b.t - a.t));
    return { t, pos: lerp3(a.pos, b.pos, u), look: lerp3(a.look, b.look, u), fov: lerp(a.fov, b.fov, u) };
  }
  return ll[ll.length - 1];
};

// ---------------- momentos clave ----------------
const T_INMORTALES = enPalabra("inmortales", "inmortales,");
const T_CHOQUE = T_INMORTALES + 0.3;
const T_QUEDA = enPalabra("leonidas", "queda");
const T_SALAMINA = enPalabra("final", "salamina.");
/** cámara lenta en el choque con los Inmortales: el reloj del mundo va al 25 % */
const LENTA = { a: T_CHOQUE - 0.3, b: T_CHOQUE + 1.4, k: 0.25 };
export const relojMundo = (t: number) => {
  const r = (x: number) => (x < LENTA.a ? x : x < LENTA.b ? LENTA.a + (x - LENTA.a) * LENTA.k : LENTA.a + (LENTA.b - LENTA.a) * LENTA.k + (x - LENTA.b));
  return r(t);
};

type Plano = { id: IdEscena; luz: Luz; dof: number; cam: (t: number) => Llave; mundo: (t: number) => Partial<Estado> };
const PLANOS: Plano[] = [
  { // 7.000 contra más de 100.000: detrás de la falange, el paso lleno de persas hasta el horizonte
    id: "gancho", luz: "dia", dof: 0,
    cam: (t) => camara([{ t: S0.gancho, pos: [2.5, 17, -24], look: [0, 0, 42], fov: 55 }, { t: fin("gancho"), pos: [2.2, 14, -17], look: [0, 0, 46], fov: 53 }], t),
    mundo: () => ({ frente: 11, aliados: 1 }),
  },
  { // Jerjes de frente en su carro; la cámara pasa junto a él, sube y se va hacia atrás: su ejército no termina
    id: "jerjes", luz: "dia", dof: 0.9,
    cam: (t) => camara([
      { t: S0.jerjes, pos: [XERXES_EN.x + 0.15, 2.4, XERXES_EN.z - 6.4], look: [XERXES_EN.x, 2.6, XERXES_EN.z], fov: 40 },
      { t: S0.jerjes + 0.5, pos: [XERXES_EN.x + 0.1, 2.4, XERXES_EN.z - 5.8], look: [XERXES_EN.x, 2.6, XERXES_EN.z], fov: 40 },
      { t: enPalabra("jerjes", "persia,"), pos: [XERXES_EN.x + 3.3, 3.2, XERXES_EN.z + 3], look: [-0.5, 2.2, XERXES_EN.z + 16], fov: 46 },
      { t: fin("jerjes") - 0.2, pos: [0, 62, XERXES_EN.z - 90], look: [0, 0, 260], fov: 58 },
      { t: fin("jerjes"), pos: [0, 63, XERXES_EN.z - 92], look: [0, 0, 260], fov: 58 },
    ], t),
    mundo: () => ({ frente: 16, aliados: 1, xerxes: true, griegos: false }),
  },
  { // el paso desde el aire: el acantilado, el mar y la falange cerrando el hueco
    id: "paso", luz: "dia", dof: 0,
    cam: (t) => camara([
      { t: S0.paso, pos: [70, 95, -95], look: [0, 0, 30], fov: 50 },
      { t: enPalabra("paso", "montaña"), pos: [42, 46, -42], look: [-4, 4, 14], fov: 50 },
      { t: fin("paso"), pos: [26, 22, -18], look: [-1, 1, 10], fov: 50 },
    ], t),
    mundo: () => ({ frente: 13, aliados: 1 }),
  },
  { // el pasillo desde arriba: los dos frentes se tocan y solo pelean los de delante
    id: "pasillo", luz: "dia", dof: 0,
    cam: (t) => camara([
      { t: S0.pasillo, pos: [0.4, 36, 0], look: [0.3, 0, 10], fov: 52 },
      { t: fin("pasillo"), pos: [0.5, 21, 4.5], look: [0.4, 0, 10.5], fov: 50 },
    ], t),
    mundo: (t) => ({ frente: lerp(12, FRENTE_GR + 1.4, ss((t - S0.pasillo) / 1.2)), aliados: 1, caidos: 0.12 }),
  },
  { // a ras de suelo entre la primera fila: cargan los Inmortales y chocan (cámara lenta)
    id: "inmortales", luz: "dia", dof: 0.7,
    cam: (t) => camara([
      { t: S0.inmortales, pos: [12.5, 2.0, 15], look: [-1, 2, 9.5], fov: 40 },
      { t: T_CHOQUE, pos: [12, 1.9, 11.5], look: [-2, 2, 8.6], fov: 36 },
      { t: fin("inmortales"), pos: [12.5, 2.6, 12.5], look: [-2, 1.8, 8.8], fov: 40 },
    ], t),
    mundo: (t) => ({ frente: lerp(26, FRENTE_GR + 1.4, ss((t - S0.inmortales) / Math.max(0.6, T_CHOQUE - S0.inmortales))), inmortales: true, aliados: 1,
      caidos: lerp(0.3, 0.75, ss((t - T_CHOQUE) / 2)) }),
  },
  { // al atardecer: una columna de antorchas persas sube por el sendero secreto de la montaña
    id: "sendero", luz: "tarde", dof: 0.4,
    cam: (t) => {
      const u = senderoU(t), [x, y, z] = senderoEn(u - 0.05), [hx, hy, hz] = senderoEn(u);
      return { t, pos: [x + 4, y + 2.6, z + 2] as V3, look: [hx, hy + 1.2, hz] as V3, fov: 50 };
    },
    mundo: (t) => ({ frente: 26, aliados: 1, caidos: 0.75, sendero: senderoU(t) }),
  },
  { // Leónidas de frente; la cámara pasa por delante y se mete entre sus hombres, que alzan las lanzas y gritan;
    // luego sube: quedan pocos, y los aliados se van por detrás
    id: "leonidas", luz: "dia", dof: 0.9,
    cam: (t) => camara([
      { t: S0.leonidas, pos: [0.75, 2.05, FRENTE_GR + 4.6], look: [0.6, 2.2, FRENTE_GR], fov: 40 },
      { t: S0.leonidas + 0.6, pos: [0.7, 2.05, FRENTE_GR + 4.2], look: [0.6, 2.2, FRENTE_GR], fov: 40 },
      { t: T_QUEDA, pos: [-2.6, 2.2, FRENTE_GR - 1.6], look: [0.4, 1.8, -6], fov: 44 },
      { t: fin("leonidas") - 0.2, pos: [0, 26, FRENTE_GR + 16], look: [0, 0, -4], fov: 52 },
      { t: fin("leonidas"), pos: [0, 26.5, FRENTE_GR + 16.5], look: [0, 0, -4], fov: 52 },
    ], t),
    mundo: (t) => ({ frente: 30, aliados: 1 - ss((t - T_QUEDA + 1.2) / 2.5), grito: ss((t - T_QUEDA + 0.2) / 0.9), caidos: 0.75 }),
  },
  { // la última batalla, con humo y brasas; la cámara sube y se gira al mar: la flota griega
    id: "final", luz: "batalla", dof: 0.5,
    cam: (t) => camara([
      { t: S0.final, pos: [4, 1.7, 3.5], look: [0, 2.2, 14], fov: 48 },
      { t: S0.final + 1.6, pos: [4.6, 2.2, 2.4], look: [0, 2.0, 14], fov: 50 },
      { t: T_SALAMINA - 0.6, pos: [30, 40, -16], look: [160, 0, 110], fov: 50 },
      { t: TOTAL_S, pos: [34, 42, -10], look: [170, 0, 125], fov: 48 },
    ], t),
    mundo: (t) => ({ frente: FRENTE_GR + 1.3, aliados: 0, caidos: 1, grito: 0.0, flota: t > T_SALAMINA - 3 }),
  },
];
function senderoU(t: number) { return lerp(0.12, 0.62, (t - S0.sendero) / Math.max(1, fin("sendero") - S0.sendero)); }

const planoEn = (t: number) => {
  let p = PLANOS[0];
  for (const q of PLANOS) if (t >= S0[q.id] - 1e-6) p = q;
  return p;
};
export const desenfoqueEn = (t: number) => planoEn(t).dof * 12;

/** sacudida corta en los golpes */
const sacudida = (t: number, golpes: number[], k: number) => {
  let s = 0;
  for (const g of golpes) { const d = t - g; if (d >= 0 && d < 0.25) s += k * (1 - d / 0.25) * (Math.floor(d * 30) % 2 ? -1 : 1); }
  return s;
};

export const estadoEn = (t: number): Estado => {
  const p = planoEn(t), c = p.cam(t);
  const s = sacudida(t, [S0.gancho, T_CHOQUE, T_QUEDA], 0.08);
  const dr = 0.05 * Math.sin(t * 0.7);
  const base: Estado = { cam: { pos: [c.pos[0] + s, c.pos[1] + dr + s * 0.5, c.pos[2]], look: c.look, fov: c.fov, roll: s * 0.03 }, luz: p.luz, t: relojMundo(t),
    frente: 12, inmortales: false, grito: 0, aliados: 1, caidos: 0, sendero: 0, xerxes: false, flota: false, griegos: true };
  return { ...base, ...p.mundo(t) };
};
