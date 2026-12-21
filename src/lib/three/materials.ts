import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  DoubleSide,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  ShaderMaterial,
  SRGBColorSpace,
  type Material,
} from "three";
import { COLORWAYS } from "@/lib/data";
import { canvasFont } from "./font";

export type DeviceMaterials = ReturnType<typeof createMaterials>;

/** A20 Pro label, drawn once and used as the chip's emissive map. */
function chipTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, 256, 256);
  const grad = g.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, "#9ad8ff");
  grad.addColorStop(1, "#c69bff");
  g.strokeStyle = grad;
  g.lineWidth = 6;
  g.strokeRect(14, 14, 228, 228);
  g.fillStyle = grad;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `600 64px ${canvasFont()}`;
  g.fillText("A20", 128, 108);
  g.font = `500 44px ${canvasFont()}`;
  g.fillText("PRO", 128, 166);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

export function createMaterials() {
  const base = COLORWAYS[0];

  const frame = new MeshPhysicalMaterial({
    color: base.frame,
    metalness: 1,
    roughness: 0.14,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.25,
  });
  const hinge = new MeshPhysicalMaterial({ color: base.hinge, metalness: 1, roughness: 0.5, envMapIntensity: 1 });
  const backGlass = new MeshPhysicalMaterial({
    color: base.back,
    metalness: 0,
    roughness: 0.42,
    clearcoat: 0.35,
    clearcoatRoughness: 0.35,
    sheen: 0.3,
    sheenColor: new Color("#ffffff"),
    sheenRoughness: 0.6,
  });
  const plateau = backGlass.clone();
  plateau.roughness = 0.22;
  plateau.clearcoat = 0.8;

  const bezel = new MeshPhysicalMaterial({ color: "#040405", metalness: 0, roughness: 0.25, clearcoat: 1 });
  const innerGlass = new MeshPhysicalMaterial({
    color: "#000000",
    metalness: 0,
    roughness: 0.5,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    blending: AdditiveBlending,
    envMapIntensity: 0.5,
  });
  const outerGlass = new MeshPhysicalMaterial({
    color: "#000000",
    metalness: 0,
    roughness: 0.03,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    blending: AdditiveBlending,
    clearcoat: 1,
    envMapIntensity: 1.2,
  });
  const plate = new MeshStandardMaterial({ color: "#7d7f84", metalness: 0.9, roughness: 0.38 });
  const lensRing = new MeshPhysicalMaterial({ color: "#d4d3cf", metalness: 1, roughness: 0.1, clearcoat: 1 });
  const lensGlass = new MeshPhysicalMaterial({
    color: "#050608",
    metalness: 0.2,
    roughness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.6,
  });
  const lensCore = new MeshPhysicalMaterial({
    color: "#1a1f3a",
    metalness: 0.6,
    roughness: 0.12,
    clearcoat: 1,
    emissive: new Color("#2a3a8a"),
    emissiveIntensity: 0.25,
    iridescence: 1,
    iridescenceIOR: 1.6,
  });
  const flash = new MeshStandardMaterial({ color: "#f4efe2", roughness: 0.35, emissive: "#fff4d6", emissiveIntensity: 0.05 });
  const mic = new MeshStandardMaterial({ color: "#2a2a2c", roughness: 0.8 });
  const hingeMech = new MeshStandardMaterial({ color: "#a7a9ae", metalness: 1, roughness: 0.28 });
  const board = new MeshStandardMaterial({
    color: "#1c2a24",
    metalness: 0.3,
    roughness: 0.6,
    emissive: "#0a3b2a",
    emissiveIntensity: 0,
  });
  const battery = new MeshStandardMaterial({
    color: "#2b2f36",
    metalness: 0.6,
    roughness: 0.35,
    emissive: new Color("#33d6ff"),
    emissiveIntensity: 0,
  });
  const chip = new MeshStandardMaterial({
    color: "#16171a",
    metalness: 0.7,
    roughness: 0.3,
    emissive: "#ffffff",
    emissiveIntensity: 0,
  });
  chip.emissiveMap = chipTexture();

  const caseMat = new MeshPhysicalMaterial({
    color: "#1f2b45",
    roughness: 0.62,
    metalness: 0,
    sheen: 1,
    sheenRoughness: 0.8,
    sheenColor: new Color("#8fa0c8"),
    transparent: true,
    opacity: 0,
  });

  /** Fresnel edge used to outline the frame in X-ray mode. */
  const xrayEdge = new ShaderMaterial({
    uniforms: { uOpacity: { value: 0 }, uColor: { value: new Color("#6fc8ff") } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uOpacity; uniform vec3 uColor;
      varying vec3 vN; varying vec3 vV;
      void main() {
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
        gl_FragColor = vec4(uColor * (0.25 + f * 1.6), (0.08 + f) * uOpacity);
      }`,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  });

  /** Materials that fade out in X-ray mode, with their resting state. */
  const shells = [frame, hinge, backGlass, plateau, bezel, plate, lensRing, lensGlass, lensCore, flash, mic, innerGlass, outerGlass].map(
    (m: Material) => ({ m, base: m.opacity, tr: m.transparent }),
  );

  return {
    frame,
    hinge,
    backGlass,
    plateau,
    bezel,
    innerGlass,
    outerGlass,
    plate,
    lensRing,
    lensGlass,
    lensCore,
    flash,
    mic,
    hingeMech,
    board,
    battery,
    chip,
    caseMat,
    xrayEdge,
    shells,
  };
}

const ca = new Color();
const cb = new Color();

/** Blends Star White (t = 0) into Night Sky (t = 1). */
export function applyColorway(m: DeviceMaterials, t: number) {
  const [a, b] = COLORWAYS;
  const mix = (mat: MeshStandardMaterial, from: string, to: string) => {
    ca.set(from);
    cb.set(to);
    mat.color.copy(ca).lerp(cb, t);
  };
  mix(m.frame, a.frame, b.frame);
  mix(m.hinge, a.hinge, b.hinge);
  mix(m.backGlass, a.back, b.back);
  mix(m.plateau, a.back, b.back);
  mix(m.lensRing, a.frame, b.frame);
  m.backGlass.sheen = 0.3 * (1 - t);
}

let xrayWasOn = false;

/** Fades the shell materials for X-ray mode and lights the Fresnel edge. */
export function applyXray(m: DeviceMaterials, t: number) {
  const on = t > 0.002;
  for (const { m: mat, base, tr } of m.shells) {
    if (on !== xrayWasOn) {
      mat.transparent = on || tr;
      mat.depthWrite = !on && !tr;
      mat.needsUpdate = true;
    }
    mat.opacity = base * (1 - 0.88 * t);
  }
  xrayWasOn = on;
  m.xrayEdge.uniforms.uOpacity.value = t;
}

export function resetXrayState() {
  xrayWasOn = false;
}
