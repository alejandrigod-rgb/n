// Capa 3D del short: un lienzo three.js con la cadena de posproceso del estilo (adaptada de plantillas/puente/Bridge.tsx
// de la skill shorts-animados-3d, MIT): tinta -> desenfoque de lente -> bloom -> mapeo NEUTRAL -> corrección de color.
// Se conserva el bloque que pinta 3 veces antes de la foto (sin él, el render sin ventana sale en blanco).
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { continueRender, delayRender, getInputProps, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, cargarNyxar, Estado } from "./mundo";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH } from "./grade";

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();
const MSAA = (getInputProps() as { msaa?: number }).msaa ?? 2;

type Props = { estadoEn: (t: number) => Estado; desenfoque: (t: number) => number };

const Inner: React.FC<Props & { kit: Record<string, THREE.Texture> }> = ({ estadoEn, desenfoque, kit }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { camera, scene, advance } = useThree();
  const [warm] = useState(() => delayRender("calentar posproceso"));
  useEffect(() => {
    let n = 0;
    const tick = () => { advance(performance.now()); if (++n < 3) requestAnimationFrame(tick); else continueRender(warm); };
    requestAnimationFrame(tick);
  }, [advance, warm]);
  const world = useMemo(() => new World(kit), [kit]);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const post = useMemo(() => (
    <EffectComposer multisampling={MSAA}>
      <primitive object={fx.ink} dispose={null} />
      <primitive object={fx.lens.pre} dispose={null} />
      <primitive object={fx.lens.main} dispose={null} />
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
      <primitive object={fx.grade} dispose={null} />
    </EffectComposer>
  ), [fx]);
  const t = f / fps;
  const cam = camera as THREE.PerspectiveCamera;
  const target = world.update(estadoEn(t), t, cam, scene);
  noInkFallback(world.root);
  cam.getWorldDirection(fwd);
  fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = desenfoque(t);
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

export const Capa3D: React.FC<Props> = (p) => {
  const [kit, setKit] = useState<Record<string, THREE.Texture> | null>(null);
  const [h] = useState(() => delayRender("sprites de Nyxar"));
  useEffect(() => { cargarNyxar().then((k) => { setKit(k); continueRender(h); }); }, [h]);
  if (!kit) return null;
  return (
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows
      gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.15, far: 1500 }}>
      <Inner {...p} kit={kit} />
    </ThreeCanvas>
  );
};
