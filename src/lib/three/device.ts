import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Mesh,
  Object3D,
  Path,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { applyColorway, applyXray, createMaterials, type DeviceMaterials } from "./materials";
import { createScreenMaterial, ScreenDeck, type ScreenMaterial } from "./screen";

/* Dimensions, in scene units (1 unit ≈ 100 mm). Each half is W wide. */
const W = 0.823;
const H = 1.178;
const T = 0.052;
const GAP = 0.009;
const R = 0.105;
const BZ_IN = 0.03;
const BZ_OUT = 0.016;

/** Distance from a panel's mid-plane to the hinge axis. */
const PIVOT = T / 2 + GAP / 2;
const DEG = Math.PI / 180;
const INNER_ASPECT = (2 * W - 2 * BZ_IN) / (H - 2 * BZ_IN);
const OUTER_ASPECT = (W - 2 * BZ_OUT) / (H - 2 * BZ_OUT);

/** Rounded rectangle; only the outer corners (left or right) are rounded. */
function roundedRect<T extends Path>(p: T, x0: number, x1: number, y0: number, y1: number, rl: number, rr: number) {
  p.moveTo(x0 + rl, y0);
  p.lineTo(x1 - rr, y0);
  if (rr > 0) p.absarc(x1 - rr, y0 + rr, rr, -Math.PI / 2, 0, false);
  p.lineTo(x1, y1 - rr);
  if (rr > 0) p.absarc(x1 - rr, y1 - rr, rr, 0, Math.PI / 2, false);
  p.lineTo(x0 + rl, y1);
  if (rl > 0) p.absarc(x0 + rl, y1 - rl, rl, Math.PI / 2, Math.PI, false);
  p.lineTo(x0, y0 + rl);
  if (rl > 0) p.absarc(x0 + rl, y0 + rl, rl, Math.PI, Math.PI * 1.5, false);
  return p;
}

/** Outline of one half (side 1 = right, -1 = left), inset from the edge. */
function halfOutline<T extends Path>(make: () => T, side: number, inset: number, hingeInset = inset) {
  const x0 = side > 0 ? hingeInset : -W + inset;
  const x1 = side > 0 ? W - inset : -hingeInset;
  const r = Math.max(0, R - inset);
  return roundedRect(make(), x0, x1, -H / 2 + inset, H / 2 - inset, side > 0 ? 0 : r, side > 0 ? r : 0);
}
const halfShape = (side: number, inset: number, hingeInset = inset) => halfOutline(() => new Shape(), side, inset, hingeInset);
const halfPath = (side: number, inset: number, hingeInset = inset) => halfOutline(() => new Path(), side, inset, hingeInset);

function setUVs(geo: BufferGeometry, fn: (x: number, y: number) => [number, number]) {
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const [u, v] = fn(pos.getX(i), pos.getY(i));
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  geo.setAttribute("uv", new BufferAttribute(uv, 2));
}

/** Stadium shape for the camera plateau. */
function capsule(w: number, h: number) {
  const r = h / 2;
  const s = new Shape();
  s.moveTo(-w / 2 + r, -r);
  s.lineTo(w / 2 - r, -r);
  s.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-w / 2 + r, r);
  s.absarc(-w / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5, false);
  return s;
}

/** Side wall of the case for the right half, `t` thick. */
function caseWall(t: number) {
  const e = 0.006;
  const x = W;
  const y = H / 2;
  const r = R + t;
  const s = new Shape();
  s.moveTo(e, -y - t);
  s.lineTo(x + t - r, -y - t);
  s.absarc(x + t - r, -y - t + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + t, y + t - r);
  s.absarc(x + t - r, y + t - r, r, 0, Math.PI / 2, false);
  s.lineTo(e, y + t);
  s.lineTo(e, y + 6e-4);
  s.lineTo(x - R, y + 6e-4);
  s.absarc(x - R, y - R, R + 6e-4, Math.PI / 2, 0, true);
  s.lineTo(x + 6e-4, -y + R);
  s.absarc(x - R, -y + R, R + 6e-4, 0, -Math.PI / 2, true);
  s.lineTo(e, -y - 6e-4);
  s.lineTo(e, -y - t);
  return s;
}

function flareTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  const rad = g.createRadialGradient(256, 128, 0, 256, 128, 128);
  rad.addColorStop(0, "rgba(255,255,255,1)");
  rad.addColorStop(0.15, "rgba(200,220,255,.7)");
  rad.addColorStop(0.5, "rgba(120,150,255,.12)");
  rad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = rad;
  g.fillRect(0, 0, 512, 256);
  const streak = g.createLinearGradient(0, 0, 512, 0);
  streak.addColorStop(0, "rgba(120,160,255,0)");
  streak.addColorStop(0.5, "rgba(200,220,255,.9)");
  streak.addColorStop(1, "rgba(120,160,255,0)");
  g.fillStyle = streak;
  g.fillRect(0, 124, 512, 8);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

type Layers = { back: Group; internals: Group; frame: Group; plate: Group; oled: Group; glass: Group };

export type InternalsState = { heat: number; battery: number; flow: number; time: number };

/** The foldable phone, built entirely from code. */
export class Device {
  root = new Group();
  spin = new Group();
  orient = new Group();
  private foldRoot = new Group();
  private rightPanel = new Group();
  private leftPivot = new Group();
  private leftPanel = new Group();
  private hingePivot = new Group();
  private hingeCover: Mesh;
  private hingeMech = new Group();
  private kickPivot = new Group();
  anchors: Record<string, Object3D> = {};
  private hull: Mesh[] = [];
  m: DeviceMaterials;
  private innerMats: ScreenMaterial[] = [];
  private outerMats: ScreenMaterial[] = [];
  inner: ScreenDeck;
  outer: ScreenDeck;
  private layersL: Layers;
  private layersR: Layers;
  private internals: Group[] = [];
  private xrayEdges: Mesh[] = [];
  private vapor!: ShaderMaterial;
  private flow!: Points;
  private flowMat!: ShaderMaterial;
  private flare!: Sprite;
  private caseRight = new Group();
  private caseLeft = new Group();
  private caseHull: Mesh[] = [];

  constructor(opts: { hingeDetail: number }) {
    this.m = createMaterials();
    this.root.add(this.spin);
    this.spin.add(this.orient);
    this.orient.add(this.foldRoot);
    this.foldRoot.add(this.rightPanel, this.leftPivot, this.hingePivot);
    this.leftPivot.position.set(0, 0, PIVOT);
    this.leftPivot.add(this.leftPanel);
    this.leftPanel.position.z = -PIVOT;

    this.layersR = this.buildPanel(this.rightPanel, 1);
    this.layersL = this.buildPanel(this.leftPanel, -1);
    this.buildRearCameras(this.layersR.back);
    this.buildOuterDisplay(this.layersL.back);
    this.buildButtons(this.layersR.frame);
    this.buildInternals();

    const r = T + GAP / 2;
    const cover = new CylinderGeometry(r, r, H - 0.006, 48, 1, false, Math.PI / 2 + 0.1, Math.PI - 0.2);
    this.hingeCover = new Mesh(cover, this.m.hinge);
    this.hingeCover.castShadow = true;
    this.hingePivot.position.set(0, 0, PIVOT);
    this.hingePivot.add(this.hingeCover, this.hingeMech);
    this.hull.push(this.hingeCover);
    this.anchors.hinge = new Object3D();
    this.anchors.hinge.position.set(-0.02, -0.38, -r);
    this.hingeCover.add(this.anchors.hinge);

    this.buildHingeMech(opts.hingeDetail);
    this.buildCase();
    this.inner = new ScreenDeck(this.innerMats);
    this.outer = new ScreenDeck(this.outerMats);
    this.setFold(0);
  }

