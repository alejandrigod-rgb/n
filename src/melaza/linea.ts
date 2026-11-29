import { crearLinea, Tiempos } from "../marca/linea";
import tiempos from "./tiempos.json";

export const IDS = ["gancho", "tanque", "fugas", "revienta", "ola", "frio", "victimas", "pregunta"] as const;
export type IdEscena = (typeof IDS)[number];
export const TIEMPOS = tiempos as unknown as Tiempos;
export const CARPETA = "melaza";
/** La capa 3D se calcula en segundos; el video va a 60 fps como pide la marca. */
export const FPS_VIDEO = 60;

export const LINEA = crearLinea<IdEscena>({
  tiempos: TIEMPOS,
  ids: IDS,
  fps: FPS_VIDEO,
  pre: { gancho: 0, tanque: 0.35, fugas: 0.15, revienta: 0.15, ola: 0.1, frio: 0.2, victimas: 0.3, pregunta: 0.3 },
  extra: { gancho: 0.05, revienta: 0.1, victimas: 0.4, pregunta: 2.2 },
  transicion: 0,
});

/** inicio de cada escena en segundos */
export const S0 = Object.fromEntries(IDS.map((id, i) => [id, LINEA.inicios[i] / FPS_VIDEO])) as Record<IdEscena, number>;
/** segundo global en que suena una palabra de una escena */
export const enPalabra = (id: IdEscena, palabra: string, n = 0) => {
  try { return S0[id] + LINEA.marcas(id)(palabra, n) / FPS_VIDEO; } catch { return S0[id] + 1; }
};
