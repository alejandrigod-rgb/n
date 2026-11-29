// Qué pasa en el mundo en cada segundo: cámara, tanque, ola, gente y Nyxar, atado a las palabras de la voz.
import { Estado, ExprNyxar, V3 } from "./3d/mundo";
import { IDS, IdEscena, LINEA, S0, enPalabra, FPS_VIDEO } from "./linea";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ss = (x: number) => { const u = clamp01(x); return u * u * u * (u * (u * 6 - 15) + 10); };
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
export const TOTAL_S = LINEA.total / FPS_VIDEO;
const fin = (id: IdEscena) => { const i = IDS.indexOf(id); return i < IDS.length - 1 ? S0[IDS[i + 1]] : TOTAL_S; };

type Llave = { t: number; pos: V3; look: V3; fov: number };
/** cámara: deslizamientos suaves entre llaves (smootherstep), nunca quieta */
const camara = (ll: Llave[], t: number) => {
  if (t <= ll[0].t) return ll[0];
  for (let i = 1; i < ll.length; i++) if (t <= ll[i].t) {
    const a = ll[i - 1], b = ll[i], u = ss((t - a.t) / (b.t - a.t));
    return { t, pos: lerp3(a.pos, b.pos, u), look: lerp3(a.look, b.look, u), fov: lerp(a.fov, b.fov, u) };
  }
  return ll[ll.length - 1];
};
/** sacudida de impacto: cambia de signo cada fotograma y se apaga en ~7 fotogramas de 30 fps */
const sacudida = (t: number, golpes: number[], k = 1) => {
  let s = 0;
  for (const g of golpes) { const d = t - g; if (d >= 0 && d < 0.25) s += k * (1 - d / 0.25) * (Math.floor(d * 30) % 2 ? -1 : 1); }
  return s;
};

/** punto en el suelo delante de la cámara (d metros hacia donde mira, lado metros a la derecha): Nyxar siempre en cuadro */
const delante = (c: Llave, d: number, lado: number): V3 => {
  let fx = c.look[0] - c.pos[0], fz = c.look[2] - c.pos[2];
  const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
  return [c.pos[0] + fx * d - fz * lado, 0, c.pos[2] + fz * d + fx * lado];
};

// ---------------- momentos clave ----------------
const T_REVIENTA = enPalabra("revienta", "reventó.");
const T_MARRON = enPalabra("fugas", "marrón,");
const T_ESPESO = enPalabra("frio", "espesó");
/** segundos de ola "virtual" del gancho (la ola ya en marcha, congelada casi) */
const olaEn = (t: number) => {
  if (t < S0.tanque) return 1.5 + (t - S0.gancho) * 0.15;
  return t >= T_REVIENTA ? t - T_REVIENTA : -1;
};