  /** One half: frame, display stack and an internals group, each on its own layer for the exploded view. */
  private buildPanel(panel: Group, side: number): Layers {
    const L: Layers = {
      back: new Group(),
      internals: new Group(),
      frame: new Group(),
      plate: new Group(),
      oled: new Group(),
      glass: new Group(),
    };
    panel.add(L.back, L.internals, L.frame, L.plate, L.oled, L.glass);
    this.internals.push(L.internals);

    const bevelSize = 0.006;
    const bevelT = 0.009;
    const ring = halfShape(side, bevelSize);
    ring.holes.push(halfPath(side, 0.017));
    const frameGeo = new ExtrudeGeometry(ring, {
      depth: T - 2 * bevelT,
      bevelEnabled: true,
      bevelThickness: bevelT,
      bevelSize,
      bevelSegments: 6,
      curveSegments: 32,
    });
    frameGeo.translate(0, 0, -(T - 2 * bevelT) / 2);
    const frame = new Mesh(frameGeo, this.m.frame);
    frame.castShadow = true;
    L.frame.add(frame);
    this.hull.push(frame);
    const edge = new Mesh(frameGeo, this.m.xrayEdge);
    edge.visible = false;
    edge.renderOrder = 5;
    frame.add(edge);
    this.xrayEdges.push(edge);

    const face = new ShapeGeometry(halfShape(side, 0.0025, 0), 24);
    const bezel = new Mesh(face, this.m.bezel);
    bezel.position.z = T / 2 + 3e-4;
    L.oled.add(bezel);

    // Inner display: each half shows its side of one continuous image.
    const x0 = side > 0 ? 0 : -W + BZ_IN;
    const x1 = side > 0 ? W - BZ_IN : 0;
    const screenGeo = new ShapeGeometry(
      roundedRect(new Shape(), x0, x1, -H / 2 + BZ_IN, H / 2 - BZ_IN, side > 0 ? 0 : R - BZ_IN, side > 0 ? R - BZ_IN : 0),
      24,
    );
    setUVs(screenGeo, (x, y) => [(x + W - BZ_IN) / (2 * W - 2 * BZ_IN), (y + H / 2 - BZ_IN) / (H - 2 * BZ_IN)]);
    const screenMat = createScreenMaterial({ gloss: 0.15, aspect: INNER_ASPECT, udc: [0.715, 0.945] });
    this.innerMats.push(screenMat);
    const screen = new Mesh(screenGeo, screenMat);
    screen.position.z = T / 2 + 6e-4;
    L.oled.add(screen);

    const glass = new Mesh(face, this.m.innerGlass);
    glass.position.z = T / 2 + 0.001;
    glass.renderOrder = 2;
    L.glass.add(glass);

    const plate = new Mesh(new ShapeGeometry(halfShape(side, 0.014), 16), this.m.plate);
    plate.material.side = DoubleSide;
    plate.position.z = T / 2 - 0.007;
    L.plate.add(plate);

    if (side < 0) {
      const anchor = (name: string, parent: Object3D, x: number, y: number, z: number) => {
        const a = new Object3D();
        a.position.set(x, y, z);
        parent.add(a);
        this.anchors[name] = a;
      };
      anchor("glass", L.glass, -W + 0.02, 0.42, T / 2);
      anchor("oled", L.oled, -W + 0.02, 0.2, T / 2);
      anchor("plate", L.plate, -W + 0.02, -0.02, T / 2 - 0.007);
      anchor("frame", L.frame, -W, -0.22, 0);
      anchor("back", L.back, -W + 0.02, -0.44, -T / 2);
    }
    return L;
  }

