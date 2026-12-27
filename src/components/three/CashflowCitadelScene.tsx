import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { ChallengeStationKey, CitadelStationKey } from '../../game/citadelChallenges.ts';

export interface CelebrationEvent {
  station: ChallengeStationKey | 'victory';
  seq: number;
}

interface CashflowCitadelSceneProps {
  activeStation: CitadelStationKey;
  completedStations: ChallengeStationKey[];
  isDark: boolean;
  celebrationEvent: CelebrationEvent | null;
  onSelectStation: (station: CitadelStationKey) => void;
}

interface StationCameraSpec {
  nodePos: THREE.Vector3 | null;
  camPos: THREE.Vector3;
  target: THREE.Vector3;
}

const ORIGIN_POS = new THREE.Vector3(0, 0.65, 0);

const STATION_SPECS: Record<CitadelStationKey, StationCameraSpec> = {
  overview: {
    nodePos: null,
    camPos: new THREE.Vector3(15.2, 11.8, 15.2),
    target: new THREE.Vector3(0, 0.5, 0),
  },
  origin: {
    nodePos: ORIGIN_POS.clone(),
    camPos: new THREE.Vector3(5.8, 4.6, 6.4),
    target: new THREE.Vector3(0, 0.9, 0),
  },
  bank: {
    nodePos: new THREE.Vector3(-5.6, 0.65, -2.4),
    camPos: new THREE.Vector3(-10.8, 6.0, 2.8),
    target: new THREE.Vector3(-5.6, 1.9, -2.4),
  },
  inflation: {
    nodePos: new THREE.Vector3(5.6, 0.65, -2.4),
    camPos: new THREE.Vector3(10.8, 5.8, 2.8),
    target: new THREE.Vector3(5.6, 1.75, -2.4),
  },
  dock: {
    nodePos: new THREE.Vector3(0, 0.65, 5.6),
    camPos: new THREE.Vector3(5.8, 5.2, 11.4),
    target: new THREE.Vector3(0, 1.4, 5.6),
  },
};

const OUTER_STATIONS: ChallengeStationKey[] = ['bank', 'inflation', 'dock'];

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

function nearestStationKey(pos: THREE.Vector3): 'origin' | ChallengeStationKey {
  let best: 'origin' | ChallengeStationKey = 'origin';
  let minD = pos.distanceTo(ORIGIN_POS);
  for (const k of OUTER_STATIONS) {
    const d = pos.distanceTo(STATION_SPECS[k].nodePos!);
    if (d < minD) {
      minD = d;
      best = k;
    }
  }
  return best;
}