// ---------------- planos ----------------
type Plano = { id: IdEscena; cam: (t: number) => Llave; nyx?: (t: number, c: Llave) => { pos: V3; expr: ExprNyxar; escala?: number } | null; dof: number };
const PLANOS: Plano[] = [
  { // el dato en el fotograma 0: la ola ya encima de la calle y Nyxar con los brazos arriba
    id: "gancho", dof: 0.9,
    cam: (t) => camara([
      { t: S0.gancho, pos: [40, 1.7, 2.5], look: [8, 5, -6], fov: 54 },
      { t: fin("gancho"), pos: [38.5, 1.65, 2.2], look: [8, 5.2, -6], fov: 50 },
    ], t),
    nyx: (_t, c) => ({ pos: delante(c, 4.6, -0.7), expr: "sorprendido", escala: 1.05 }),
  },
  { // Boston 1919: el muelle, la calle y el tanque gris con sus goteras
    id: "tanque", dof: 0,
    cam: (t) => camara([
      { t: S0.tanque, pos: [-10, 40, -95], look: [0, 6, -16], fov: 55 },
      { t: enPalabra("tanque", "tanque"), pos: [-45, 16, 2], look: [0, 7, -16], fov: 50 },
      { t: fin("tanque"), pos: [-48, 2.2, 4], look: [0, 7, -16], fov: 55 },
    ], t),
    nyx: (t, c) => (t > enPalabra("tanque", "tanque") ? { pos: delante(c, 5, 1.0), expr: "normal", escala: 1 } : null),
  },
  { // primer plano de las goteras; "marrón": lo pintan entero
    id: "fugas", dof: 0.6,
    cam: (t) => camara([
      { t: S0.fugas, pos: [9, 1.7, 4.5], look: [0.5, 4.5, -4.5], fov: 52 },
      { t: T_MARRON - 0.4, pos: [8, 1.7, 3.6], look: [0.2, 4.8, -4.5], fov: 50 },
      { t: fin("fugas"), pos: [9, 3.5, 4], look: [0, 6.5, -10], fov: 48 },
    ], t),
    nyx: (t, c) => ({ pos: delante(c, 6, 0.8), expr: t < T_MARRON - 0.6 ? "pensativo" : "enfadado", escala: 1 }),
  },
  { // el acero fino, las placas se abomban y revienta
    id: "revienta", dof: 0.5,
    cam: (t) => camara([
      { t: S0.revienta, pos: [17, 1.8, 5], look: [0, 6, -12], fov: 52 },
      { t: T_REVIENTA - 0.05, pos: [15, 1.8, 4], look: [0, 6, -12], fov: 48 },
      { t: T_REVIENTA + 0.35, pos: [26, 2.4, 5], look: [2, 6, -10], fov: 54 },
      { t: fin("revienta"), pos: [34, 2.6, 4], look: [6, 5.5, -8], fov: 56 },
    ], t),
    nyx: (t, c) => ({ pos: delante(c, 4.5, -1.0), expr: t < T_REVIENTA - 0.1 ? "pensativo" : "sorprendido", escala: 1 }),
  },
  { // la ola baja por la calle hacia la cámara y la gente corre
    id: "ola", dof: 0.3,
    cam: (t) => camara([
      { t: S0.ola, pos: [52, 2.2, 2.6], look: [22, 4, -5], fov: 54 },
      { t: enPalabra("ola", "ocho"), pos: [56, 2.6, 2.4], look: [26, 4.2, -4], fov: 50 },
      { t: fin("ola"), pos: [62, 2.8, 3], look: [30, 3.5, -3], fov: 50 },
    ], t),
    nyx: (_t, c) => ({ pos: delante(c, 5.5, 0.6), expr: "sorprendido", escala: 1 }),
  },
  { // la melaza se enfría y atrapa a la gente; Nyxar a salvo encima del tren elevado
    id: "frio", dof: 0.2,
    cam: (t) => camara([
      { t: S0.frio, pos: [26, 2.6, -2.5], look: [13, 4, 6], fov: 54 },
      { t: fin("frio"), pos: [24.5, 2.8, -1.8], look: [13, 4.2, 6], fov: 50 },
    ], t),
    nyx: (t) => ({ pos: [16, 6.1, 7.5], expr: t < T_ESPESO ? "pensativo" : "triste", escala: 1 }),
  },
  { // silencio: plano alto y quieto que se aleja
    id: "victimas", dof: 0,
    cam: (t) => camara([
      { t: S0.victimas, pos: [30, 24, -22], look: [4, 0, 2], fov: 50 },
      { t: fin("victimas"), pos: [36, 30, -32], look: [4, 0, 2], fov: 50 },
    ], t),
    nyx: () => ({ pos: [15, 6.1, 8], expr: "triste", escala: 1 }),
  },
  { // la pregunta, de cerca, con la calle inundada detrás
    id: "pregunta", dof: 0.8,
    cam: (t) => camara([
      { t: S0.pregunta, pos: [16.2, 7.5, 13.2], look: [14.8, 7.0, 7.5], fov: 46 },
      { t: fin("pregunta"), pos: [15.8, 7.4, 12.2], look: [14.9, 7.0, 7.5], fov: 44 },
    ], t),
    nyx: (t) => ({ pos: [15, 6.1, 8], expr: t > TOTAL_S - 2.2 ? "feliz" : "normal", escala: 1 }),
  },
];

const planoEn = (t: number) => {
  let p = PLANOS[0];
  for (const q of PLANOS) if (t >= S0[q.id] - 1e-6) p = q;
  return p;
};

/** parpadeo de Nyxar: cada 2-4 s, 3 fotogramas de 30 fps */
const parpadea = (t: number) => {
  const ciclo = 3.1, k = t % ciclo;
  return k > ciclo - 0.1;
};

export const desenfoqueEn = (t: number) => planoEn(t).dof;

export const estadoEn = (boca: (t: number) => number) => (t: number): Estado => {
  const p = planoEn(t);
  const c = p.cam(t);
  // deriva lenta y sacudidas en los golpes
  const golpes = [S0.gancho, T_REVIENTA, enPalabra("ola", "ola")];
  const s = sacudida(t, golpes, 0.12);
  const dr = 0.06 * Math.sin(t * 0.7);
  const cam = { pos: [c.pos[0] + s, c.pos[1] + dr + s * 0.6, c.pos[2]] as V3, look: c.look, fov: c.fov, roll: s * 0.04 };
  const ola = olaEn(t);
  const pintura = t < S0.tanque ? 1 : clamp01((t - T_MARRON + 0.3) / 1.4);
  const grietas = p.id === "revienta" ? clamp01((t - S0.revienta) / Math.max(0.5, T_REVIENTA - S0.revienta)) ** 2 : 0;
  const frio = t >= S0.frio ? ss((t - T_ESPESO + 0.5) / 1.6) : 0;
  const gente = p.id === "gancho" || p.id === "ola" || p.id === "revienta" ? (ola > 0 ? "huye" : "pasea")
    : p.id === "frio" || p.id === "victimas" || p.id === "pregunta" ? "atrapada" : p.id === "tanque" ? "pasea" : "pasea";
  const n = p.nyx?.(t, c) ?? null;
  return {
    cam, pintura, ola: p.id === "frio" || p.id === "victimas" || p.id === "pregunta" ? Math.max(ola, 9) : ola, grietas, frio, gente,
    nyxar: n ? { pos: n.pos, expr: n.expr, escala: n.escala ?? 1, boca: boca(t) > 0.25, ojos: !parpadea(t) } : null,
  };
};