  private buildRearCameras(parent: Group) {
    const backGeo = new ShapeGeometry(halfShape(1, 0.0025), 24);
    backGeo.rotateX(Math.PI);
    const back = new Mesh(backGeo, this.m.backGlass);
    back.position.z = -T / 2 - 3e-4;
    back.castShadow = true;
    parent.add(back);

    const plateauW = 0.5;
    const cx = W - 0.045 - plateauW / 2;
    const cy = 0.44;
    const plateauGeo = new ExtrudeGeometry(capsule(plateauW, 0.2), {
      depth: 0.004,
      bevelEnabled: true,
      bevelThickness: 0.0035,
      bevelSize: 0.004,
      bevelSegments: 5,
      curveSegments: 32,
    });
    plateauGeo.rotateX(Math.PI);
    const plateau = new Mesh(plateauGeo, this.m.plateau);
    plateau.position.set(cx, cy, -T / 2 - 5e-4);
    plateau.castShadow = true;
    parent.add(plateau);
    this.hull.push(plateau);

    const lensZ = -T / 2 - 0.012;
    const lens = (x: number) => {
      const g = new Group();
      g.position.set(x, cy, lensZ);
      const ring = new Mesh(new CylinderGeometry(0.068, 0.07, 0.009, 64).rotateX(Math.PI / 2), this.m.lensRing);
      const glass = new Mesh(new CylinderGeometry(0.058, 0.058, 0.0094, 64).rotateX(Math.PI / 2), this.m.lensGlass);
      const core = new Mesh(new CylinderGeometry(0.022, 0.022, 0.0098, 48).rotateX(Math.PI / 2), this.m.lensCore);
      g.add(ring, glass, core);
      parent.add(g);
      return g;
    };
    const main = lens(W - 0.145);
    lens(W - 0.305);
    this.anchors.lens = new Object3D();
    this.anchors.lens.position.set(0, 0, -0.01);
    main.add(this.anchors.lens);

    const flash = new Mesh(new CylinderGeometry(0.019, 0.019, 0.004, 32).rotateX(Math.PI / 2), this.m.flash);
    flash.position.set(cx - plateauW / 2 + 0.09, 0.395, -T / 2 - 0.009);
    const mic = new Mesh(new RoundedBoxGeometry(0.036, 0.012, 0.004, 2, 0.002), this.m.mic);
    mic.position.set(cx - plateauW / 2 + 0.09, 0.49, -T / 2 - 0.009);
    parent.add(flash, mic);

    this.flare = new Sprite(
      new SpriteMaterial({
        map: flareTexture(),
        color: "#bfd6ff",
        transparent: true,
        opacity: 0,
        depthTest: false,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    this.flare.scale.setScalar(0.001);
    this.flare.renderOrder = 10;
    main.add(this.flare);
  }

  private buildOuterDisplay(parent: Group) {
    const faceGeo = new ShapeGeometry(halfShape(-1, 0.0025), 24);
    faceGeo.rotateX(Math.PI);
    const bezel = new Mesh(faceGeo, this.m.bezel);
    bezel.position.z = -T / 2 - 3e-4;
    bezel.castShadow = true;
    parent.add(bezel);

    const x0 = -W + BZ_OUT;
    const x1 = -BZ_OUT;
    const y0 = -H / 2 + BZ_OUT;
    const y1 = H / 2 - BZ_OUT;
    const screenGeo = new ShapeGeometry(roundedRect(new Shape(), x0, x1, y0, y1, R - BZ_OUT, 0), 24);
    screenGeo.rotateX(Math.PI);
    setUVs(screenGeo, (x, y) => [(x1 - x) / (x1 - x0), (y - y0) / (y1 - y0)]);
    const mat = createScreenMaterial({ gloss: 0.85, aspect: OUTER_ASPECT });
    this.outerMats.push(mat);
    const screen = new Mesh(screenGeo, mat);
    screen.position.z = -T / 2 - 6e-4;
    parent.add(screen);

    const punch = new Mesh(new CircleGeometry(0.0145, 32).rotateX(Math.PI), this.m.bezel);
    punch.position.set(x1 - 0.9 * (x1 - x0), y0 + 0.935 * (y1 - y0), -T / 2 - 8e-4);
    parent.add(punch);

    const glass = new Mesh(faceGeo.clone(), this.m.outerGlass);
    glass.position.z = -T / 2 - 0.001;
    glass.renderOrder = 2;
    parent.add(glass);
  }

  private buildButtons(parent: Group) {
    const button = (w: number, h: number, d: number, x: number, y: number) => {
      const b = new Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.45), this.m.frame);
      b.position.set(x, y, 0);
      parent.add(b);
      return b;
    };
    button(0.1, 0.012, 0.022, 0.43, H / 2 + 0.002);
    button(0.1, 0.012, 0.022, 0.57, H / 2 + 0.002);
    const side = button(0.012, 0.2, 0.026, W + 0.002, 0.17);
    const sensor = new Mesh(new RoundedBoxGeometry(0.004, 0.204, 0.03, 2, 0.0018), this.m.lensRing);
    sensor.position.x = -0.004;
    side.add(sensor);
  }

  /** Logic board, A20 chip, vapor chamber, two batteries and the charge particles. */
  private buildInternals() {
    const m = this.m;
    const R_ = this.layersR.internals;
    const board = new Mesh(new BoxGeometry(0.56, 0.4, 0.004), m.board);
    board.position.set(0.41, 0.26, -0.014);
    const chip = new Mesh(new BoxGeometry(0.12, 0.12, 0.006), m.chip);
    chip.position.set(0.3, 0.22, -0.008);
    const batteryR = new Mesh(new RoundedBoxGeometry(0.6, 0.52, 0.018, 2, 0.006), m.battery);
    batteryR.position.set(0.41, -0.27, -0.006);
    R_.add(board, chip, batteryR);

    this.vapor = new ShaderMaterial({
      uniforms: { uHeat: { value: 0 }, uOpacity: { value: 0 }, uTime: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uHeat, uOpacity, uTime; varying vec2 vUv;
        void main(){
          vec2 p = (vUv - vec2(0.22, 0.4)) * vec2(1.3, 1.0);
          float d = length(p);
          float spread = mix(0.06, 0.95, uHeat);
          float amp = mix(1.0, 0.32, uHeat);
          float h = exp(-(d*d)/(spread*spread)) * amp;
          h += 0.04 * sin(vUv.x * 60.0 + uTime) * sin(vUv.y * 60.0);
          vec3 c = mix(vec3(0.04,0.18,0.85), vec3(0.75,0.12,0.7), smoothstep(0.0,0.35,h));
          c = mix(c, vec3(1.0,0.5,0.12), smoothstep(0.35,0.7,h));
          c = mix(c, vec3(1.0,0.95,0.65), smoothstep(0.7,1.0,h));
          float grid = step(0.94, fract(vUv.x * 24.0)) + step(0.94, fract(vUv.y * 18.0));
          float a = (0.18 + h * 0.9 + grid * 0.08) * uOpacity;
          gl_FragColor = vec4(c * (0.6 + h), a);
        }`,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
    });
    const vapor = new Mesh(new PlaneGeometry(0.68, 0.5), this.vapor);
    vapor.position.set(0.41, 0.24, 0.006);
    vapor.renderOrder = 4;
    R_.add(vapor);

    const batteryL = new Mesh(new RoundedBoxGeometry(0.62, 0.98, 0.018, 2, 0.006), m.battery);
    batteryL.position.set(-0.42, -0.02, -0.006);
    this.layersL.internals.add(batteryL);

    const anchor = (name: string, parent: Object3D, x: number, y: number, z: number) => {
      const a = new Object3D();
      a.position.set(x, y, z);
      parent.add(a);
      this.anchors[name] = a;
    };
    anchor("chip", chip, 0, 0, 0);
    anchor("vapor", vapor, 0.25, 0.18, 0);
    anchor("batteryR", batteryR, 0, 0, 0);
    anchor("batteryL", batteryL, 0, 0, 0);

    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(new Float32Array(270), 3));
    geo.setAttribute("aSeed", new BufferAttribute(Float32Array.from({ length: 90 }, (_, i) => i / 90), 1));
    this.flowMat = new ShaderMaterial({
      uniforms: { uOpacity: { value: 0 }, uSize: { value: 70 } },
      vertexShader: /* glsl */ `
        attribute float aSeed; uniform float uSize; varying float vA;
        void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = uSize * (0.6 + 0.4 * fract(aSeed * 7.0)) / -mv.z; vA = 0.5 + 0.5 * fract(aSeed * 13.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uOpacity; varying float vA;
        void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d);
          gl_FragColor = vec4(vec3(0.45, 0.95, 1.0) * (0.6 + a), a * uOpacity * vA); }`,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
    });
    this.flow = new Points(geo, this.flowMat);
    this.flow.frustumCulled = false;
    this.flow.renderOrder = 6;
    this.flow.visible = false;
    this.foldRoot.add(this.flow);
  }

  /** Instanced cams, links and pins along the hinge, shown in the exploded view. */
  private buildHingeMech(detail: number) {
    const n = Math.max(8, Math.round(26 * detail));
    const cams = new InstancedMesh(new CylinderGeometry(0.017, 0.017, 0.022, 20), this.m.hingeMech, n);
    const links = new InstancedMesh(new BoxGeometry(0.05, 0.014, 0.007), this.m.hingeMech, n * 2);
    const pins = new InstancedMesh(new CylinderGeometry(0.005, 0.005, 0.03, 10), this.m.hingeMech, n);
    const o = new Object3D();
    for (let i = 0; i < n; i++) {
      const y = -H / 2 + 0.05 + (i * (H - 0.1)) / (n - 1);
      o.position.set(0, y, -0.03);
      o.rotation.set(0, 0, 0);
      o.updateMatrix();
      cams.setMatrixAt(i, o.matrix);
      for (let k = 0; k < 2; k++) {
        o.position.set(k ? 0.03 : -0.03, y + 0.008, -0.03);
        o.rotation.set(0, 0, k ? 0.25 : -0.25);
        o.updateMatrix();
        links.setMatrixAt(i * 2 + k, o.matrix);
      }
      o.position.set(0, y, -0.05);
      o.rotation.set(Math.PI / 2, 0, 0);
      o.updateMatrix();
      pins.setMatrixAt(i, o.matrix);
    }
    this.hingeMech.add(cams, links, pins);
    this.hingeMech.visible = false;
  }

  /** Two-part case and its kickstand. */
  private buildCase() {
    const backShape = halfShape(1, -0.009, 0.006);
    backShape.holes.push(roundedRect(new Path(), W - 0.045 - 0.5 - 0.012, W - 0.045 + 0.012, 0.328, 0.552, 0.112, 0.112));
    const backGeo = new ExtrudeGeometry(backShape, {
      depth: 0.003,
      bevelEnabled: true,
      bevelThickness: 0.0015,
      bevelSize: 0.0015,
      bevelSegments: 2,
      curveSegments: 24,
    });
    backGeo.translate(0, 0, -T / 2 - 0.0055);
    const wallGeo = new ExtrudeGeometry(caseWall(0.009), {
      depth: T + 0.004,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 3,
      curveSegments: 24,
    });
    wallGeo.translate(0, 0, -T / 2 - 0.0055);
    const wallGeoL = wallGeo.clone().scale(-1, 1, 1);
    const mat = this.m.caseMat;
    mat.side = DoubleSide;
    const back = new Mesh(backGeo, mat);
    const wallR = new Mesh(wallGeo, mat);
    const wallL = new Mesh(wallGeoL, mat);
    this.caseRight.add(back, wallR);
    this.caseLeft.add(wallL);
    this.rightPanel.add(this.caseRight);
    this.leftPanel.add(this.caseLeft);
    this.kickPivot.position.set(0.41, 0.08, -T / 2 - 0.0075);
    const stand = new Mesh(new RoundedBoxGeometry(0.46, 0.46, 0.006, 3, 0.0028), mat);
    stand.position.set(0, -0.23, -0.002);
    this.kickPivot.add(stand);
    this.caseRight.add(this.kickPivot);
    this.caseHull = [back, wallR, wallL, stand];
    for (const mesh of this.caseHull) mesh.castShadow = true;
    this.caseRight.visible = this.caseLeft.visible = false;
  }

  /** 0 = closed, 180 = flat open. Keeps the device centred while it opens. */
  setFold(deg: number) {
    const a = (180 - deg) * DEG;
    this.leftPivot.rotation.y = a;
    this.hingePivot.rotation.y = a / 2;
    const dx = 0.4115 * Math.min(1, 1 - Math.cos(a));
    const dz = PIVOT * (1 - Math.cos(a)) * 0.5;
    this.foldRoot.position.set(-dx, 0, -dz);
  }

  setExplode(t: number) {
    const offsets: [keyof Layers, number][] = [
      ["back", -0.34],
      ["internals", -0.17],
      ["frame", 0],
      ["plate", 0.15],
      ["oled", 0.28],
      ["glass", 0.4],
    ];
    for (const [k, z] of offsets) {
      this.layersR[k].position.z = z * t;
      this.layersL[k].position.z = z * t;
    }
    this.rightPanel.position.x = 0.07 * t;
    this.leftPanel.position.x = -0.07 * t;
    this.hingeCover.position.z = -0.3 * t;
    this.hingeMech.visible = t > 0.01;
    this.hingeMech.position.z = -0.1 * t;
  }

  setXray(t: number, explode: number) {
    applyXray(this.m, t);
    const on = t > 0.002;
    for (const mat of [...this.innerMats, ...this.outerMats]) {
      if (mat.transparent !== on) {
        mat.transparent = on;
        mat.depthWrite = !on;
        mat.needsUpdate = true;
      }
      mat.uniforms.uOpacity.value = 1 - 0.9 * t;
    }
    for (const e of this.xrayEdges) e.visible = t > 0.01;
    const showInside = t > 0.01 || explode > 0.01;
    for (const g of this.internals) g.visible = showInside;
    this.vapor.uniforms.uOpacity.value = t;
  }

  private from = new Vector3(-0.42, -0.02, 0.02);
  private to = new Vector3(0.41, -0.27, 0.02);

  setInternals(s: InternalsState) {
    this.vapor.uniforms.uHeat.value = s.heat;
    this.vapor.uniforms.uTime.value = s.time;
    const pulse = 0.5 + 0.5 * Math.sin(s.time * 4);
    this.m.battery.emissiveIntensity = s.battery * (1.6 + 1.2 * pulse);
    this.m.chip.emissiveIntensity = 0.15 + s.heat * 0.9;
    this.m.board.emissiveIntensity = s.battery * 0.3;
    this.flow.visible = s.flow > 0.01;
    this.flowMat.uniforms.uOpacity.value = s.flow;
    if (!this.flow.visible) return;
    // Particles arc from one battery to the other.
    const pos = this.flow.geometry.attributes.position as BufferAttribute;
    const seed = this.flow.geometry.attributes.aSeed as BufferAttribute;
    const a = this.from;
    const b = this.to;
    for (let i = 0; i < pos.count; i++) {
      const k = (seed.getX(i) + s.time * 0.35) % 1;
      const lane = ((i % 3) - 1) * 0.07;
      const x = a.x + (b.x - a.x) * k;
      const y = a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * 0.18 + lane;
      const z = 0.03 + Math.sin(k * Math.PI) * 0.05;
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
  }

  setFlare(t: number) {
    this.flare.material.opacity = t;
    this.flare.scale.set(0.42 * t + 0.001, 0.21 * t + 0.001, 1);
  }

  setCase(t: number, kick: number) {
    const on = t > 0.002;
    this.caseRight.visible = this.caseLeft.visible = on;
    const z = (1 - t) * -0.6;
    this.caseRight.position.z = z;
    this.caseLeft.position.z = z;
    this.m.caseMat.opacity = Math.min(1, t * 1.6);
    const solid = t >= 0.999;
    if (this.m.caseMat.transparent === solid) {
      this.m.caseMat.transparent = !solid;
      this.m.caseMat.depthWrite = solid;
      this.m.caseMat.needsUpdate = true;
    }
    this.kickPivot.rotation.x = kick * 40 * DEG;
  }

  setColorway(t: number) {
    applyColorway(this.m, t);
  }

  hullMeshes() {
    return this.caseLeft.visible ? [...this.hull, ...this.caseHull] : this.hull;
  }

  dispose() {
    this.inner.dispose();
    this.outer.dispose();
    this.root.traverse((o) => {
      const mesh = o as Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mat = mesh.material;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else if (mat) {
        const withMaps = mat as unknown as { map?: { dispose(): void }; emissiveMap?: { dispose(): void } };
        withMaps.map?.dispose();
        withMaps.emissiveMap?.dispose();
        mat.dispose();
      }
    });
  }
}
