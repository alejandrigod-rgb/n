/**
 * AEZ · "Las Termópilas": short en caricatura 3D al estilo del ejemplo de Alejandro Magno de la skill
 * shorts-animados-3d (sin Nyxar y sin subtítulos, a petición del usuario; cifras discretas arriba).
 * Datos: Heródoto (libro VII), World History Encyclopedia, HistoryNet; estimaciones modernas del ejército persa
 * entre 120.000 y 300.000. Voz VoxCPM de AEZ, música épica propia.
 */
import React from "react";
import { AbsoluteFill, Html5Audio, OffthreadVideo, Sequence, getInputProps, interpolate, staticFile, useCurrentFrame } from "remotion";
import { CLAMP } from "../marca/tema";
import { Sfx } from "../marca/kit";
import { Capa3D } from "./3d/Capa3D";
import { estadoEn, desenfoqueEn, TOTAL_S } from "./historia";
import { CARPETA, IDS, LINEA, FPS_VIDEO, enPalabra } from "./linea";

export const DURACION_TERMOPILAS = LINEA.total;
export const DURACION_TERMOPILAS_3D = Math.ceil(TOTAL_S * 30);
export const Termopilas3D: React.FC = () => <Capa3D estadoEn={estadoEn} desenfoque={desenfoqueEn} />;
const fr = (s: number) => Math.round(s * FPS_VIDEO);
const S: React.FC<{ id: string; en: number; volumen?: number; dur?: number }> = (p) => <Sfx carpeta={CARPETA} {...p} />;

/** cifra discreta arriba del cuadro, con letra de inscripción y sombra (como en el ejemplo de la skill) */
const Cifra: React.FC<{ desde: number; hasta: number; texto: string; sub?: string; color?: string; y?: number }> = ({ desde, hasta, texto, sub, color = "#ffffff", y = 230 }) => {
  const f = useCurrentFrame();
  if (f < desde - 1 || f > hasta) return null;
  const a = interpolate(f, [desde, desde + 8, hasta - 10, hasta], [desde === 0 ? 1 : 0, 1, 1, 0], CLAMP);
  const sube = interpolate(f, [desde, desde + 10], [desde === 0 ? 0 : 14, 0], CLAMP);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y + sube, textAlign: "center", opacity: a, fontFamily: "Georgia, 'Times New Roman', serif", color, textShadow: "0 3px 14px rgba(0,0,0,0.75), 0 0 2px rgba(0,0,0,0.9)" }}>
      <div style={{ fontSize: 118, lineHeight: 1 }}>{texto}</div>
      {sub && <div style={{ fontSize: 46, marginTop: 6 }}>{sub}</div>}
    </div>
  );
};

export const Termopilas: React.FC = () => {
  const inicio = (id: (typeof IDS)[number]) => LINEA.inicios[IDS.indexOf(id)];
  const total = LINEA.total;
  return (
    <AbsoluteFill style={{ background: "#c9b28a" }}>
      {(getInputProps() as { vivo?: boolean }).vivo
        ? <Capa3D estadoEn={estadoEn} desenfoque={desenfoqueEn} />
        : <OffthreadVideo src={staticFile(`${CARPETA}/capa3d.mp4`)} muted />}
      {IDS.map((id, i) => (
        <Sequence key={id} from={LINEA.inicios[i] + LINEA.preDe(id)} layout="none">
          <Html5Audio src={staticFile(`${CARPETA}/voz-${id}.mp3`)} volume={1} />
        </Sequence>
      ))}
      {/* cifras: el dato del gancho ya está en el fotograma 0 */}
      <Cifra desde={0} hasta={inicio("jerjes")} texto="7.000" sub="griegos" y={170} />
      <Cifra desde={fr(enPalabra("gancho", "cien"))} hasta={inicio("jerjes")} texto="+100.000" sub="persas" color="#ffd23f" y={430} />
      <Cifra desde={fr(enPalabra("jerjes", "año"))} hasta={fr(enPalabra("jerjes", "jerjes,")) + 30} texto="480 a. C." y={200} />
      <Cifra desde={fr(enPalabra("leonidas", "300"))} hasta={inicio("final")} texto="300" sub="espartanos" y={200} />
      <Cifra desde={fr(enPalabra("final", "salamina."))} hasta={total} texto="Salamina" sub="480 a. C." color="#ffd23f" y={200} />

      {/* sonido */}
      <S id="golpe" en={0} volumen={0.4} />
      <S id="grito" en={0} volumen={0.35} />
      <S id="whoosh" en={fr(enPalabra("jerjes", "persia,")) - 10} volumen={0.3} />
      <S id="whoosh" en={inicio("paso")} volumen={0.25} />
      <S id="grito" en={fr(enPalabra("inmortales", "inmortales,"))} volumen={0.4} />
      <S id="choque" en={fr(enPalabra("inmortales", "inmortales,") + 0.3)} volumen={0.5} />
      <S id="grave" en={fr(enPalabra("inmortales", "inmortales,") + 0.1)} volumen={0.4} />
      <S id="grito" en={fr(enPalabra("leonidas", "queda"))} volumen={0.45} />
      <S id="choque" en={inicio("final")} volumen={0.4} />
      <Html5Audio loop src={staticFile(`${CARPETA}/sfx-batalla.mp3`)} volume={(x) => 0.1 * interpolate(x, [0, 20, total - 40, total], [1, 1, 1, 0], CLAMP)} />
      <Html5Audio src={staticFile(`${CARPETA}/musica.mp3`)} volume={(x) => interpolate(x, [0, 30, total - 60, total], [0.07, 0.08, 0.1, 0.0], CLAMP)} />
    </AbsoluteFill>
  );
};