export function CashflowCitadelScene({
  activeStation,
  completedStations,
  isDark,
  celebrationEvent,
  onSelectStation,
}: CashflowCitadelSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const onSelectRef = useRef(onSelectStation);
  onSelectRef.current = onSelectStation;

  const targetCamPosRef = useRef(STATION_SPECS.overview.camPos.clone());
  const targetLookAtRef = useRef(STATION_SPECS.overview.target.clone());
  const camTransitionRef = useRef(false);

  const waypointQueueRef = useRef<THREE.Vector3[]>([]);
  const roverStationRef = useRef<'origin' | ChallengeStationKey>('origin');
  const themeUpdateRef = useRef<((dark: boolean, done: ChallengeStationKey[]) => void) | null>(null);
  const triggerCelebrationRef = useRef<((station: ChallengeStationKey | 'victory') => void) | null>(null);
  const completedRef = useRef<ChallengeStationKey[]>(completedStations);
  completedRef.current = completedStations;

  useEffect(() => {
    const spec = STATION_SPECS[activeStation];
    targetCamPosRef.current.copy(spec.camPos);
    targetLookAtRef.current.copy(spec.target);
    camTransitionRef.current = true;

    if (activeStation === 'overview') return;

    const targetNode = activeStation as 'origin' | ChallengeStationKey;
    const fromNode = roverStationRef.current;
    if (fromNode === targetNode) return;

    const queue: THREE.Vector3[] = [];
    // Always route along bridges via the central Origin hub!
    if (fromNode !== 'origin' && targetNode !== 'origin') {
      queue.push(ORIGIN_POS.clone());
    }
    queue.push(STATION_SPECS[targetNode].nodePos!.clone());
    waypointQueueRef.current = queue;
    roverStationRef.current = targetNode;
  }, [activeStation]);

  useEffect(() => {
    themeUpdateRef.current?.(isDark, completedStations);
  }, [isDark, completedStations]);

  useEffect(() => {
    if (!celebrationEvent) return;
    triggerCelebrationRef.current?.(celebrationEvent.station);
  }, [celebrationEvent]);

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
    renderer.toneMappingExposure = 1.12;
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
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    camera.position.copy(STATION_SPECS.overview.camPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.12;
    controls.minDistance = 4.5;
    controls.maxDistance = 30;
    controls.target.copy(STATION_SPECS.overview.target);
    controls.update();

    controls.addEventListener('start', () => {
      camTransitionRef.current = false;
    });

    // Enhanced 3-point + soft front fill studio lighting for crisp Dark & Light contrast
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xc7c2b4, 0.96);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.65);
    keyLight.position.set(12, 20, 14);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 48;
    const d = 13;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xb8ebe0, 0.92);
    rimLight.position.set(-14, 11, -13);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xe2e8f0, 0.55);
    fillLight.position.set(-8, 5, 16);
    scene.add(fillLight);

    // Architectural PBR materials
    const mats = {
      concrete: new THREE.MeshStandardMaterial({ color: 0xe6e4dd, roughness: 0.72, metalness: 0.08 }),
      darkSlate: new THREE.MeshStandardMaterial({ color: 0x2a3338, roughness: 0.52, metalness: 0.35 }),
      emerald: new THREE.MeshStandardMaterial({ color: 0x1b4d3e, roughness: 0.36, metalness: 0.22 }),
      brass: new THREE.MeshStandardMaterial({ color: 0xc59b5f, roughness: 0.26, metalness: 0.86 }),
      aluminum: new THREE.MeshStandardMaterial({ color: 0xd0d5d8, roughness: 0.3, metalness: 0.72 }),
      terracotta: new THREE.MeshStandardMaterial({ color: 0xd97742, roughness: 0.42, metalness: 0.14 }),
      smokedGlass: new THREE.MeshPhysicalMaterial({
        color: 0x9ab3ad,
        roughness: 0.12,
        metalness: 0.05,
        transmission: isSoftwareGl ? 0 : 0.6,
        thickness: 0.4,
        transparent: true,
        opacity: isSoftwareGl ? 0.34 : 0.86,
        depthWrite: false,
      }),
    };

    const islandGlowRimMat = new THREE.MeshBasicMaterial({
      color: 0xd6b274,
      transparent: true,
      opacity: 0.5,
    });

    const orbitalRingMat = new THREE.MeshStandardMaterial({
      color: 0xc59b5f,
      emissive: 0x6b4f21,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.85,
    });

    const beaconMats: Record<ChallengeStationKey, THREE.MeshStandardMaterial> = {
      bank: new THREE.MeshStandardMaterial({ color: 0x8f9aa3, roughness: 0.3, metalness: 0.55 }),
      inflation: new THREE.MeshStandardMaterial({ color: 0x8f9aa3, roughness: 0.3, metalness: 0.55 }),
      dock: new THREE.MeshStandardMaterial({ color: 0x8f9aa3, roughness: 0.3, metalness: 0.55 }),
    };

    const bridgeStripMats: Record<ChallengeStationKey, THREE.MeshBasicMaterial> = {
      bank: new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.65 }),
      inflation: new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.65 }),
      dock: new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.65 }),
    };

    const padRimMats: Record<ChallengeStationKey, THREE.MeshBasicMaterial> = {
      bank: new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.45 }),
      inflation: new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.45 }),
      dock: new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.45 }),
    };

    const rippleMats: Record<ChallengeStationKey | 'origin', THREE.MeshBasicMaterial> = {
      origin: new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0, side: THREE.DoubleSide }),
      bank: new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0, side: THREE.DoubleSide }),
      inflation: new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0, side: THREE.DoubleSide }),
      dock: new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0, side: THREE.DoubleSide }),
    };

    const particleMats: Record<ChallengeStationKey, THREE.MeshBasicMaterial> = {
      bank: new THREE.MeshBasicMaterial({ color: 0x94a3b8 }),
      inflation: new THREE.MeshBasicMaterial({ color: 0x94a3b8 }),
      dock: new THREE.MeshBasicMaterial({ color: 0x94a3b8 }),
    };

    const dustMat = new THREE.PointsMaterial({
      color: 0xd6b274,
      size: 0.14,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });

    const clickableMeshes: THREE.Object3D[] = [];
    const registerClickable = (mesh: THREE.Mesh, key: CitadelStationKey) => {
      mesh.userData.stationKey = key;
      clickableMeshes.push(mesh);
    };

    // Floating Hexagonal Island
    const island = new THREE.Group();
    const baseMesh = new THREE.Mesh(new THREE.CylinderGeometry(9.4, 8.0, 1.2, 6), mats.concrete);
    baseMesh.position.y = -0.1;
    baseMesh.receiveShadow = true;
    baseMesh.castShadow = !isSoftwareGl;
    island.add(baseMesh);

    const underMesh = new THREE.Mesh(new THREE.CylinderGeometry(7.9, 4.0, 2.2, 6), mats.darkSlate);
    underMesh.position.y = -1.8;
    island.add(underMesh);

    const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.08, 12, 6), mats.brass);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.rotation.z = Math.PI / 6;
    rimMesh.position.y = 0.51;
    island.add(rimMesh);

    // Subtle glowing architectural rim for dark-mode island separation
    const glowRimMesh = new THREE.Mesh(new THREE.TorusGeometry(9.48, 0.055, 8, 6), islandGlowRimMat);
    glowRimMesh.rotation.x = Math.PI / 2;
    glowRimMesh.rotation.z = Math.PI / 6;
    glowRimMesh.position.y = 0.5;
    island.add(glowRimMesh);

    // Rotating orbital brass ring underneath the floating island
    const orbitalRing = new THREE.Mesh(new THREE.TorusGeometry(10.6, 0.06, 12, 96), orbitalRingMat);
    orbitalRing.rotation.x = Math.PI / 2 + 0.14;
    orbitalRing.position.y = -1.65;
    scene.add(orbitalRing);

    const orbitalRingInner = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.04, 10, 72), orbitalRingMat);
    orbitalRingInner.rotation.x = Math.PI / 2 - 0.18;
    orbitalRingInner.position.y = -2.45;
    scene.add(orbitalRingInner);

    // Ambient floating dust / energy motes
    const dustCount = 96;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const r = 9.8 + Math.random() * 6.5;
      const theta = Math.random() * Math.PI * 2;
      const y = -2.8 + Math.random() * 9.5;
      dustPositions[i * 3] = Math.cos(theta) * r;
      dustPositions[i * 3 + 1] = y;
      dustPositions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    // Bridges + glowing center strips + flowing cashflow particles
    const flowingParticles: Array<{
      station: ChallengeStationKey;
      mesh: THREE.Mesh;
      phase: number;
      start: THREE.Vector3;
      end: THREE.Vector3;
    }> = [];
    const particleGeo = new THREE.SphereGeometry(0.085, 10, 10);

    OUTER_STATIONS.forEach((stationKey) => {
      const endPos = STATION_SPECS[stationKey].nodePos!;
      const start = new THREE.Vector3(0, 0.52, 0);
      const end = new THREE.Vector3(endPos.x, 0.52, endPos.z);
      const len = start.distanceTo(end);
      const mid = start.clone().add(end).multiplyScalar(0.5);

      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.12, len), mats.darkSlate);
      bridge.position.copy(mid);
      bridge.lookAt(end);
      bridge.receiveShadow = true;
      island.add(bridge);

      const railLeft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, len), mats.brass);
      railLeft.position.copy(mid).add(new THREE.Vector3(0, 0.09, 0));
      railLeft.lookAt(end.clone().add(new THREE.Vector3(0, 0.09, 0)));
      railLeft.translateX(-0.39);
      island.add(railLeft);

      const railRight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, len), mats.brass);
      railRight.position.copy(mid).add(new THREE.Vector3(0, 0.09, 0));
      railRight.lookAt(end.clone().add(new THREE.Vector3(0, 0.09, 0)));
      railRight.translateX(0.39);
      island.add(railRight);

      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, len - 0.6), bridgeStripMats[stationKey]);
      strip.position.copy(mid).add(new THREE.Vector3(0, 0.075, 0));
      strip.lookAt(end.clone().add(new THREE.Vector3(0, 0.075, 0)));
      island.add(strip);

      // 5 flowing orb particles per bridge
      for (let i = 0; i < 5; i++) {
        const orb = new THREE.Mesh(particleGeo, particleMats[stationKey]);
        island.add(orb);
        flowingParticles.push({
          station: stationKey,
          mesh: orb,
          phase: i / 5,
          start: start.clone().add(new THREE.Vector3(0, 0.16, 0)),
          end: end.clone().add(new THREE.Vector3(0, 0.16, 0)),
        });
      }
    });

    // Helper for Ripple Ring on pads
    const createRipple = (mat: THREE.MeshBasicMaterial, radius: number) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(radius * 0.7, radius, 40), mat);
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.09;
      return m;
    };

    // Station 0: Origin Gate
    const originGroup = new THREE.Group();
    originGroup.position.copy(ORIGIN_POS);
    const pad0 = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.6, 0.2, 24), mats.aluminum);
    pad0.position.y = -0.05;
    pad0.receiveShadow = true;
    registerClickable(pad0, 'origin');
    originGroup.add(pad0);

    const originRing = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.09, 16, 48), mats.brass);
    originRing.position.y = 1.25;
    originRing.castShadow = !isSoftwareGl;
    registerClickable(originRing, 'origin');
    originGroup.add(originRing);

    const originRipple = createRipple(rippleMats.origin, 1.5);
    originGroup.add(originRipple);
    island.add(originGroup);

    // Hero subgroups for spring-bounce payoff
    const heroGroups: Record<ChallengeStationKey, THREE.Group> = {
      bank: new THREE.Group(),
      inflation: new THREE.Group(),
      dock: new THREE.Group(),
    };

    // Station 1: Bank (Simple vs Compound Interest)
    const bankGroup = new THREE.Group();
    bankGroup.position.copy(STATION_SPECS.bank.nodePos!);
    const bankPad = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 0.22, 6), mats.darkSlate);
    bankPad.position.y = -0.04;
    bankPad.receiveShadow = true;
    registerClickable(bankPad, 'bank');
    bankGroup.add(bankPad);

    const bankPadRim = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.045, 8, 6), padRimMats.bank);
    bankPadRim.rotation.x = Math.PI / 2;
    bankPadRim.rotation.z = Math.PI / 6;
    bankPadRim.position.y = 0.075;
    bankGroup.add(bankPadRim);

    const bankRipple = createRipple(rippleMats.bank, 1.9);
    bankGroup.add(bankRipple);

    for (let i = 0; i < 4; i++) {
      const h = 0.6 + i * 0.46;
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.4, h, 0.4), mats.aluminum);
      col.position.set(-1.05 + i * 0.44, h / 2 + 0.07, -0.55);
      col.castShadow = !isSoftwareGl;
      registerClickable(col, 'bank');
      heroGroups.bank.add(col);
    }
    for (let i = 0; i < 4; i++) {
      const h = 0.62 * Math.pow(1.6, i);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, h, 20), mats.emerald);
      col.position.set(-0.35 + i * 0.46, h / 2 + 0.07, 0.52);
      col.castShadow = !isSoftwareGl;
      registerClickable(col, 'bank');
      heroGroups.bank.add(col);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 20), mats.brass);
      cap.position.set(-0.35 + i * 0.46, h + 0.11, 0.52);
      heroGroups.bank.add(cap);
    }
    const bankShell = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 2.9, 24), mats.smokedGlass);
    bankShell.position.set(1.03, 1.52, 0.52);
    bankShell.renderOrder = 2;
    heroGroups.bank.add(bankShell);
    bankGroup.add(heroGroups.bank);

    const bankBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.25), beaconMats.bank);
    bankBeacon.position.set(0, 3.65, 0);
    bankGroup.add(bankBeacon);
    island.add(bankGroup);

    // Station 2: Inflation CPI & Loan Credit
    const infGroup = new THREE.Group();
    infGroup.position.copy(STATION_SPECS.inflation.nodePos!);
    const infPad = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 0.22, 6), mats.darkSlate);
    infPad.position.y = -0.04;
    infPad.receiveShadow = true;
    registerClickable(infPad, 'inflation');
    infGroup.add(infPad);

    const infPadRim = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.045, 8, 6), padRimMats.inflation);
    infPadRim.rotation.x = Math.PI / 2;
    infPadRim.rotation.z = Math.PI / 6;
    infPadRim.position.y = 0.075;
    infGroup.add(infPadRim);

    const infRipple = createRipple(rippleMats.inflation, 1.9);
    infGroup.add(infRipple);

    for (let i = 0; i < 4; i++) {
      const sc = Math.pow(0.8, i);
      const blk = new THREE.Mesh(
        new THREE.BoxGeometry(0.62 * sc, 0.62 * sc, 0.62 * sc),
        i === 3 ? mats.terracotta : mats.concrete,
      );
      blk.position.set(-0.88 + i * 0.6, (0.62 * sc) / 2 + 0.08, -0.45);
      blk.castShadow = !isSoftwareGl;
      registerClickable(blk, 'inflation');
      heroGroups.inflation.add(blk);
    }
    for (let i = 0; i < 4; i++) {
      const pH = 0.38 + i * 0.32;
      const iH = 1.38 - i * 0.28;
      const pMesh = new THREE.Mesh(new THREE.BoxGeometry(0.35, pH, 0.35), mats.emerald);
      pMesh.position.set(-0.74 + i * 0.5, pH / 2 + 0.08, 0.62);
      pMesh.castShadow = !isSoftwareGl;
      registerClickable(pMesh, 'inflation');
      heroGroups.inflation.add(pMesh);

      const iMesh = new THREE.Mesh(new THREE.BoxGeometry(0.35, iH, 0.35), mats.terracotta);
      iMesh.position.set(-0.74 + i * 0.5, pH + iH / 2 + 0.08, 0.62);
      iMesh.castShadow = !isSoftwareGl;
      registerClickable(iMesh, 'inflation');
      heroGroups.inflation.add(iMesh);
    }
    infGroup.add(heroGroups.inflation);

    const infBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.25), beaconMats.inflation);
    infBeacon.position.set(0, 3.05, 0);
    infGroup.add(infBeacon);
    island.add(infGroup);

    // Station 3: Investment Dock & 12A1 Class Fund
    const dockGroup = new THREE.Group();
    dockGroup.position.copy(STATION_SPECS.dock.nodePos!);
    const dockPad = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 0.22, 6), mats.darkSlate);
    dockPad.position.y = -0.04;
    dockPad.receiveShadow = true;
    registerClickable(dockPad, 'dock');
    dockGroup.add(dockPad);

    const dockPadRim = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.045, 8, 6), padRimMats.dock);
    dockPadRim.rotation.x = Math.PI / 2;
    dockPadRim.rotation.z = Math.PI / 6;
    dockPadRim.position.y = 0.075;
    dockGroup.add(dockPadRim);

    const dockRipple = createRipple(rippleMats.dock, 1.9);
    dockGroup.add(dockRipple);

    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.32, 0.88, 24), mats.aluminum);
    funnel.position.set(-0.62, 1.55, 0);
    funnel.castShadow = !isSoftwareGl;
    registerClickable(funnel, 'dock');
    heroGroups.dock.add(funnel);

    [
      { h: 0.98, mat: mats.emerald, x: -1.1 },
      { h: 0.6, mat: mats.brass, x: -0.62 },
      { h: 0.4, mat: mats.terracotta, x: -0.14 },
    ].forEach((r) => {
      const tank = new THREE.Mesh(new THREE.BoxGeometry(0.36, r.h, 0.48), r.mat);
      tank.position.set(r.x, r.h / 2 + 0.08, 0.58);
      tank.castShadow = !isSoftwareGl;
      registerClickable(tank, 'dock');
      heroGroups.dock.add(tank);
    });

    const vaultCore = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.48, 20), mats.brass);
    vaultCore.position.set(0.84, 0.82, -0.12);
    vaultCore.castShadow = !isSoftwareGl;
    registerClickable(vaultCore, 'dock');
    heroGroups.dock.add(vaultCore);

    const vaultGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 2.05, 24), mats.smokedGlass);
    vaultGlass.position.set(0.84, 1.12, -0.12);
    vaultGlass.renderOrder = 2;
    heroGroups.dock.add(vaultGlass);
    dockGroup.add(heroGroups.dock);

    const dockBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.25), beaconMats.dock);
    dockBeacon.position.set(0, 3.05, 0);
    dockGroup.add(dockBeacon);
    island.add(dockGroup);

    scene.add(island);

    // Cashflow Rover (composite vehicle with front beacon lights)
    const rover = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.26, 0.74), mats.concrete);
    body.position.y = 0.24;
    body.castShadow = !isSoftwareGl;
    rover.add(body);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.42), mats.emerald);
    stripe.position.y = 0.29;
    rover.add(stripe);
    const core = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 12, 24), mats.brass);
    core.rotation.x = Math.PI / 2;
    core.position.y = 0.41;
    rover.add(core);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.08), mats.darkSlate);
    visor.position.set(0, 0.27, 0.36);
    rover.add(visor);
    rover.position.copy(ORIGIN_POS);
    scene.add(rover);

    // Ripple & Spring Bounce animation states
    const rippleTimers: Record<ChallengeStationKey | 'origin', number> = {
      origin: 0,
      bank: 0,
      inflation: 0,
      dock: 0,
    };
    const bounceTimers: Record<ChallengeStationKey, number> = {
      bank: 0,
      inflation: 0,
      dock: 0,
    };
    let victoryPulseTimer = 0;

    const ripples: Record<ChallengeStationKey | 'origin', THREE.Mesh> = {
      origin: originRipple,
      bank: bankRipple,
      inflation: infRipple,
      dock: dockRipple,
    };

    triggerCelebrationRef.current = (station) => {
      if (station === 'victory') {
        victoryPulseTimer = 3.5;
        rippleTimers.origin = 1.0;
        rippleTimers.bank = 1.0;
        rippleTimers.inflation = 1.0;
        rippleTimers.dock = 1.0;
        bounceTimers.bank = 1.0;
        bounceTimers.inflation = 1.0;
        bounceTimers.dock = 1.0;
      } else {
        rippleTimers[station] = 1.0;
        bounceTimers[station] = 1.0;
      }
    };

    const applyThemeAndProgress = (dark: boolean, done: ChallengeStationKey[]) => {
      const bgHex = dark ? 0x0f1418 : 0xf4f3ef;
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.Fog(bgHex, 26, 60);

      hemiLight.intensity = dark ? 1.05 : 0.88;
      hemiLight.groundColor.setHex(dark ? 0x2a3540 : 0xc7c2b4);
      rimLight.intensity = dark ? 1.08 : 0.68;
      fillLight.intensity = dark ? 0.68 : 0.42;

      // Crisp architectural contrast in Dark mode (no sinking into background!)
      mats.concrete.color.setHex(dark ? 0x3b4750 : 0xe6e4dd);
      mats.darkSlate.color.setHex(dark ? 0x242e35 : 0x2a3338);
      mats.emerald.color.setHex(dark ? 0xc2ee78 : 0x1b4d3e);
      mats.brass.color.setHex(dark ? 0xe0bc78 : 0xc59b5f);
      mats.aluminum.color.setHex(dark ? 0xa3b0ba : 0xd0d5d8);
      mats.terracotta.color.setHex(dark ? 0xf59974 : 0xd97742);

      islandGlowRimMat.color.setHex(dark ? 0xd8b979 : 0x1b4d3e);
      islandGlowRimMat.opacity = dark ? 0.68 : 0.25;
      dustMat.color.setHex(dark ? 0xe0bc78 : 0x1b4d3e);
      dustMat.opacity = dark ? 0.6 : 0.35;

      OUTER_STATIONS.forEach((k) => {
        const isDone = done.includes(k);
        const solvedColor = dark ? 0xbfe87a : 0x10b981;
        const lockedColor = dark ? 0x64748b : 0x94a3b8;
        beaconMats[k].color.setHex(isDone ? solvedColor : dark ? 0xe0bc78 : 0x64748b);
        beaconMats[k].emissive.setHex(isDone ? 0x1a5c32 : 0x000000);
        beaconMats[k].emissiveIntensity = isDone ? 0.75 : 0;

        bridgeStripMats[k].color.setHex(isDone ? solvedColor : lockedColor);
        bridgeStripMats[k].opacity = isDone ? 0.95 : dark ? 0.4 : 0.45;
        padRimMats[k].color.setHex(isDone ? solvedColor : dark ? 0xd8b979 : 0x64748b);
        padRimMats[k].opacity = isDone ? 0.92 : dark ? 0.45 : 0.35;
        particleMats[k].color.setHex(isDone ? solvedColor : lockedColor);
      });
    };

    themeUpdateRef.current = applyThemeAndProgress;
    applyThemeAndProgress(isDark, completedStations);

    // Raycasting pointerdown click-to-select (with drag guard)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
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

    // Render loop (paced via afterDraw on software WebGL)
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    const tempDir = new THREE.Vector3();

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
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function animate() {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;

      const victoryBoost = victoryPulseTimer > 0 ? 1.8 : 1;
      if (victoryPulseTimer > 0) victoryPulseTimer = Math.max(0, victoryPulseTimer - dt);

      originRing.rotation.y = elapsed * 0.55 * victoryBoost;
      originRing.position.y = 1.25 + Math.sin(elapsed * 2.0) * (victoryPulseTimer > 0 ? 0.14 : 0.06);
      orbitalRing.rotation.z = elapsed * 0.1 * victoryBoost;
      orbitalRingInner.rotation.z = -elapsed * 0.14 * victoryBoost;
      dustPoints.rotation.y = elapsed * 0.035;

      bankBeacon.rotation.y = elapsed * 1.1;
      bankBeacon.position.y = 3.65 + Math.sin(elapsed * 2.4) * 0.09;
      infBeacon.rotation.y = -elapsed * 1.0;
      infBeacon.position.y = 3.05 + Math.sin(elapsed * 2.2 + 1) * 0.09;
      dockBeacon.rotation.y = elapsed * 0.95;
      dockBeacon.position.y = 3.05 + Math.sin(elapsed * 2.3 + 2) * 0.09;

      // Flowing particles along all 3 bridges
      for (const fp of flowingParticles) {
        const isSolved = completedRef.current.includes(fp.station);
        const speed = isSolved ? 0.52 * victoryBoost : 0.18;
        fp.phase = (fp.phase + dt * speed) % 1;
        fp.mesh.position.lerpVectors(fp.start, fp.end, fp.phase);
        const s = isSolved ? 1.2 : 0.72;
        fp.mesh.scale.setScalar(s * (0.75 + 0.25 * Math.sin(fp.phase * Math.PI)));
      }

      // Spring bounce + Ripple rings on solve
      (['origin', 'bank', 'inflation', 'dock'] as const).forEach((k) => {
        if (rippleTimers[k] > 0) {
          rippleTimers[k] = Math.max(0, rippleTimers[k] - dt * 0.95);
          const progress = 1 - rippleTimers[k];
          const sc = 0.55 + progress * 1.45;
          ripples[k].scale.set(sc, sc, 1);
          rippleMats[k].opacity = rippleTimers[k] * 0.85;
        } else {
          rippleMats[k].opacity = 0;
        }
      });

      OUTER_STATIONS.forEach((k) => {
        if (bounceTimers[k] > 0) {
          bounceTimers[k] = Math.max(0, bounceTimers[k] - dt * 1.25);
          const t = 1 - bounceTimers[k];
          const spring = 1 + Math.sin(t * Math.PI * 3.5) * 0.16 * bounceTimers[k];
          heroGroups[k].scale.set(1, spring, 1);
        } else {
          heroGroups[k].scale.set(1, 1, 1);
        }
      });

      // Camera smooth transition
      if (camTransitionRef.current) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamPosRef.current.x, 4.2, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamPosRef.current.y, 4.2, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamPosRef.current.z, 4.2, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLookAtRef.current.x, 4.8, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLookAtRef.current.y, 4.8, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLookAtRef.current.z, 4.8, dt);
        if (camera.position.distanceTo(targetCamPosRef.current) < 0.08) {
          camTransitionRef.current = false;
        }
      }

      // Rover waypoint following strictly along bridges with forward lookAt
      const queue = waypointQueueRef.current;
      if (queue.length > 0) {
        const nextWp = queue[0];
        tempDir.subVectors(nextWp, rover.position);
        tempDir.y = 0;
        const dist = tempDir.length();
        const moveSpeed = 6.2;

        if (dist <= 0.08) {
          rover.position.x = nextWp.x;
          rover.position.z = nextWp.z;
          queue.shift();
          roverStationRef.current = nearestStationKey(rover.position);
        } else {
          tempDir.normalize();
          const step = Math.min(dist, moveSpeed * dt);
          rover.position.x += tempDir.x * step;
          rover.position.z += tempDir.z * step;
          rover.position.y = ORIGIN_POS.y + Math.abs(Math.sin(elapsed * 14)) * 0.04;

          const desiredYaw = Math.atan2(tempDir.x, tempDir.z);
          let diff = desiredYaw - rover.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          rover.rotation.y += diff * Math.min(1, dt * 10);
        }
      } else {
        rover.position.y = THREE.MathUtils.damp(rover.position.y, ORIGIN_POS.y, 8, dt);
      }

      controls.update();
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
      island.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
      rover.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
      particleGeo.dispose();
      dustGeo.dispose();
      orbitalRing.geometry.dispose();
      orbitalRingInner.geometry.dispose();
      Object.values(mats).forEach((m) => m.dispose());
      Object.values(beaconMats).forEach((m) => m.dispose());
      Object.values(bridgeStripMats).forEach((m) => m.dispose());
      Object.values(padRimMats).forEach((m) => m.dispose());
      Object.values(rippleMats).forEach((m) => m.dispose());
      Object.values(particleMats).forEach((m) => m.dispose());
      islandGlowRimMat.dispose();
      orbitalRingMat.dispose();
      dustMat.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglError) {
    return (
      <div className="w-full h-[460px] surface-card flex items-center justify-center p-6 text-center text-sm text-[var(--text-secondary)]">
        Thiết bị hiện chưa hỗ trợ WebGL 3D. Vui lòng thử trên trình duyệt hỗ trợ tăng tốc phần cứng.
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-full cursor-grab active:cursor-grabbing"
      aria-label="Cảnh 3D Cashflow Citadel — kéo để xoay và click vào từng trạm"
    />
  );
}
