import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { ChallengeStationKey, CitadelStationKey } from '../../game/citadelChallenges.ts';

export interface CelebrationEvent {
  station: ChallengeStationKey | 'victory';
  seq: number;
}

export interface StrikeEvent {
  type: 'warn' | 'explode' | 'reset';
  seq: number;
}

export interface FlightTelemetry {
  flying: boolean;
  progress: number;
  speedKmh: number;
  bankDeg: number;
  targetStation: CitadelStationKey;
  aimX?: number;
  aimY?: number;
}

interface CashflowCitadelSceneProps {
  activeStation: CitadelStationKey;
  completedStations: ChallengeStationKey[];
  isDark: boolean;
  celebrationEvent: CelebrationEvent | null;
  strikeEvent: StrikeEvent | null;
  onSelectStation: (station: CitadelStationKey) => void;
  onFlightTelemetry?: (t: FlightTelemetry) => void;
}

interface StationCameraSpec {
  nodePos: THREE.Vector3 | null;
  camPos: THREE.Vector3;
  target: THREE.Vector3;
}

const ORIGIN_POS = new THREE.Vector3(0, 1.05, 0);

const STATION_SPECS: Record<CitadelStationKey, StationCameraSpec> = {
  overview: {
    nodePos: null,
    camPos: new THREE.Vector3(17.8, 12.6, 17.8),
    target: new THREE.Vector3(0, 0.8, 0),
  },
  origin: {
    nodePos: ORIGIN_POS.clone(),
    camPos: new THREE.Vector3(6.8, 5.2, 7.6),
    target: new THREE.Vector3(0, 1.5, 0),
  },
  bank: {
    nodePos: new THREE.Vector3(-6.4, 1.05, -2.8),
    camPos: new THREE.Vector3(-12.2, 6.4, 3.2),
    target: new THREE.Vector3(-6.4, 2.2, -2.8),
  },
  inflation: {
    nodePos: new THREE.Vector3(6.4, 1.05, -2.8),
    camPos: new THREE.Vector3(12.2, 6.2, 3.2),
    target: new THREE.Vector3(6.4, 2.0, -2.8),
  },
  dock: {
    nodePos: new THREE.Vector3(0, 1.05, 6.6),
    camPos: new THREE.Vector3(6.6, 5.6, 12.8),
    target: new THREE.Vector3(0, 1.8, 6.6),
  },
};

const OUTER_STATIONS: ChallengeStationKey[] = ['bank', 'inflation', 'dock'];

const FLOATING_EQUATIONS = [
  'A = P(1 + r/n)^{nt}',
  'M = V·i / [1 − (1+i)⁻ⁿ]',
  'e ≈ 2.71828',
  'PV = A(1 + r/n)⁻ⁿᵗ',
  'S₂₄ = 252.206.306 ₫',
  '112.715.978 ₫',
  '9.995.231 ₫/tháng',
  'r_real = (r − g)/(1 + g)',
  '50 / 30 / 20',
  'APY = (1 + r/n)ⁿ − 1',
  '88.718.567 ₫',
  '∑ Cₜ / (1+r)ᵗ',
];

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

// --- Procedural Canvas Textures (0 external image dependencies) ---

function makeTechDeckTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1b2430';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle panels
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  // Glowing circuit accents
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 16; i++) {
    const x = (i * 97) % 448;
    const y = (i * 131) % 448;
    ctx.strokeRect(x + 8, y + 8, 48, 48);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRockCliffTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#5a606a');
  grad.addColorStop(0.5, '#3b414a');
  grad.addColorStop(1, '#1e242d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Striated cliff cracks inspired by rocky floating island reference
  for (let i = 0; i < 140; i++) {
    const x = (i * 37) % 512;
    const w = 4 + (i % 16);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(20,24,30,0.45)' : 'rgba(130,138,150,0.22)';
    ctx.fillRect(x, 0, w, 512);
  }
  for (let i = 0; i < 36; i++) {
    const y = (i * 53) % 512;
    ctx.fillStyle = 'rgba(15,18,24,0.42)';
    ctx.fillRect(0, y, 512, 3 + (i % 4));
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeNeonBuildingTexture(accent: string, secondary: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0e1624';
  ctx.fillRect(0, 0, 256, 512);

  for (let y = 12; y < 500; y += 20) {
    for (let x = 14; x < 242; x += 28) {
      const rnd = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const frac = rnd - Math.floor(rnd);
      if (frac > 0.28) {
        ctx.fillStyle = frac > 0.8 ? secondary : frac > 0.5 ? accent : 'rgba(148,163,184,0.28)';
        ctx.fillRect(x, y, 16, 8);
      }
    }
  }
  // Vertical neon strip
  ctx.fillStyle = accent;
  ctx.fillRect(6, 0, 4, 512);
  ctx.fillRect(246, 0, 4, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCloudSpriteTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const drawPuff = (x: number, y: number, r: number, a: number) => {
    const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    g.addColorStop(0, `rgba(215, 232, 255, ${a})`);
    g.addColorStop(0.55, `rgba(140, 175, 225, ${a * 0.45})`);
    g.addColorStop(1, 'rgba(30, 50, 80, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  drawPuff(85, 72, 52, 0.58);
  drawPuff(132, 58, 58, 0.65);
  drawPuff(178, 74, 48, 0.52);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeEquationSpriteTexture(text: string, color: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 128);

  // Subtle holographic backdrop pill
  ctx.fillStyle = 'rgba(10, 22, 38, 0.58)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(14, 18, 484, 92, 18);
  ctx.fill();
  ctx.stroke();

  ctx.font = 'bold 34px "JetBrains Mono", "Be Vietnam Pro", monospace';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.fillText(text, 256, 65);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildRollerCoasterCurve(
  from: THREE.Vector3,
  to: THREE.Vector3,
  archHeight: number,
  sideSwing: number,
): THREE.CatmullRomCurve3 {
  const mid = from.clone().add(to).multiplyScalar(0.5);
  const dir = to.clone().sub(from).normalize();
  const perp = new THREE.Vector3(-dir.z, 0, dir.x);

  const p1 = from.clone().lerp(mid, 0.45).add(new THREE.Vector3(0, archHeight * 0.72, 0)).addScaledVector(perp, sideSwing);
  const p2 = mid.clone().add(new THREE.Vector3(0, archHeight, 0)).addScaledVector(perp, sideSwing * 0.4);
  const p3 = mid.clone().lerp(to, 0.55).add(new THREE.Vector3(0, archHeight * 0.65, 0)).addScaledVector(perp, -sideSwing * 0.6);

  return new THREE.CatmullRomCurve3([from.clone(), p1, p2, p3, to.clone()], false, 'catmullrom', 0.45);
}

export function CashflowCitadelScene({
  activeStation,
  completedStations,
  isDark,
  celebrationEvent,
  strikeEvent,
  onSelectStation,
  onFlightTelemetry,
}: CashflowCitadelSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const onSelectRef = useRef(onSelectStation);
  onSelectRef.current = onSelectStation;
  const onTelemetryRef = useRef(onFlightTelemetry);
  onTelemetryRef.current = onFlightTelemetry;

  const targetCamPosRef = useRef(STATION_SPECS.overview.camPos.clone());
  const targetLookAtRef = useRef(STATION_SPECS.overview.target.clone());
  const camTransitionRef = useRef(false);

  const currentStationRef = useRef<'origin' | ChallengeStationKey>('origin');
  const startFlightRef = useRef<((target: 'origin' | ChallengeStationKey) => void) | null>(null);
  const themeUpdateRef = useRef<((dark: boolean, done: ChallengeStationKey[]) => void) | null>(null);
  const triggerCelebrationRef = useRef<((station: ChallengeStationKey | 'victory') => void) | null>(null);
  const triggerStrikeRef = useRef<((type: 'warn' | 'explode' | 'reset') => void) | null>(null);
  const completedRef = useRef<ChallengeStationKey[]>(completedStations);
  completedRef.current = completedStations;

  useEffect(() => {
    const spec = STATION_SPECS[activeStation];
    targetCamPosRef.current.copy(spec.camPos);
    targetLookAtRef.current.copy(spec.target);
    camTransitionRef.current = true;

    if (activeStation === 'overview') return;
    const targetNode = activeStation as 'origin' | ChallengeStationKey;
    if (targetNode !== currentStationRef.current) {
      startFlightRef.current?.(targetNode);
      currentStationRef.current = targetNode;
    }
  }, [activeStation]);

  useEffect(() => {
    themeUpdateRef.current?.(isDark, completedStations);
  }, [isDark, completedStations]);

  useEffect(() => {
    if (!celebrationEvent) return;
    triggerCelebrationRef.current?.(celebrationEvent.station);
  }, [celebrationEvent]);

  useEffect(() => {
    if (!strikeEvent) return;
    triggerStrikeRef.current?.(strikeEvent.type);
    if (strikeEvent.type === 'reset') {
      currentStationRef.current = 'origin';
    }
  }, [strikeEvent]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const width = Math.max(280, container.clientWidth);
    const height = Math.max(260, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 180);
    camera.position.copy(STATION_SPECS.overview.camPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 1.98;
    controls.minDistance = 4.5;
    controls.maxDistance = 36;
    controls.target.copy(STATION_SPECS.overview.target);
    controls.update();
    controls.addEventListener('start', () => {
      camTransitionRef.current = false;
    });

    // Procedural Textures
    const techDeckTex = makeTechDeckTexture();
    const rockCliffTex = makeRockCliffTexture();
    const neonTexCyan = makeNeonBuildingTexture('#22d3ee', '#facc15');
    const neonTexPink = makeNeonBuildingTexture('#f472b6', '#38bdf8');
    const neonTexAmber = makeNeonBuildingTexture('#fbbf24', '#22d3ee');
    const cloudTex = makeCloudSpriteTexture();
    const equationTextures = FLOATING_EQUATIONS.map((eq, idx) => {
      const palette = ['#22d3ee', '#bfe87a', '#f472b6', '#fbbf24'];
      return makeEquationSpriteTexture(eq, palette[idx % palette.length]);
    });

    const disposableGeos: THREE.BufferGeometry[] = [];
    const disposableMats: THREE.Material[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposableGeos.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposableMats.push(m);
      return m;
    };

    // Cinematic Cyberpunk Lighting
    const hemiLight = new THREE.HemisphereLight(0x88d4ff, 0x1e293b, 1.1);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.6);
    keyLight.position.set(14, 24, 16);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    const d = 16;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 55;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const neonRimCyan = new THREE.DirectionalLight(0x22d3ee, 1.25);
    neonRimCyan.position.set(-16, 10, -14);
    scene.add(neonRimCyan);

    const neonRimPink = new THREE.DirectionalLight(0xf472b6, 0.72);
    neonRimPink.position.set(14, 6, -15);
    scene.add(neonRimPink);

    const corePointLight = new THREE.PointLight(0x38bdf8, 4.0, 22, 1.4);
    corePointLight.position.set(0, 3.2, 0);
    scene.add(corePointLight);

    // Core Materials
    const mats = {
      deck: trackMat(new THREE.MeshStandardMaterial({ map: techDeckTex, roughness: 0.45, metalness: 0.65 })),
      rock: trackMat(new THREE.MeshStandardMaterial({ map: rockCliffTex, roughness: 0.9, metalness: 0.08 })),
      slate: trackMat(new THREE.MeshStandardMaterial({ color: 0x26313d, roughness: 0.48, metalness: 0.52 })),
      cyanGlow: trackMat(new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.5, roughness: 0.2 })),
      limeGlow: trackMat(new THREE.MeshStandardMaterial({ color: 0xbfe87a, emissive: 0x65a30d, emissiveIntensity: 1.1, roughness: 0.22 })),
      amberGlow: trackMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 1.1, roughness: 0.2 })),
      pinkGlow: trackMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xdb2777, emissiveIntensity: 1.15, roughness: 0.22 })),
      brass: trackMat(new THREE.MeshStandardMaterial({ color: 0xe0bc78, roughness: 0.25, metalness: 0.88 })),
      glass: trackMat(new THREE.MeshPhysicalMaterial({
        color: 0x67e8f9,
        roughness: 0.08,
        metalness: 0.1,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      })),
    };

    const buildingMats = [
      trackMat(new THREE.MeshStandardMaterial({ map: neonTexCyan, emissive: 0x22d3ee, emissiveMap: neonTexCyan, emissiveIntensity: 0.95, roughness: 0.4, metalness: 0.55 })),
      trackMat(new THREE.MeshStandardMaterial({ map: neonTexPink, emissive: 0xf472b6, emissiveMap: neonTexPink, emissiveIntensity: 0.9, roughness: 0.4, metalness: 0.55 })),
      trackMat(new THREE.MeshStandardMaterial({ map: neonTexAmber, emissive: 0xfbbf24, emissiveMap: neonTexAmber, emissiveIntensity: 0.85, roughness: 0.4, metalness: 0.55 })),
    ];

    const stationBeaconMats: Record<ChallengeStationKey, THREE.MeshStandardMaterial> = {
      bank: trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, emissive: 0x1e293b, emissiveIntensity: 0.4, roughness: 0.22, metalness: 0.7 })),
      inflation: trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, emissive: 0x1e293b, emissiveIntensity: 0.4, roughness: 0.22, metalness: 0.7 })),
      dock: trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, emissive: 0x1e293b, emissiveIntensity: 0.4, roughness: 0.22, metalness: 0.7 })),
    };

    const tubeSkinMats: Record<ChallengeStationKey, THREE.MeshBasicMaterial> = {
      bank: trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })),
      inflation: trackMat(new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })),
      dock: trackMat(new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })),
    };

    const tubeArchMats: Record<ChallengeStationKey, THREE.MeshBasicMaterial> = {
      bank: trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 })),
      inflation: trackMat(new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.72 })),
      dock: trackMat(new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.72 })),
    };

    const rippleMats: Record<ChallengeStationKey | 'origin', THREE.MeshBasicMaterial> = {
      origin: trackMat(new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0, side: THREE.DoubleSide })),
      bank: trackMat(new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0, side: THREE.DoubleSide })),
      inflation: trackMat(new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0, side: THREE.DoubleSide })),
      dock: trackMat(new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0, side: THREE.DoubleSide })),
    };

    // Starfield Cosmos Dome
    const starCount = 420;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 42 + Math.random() * 55;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) * 0.75 + 8;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = trackGeo(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = trackMat(new THREE.PointsMaterial({ color: 0xdbeafe, size: 0.34, transparent: true, opacity: 0.85, depthWrite: false }));
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Background Cloud Layer drifting below & around the floating island
    const cloudMat = trackMat(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.55, depthWrite: false }));
    const cloudSprites: Array<{ sprite: THREE.Sprite; baseAngle: number; radius: number; speed: number; y: number }> = [];
    for (let i = 0; i < 18; i++) {
      const sp = new THREE.Sprite(cloudMat);
      const radius = 14 + (i % 5) * 4.2;
      const baseAngle = (i / 18) * Math.PI * 2;
      const y = -5.5 + (i % 4) * 2.1;
      sp.scale.set(11 + (i % 3) * 4, 5.2 + (i % 2) * 1.8, 1);
      sp.position.set(Math.cos(baseAngle) * radius, y, Math.sin(baseAngle) * radius);
      scene.add(sp);
      cloudSprites.push({ sprite: sp, baseAngle, radius, speed: 0.014 + (i % 3) * 0.008, y });
    }

    // Floating 3D Math Equations & Numbers in Space
    const eqSprites: Array<{ sprite: THREE.Sprite; angle: number; radius: number; y: number; speed: number; bobPhase: number }> = [];
    equationTextures.forEach((tex, idx) => {
      const mat = trackMat(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.88, depthWrite: false }));
      const sp = new THREE.Sprite(mat);
      const radius = 13.8 + (idx % 3) * 2.8;
      const angle = (idx / equationTextures.length) * Math.PI * 2;
      const y = 3.2 + (idx % 4) * 1.8;
      sp.scale.set(4.8, 1.2, 1);
      sp.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      scene.add(sp);
      eqSprites.push({ sprite: sp, angle, radius, y, speed: 0.032 + (idx % 2) * 0.015, bobPhase: idx * 0.8 });
    });

    // Clickable helper
    const clickableMeshes: THREE.Object3D[] = [];
    const registerClickable = (mesh: THREE.Mesh, key: CitadelStationKey) => {
      mesh.userData.stationKey = key;
      clickableMeshes.push(mesh);
    };

    // --- Floating Jagged Rocky Island + Cyberpunk City ---
    const island = new THREE.Group();

    // Tech hex upper deck
    const deck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(11.0, 9.8, 1.1, 6)), mats.deck);
    deck.position.y = 0.0;
    deck.receiveShadow = true;
    deck.castShadow = !isSoftwareGl;
    island.add(deck);

    // Glowing cyan hex edge ring
    const deckRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(11.0, 0.085, 10, 6)), mats.cyanGlow);
    deckRim.rotation.x = Math.PI / 2;
    deckRim.rotation.z = Math.PI / 6;
    deckRim.position.y = 0.56;
    island.add(deckRim);

    // Sculpted jagged rocky cliff underside (inspired by image_c00aefb0.png)
    const rockSpecs = [
      { x: 0, z: 0, rTop: 8.8, rBot: 1.8, h: 6.2, y: -3.4 },
      { x: -4.2, z: 2.2, rTop: 3.4, rBot: 0.45, h: 4.9, y: -2.9 },
      { x: 4.3, z: 1.9, rTop: 3.6, rBot: 0.5, h: 5.2, y: -3.0 },
      { x: -2.5, z: -4.4, rTop: 3.1, rBot: 0.35, h: 4.4, y: -2.6 },
      { x: 2.9, z: -4.2, rTop: 3.3, rBot: 0.4, h: 4.8, y: -2.8 },
      { x: 0, z: 4.8, rTop: 3.2, rBot: 0.4, h: 4.5, y: -2.7 },
      { x: -5.5, z: -1.6, rTop: 2.2, rBot: 0.3, h: 3.9, y: -2.3 },
      { x: 5.6, z: -1.4, rTop: 2.1, rBot: 0.25, h: 3.6, y: -2.2 },
    ];
    rockSpecs.forEach((s, idx) => {
      const rock = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(s.rTop, s.rBot, s.h, 7)), mats.rock);
      rock.position.set(s.x, s.y, s.z);
      rock.rotation.y = idx * 0.7;
      island.add(rock);
    });

    // Cyan crystal antigrav thrusters glowing under the cliff
    [
      { x: 0, y: -6.7, z: 0, s: 1.25 },
      { x: -4.2, y: -5.5, z: 2.2, s: 0.72 },
      { x: 4.3, y: -5.7, z: 1.9, s: 0.72 },
    ].forEach((t) => {
      const crystal = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.8 * t.s, 2.2 * t.s, 6)), mats.cyanGlow);
      crystal.rotation.x = Math.PI;
      crystal.position.set(t.x, t.y, t.z);
      island.add(crystal);
    });

    // Luminous Waterfall pouring off the island edge into clouds
    const waterfallMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.42, side: THREE.DoubleSide }));
    const waterfall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.5, 6.2)), waterfallMat);
    waterfall.position.set(-8.6, -2.5, 4.1);
    waterfall.rotation.y = -Math.PI * 0.36;
    island.add(waterfall);

    // Cyberpunk Neon Skyscrapers framing the city skyline
    const skyscrapers = [
      { x: -3.2, z: -7.2, w: 1.5, d: 1.4, h: 5.4, mat: buildingMats[0] },
      { x: -1.4, z: -8.0, w: 1.7, d: 1.5, h: 6.8, mat: buildingMats[1] },
      { x: 1.2, z: -7.9, w: 1.6, d: 1.4, h: 5.9, mat: buildingMats[2] },
      { x: 3.1, z: -7.1, w: 1.4, d: 1.4, h: 4.8, mat: buildingMats[0] },
      { x: -8.1, z: 0.6, w: 1.3, d: 1.6, h: 4.1, mat: buildingMats[1] },
      { x: 8.1, z: 0.8, w: 1.4, d: 1.5, h: 4.5, mat: buildingMats[2] },
      { x: -4.2, z: 6.7, w: 1.3, d: 1.2, h: 3.6, mat: buildingMats[0] },
      { x: 4.3, z: 6.6, w: 1.2, d: 1.3, h: 3.9, mat: buildingMats[1] },
    ];
    skyscrapers.forEach((b) => {
      const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(b.w, b.h, b.d)), b.mat);
      mesh.position.set(b.x, b.h / 2 + 0.52, b.z);
      mesh.castShadow = !isSoftwareGl;
      island.add(mesh);

      const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(b.w + 0.14, 0.14, b.d + 0.14)), mats.cyanGlow);
      cap.position.set(b.x, b.h + 0.58, b.z);
      island.add(cap);
    });

    // Volumetric light beam cones (soft additive glow)
    const beamMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.085,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const beamOrigin = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.6, 13.5, 24, 1, true)), beamMat);
    beamOrigin.position.set(0, 7.2, 0);
    island.add(beamOrigin);

    const beamBank = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.7, 9.2, 20, 1, true)), beamMat);
    beamBank.position.set(STATION_SPECS.bank.nodePos!.x, 5.1, STATION_SPECS.bank.nodePos!.z);
    island.add(beamBank);

    const beamInf = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.7, 9.2, 20, 1, true)), beamMat);
    beamInf.position.set(STATION_SPECS.inflation.nodePos!.x, 5.1, STATION_SPECS.inflation.nodePos!.z);
    island.add(beamInf);

    const beamDock = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.7, 9.2, 20, 1, true)), beamMat);
    beamDock.position.set(STATION_SPECS.dock.nodePos!.x, 5.1, STATION_SPECS.dock.nodePos!.z);
    island.add(beamDock);

    // Dual Orbital Energy Rings
    const orbitalOuter = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(12.2, 0.07, 12, 96)), mats.cyanGlow);
    orbitalOuter.rotation.x = Math.PI / 2 + 0.14;
    orbitalOuter.position.y = -1.2;
    scene.add(orbitalOuter);

    const orbitalInner = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(9.6, 0.05, 10, 72)), mats.brass);
    orbitalInner.rotation.x = Math.PI / 2 - 0.18;
    orbitalInner.position.y = 4.6;
    scene.add(orbitalInner);

    // Helper for Ripple Ring
    const createRipple = (mat: THREE.MeshBasicMaterial, r: number) => {
      const m = new THREE.Mesh(trackGeo(new THREE.RingGeometry(r * 0.72, r, 40)), mat);
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.7;
      return m;
    };

    // --- Station 0: Origin Holographic Globe Hub ---
    const originGroup = new THREE.Group();
    originGroup.position.set(ORIGIN_POS.x, 0, ORIGIN_POS.z);
    const pad0 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.9, 2.15, 0.28, 24)), mats.slate);
    pad0.position.y = 0.65;
    registerClickable(pad0, 'origin');
    originGroup.add(pad0);

    const pad0Rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.95, 0.06, 10, 32)), mats.cyanGlow);
    pad0Rim.rotation.x = Math.PI / 2;
    pad0Rim.position.y = 0.79;
    originGroup.add(pad0Rim);

    const holoGlobe = new THREE.Mesh(
      trackGeo(new THREE.IcosahedronGeometry(0.95, 2)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.72 })),
    );
    holoGlobe.position.y = 2.5;
    registerClickable(holoGlobe, 'origin');
    originGroup.add(holoGlobe);

    const originRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.38, 0.06, 12, 48)), mats.brass);
    originRing.position.y = 2.5;
    originGroup.add(originRing);

    const originRipple = createRipple(rippleMats.origin, 2.1);
    originGroup.add(originRipple);
    island.add(originGroup);

    // Hero subgroups for spring-bounce payoff
    const heroGroups: Record<ChallengeStationKey, THREE.Group> = {
      bank: new THREE.Group(),
      inflation: new THREE.Group(),
      dock: new THREE.Group(),
    };

    // --- Station 1: Bank (Simple vs Compound Neon Towers) ---
    const bankPos = STATION_SPECS.bank.nodePos!;
    const bankGroup = new THREE.Group();
    bankGroup.position.set(bankPos.x, 0, bankPos.z);
    const bankPad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.3, 2.55, 0.28, 6)), mats.slate);
    bankPad.position.y = 0.65;
    registerClickable(bankPad, 'bank');
    bankGroup.add(bankPad);
    const bankRipple = createRipple(rippleMats.bank, 2.3);
    bankGroup.add(bankRipple);

    for (let i = 0; i < 4; i++) {
      const h = 0.7 + i * 0.48;
      const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, h, 0.42)), mats.slate);
      col.position.set(-1.12 + i * 0.46, h / 2 + 0.79, -0.58);
      registerClickable(col, 'bank');
      heroGroups.bank.add(col);
    }
    for (let i = 0; i < 4; i++) {
      const h = 0.66 * Math.pow(1.62, i);
      const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.22, h, 20)), mats.limeGlow);
      col.position.set(-0.32 + i * 0.48, h / 2 + 0.79, 0.56);
      registerClickable(col, 'bank');
      heroGroups.bank.add(col);
      const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 20)), mats.brass);
      cap.position.set(-0.32 + i * 0.48, h + 0.84, 0.56);
      heroGroups.bank.add(cap);
    }
    bankGroup.add(heroGroups.bank);
    const bankBeacon = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.3)), stationBeaconMats.bank);
    bankBeacon.position.set(0, 4.35, 0);
    bankGroup.add(bankBeacon);
    island.add(bankGroup);

    // --- Station 2: Inflation CPI & Credit Towers ---
    const infPos = STATION_SPECS.inflation.nodePos!;
    const infGroup = new THREE.Group();
    infGroup.position.set(infPos.x, 0, infPos.z);
    const infPad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.3, 2.55, 0.28, 6)), mats.slate);
    infPad.position.y = 0.65;
    registerClickable(infPad, 'inflation');
    infGroup.add(infPad);
    const infRipple = createRipple(rippleMats.inflation, 2.3);
    infGroup.add(infRipple);

    for (let i = 0; i < 4; i++) {
      const sc = Math.pow(0.8, i);
      const blk = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.68 * sc, 0.68 * sc, 0.68 * sc)),
        i === 3 ? mats.pinkGlow : mats.cyanGlow,
      );
      blk.position.set(-0.92 + i * 0.62, (0.68 * sc) / 2 + 0.79, -0.45);
      registerClickable(blk, 'inflation');
      heroGroups.inflation.add(blk);
    }
    for (let i = 0; i < 4; i++) {
      const pH = 0.42 + i * 0.34;
      const iH = 1.48 - i * 0.3;
      const pMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, pH, 0.36)), mats.limeGlow);
      pMesh.position.set(-0.76 + i * 0.52, pH / 2 + 0.79, 0.65);
      registerClickable(pMesh, 'inflation');
      heroGroups.inflation.add(pMesh);

      const iMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, iH, 0.36)), mats.pinkGlow);
      iMesh.position.set(-0.76 + i * 0.52, pH + iH / 2 + 0.79, 0.65);
      registerClickable(iMesh, 'inflation');
      heroGroups.inflation.add(iMesh);
    }
    infGroup.add(heroGroups.inflation);
    const infBeacon = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.3)), stationBeaconMats.inflation);
    infBeacon.position.set(0, 3.85, 0);
    infGroup.add(infBeacon);
    island.add(infGroup);

    // --- Station 3: Investment Dock & Class Fund 12A1 ---
    const dockPos = STATION_SPECS.dock.nodePos!;
    const dockGroup = new THREE.Group();
    dockGroup.position.set(dockPos.x, 0, dockPos.z);
    const dockPad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.3, 2.55, 0.28, 6)), mats.slate);
    dockPad.position.y = 0.65;
    registerClickable(dockPad, 'dock');
    dockGroup.add(dockPad);
    const dockRipple = createRipple(rippleMats.dock, 2.3);
    dockGroup.add(dockRipple);

    const funnel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.96, 0.34, 0.92, 24)), mats.brass);
    funnel.position.set(-0.65, 2.15, 0);
    registerClickable(funnel, 'dock');
    heroGroups.dock.add(funnel);

    [
      { h: 1.05, mat: mats.limeGlow, x: -1.16 },
      { h: 0.68, mat: mats.amberGlow, x: -0.65 },
      { h: 0.44, mat: mats.pinkGlow, x: -0.14 },
    ].forEach((r) => {
      const tank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, r.h, 0.5)), r.mat);
      tank.position.set(r.x, r.h / 2 + 0.79, 0.58);
      registerClickable(tank, 'dock');
      heroGroups.dock.add(tank);
    });

    const vaultCore = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 1.7, 20)), mats.cyanGlow);
    vaultCore.position.set(0.9, 1.65, -0.1);
    registerClickable(vaultCore, 'dock');
    heroGroups.dock.add(vaultCore);

    const vaultShell = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.6, 0.6, 2.3, 24)), mats.glass);
    vaultShell.position.set(0.9, 1.95, -0.1);
    heroGroups.dock.add(vaultShell);
    dockGroup.add(heroGroups.dock);

    const dockBeacon = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.3)), stationBeaconMats.dock);
    dockBeacon.position.set(0, 3.85, 0);
    dockGroup.add(dockBeacon);
    island.add(dockGroup);

    // --- Transparent Roller-Coaster Glass Tubes connecting Origin ↔ Stations ---
    const stationCurves: Record<ChallengeStationKey, THREE.CatmullRomCurve3> = {
      bank: buildRollerCoasterCurve(ORIGIN_POS.clone().add(new THREE.Vector3(0, 0.55, 0)), bankPos.clone().add(new THREE.Vector3(0, 0.55, 0)), 3.2, 1.3),
      inflation: buildRollerCoasterCurve(ORIGIN_POS.clone().add(new THREE.Vector3(0, 0.55, 0)), infPos.clone().add(new THREE.Vector3(0, 0.55, 0)), 3.4, -1.3),
      dock: buildRollerCoasterCurve(ORIGIN_POS.clone().add(new THREE.Vector3(0, 0.55, 0)), dockPos.clone().add(new THREE.Vector3(0, 0.55, 0)), 2.9, 1.5),
    };

    const tubeParticles: Array<{
      station: ChallengeStationKey;
      mesh: THREE.Mesh;
      phase: number;
    }> = [];
    const pulseGeo = trackGeo(new THREE.SphereGeometry(0.11, 10, 10));
    const pulseMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x67e8f9 }));
    const archGeo = trackGeo(new THREE.TorusGeometry(0.66, 0.032, 8, 24));

    OUTER_STATIONS.forEach((st) => {
      const curve = stationCurves[st];
      const tubeMesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(curve, 44, 0.62, 14, false)),
        tubeSkinMats[st],
      );
      island.add(tubeMesh);

      // Glowing neon arches spaced along the transparent roller-coaster tube
      for (let i = 1; i <= 8; i++) {
        const u = i / 9;
        const pt = curve.getPointAt(u);
        const tangent = curve.getTangentAt(u);
        const arch = new THREE.Mesh(archGeo, tubeArchMats[st]);
        arch.position.copy(pt);
        arch.lookAt(pt.clone().add(tangent));
        island.add(arch);
      }

      // Fast photon pulses zipping through the tube
      for (let i = 0; i < 4; i++) {
        const orb = new THREE.Mesh(pulseGeo, pulseMat);
        island.add(orb);
        tubeParticles.push({ station: st, mesh: orb, phase: i / 4 });
      }
    });

    scene.add(island);

    // --- Hero Flying Vehicle (GLB CAT-330 + Cyberpunk Aura + Fallback Ship) ---
    const shipRoot = new THREE.Group();
    shipRoot.position.copy(ORIGIN_POS).add(new THREE.Vector3(0, 0.55, 0));

    // Undercarriage neon thruster ring aura
    const shipAura = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.75, 0.045, 10, 32)),
      mats.cyanGlow,
    );
    shipAura.rotation.x = Math.PI / 2;
    shipAura.position.y = -0.22;
    shipRoot.add(shipAura);

    const thrusterLight = new THREE.PointLight(0x22d3ee, 2.2, 7.5);
    thrusterLight.position.set(0, -0.3, -0.8);
    shipRoot.add(thrusterLight);

    // Procedural supercar fallback while GLB loads
    const fallbackShip = new THREE.Group();
    const hull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.24, 1.3)), mats.slate);
    fallbackShip.add(hull);
    const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.2, 0.68)), mats.cyanGlow);
    canopy.position.set(0, 0.16, 0.12);
    fallbackShip.add(canopy);
    const wing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.06, 0.42)), mats.brass);
    wing.position.set(0, -0.02, -0.28);
    fallbackShip.add(wing);
    shipRoot.add(fallbackShip);

    // Load user's uploaded CAT-330 Civil Air Transport GLB model
    let disposed = false;
    const loader = new GLTFLoader();
    loader.load(
      '/models/cat-330_civil_air_transport.glb',
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const scale = 2.05 / maxDim;
        model.scale.setScalar(scale);

        const center = new THREE.Vector3();
        box.getCenter(center);
        model.position.set(-center.x * scale, -center.y * scale + 0.06, -center.z * scale);

        model.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = !isSoftwareGl;
            obj.receiveShadow = true;
          }
        });

        shipRoot.remove(fallbackShip);
        shipRoot.add(model);
      },
      undefined,
      () => {
        // Silently keep cyberpunk fallback ship if GLB cannot be loaded
      },
    );

    scene.add(shipRoot);

    // --- 3D Explosion VFX (Fireball + Shockwave + 48 Debris Shards) ---
    const explosionGroup = new THREE.Group();
    explosionGroup.visible = false;
    scene.add(explosionGroup);

    const fireballMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff6b00, transparent: true, opacity: 0 }));
    const fireball = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.9, 20, 20)), fireballMat);
    explosionGroup.add(fireball);

    const shockMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0, side: THREE.DoubleSide }));
    const shockwave = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.5, 1.0, 36)), shockMat);
    shockwave.rotation.x = -Math.PI / 2;
    explosionGroup.add(shockwave);

    const debrisGeo = trackGeo(new THREE.DodecahedronGeometry(0.18, 0));
    const debrisMats = [
      trackMat(new THREE.MeshBasicMaterial({ color: 0xff6b00 })),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xfacc15 })),
      trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 })),
    ];
    const debris: Array<{ mesh: THREE.Mesh; vel: THREE.Vector3; rot: THREE.Vector3 }> = [];
    for (let i = 0; i < 42; i++) {
      const m = new THREE.Mesh(debrisGeo, debrisMats[i % debrisMats.length]);
      explosionGroup.add(m);
      debris.push({
        mesh: m,
        vel: new THREE.Vector3(),
        rot: new THREE.Vector3(),
      });
    }

    // Flight state machine (with FPV cockpit camera inside glass roller-coaster tubes!)
    interface FlightSegment {
      curve: THREE.CatmullRomCurve3;
      reverse: boolean;
    }
    let flightSegments: FlightSegment[] = [];
    let activeSegmentIdx = 0;
    let segmentT = 0;
    let flying = false;
    let flightTarget: CitadelStationKey = 'origin';
    let lastTelemetryEmit = 0;

    startFlightRef.current = (target) => {
      const from = currentStationRef.current;
      const segs: FlightSegment[] = [];
      if (from !== 'origin') {
        segs.push({ curve: stationCurves[from], reverse: true });
      }
      if (target !== 'origin') {
        segs.push({ curve: stationCurves[target], reverse: false });
      }
      if (segs.length === 0) return;

      flightSegments = segs;
      activeSegmentIdx = 0;
      segmentT = 0;
      flying = true;
      flightTarget = target;
      camTransitionRef.current = false;
      onTelemetryRef.current?.({
        flying: true,
        progress: 0,
        speedKmh: 480,
        bankDeg: 0,
        targetStation: target,
      });
    };

    // Celebration & Strike animation timers
    const rippleTimers: Record<ChallengeStationKey | 'origin', number> = { origin: 0, bank: 0, inflation: 0, dock: 0 };
    const bounceTimers: Record<ChallengeStationKey, number> = { bank: 0, inflation: 0, dock: 0 };
    const ripples: Record<ChallengeStationKey | 'origin', THREE.Mesh> = {
      origin: originRipple,
      bank: bankRipple,
      inflation: infRipple,
      dock: dockRipple,
    };
    let victoryTimer = 0;
    let shakeTimer = 0;
    let shakeIntensity = 0;
    let explosionTimer = 0;

    triggerCelebrationRef.current = (st) => {
      if (st === 'victory') {
        victoryTimer = 4.0;
        (['origin', 'bank', 'inflation', 'dock'] as const).forEach((k) => { rippleTimers[k] = 1.0; });
        OUTER_STATIONS.forEach((k) => { bounceTimers[k] = 1.0; });
      } else {
        rippleTimers[st] = 1.0;
        bounceTimers[st] = 1.0;
      }
    };

    triggerStrikeRef.current = (type) => {
      if (type === 'warn') {
        shakeTimer = 0.45;
        shakeIntensity = 0.24;
      } else if (type === 'explode') {
        flying = false;
        flightSegments = [];
        onTelemetryRef.current?.({ flying: false, progress: 1, speedKmh: 0, bankDeg: 0, targetStation: activeStation });
        shipRoot.visible = false;
        explosionGroup.visible = true;
        explosionGroup.position.copy(shipRoot.position);
        explosionTimer = 1.9;
        shakeTimer = 1.1;
        shakeIntensity = 0.65;
        debris.forEach((d) => {
          d.mesh.position.set(0, 0, 0);
          d.mesh.scale.setScalar(0.7 + Math.random() * 1.1);
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.random() * Math.PI * 0.65;
          const spd = 4.5 + Math.random() * 9.5;
          d.vel.set(Math.sin(phi) * Math.cos(theta) * spd, Math.cos(phi) * spd + 2.5, Math.sin(phi) * Math.sin(theta) * spd);
          d.rot.set(Math.random() * 8, Math.random() * 8, Math.random() * 8);
        });
        // Pull camera out slightly to enjoy the boom!
        targetCamPosRef.current.copy(shipRoot.position).add(new THREE.Vector3(6.8, 4.6, 7.6));
        targetLookAtRef.current.copy(shipRoot.position);
        camTransitionRef.current = true;
      } else if (type === 'reset') {
        explosionGroup.visible = false;
        explosionTimer = 0;
        shipRoot.visible = true;
        shipRoot.position.copy(ORIGIN_POS).add(new THREE.Vector3(0, 0.55, 0));
        shipRoot.rotation.set(0, 0, 0);
        flying = false;
        flightSegments = [];
        onTelemetryRef.current?.({ flying: false, progress: 0, speedKmh: 0, bankDeg: 0, targetStation: 'origin' });
      }
    };

    const applyThemeAndProgress = (dark: boolean, done: ChallengeStationKey[]) => {
      const bgHex = dark ? 0x050914 : 0xdde8f5;
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.Fog(bgHex, 28, 76);
      stars.visible = dark;
      cloudMat.opacity = dark ? 0.42 : 0.72;
      hemiLight.intensity = dark ? 1.15 : 1.0;
      beamMat.opacity = dark ? 0.09 : 0.045;
      waterfallMat.opacity = dark ? 0.45 : 0.58;

      OUTER_STATIONS.forEach((k) => {
        const isDone = done.includes(k);
        const solvedColor = dark ? 0xbfe87a : 0x10b981;
        const baseColor = k === 'bank' ? 0x38bdf8 : k === 'inflation' ? 0xf472b6 : 0xfbbf24;
        stationBeaconMats[k].color.setHex(isDone ? solvedColor : baseColor);
        stationBeaconMats[k].emissive.setHex(isDone ? 0x22c55e : baseColor);
        stationBeaconMats[k].emissiveIntensity = isDone ? 1.4 : 0.55;
        tubeSkinMats[k].color.setHex(isDone ? solvedColor : baseColor);
        tubeSkinMats[k].opacity = isDone ? 0.28 : 0.16;
        tubeArchMats[k].color.setHex(isDone ? solvedColor : baseColor);
        tubeArchMats[k].opacity = isDone ? 0.96 : 0.65;
      });
    };

    themeUpdateRef.current = applyThemeAndProgress;
    applyThemeAndProgress(isDark, completedStations);

    // Raycasting pointerdown/up
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (flying || Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0 && hits[0].object.userData.stationKey) {
        onSelectRef.current(hits[0].object.userData.stationKey as CitadelStationKey);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const ro = new ResizeObserver(() => {
      const w = Math.max(260, container.clientWidth);
      const h = Math.max(220, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    // Render loop
    let frameId = 0;
    const clock = new THREE.Clock();
    const pNow = new THREE.Vector3();
    const pAhead = new THREE.Vector3();
    const tangent = new THREE.Vector3();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (st === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
          else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 70);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 70);
      }
    }

    function animate() {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;
      const vBoost = victoryTimer > 0 ? 1.9 : 1.0;
      if (victoryTimer > 0) victoryTimer = Math.max(0, victoryTimer - dt);

      // Ambient cosmos & city animations
      holoGlobe.rotation.y = elapsed * 0.45 * vBoost;
      originRing.rotation.x = Math.PI / 3 + elapsed * 0.35;
      originRing.rotation.y = elapsed * 0.65 * vBoost;
      orbitalOuter.rotation.z = elapsed * 0.08 * vBoost;
      orbitalInner.rotation.z = -elapsed * 0.11 * vBoost;
      stars.rotation.y = elapsed * 0.012;
      shipAura.rotation.z = elapsed * 1.8;

      bankBeacon.rotation.y = elapsed * 1.1;
      infBeacon.rotation.y = -elapsed * 1.05;
      dockBeacon.rotation.y = elapsed * 0.95;

      // Drifting clouds
      for (const cl of cloudSprites) {
        const a = cl.baseAngle + elapsed * cl.speed;
        cl.sprite.position.set(Math.cos(a) * cl.radius, cl.y + Math.sin(elapsed * 0.35 + cl.baseAngle) * 0.3, Math.sin(a) * cl.radius);
      }

      // Floating 3D Math Equations
      for (const eq of eqSprites) {
        const a = eq.angle + elapsed * eq.speed;
        eq.sprite.position.set(
          Math.cos(a) * eq.radius,
          eq.y + Math.sin(elapsed * 0.9 + eq.bobPhase) * 0.45,
          Math.sin(a) * eq.radius,
        );
      }

      // Photon pulses inside transparent glass tubes
      for (const tp of tubeParticles) {
        const isDone = completedRef.current.includes(tp.station);
        tp.phase = (tp.phase + dt * (isDone ? 0.55 * vBoost : 0.24)) % 1;
        tp.mesh.position.copy(stationCurves[tp.station].getPointAt(tp.phase));
      }

      // Celebration spring bounce & ripple rings
      (['origin', 'bank', 'inflation', 'dock'] as const).forEach((k) => {
        if (rippleTimers[k] > 0) {
          rippleTimers[k] = Math.max(0, rippleTimers[k] - dt * 0.9);
          const prog = 1 - rippleTimers[k];
          ripples[k].scale.set(0.6 + prog * 1.5, 0.6 + prog * 1.5, 1);
          rippleMats[k].opacity = rippleTimers[k] * 0.9;
        } else {
          rippleMats[k].opacity = 0;
        }
      });
      OUTER_STATIONS.forEach((k) => {
        if (bounceTimers[k] > 0) {
          bounceTimers[k] = Math.max(0, bounceTimers[k] - dt * 1.2);
          const t = 1 - bounceTimers[k];
          heroGroups[k].scale.set(1, 1 + Math.sin(t * Math.PI * 3.5) * 0.16 * bounceTimers[k], 1);
        } else {
          heroGroups[k].scale.set(1, 1, 1);
        }
      });

      // 3D Explosion animation
      if (explosionTimer > 0) {
        explosionTimer = Math.max(0, explosionTimer - dt);
        const p = 1 - explosionTimer / 1.9;
        fireball.scale.setScalar(0.5 + p * 6.5);
        fireballMat.opacity = Math.max(0, (1 - p * 1.45) * 0.92);
        shockwave.scale.setScalar(0.5 + p * 12.5);
        shockMat.opacity = Math.max(0, (1 - p * 1.25) * 0.85);
        debris.forEach((d) => {
          d.vel.y -= 9.8 * dt;
          d.mesh.position.addScaledVector(d.vel, dt);
          d.mesh.rotation.x += d.rot.x * dt;
          d.mesh.rotation.y += d.rot.y * dt;
          d.mesh.scale.multiplyScalar(0.985);
        });
      }

      // First-Person Cockpit Ride inside Transparent Glass Roller-Coaster Tubes!
      if (flying && activeSegmentIdx < flightSegments.length) {
        const seg = flightSegments[activeSegmentIdx];
        segmentT += dt * 0.44;
        const u = Math.min(1, segmentT);
        const evalU = seg.reverse ? 1 - u : u;
        const lookU = seg.reverse ? Math.max(0, evalU - 0.06) : Math.min(1, evalU + 0.06);

        seg.curve.getPointAt(evalU, pNow);
        seg.curve.getPointAt(lookU, pAhead);
        tangent.subVectors(pAhead, pNow).normalize();

        shipRoot.position.copy(pNow);
        shipRoot.lookAt(pAhead);
        const bankRad = Math.sin(u * Math.PI) * (seg.reverse ? -0.22 : 0.22);
        shipRoot.rotateZ(bankRad);

        // First-Person Cockpit Camera looking straight ahead through glass tube!
        camera.position.copy(pNow).add(new THREE.Vector3(0, 0.34, 0)).addScaledVector(tangent, 0.55);
        camera.lookAt(pAhead.clone().add(new THREE.Vector3(0, 0.12, 0)));
        camera.rotateZ(bankRad * 0.45);
        controls.target.copy(pAhead);

        const totalProgress = (activeSegmentIdx + u) / flightSegments.length;
        if (elapsed - lastTelemetryEmit > 0.08) {
          lastTelemetryEmit = elapsed;
          const targetWorld = STATION_SPECS[flightTarget].target.clone();
          camera.updateMatrixWorld();
          targetWorld.project(camera);
          const aimX = THREE.MathUtils.clamp(50 + targetWorld.x * 40, 10, 90);
          const aimY = THREE.MathUtils.clamp(50 - targetWorld.y * 38, 12, 88);
          onTelemetryRef.current?.({
            flying: true,
            progress: totalProgress,
            speedKmh: Math.round(520 + Math.sin(u * Math.PI) * 340),
            bankDeg: Math.round(THREE.MathUtils.radToDeg(bankRad)),
            targetStation: flightTarget,
            aimX,
            aimY,
          });
        }

        if (segmentT >= 1) {
          activeSegmentIdx += 1;
          segmentT = 0;
          if (activeSegmentIdx >= flightSegments.length) {
            flying = false;
            flightSegments = [];
            const spec = STATION_SPECS[flightTarget];
            targetCamPosRef.current.copy(spec.camPos);
            targetLookAtRef.current.copy(spec.target);
            camTransitionRef.current = true;
            onTelemetryRef.current?.({
              flying: false,
              progress: 1,
              speedKmh: 0,
              bankDeg: 0,
              targetStation: flightTarget,
            });
          }
        }
      } else {
        // Hover idle bobbing at docked station
        if (shipRoot.visible) {
          const base = STATION_SPECS[currentStationRef.current].nodePos ?? ORIGIN_POS;
          shipRoot.position.y = base.y + 0.62 + Math.sin(elapsed * 2.2) * 0.12;
        }
        if (camTransitionRef.current) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamPosRef.current.x, 3.8, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamPosRef.current.y, 3.8, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamPosRef.current.z, 3.8, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLookAtRef.current.x, 4.4, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLookAtRef.current.y, 4.4, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLookAtRef.current.z, 4.4, dt);
          if (camera.position.distanceTo(targetCamPosRef.current) < 0.12) {
            camTransitionRef.current = false;
          }
        }
        controls.update();
      }

      // Camera shake on Strike 1 (warn) or Strike 2 (explosion!)
      if (shakeTimer > 0) {
        shakeTimer = Math.max(0, shakeTimer - dt);
        const s = shakeIntensity * (shakeTimer > 0 ? Math.min(1, shakeTimer * 1.4) : 0);
        camera.position.x += (Math.random() - 0.5) * s;
        camera.position.y += (Math.random() - 0.5) * s;
        camera.position.z += (Math.random() - 0.5) * s;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(animate);
      else frameId = requestAnimationFrame(animate);
    }

    if (!isSoftwareGl) renderer.compile(scene, camera);
    animate();

    return () => {
      disposed = true;
      ro.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      techDeckTex.dispose();
      rockCliffTex.dispose();
      neonTexCyan.dispose();
      neonTexPink.dispose();
      neonTexAmber.dispose();
      cloudTex.dispose();
      equationTextures.forEach((t) => t.dispose());
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglError) {
    return (
      <div className="w-full h-[500px] surface-card flex items-center justify-center p-6 text-center text-sm text-[var(--text-secondary)]">
        Thiết bị hiện chưa hỗ trợ WebGL 3D. Vui lòng thử trên trình duyệt hỗ trợ tăng tốc phần cứng.
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-full cursor-grab active:cursor-grabbing"
      aria-label="Thành phố Cyberpunk 3D Cashflow Citadel — tàu bay GLB CAT-330 xuyên ống kính"
    />
  );
}
