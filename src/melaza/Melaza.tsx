/**
 * AEZ · "La ola de melaza de Boston" (1919). Primer short en el estilo caricatura 3D de la skill shorts-animados-3d
 * (personajes planos en un mundo three.js con tinta, desenfoque y color de cine), con Nyxar dentro del mundo.
 * Datos: Britannica, History.com, NBC News, boston.gov (el tanque pintado de marrón) y el estudio de Harvard de 2016
 * (la melaza se espesó con el frío y atrapó a la gente). Voz VoxCPM de AEZ.
 */
import React from "react";
import { AbsoluteFill, Html5Audio, OffthreadVideo, Sequence, getInputProps, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, CLAMP, F } from "../marca/tema";
import { Pop, Respira, Sfx, Subtitulos } from "../marca/kit";
import { IcoHuella } from "../marca/iconos";
import { Capa3D } from "./3d/Capa3D";
import { estadoEn, desenfoqueEn, TOTAL_S } from "./historia";
import { CARPETA, IDS, LINEA, TIEMPOS, FPS_VIDEO, enPalabra } from "./linea";

export const DURACION_MELAZA = LINEA.total;
/** la capa 3D se renderiza aparte a 30 fps (composición Melaza3D -> public/melaza/capa3d.mp4); con {"vivo":true} se calcula aquí */
export const DURACION_MELAZA_3D = Math.ceil(TOTAL_S * 30);
export const Melaza3D: React.FC = () => <Capa3D estadoEn={ESTADO} desenfoque={desenfoqueEn} />;
const fr = (s: number) => Math.round(s * FPS_VIDEO);
const boca = (t: number) => LINEA.aperturaBoca(Math.round(t * FPS_VIDEO));
const ESTADO = estadoEn(boca);
const S: React.FC<{ id: string; en: number; volumen?: number; dur?: number }> = (p) => <Sfx carpeta={CARPETA} {...p} />;

