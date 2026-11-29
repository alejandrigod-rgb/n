import { crearLinea, Tiempos } from "../marca/linea";
import tiempos from "./tiempos.json";

export const IDS = ["gancho", "jerjes", "paso", "pasillo", "inmortales", "sendero", "leonidas", "final"] as const;
export type IdEscena = (typeof IDS)[number];
export const TIEMPOS = tiempos as unknown as Tiempos;
export const CARPETA = "termopilas";
export const FPS_VIDEO = 60;

export const LINEA = crearLinea<IdEscena>({
  tiempos: TIEMPOS,
  ids: IDS,
  fps: FPS_VIDEO,
  pre: { gancho: 0, jerjes: 0.25, paso: 0.15, pasillo: 0.15, inmortales: 0.15, sendero: 0.2, leonidas: 0.2, final: 0.25 },
  extra: { gancho: 0.1, leonidas: 0.2, final: 1.0 },
  transicion: 0,
});
export const S0 = Object.fromEntries(IDS.map((id, i) => [id, LINEA.inicios[i] / FPS_VIDEO])) as Record<IdEscena, number>;
export const enPalabra = (id: IdEscena, palabra: string, n = 0) => {
  try { return S0[id] + LINEA.marcas(id)(palabra, n) / FPS_VIDEO; } catch { return S0[id] + 1; }
};
