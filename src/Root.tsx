import { Composition } from "remotion";
import { Melaza, DURACION_MELAZA, Melaza3D, DURACION_MELAZA_3D } from "./melaza/Melaza";
import { Termopilas, DURACION_TERMOPILAS, Termopilas3D, DURACION_TERMOPILAS_3D } from "./termopilas/Termopilas";
import { Celulas, DURACION_CELULAS } from "./celulas/Celulas";
import { HelloWorld } from "./HelloWorld";
import { DURACION_TOTAL } from "./pirateria/linea";
import { Pirateria } from "./pirateria/Pirateria";
import { RetratoNyxar } from "./personajes/RetratoNyxar";
import { FotoPerfil } from "./personajes/FotoPerfil";
import { FotoCuarto } from "./personajes/FotoCuarto";
import { PaletasNyxar } from "./personajes/PaletasNyxar";
import { HojaIconos } from "./marca/HojaIconos";
import { FlyerAyE } from "./nutricion/Flyer";
import { DURACION_CABELLO, TestCabello } from "./nutricion/cabello/TestCabello";
import { DURACION_EPIGENETICO, TestEpigenetico } from "./nutricion/epigenetico/TestEpigenetico";
import { PruebaPapel } from "./vini/PruebaPapel";
import { DURACION_VINI, Vini } from "./vini/Vini";
import { DisenoMarco } from "./serie/Marco";
import { ExpresionesMarco } from "./serie/MarcoFeo";
import { ExpresionesGordo } from "./serie/MarcoGordo";
import { DisenoLaura } from "./serie/Laura";
import { DisenoPapa } from "./serie/Papa";
import { DisenoMama } from "./serie/Mama";
import { FotoPerfilMarco, PerfilesMarco } from "./serie/FotoPerfilMarco";
import { DURACION_EP1, Episodio1 } from "./serie/ep1/Episodio1";
import { DURACION_EP2, Episodio2 } from "./serie/ep2/Episodio2";
import { DURACION_EP3, Episodio3 } from "./serie/ep3/Episodio3";
import { SPRITES, SpritesNyxar } from "./personajes/SpritesNyxar";
import { DURACION_GTA, GtaVI } from "./gta/GtaVI";
import { DURACION_ESPERA, EsperaGTA } from "./espera/EsperaGTA";
import { DURACION_PRECARGA, Precarga } from "./precarga/Precarga";
import { DURACION_SARTEN, SartenArde } from "./sarten/Sarten";
import { DURACION_MRROBOT, MrRobot } from "./mrrobot/MrRobot";
import { DURACION_NOSTALGIA, Nostalgia } from "./nostalgia/Nostalgia";
import { DURACION_HIPERGAMIA, Hipergamia } from "./hipergamia/Hipergamia";
import { DURACION_PORTUGAL, Portugal } from "./portugal/Portugal";
import { BackroomsVideo, DURACION_BACKROOMS } from "./backrooms/Backrooms";
import { DURACION_FASCICULACIONES, Fasciculaciones } from "./fasciculaciones/Fasciculaciones";
import {
  ComoFuncionaLaProgramacion,
  DURACION_PROGRAMACION,
} from "./programacion/ComoFuncionaLaProgramacion";
import {
  AlimentacionEquilibrio,
  DURACION_NUTRICION,
} from "./nutricion/AlimentacionEquilibrio";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="Backrooms" component={BackroomsVideo} durationInFrames={DURACION_BACKROOMS} fps={60} width={1080} height={1920} />
      <Composition id="EsperaGTA" component={EsperaGTA} durationInFrames={DURACION_ESPERA} fps={60} width={1080} height={1920} />
      <Composition id="Precarga" component={Precarga} durationInFrames={DURACION_PRECARGA} fps={60} width={1080} height={1920} />
      <Composition id="SartenArde" component={SartenArde} durationInFrames={DURACION_SARTEN} fps={60} width={1080} height={1920} />
      <Composition id="MrRobot" component={MrRobot} durationInFrames={DURACION_MRROBOT} fps={60} width={1080} height={1920} />
      <Composition id="Nostalgia" component={Nostalgia} durationInFrames={DURACION_NOSTALGIA} fps={60} width={1080} height={1920} />
      <Composition id="Hipergamia" component={Hipergamia} durationInFrames={DURACION_HIPERGAMIA} fps={60} width={1080} height={1920} />
      <Composition id="Portugal" component={Portugal} durationInFrames={DURACION_PORTUGAL} fps={60} width={1080} height={1920} />
      <Composition id="Fasciculaciones" component={Fasciculaciones} durationInFrames={DURACION_FASCICULACIONES} fps={60} width={1080} height={1920} />
      <Composition id="SpritesNyxar" component={SpritesNyxar} durationInFrames={SPRITES.length} fps={30} width={900} height={1260} />
      <Composition id="GtaVI" component={GtaVI} durationInFrames={DURACION_GTA} fps={60} width={1080} height={1920} />
      <Composition id="RetratoNyxar" component={RetratoNyxar} durationInFrames={120} fps={30} width={900} height={1100} />
      <Composition id="FotoPerfil" component={FotoPerfil} durationInFrames={3} fps={30} width={1080} height={1080} />
      <Composition id="FotoCuarto" component={FotoCuarto} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="PaletasNyxar" component={PaletasNyxar} durationInFrames={1} fps={30} width={1400} height={560} />
      <Composition id="HojaIconos" component={HojaIconos} durationInFrames={1} fps={30} width={1080} height={1120} />
      <Composition id="FlyerAyE" component={FlyerAyE} durationInFrames={1} fps={30} width={1080} height={1350} />
      <Composition id="TestCabello" component={TestCabello} durationInFrames={DURACION_CABELLO} fps={60} width={1080} height={1920} />
      <Composition id="TestEpigenetico" component={TestEpigenetico} durationInFrames={DURACION_EPIGENETICO} fps={60} width={1080} height={1920} />
      <Composition id="PruebaPapel" component={PruebaPapel} durationInFrames={1} fps={60} width={1080} height={1920} />
      <Composition id="Vini" component={Vini} durationInFrames={DURACION_VINI} fps={60} width={1080} height={1920} />
      <Composition id="DisenoMarco" component={DisenoMarco} durationInFrames={1} fps={30} width={1500} height={1000} />
      <Composition id="ExpresionesMarco" component={ExpresionesMarco} durationInFrames={1} fps={30} width={1800} height={900} />
      <Composition id="ExpresionesGordo" component={ExpresionesGordo} durationInFrames={1} fps={30} width={2100} height={900} />
      <Composition id="DisenoLaura" component={DisenoLaura} durationInFrames={1} fps={30} width={2100} height={1000} />
      <Composition id="DisenoPapa" component={DisenoPapa} durationInFrames={1} fps={30} width={1900} height={900} />
      <Composition id="DisenoMama" component={DisenoMama} durationInFrames={1} fps={30} width={1900} height={900} />
      <Composition id="FotoPerfilMarco" component={FotoPerfilMarco} durationInFrames={1} fps={30} width={1080} height={1080} defaultProps={{ v: 1 }} />
      <Composition id="PerfilesMarco" component={PerfilesMarco} durationInFrames={1} fps={30} width={1900} height={800} />
      <Composition id="MarcoEp1" component={Episodio1} durationInFrames={DURACION_EP1} fps={60} width={1080} height={1920} />
      <Composition id="MarcoEp2" component={Episodio2} durationInFrames={DURACION_EP2} fps={60} width={1080} height={1920} />
      <Composition id="MarcoEp3" component={Episodio3} durationInFrames={DURACION_EP3} fps={60} width={1080} height={1920} />
      <Composition
        id="Pirateria"
        component={Pirateria}
        durationInFrames={DURACION_TOTAL}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ComoFuncionaLaProgramacion"
        component={ComoFuncionaLaProgramacion}
        durationInFrames={DURACION_PROGRAMACION}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="AlimentacionEquilibrio"
        component={AlimentacionEquilibrio}
        durationInFrames={DURACION_NUTRICION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Celulas"
        component={Celulas}
        durationInFrames={DURACION_CELULAS}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="HelloWorld"
        component={HelloWorld}
        durationInFrames={150}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ titulo: "¡Hola, Remotion!" }}
      />
      <Composition id="Melaza" component={Melaza} durationInFrames={DURACION_MELAZA} fps={60} width={1080} height={1920} />
      <Composition id="Termopilas" component={Termopilas} durationInFrames={DURACION_TERMOPILAS} fps={60} width={1080} height={1920} />
      <Composition id="Termopilas3D" component={Termopilas3D} durationInFrames={DURACION_TERMOPILAS_3D} fps={30} width={1080} height={1920} />
      <Composition id="Melaza3D" component={Melaza3D} durationInFrames={DURACION_MELAZA_3D} fps={30} width={1080} height={1920} />
    </>
  );
};