/** píldora de dato, discreta, a un tercio de la altura (deja libre la caja de subtítulos de arriba) */
const Dato: React.FC<{ desde: number; hasta?: number; texto: string; color?: string; y?: number; tamano?: number; etiqueta?: string }> = ({ desde, hasta, texto, color = C.menta, y = 560, tamano = 96, etiqueta }) => {
  const f = useCurrentFrame();
  if (f < desde || (hasta !== undefined && f > hasta)) return null;
  const sale = hasta === undefined ? 1 : interpolate(f, [hasta - 12, hasta], [1, 0], CLAMP);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", opacity: sale }}>
      <Pop desde={desde === 0 ? -60 : desde}>
        <Respira amp={0.025}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
            {etiqueta && <div style={{ fontFamily: F.titulo, fontWeight: 800, fontSize: 34, letterSpacing: 4, color: C.hueso, textShadow: "0 3px 12px #000a" }}>{etiqueta}</div>}
            <div style={{ fontFamily: F.cifra, fontWeight: 700, fontSize: tamano, color, background: "rgba(2,8,20,0.78)", border: `3px solid ${color}88`, borderRadius: 26, padding: "2px 34px", textShadow: `0 0 26px ${color}99`, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
              {texto}
            </div>
          </div>
        </Respira>
      </Pop>
    </div>
  );
};

const Firma: React.FC = () => (
  <div style={{ position: "absolute", left: 40, top: 60, display: "flex", alignItems: "center", gap: 12, opacity: 0.55, fontFamily: F.cifra, fontWeight: 700, fontSize: 30, color: C.hueso, textShadow: "0 2px 8px #000" }}>
    <span style={{ width: 26, height: 26, borderRadius: 13, background: C.pelaje, border: `3px solid ${C.hueso}`, display: "inline-block" }} />
    @ithnoir
  </div>
);

/** el "rebobinado" tras el gancho: un destello blanco y unas líneas de cinta durante 0,35 s */
const Rebobina: React.FC<{ en: number }> = ({ en }) => {
  const f = useCurrentFrame() - en;
  if (f < -4 || f > 22) return null;
  const a = interpolate(f, [-4, 0, 6, 22], [0, 0.85, 0.35, 0], CLAMP);
  return (
    <AbsoluteFill style={{ background: `rgba(241,245,255,${a})` }}>
      {[0, 1, 2, 3, 4].map((k) => (
        <div key={k} style={{ position: "absolute", left: 0, right: 0, top: ((k * 420 + f * 90) % 1920), height: 10, background: `rgba(2,8,20,${a * 0.5})` }} />
      ))}
    </AbsoluteFill>
  );
};

export const Melaza: React.FC = () => {
  const f = useCurrentFrame();
  const inicio = (id: (typeof IDS)[number]) => LINEA.inicios[IDS.indexOf(id)];
  const iPregunta = inicio("pregunta"), firma = LINEA.total - fr(2);
  return (
    <AbsoluteFill style={{ background: "#c4d4e6" }}>
      {(getInputProps() as { vivo?: boolean }).vivo
        ? <Capa3D estadoEn={ESTADO} desenfoque={desenfoqueEn} />
        : <OffthreadVideo src={staticFile(`${CARPETA}/capa3d.mp4`)} muted />}
      {/* velo frío cuando la melaza se espesa */}
      <AbsoluteFill style={{ background: "#7fa6d6", mixBlendMode: "multiply", opacity: interpolate(f, [fr(enPalabra("frio", "espesó")) - 20, fr(enPalabra("frio", "espesó")) + 60], [0, 0.18], CLAMP) * interpolate(f, [iPregunta, iPregunta + 30], [1, 0.6], CLAMP) }} />
      <Rebobina en={inicio("tanque")} />
      <Firma />

      {/* subtítulos y voz de cada escena */}
      {IDS.map((id, i) => (
        <Sequence key={id} from={LINEA.inicios[i]} durationInFrames={LINEA.duraciones[i]} layout="none">
          <AbsoluteFill>
            <Subtitulos palabras={TIEMPOS.voz[id].palabras} pre={LINEA.preDe(id)} claves={CLAVES[id]} />
            <Sequence from={LINEA.preDe(id)} layout="none">
              <Html5Audio src={staticFile(`${CARPETA}/voz-${id}.mp3`)} volume={1} />
            </Sequence>
          </AbsoluteFill>
        </Sequence>
      ))}

      {/* datos: el más fuerte ya en el fotograma 0 */}
      <Dato desde={0} hasta={inicio("tanque")} texto="8 METROS" color={C.panuelo} etiqueta="OLA DE MELAZA · 1919" tamano={120} y={520} />
      <Dato desde={fr(enPalabra("tanque", "15"))} hasta={inicio("fugas")} texto="15 m" etiqueta="EL TANQUE" />
      <Dato desde={fr(enPalabra("revienta", "mitad"))} hasta={fr(enPalabra("revienta", "reventó.")) - 4} texto="½ DEL GROSOR" color={C.panuelo} etiqueta="SU ACERO" tamano={84} />
      <Dato desde={fr(enPalabra("ola", "millones"))} hasta={fr(enPalabra("ola", "ola")) - 2} texto="8.700.000 L" color={C.cascabel} etiqueta="DE MELAZA" />
      <Dato desde={fr(enPalabra("ola", "ocho"))} hasta={fr(enPalabra("ola", "cincuenta")) - 2} texto="8 m" color={C.panuelo} etiqueta="DE ALTO" />
      <Dato desde={fr(enPalabra("ola", "cincuenta"))} hasta={inicio("frio")} texto="+50 km/h" color={C.panuelo} />
      <Dato desde={fr(enPalabra("victimas", "21"))} hasta={iPregunta} texto="21" color={C.hueso} etiqueta="VÍCTIMAS" tamano={110} />

      {/* la pregunta que divide y la firma */}
      <Sequence from={fr(enPalabra("pregunta", "sí")) - 4} layout="none">
        <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", gap: 40 }}>
          {[{ t: "Sí", c: C.menta, x: C.abismo }, { t: "No", c: C.panuelo, x: C.hueso }].map((b, k) => (
            <Pop key={b.t} desde={k * 8} giro={k ? 8 : -8}>
              <Respira fase={k * 1.5} amp={0.05}>
                <div style={{ width: 230, height: 170, borderRadius: 40, background: b.c, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.titulo, fontWeight: 800, fontSize: 92, color: b.x, boxShadow: `0 0 40px ${b.c}88` }}>{b.t}</div>
              </Respira>
            </Pop>
          ))}
        </div>
      </Sequence>
      <Sequence from={firma} layout="none">
        <div style={{ position: "absolute", left: 0, right: 0, top: 880, display: "flex", justifyContent: "center" }}>
          <Pop desde={0}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: F.cifra, fontWeight: 700, fontSize: 42, color: C.hueso, background: "rgba(2,8,20,0.75)", padding: "8px 26px", borderRadius: 999 }}>
              <span style={{ width: 36, height: 36, borderRadius: 18, background: C.pelaje, border: `3px solid ${C.hueso}`, display: "inline-block" }} />
              @ithnoir · comenta <IcoHuella tamano={56} />
            </div>
          </Pop>
        </div>
      </Sequence>

      {/* sonido: golpe y cascabel en el segundo 0, golpes en el reventón y la ola, cascabel en la firma */}
      <S id="golpe" en={0} volumen={0.45} />
      <S id="cascabel" en={2} volumen={0.4} />
      <S id="whoosh" en={inicio("tanque") - 6} volumen={0.3} />
      <S id="brillo" en={fr(enPalabra("fugas", "marrón,")) - 6} volumen={0.25} />
      <S id="crujido" en={fr(enPalabra("revienta", "mitad"))} volumen={0.35} />
      <S id="golpe" en={fr(enPalabra("revienta", "reventó.")) - 2} volumen={0.5} />
      <S id="ola" en={fr(enPalabra("revienta", "reventó."))} volumen={0.45} />
      <S id="pop" en={fr(enPalabra("ola", "millones"))} volumen={0.25} />
      <S id="tic" en={fr(enPalabra("ola", "ocho"))} volumen={0.25} />
      <S id="tic" en={fr(enPalabra("ola", "cincuenta"))} volumen={0.25} />
      <S id="latido" en={fr(enPalabra("victimas", "21"))} volumen={0.3} />
      <S id="pop" en={fr(enPalabra("pregunta", "sí")) - 4} volumen={0.3} />
      <S id="cascabel" en={firma} volumen={0.45} />
      <Html5Audio loop src={staticFile(`${CARPETA}/sfx-viento.mp3`)} volume={(x) => 0.12 * interpolate(x, [0, 20, LINEA.total - 40, LINEA.total], [1, 1, 1, 0], CLAMP)} />
      <Html5Audio src={staticFile(`${CARPETA}/musica.mp3`)} volume={(x) => interpolate(x, [0, 30, firma, LINEA.total], [0.06, 0.07, 0.07, 0.1], CLAMP)} />
    </AbsoluteFill>
  );
};

const CLAVES: Record<(typeof IDS)[number], string[]> = {
  gancho: ["melaza"], tanque: ["tanque"], fugas: ["marrón"], revienta: ["reventó"], ola: ["ocho"], frio: ["pegamento"], victimas: ["21"], pregunta: [],
};
