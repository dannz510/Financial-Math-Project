import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { CitadelStationKey } from '../../game/citadelChallenges.ts';

interface CashflowCitadelSceneProps {
  activeStation: CitadelStationKey;
  completedStations: string[];
  isDark: boolean;
  onSelectStation: (station: CitadelStationKey) => void;
}

interface StationCameraSpec {
  nodePos: THREE.Vector3 | null;
  camPos: THREE.Vector3;
  target: THREE.Vector3;
}

const STATION_SPECS: Record<CitadelStationKey, StationCameraSpec> = {
  overview: {
    nodePos: null,
    camPos: new THREE.Vector3(15.5, 12.2, 15.5),
    target: new THREE.Vector3(0, 0.5, 0),
  },
  origin: {
    nodePos: new THREE.Vector3(0, 0.65, 0),
    camPos: new THREE.Vector3(5.6, 4.4, 6.2),
    target: new THREE.Vector3(0, 0.85, 0),
  },
  bank: {
    nodePos: new THREE.Vector3(-5.6, 0.65, -2.4),
    camPos: new THREE.Vector3(-10.8, 6.0, 2.8),
    target: new THREE.Vector3(-5.6, 2.0, -2.4),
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

export function CashflowCitadelScene({
  activeStation,
  completedStations,
  isDark,
  onSelectStation,
}: CashflowCitadelSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const onSelectRef = useRef(onSelectStation);
  onSelectRef.current = onSelectStation;

  const targetCamPosRef = useRef(STATION_SPECS.overview.camPos.clone());
  const targetLookAtRef = useRef(STATION_SPECS.overview.target.clone());
  const targetRoverPosRef = useRef(new THREE.Vector3(0, 0.65, 0));
  const themeUpdateRef = useRef<((dark: boolean, done: string[]) => void) | null>(null);
  const camTransitionRef = useRef(false);

  useEffect(() => {
    const spec = STATION_SPECS[activeStation];
    targetCamPosRef.current.copy(spec.camPos);
    targetLookAtRef.current.copy(spec.target);
    if (spec.nodePos) targetRoverPosRef.current.copy(spec.nodePos);
    camTransitionRef.current = true;
  }, [activeStation]);

  useEffect(() => {
    themeUpdateRef.current?.(isDark, completedStations);
  }, [isDark, completedStations]);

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
    renderer.toneMappingExposure = 1.08;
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
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.copy(STATION_SPECS.overview.camPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minDistance = 4.5;
    controls.maxDistance = 30;
    controls.target.copy(STATION_SPECS.overview.target);
    controls.update();

    controls.addEventListener('start', () => {
      camTransitionRef.current = false;
    });

    // 3-point warm/cool studio lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xc7c2b4, 0.88);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.55);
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

    const rimLight = new THREE.DirectionalLight(0xbcd4cc, 0.68);
    rimLight.position.set(-14, 10, -12);
    scene.add(rimLight);

    // Architectural PBR materials (live updated on Light/Dark switch)
    const mats = {
      concrete: new THREE.MeshStandardMaterial({ color: 0xe6e4dd, roughness: 0.78, metalness: 0.04 }),
      darkSlate: new THREE.MeshStandardMaterial({ color: 0x2a3338, roughness: 0.55, metalness: 0.35 }),
      emerald: new THREE.MeshStandardMaterial({ color: 0x1b4d3e, roughness: 0.38, metalness: 0.2 }),
      brass: new THREE.MeshStandardMaterial({ color: 0xc59b5f, roughness: 0.28, metalness: 0.86 }),
      aluminum: new THREE.MeshStandardMaterial({ color: 0xd0d5d8, roughness: 0.32, metalness: 0.75 }),
      terracotta: new THREE.MeshStandardMaterial({ color: 0xd97742, roughness: 0.45, metalness: 0.12 }),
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

    const beaconMats: Record<'bank' | 'inflation' | 'dock', THREE.MeshStandardMaterial> = {
      bank: new THREE.MeshStandardMaterial({ color: 0x8f9aa3, roughness: 0.35, metalness: 0.6 }),
      inflation: new THREE.MeshStandardMaterial({ color: 0x8f9aa3, roughness: 0.35, metalness: 0.6 }),
      dock: new THREE.MeshStandardMaterial({ color: 0x8f9aa3, roughness: 0.35, metalness: 0.6 }),
    };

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

    const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.075, 12, 6), mats.brass);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.rotation.z = Math.PI / 6;
    rimMesh.position.y = 0.51;
    island.add(rimMesh);

    // 3 elevated bridge pathways with brass rails
    const bridgeEnds = [
      STATION_SPECS.bank.nodePos!,
      STATION_SPECS.inflation.nodePos!,
      STATION_SPECS.dock.nodePos!,
    ];
    bridgeEnds.forEach((endPos) => {
      const start = new THREE.Vector3(0, 0.52, 0);
      const end = new THREE.Vector3(endPos.x, 0.52, endPos.z);
      const len = start.distanceTo(end);
      const mid = start.clone().add(end).multiplyScalar(0.5);

      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, len), mats.darkSlate);
      bridge.position.copy(mid);
      bridge.lookAt(end);
      bridge.receiveShadow = true;
      island.add(bridge);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.045, len), mats.brass);
      rail.position.copy(mid).add(new THREE.Vector3(0, 0.08, 0));
      rail.lookAt(end.clone().add(new THREE.Vector3(0, 0.08, 0)));
      island.add(rail);
    });

    // Station 0: Origin Gate
    const originGroup = new THREE.Group();
    originGroup.position.copy(STATION_SPECS.origin.nodePos!);
    const pad0 = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.6, 0.2, 24), mats.aluminum);
    pad0.position.y = -0.05;
    pad0.receiveShadow = true;
    registerClickable(pad0, 'origin');
    originGroup.add(pad0);

    const originRing = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.085, 16, 48), mats.brass);
    originRing.position.y = 1.25;
    originRing.castShadow = !isSoftwareGl;
    registerClickable(originRing, 'origin');
    originGroup.add(originRing);
    island.add(originGroup);

    // Station 1: Bank (Simple vs Compound Interest)
    const bankGroup = new THREE.Group();
    bankGroup.position.copy(STATION_SPECS.bank.nodePos!);
    const bankPad = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 0.22, 6), mats.darkSlate);
    bankPad.position.y = -0.04;
    bankPad.receiveShadow = true;
    registerClickable(bankPad, 'bank');
    bankGroup.add(bankPad);

    for (let i = 0; i < 4; i++) {
      const h = 0.6 + i * 0.46;
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.4, h, 0.4), mats.aluminum);
      col.position.set(-1.05 + i * 0.44, h / 2 + 0.07, -0.55);
      col.castShadow = !isSoftwareGl;
      registerClickable(col, 'bank');
      bankGroup.add(col);
    }
    for (let i = 0; i < 4; i++) {
      const h = 0.62 * Math.pow(1.6, i);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, h, 20), mats.emerald);
      col.position.set(-0.35 + i * 0.46, h / 2 + 0.07, 0.52);
      col.castShadow = !isSoftwareGl;
      registerClickable(col, 'bank');
      bankGroup.add(col);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 20), mats.brass);
      cap.position.set(-0.35 + i * 0.46, h + 0.11, 0.52);
      bankGroup.add(cap);
    }
    const bankShell = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 2.9, 24), mats.smokedGlass);
    bankShell.position.set(1.03, 1.52, 0.52);
    bankShell.renderOrder = 2;
    bankGroup.add(bankShell);

    const bankBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.24), beaconMats.bank);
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

    for (let i = 0; i < 4; i++) {
      const sc = Math.pow(0.8, i);
      const blk = new THREE.Mesh(
        new THREE.BoxGeometry(0.62 * sc, 0.62 * sc, 0.62 * sc),
        i === 3 ? mats.terracotta : mats.concrete,
      );
      blk.position.set(-0.88 + i * 0.6, (0.62 * sc) / 2 + 0.08, -0.45);
      blk.castShadow = !isSoftwareGl;
      registerClickable(blk, 'inflation');
      infGroup.add(blk);
    }
    for (let i = 0; i < 4; i++) {
      const pH = 0.38 + i * 0.32;
      const iH = 1.38 - i * 0.28;
      const pMesh = new THREE.Mesh(new THREE.BoxGeometry(0.35, pH, 0.35), mats.emerald);
      pMesh.position.set(-0.74 + i * 0.5, pH / 2 + 0.08, 0.62);
      pMesh.castShadow = !isSoftwareGl;
      registerClickable(pMesh, 'inflation');
      infGroup.add(pMesh);

      const iMesh = new THREE.Mesh(new THREE.BoxGeometry(0.35, iH, 0.35), mats.terracotta);
      iMesh.position.set(-0.74 + i * 0.5, pH + iH / 2 + 0.08, 0.62);
      iMesh.castShadow = !isSoftwareGl;
      registerClickable(iMesh, 'inflation');
      infGroup.add(iMesh);
    }
    const infBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.24), beaconMats.inflation);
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

    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.32, 0.88, 24), mats.aluminum);
    funnel.position.set(-0.62, 1.55, 0);
    funnel.castShadow = !isSoftwareGl;
    registerClickable(funnel, 'dock');
    dockGroup.add(funnel);

    [
      { h: 0.98, mat: mats.emerald, x: -1.1 },
      { h: 0.6, mat: mats.brass, x: -0.62 },
      { h: 0.4, mat: mats.terracotta, x: -0.14 },
    ].forEach((r) => {
      const tank = new THREE.Mesh(new THREE.BoxGeometry(0.36, r.h, 0.48), r.mat);
      tank.position.set(r.x, r.h / 2 + 0.08, 0.58);
      tank.castShadow = !isSoftwareGl;
      registerClickable(tank, 'dock');
      dockGroup.add(tank);
    });

    const vaultCore = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.48, 20), mats.brass);
    vaultCore.position.set(0.84, 0.82, -0.12);
    vaultCore.castShadow = !isSoftwareGl;
    registerClickable(vaultCore, 'dock');
    dockGroup.add(vaultCore);

    const vaultGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 2.05, 24), mats.smokedGlass);
    vaultGlass.position.set(0.84, 1.12, -0.12);
    vaultGlass.renderOrder = 2;
    dockGroup.add(vaultGlass);

    const dockBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.24), beaconMats.dock);
    dockBeacon.position.set(0, 3.05, 0);
    dockGroup.add(dockBeacon);
    island.add(dockGroup);

    scene.add(island);

    // Cashflow Rover (composite 4-part vehicle)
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
    rover.position.copy(STATION_SPECS.origin.nodePos!);
    scene.add(rover);

    const applyThemeAndProgress = (dark: boolean, done: string[]) => {
      const bgHex = dark ? 0x0e1113 : 0xf4f3ef;
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.Fog(bgHex, 24, 54);
      hemiLight.groundColor.setHex(dark ? 0x1a2126 : 0xc7c2b4);

      mats.concrete.color.setHex(dark ? 0x20272b : 0xe6e4dd);
      mats.darkSlate.color.setHex(dark ? 0x12171a : 0x2a3338);
      mats.emerald.color.setHex(dark ? 0xbfe87a : 0x1b4d3e);
      mats.brass.color.setHex(dark ? 0xd6b274 : 0xc59b5f);
      mats.aluminum.color.setHex(dark ? 0x89949d : 0xd0d5d8);
      mats.terracotta.color.setHex(dark ? 0xf29572 : 0xd97742);

      (['bank', 'inflation', 'dock'] as const).forEach((k) => {
        const isDone = done.includes(k);
        beaconMats[k].color.setHex(isDone ? 0x22c55e : dark ? 0xd6b274 : 0x64748b);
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

      originRing.rotation.y = elapsed * 0.45;
      originRing.position.y = 1.25 + Math.sin(elapsed * 1.8) * 0.06;
      bankBeacon.rotation.y = elapsed * 0.9;
      infBeacon.rotation.y = -elapsed * 0.85;
      dockBeacon.rotation.y = elapsed * 0.8;

      // Smooth exponential damping for camera & Rover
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

      rover.position.x = THREE.MathUtils.damp(rover.position.x, targetRoverPosRef.current.x, 4.5, dt);
      rover.position.y = THREE.MathUtils.damp(rover.position.y, targetRoverPosRef.current.y, 4.5, dt);
      rover.position.z = THREE.MathUtils.damp(rover.position.z, targetRoverPosRef.current.z, 4.5, dt);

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
      Object.values(mats).forEach((m) => m.dispose());
      Object.values(beaconMats).forEach((m) => m.dispose());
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
