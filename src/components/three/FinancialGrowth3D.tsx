import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { formatShortVND, generateComparisonSeries } from '../../engines/financialEngine.ts';

interface FinancialGrowth3DProps {
  principal: number;
  ratePct: number;
  inflationPct: number;
  years: number;
  compoundingPerYear?: number;
  isDark?: boolean;
  compact?: boolean;
  onChangeParams?: (patch: {
    principal?: number;
    ratePct?: number;
    inflationPct?: number;
    years?: number;
  }) => void;
}

type CameraPreset = 'overview' | 'angle' | 'front';
type SceneMode = 'surface' | 'columns';

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number]; label: string }> = {
  overview: { pos: [14, 11.5, 16], target: [0, 3.2, 0], label: 'Toàn cảnh' },
  angle: { pos: [19, 6.2, 9.5], target: [0, 2.8, 0], label: 'Góc nghiêng' },
  front: { pos: [0, 6.5, 22], target: [0, 3.2, 0], label: 'Chính diện' },
};

// Scratch helpers outside loop for zero GC churn
const _camGoal = new THREE.Vector3();
const _targetGoal = new THREE.Vector3();

function createFloorGridTexture(isDark: boolean): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = isDark ? '#181e30' : '#eceae1';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = isDark ? 'rgba(198,243,107,0.12)' : 'rgba(16,19,31,0.10)';
  ctx.lineWidth = 2;
  const step = size / 8;
  for (let i = 0; i <= 8; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  ctx.strokeStyle = isDark ? 'rgba(167,139,250,0.20)' : 'rgba(16,19,31,0.18)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, size - 8, size - 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0,0,0,0.48)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.18)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function FinancialGrowth3D({
  principal,
  ratePct,
  inflationPct,
  years,
  compoundingPerYear = 12,
  isDark = true,
  compact = false,
  onChangeParams,
}: FinancialGrowth3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [dockOpen, setDockOpen] = useState(!compact);
  const [activePreset, setActivePreset] = useState<CameraPreset>('overview');
  const [sceneMode, setSceneMode] = useState<SceneMode>('surface');
  const [webglError, setWebglError] = useState(false);

  const paramsRef = useRef({ principal, ratePct, inflationPct, years, compoundingPerYear, isDark, sceneMode });
  paramsRef.current = { principal, ratePct, inflationPct, years, compoundingPerYear, isDark, sceneMode };

  const rebuildRef = useRef<(() => void) | null>(null);
  const setPresetRef = useRef<((preset: CameraPreset) => void) | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL via GPU renderer string (never userAgent)
    const isSoftwareGl = (() => {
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
    })();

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

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => {
      setWebglError(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const bgHex = paramsRef.current.isDark ? 0x10131f : 0xf0efe9;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.017);

    // Studio RoomEnvironment reflection map
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(240, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.2, 160);
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.overview.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 8;
    controls.maxDistance = 36;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.update();

    // Balanced 3-point warm/cool studio lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e2436, 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.15);
    keyLight.position.set(14, 22, 14);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 16;
    keyLight.shadow.camera.bottom = -16;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xa78bfa, 0.85);
    rimLight.position.set(-16, 12, -12);
    scene.add(rimLight);

    // Contact shadow plane
    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(28, 16),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.45 }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.62;
    scene.add(shadowPlane);

    // Architectural stepped plinth (composite 4-part base)
    const plinthGroup = new THREE.Group();
    const gridTex = createFloorGridTexture(paramsRef.current.isDark);
    gridTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const plinthMatLower = new THREE.MeshStandardMaterial({
      color: paramsRef.current.isDark ? 0x151929 : 0xd8d5ca,
      roughness: 0.65,
      metalness: 0.25,
    });
    const plinthMatUpper = new THREE.MeshStandardMaterial({
      map: gridTex,
      roughness: 0.42,
      metalness: 0.12,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: paramsRef.current.isDark ? 0xc6f36b : 0x2f3b52,
      roughness: 0.22,
      metalness: 0.82,
    });

    const lowerBase = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.36, 9.6), plinthMatLower);
    lowerBase.position.y = -0.44;
    lowerBase.receiveShadow = true;
    plinthGroup.add(lowerBase);

    const upperBase = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.24, 8.6), plinthMatUpper);
    upperBase.position.y = -0.14;
    upperBase.receiveShadow = true;
    plinthGroup.add(upperBase);

    const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(19.8, 0.06, 0.14), trimMat);
    frontTrim.position.set(0, -0.01, 4.32);
    plinthGroup.add(frontTrim);

    const backTrim = new THREE.Mesh(new THREE.BoxGeometry(19.8, 0.06, 0.14), trimMat);
    backTrim.position.set(0, -0.01, -4.32);
    plinthGroup.add(backTrim);

    scene.add(plinthGroup);

    // Dynamic financial towers & curves group
    const dataGroup = new THREE.Group();
    scene.add(dataGroup);

    // Shared reusable PBR materials (varied roughness >= 0.25 between adjacent parts)
    const principalMat = new THREE.MeshStandardMaterial({
      color: 0x3b445e,
      roughness: 0.62,
      metalness: 0.28,
    });
    const interestMat = new THREE.MeshPhysicalMaterial({
      color: 0xc6f36b,
      roughness: 0.18,
      metalness: 0.65,
      clearcoat: 0.65,
    });
    const collarMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.18,
      metalness: 0.92,
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: 0x1b2133,
      roughness: 0.45,
      metalness: 0.78,
    });
    const simpleMat = new THREE.MeshStandardMaterial({
      color: 0xa78bfa,
      roughness: 0.28,
      metalness: 0.72,
    });
    const inflationMat = new THREE.MeshStandardMaterial({
      color: 0xff8b6a,
      roughness: 0.34,
      metalness: 0.55,
    });
    const footMat = new THREE.MeshStandardMaterial({
      color: 0x252c40,
      roughness: 0.52,
      metalness: 0.4,
    });

    // Camera transition state
    let transitionActive = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        let keepGoing = false;
        if (transitionActive) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 5.5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 5.5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 5.5, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetGoal.x, 5.5, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetGoal.y, 5.5, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetGoal.z, 5.5, dt);
          if (camera.position.distanceTo(_camGoal) > 0.04) {
            keepGoing = true;
          } else {
            transitionActive = false;
          }
        }

        const dampingChanged = controls.update();
        if (dampingChanged && !isSoftwareGl) keepGoing = true;

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || keepGoing) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    controls.addEventListener('start', () => {
      transitionActive = false;
    });
    controls.addEventListener('change', requestRender);

    const disposeGroupChildren = (grp: THREE.Group) => {
      while (grp.children.length > 0) {
        const child = grp.children[0];
        child.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
          }
        });
        grp.remove(child);
      }
    };

    const rebuildSceneData = () => {
      const p = paramsRef.current;
      const newBg = p.isDark ? 0x0e1113 : 0xf2f2ec;
      scene.background = new THREE.Color(newBg);
      scene.fog = new THREE.FogExp2(newBg, 0.015);
      plinthMatLower.color.setHex(p.isDark ? 0x15191d : 0xd9d8d0);
      trimMat.color.setHex(p.isDark ? 0xbfe87a : 0x1b5e4a);
      interestMat.color.setHex(p.isDark ? 0xbfe87a : 0x1b5e4a);
      simpleMat.color.setHex(p.isDark ? 0xb7a5f6 : 0x5b21b6);
      inflationMat.color.setHex(p.isDark ? 0xf29572 : 0xb84a27);
      capMat.color.setHex(p.isDark ? 0x1e252b : 0x26312d);
      principalMat.color.setHex(p.isDark ? 0x3b4452 : 0x64748b);

      disposeGroupChildren(dataGroup);

      // TRUE 3D MODE: Nonlinear exponential surface f(r, t) = P*(1 + r/n)^(n*t)
      if (p.sceneMode === 'surface') {
        const segX = 28; // years axis (0..p.years)
        const segZ = 22; // interest rate axis (0%..20%)
        const widthX = 16.5;
        const depthZ = 7.4;
        const maxH = 7.2;
        const maxRate = 0.2;
        const maxValSurface = Math.max(
          p.principal * 1.5,
          p.principal * Math.pow(1 + maxRate / p.compoundingPerYear, p.compoundingPerYear * p.years),
        );

        const geo = new THREE.PlaneGeometry(widthX, depthZ, segX, segZ);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position as THREE.BufferAttribute;
        const colors: number[] = [];
        const tmpColor = new THREE.Color();

        const lowHex = p.isDark ? 0x243b35 : 0xcce5da;
        const midHex = p.isDark ? 0x5da97a : 0x26795f;
        const highHex = p.isDark ? 0xbfe87a : 0x0e3f30;
        const cLow = new THREE.Color(lowHex);
        const cMid = new THREE.Color(midHex);
        const cHigh = new THREE.Color(highHex);

        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const z = pos.getZ(i);
          const u = (x + widthX / 2) / widthX; // 0..1 years
          const v = (z + depthZ / 2) / depthZ; // 0..1 rate (front=low, back=high)
          const tYear = u * Math.max(1, p.years);
          const rate = v * maxRate;
          const realAdjusted =
            (p.principal * Math.pow(1 + rate / p.compoundingPerYear, p.compoundingPerYear * tYear)) /
            Math.pow(1 + p.inflationPct / 100, tYear);
          const norm = Math.min(1, Math.max(0, (realAdjusted - p.principal * 0.4) / (maxValSurface - p.principal * 0.4)));
          const y = 0.08 + norm * maxH;
          pos.setY(i, y);

          if (norm < 0.5) tmpColor.copy(cLow).lerp(cMid, norm * 2);
          else tmpColor.copy(cMid).lerp(cHigh, (norm - 0.5) * 2);
          colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
        }
        geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geo.computeVertexNormals();

        const surfaceMat = new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.34,
          metalness: 0.18,
          side: THREE.DoubleSide,
        });
        const surfaceMesh = new THREE.Mesh(geo, surfaceMat);
        surfaceMesh.castShadow = !isSoftwareGl;
        surfaceMesh.receiveShadow = true;
        dataGroup.add(surfaceMesh);

        // Wireframe iso-grid overlay for mathematical clarity
        const wireMat = new THREE.MeshBasicMaterial({
          color: p.isDark ? 0xffffff : 0x0f172a,
          wireframe: true,
          transparent: true,
          opacity: p.isDark ? 0.08 : 0.11,
        });
        const wireMesh = new THREE.Mesh(geo.clone(), wireMat);
        wireMesh.position.y = 0.015;
        dataGroup.add(wireMesh);

        // Highlight marker pin at user's exact (years, ratePct) coordinate
        const userV = Math.min(1, Math.max(0, p.ratePct / 20));
        const pinX = widthX / 2;
        const pinZ = -depthZ / 2 + userV * depthZ;
        const pinVal =
          (p.principal * Math.pow(1 + (p.ratePct / 100) / p.compoundingPerYear, p.compoundingPerYear * p.years)) /
          Math.pow(1 + p.inflationPct / 100, p.years);
        const pinNorm = Math.min(1, Math.max(0, (pinVal - p.principal * 0.4) / (maxValSurface - p.principal * 0.4)));
        const pinY = 0.08 + pinNorm * maxH;

        const beaconStem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.05, pinY, 12),
          inflationMat,
        );
        beaconStem.position.set(pinX, pinY / 2, pinZ);
        dataGroup.add(beaconStem);

        const beaconOrb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 20), inflationMat);
        beaconOrb.position.set(pinX, pinY + 0.15, pinZ);
        dataGroup.add(beaconOrb);

        // Highlight curve along current ratePct across all years
        const slicePts: THREE.Vector3[] = [];
        for (let s = 0; s <= segX; s++) {
          const u = s / segX;
          const sx = -widthX / 2 + u * widthX;
          const tYear = u * Math.max(1, p.years);
          const sv =
            (p.principal * Math.pow(1 + (p.ratePct / 100) / p.compoundingPerYear, p.compoundingPerYear * tYear)) /
            Math.pow(1 + p.inflationPct / 100, tYear);
          const sn = Math.min(1, Math.max(0, (sv - p.principal * 0.4) / (maxValSurface - p.principal * 0.4)));
          slicePts.push(new THREE.Vector3(sx, 0.14 + sn * maxH, pinZ));
        }
        const sliceCurve = new THREE.CatmullRomCurve3(slicePts);
        const sliceTube = new THREE.Mesh(new THREE.TubeGeometry(sliceCurve, 44, 0.09, 10, false), inflationMat);
        dataGroup.add(sliceTube);

        requestRender();
        return;
      }

      const series = generateComparisonSeries(
        p.principal,
        p.ratePct,
        p.inflationPct,
        Math.max(1, Math.min(30, p.years)),
        p.compoundingPerYear,
      );

      // Sample up to 13 columns so the architectural plinth feels rhythmic and crisp
      const maxCols = Math.min(series.length, 13);
      const sampled = [];
      for (let i = 0; i < maxCols; i++) {
        const idx = Math.round((i / Math.max(1, maxCols - 1)) * (series.length - 1));
        sampled.push(series[idx]);
      }

      const maxVal = Math.max(
        p.principal * 1.2,
        ...sampled.map((r) => Math.max(r.compound, r.simple, r.principal)),
      );
      const maxHeight = 7.4;
      const spanX = 16.4;

      const simplePts: THREE.Vector3[] = [];
      const realPts: THREE.Vector3[] = [];

      sampled.forEach((row, i) => {
        const t = sampled.length === 1 ? 0.5 : i / (sampled.length - 1);
        const x = (t - 0.5) * spanX;
        const pH = Math.max(0.28, (row.principal / maxVal) * maxHeight);
        const totalH = Math.max(pH + 0.08, (row.compound / maxVal) * maxHeight);
        const iH = Math.max(0.06, totalH - pH);

        // Composite 5-part column assembly grounded flush at y = -0.02
        const col = new THREE.Group();
        col.position.set(x, -0.02, -0.8);

        // 1. Grounded plinth foot
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.92), footMat);
        foot.position.y = 0.07;
        foot.castShadow = !isSoftwareGl;
        foot.receiveShadow = true;
        col.add(foot);

        // 2. Brushed-slate Principal shaft
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.72, pH, 0.72), principalMat);
        shaft.position.y = 0.14 + pH / 2;
        shaft.castShadow = !isSoftwareGl;
        shaft.receiveShadow = true;
        col.add(shaft);

        // 3. Machined metallic divider collar ring
        const collar = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.09, 0.84), collarMat);
        collar.position.y = 0.14 + pH + 0.045;
        col.add(collar);

        // 4. Electric Lime Compound Interest tower block
        const crown = new THREE.Mesh(new THREE.BoxGeometry(0.72, iH, 0.72), interestMat);
        crown.position.y = 0.14 + pH + 0.09 + iH / 2;
        crown.castShadow = !isSoftwareGl;
        col.add(crown);

        // 5. Crisp beveled dark cap accent
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.10, 0.80), capMat);
        cap.position.y = 0.14 + pH + 0.09 + iH + 0.05;
        col.add(cap);

        dataGroup.add(col);

        // Track curve points for Simple Interest (Lavender) & Real Purchasing Power (Coral)
        simplePts.push(new THREE.Vector3(x, Math.max(0.25, (row.simple / maxVal) * maxHeight) + 0.14, 1.35));
        realPts.push(new THREE.Vector3(x, Math.max(0.25, (row.cashAfterInflation / maxVal) * maxHeight) + 0.14, 2.75));
      });

      // Lavender Simple Interest Tube Curve
      if (simplePts.length >= 2) {
        const simpleCurve = new THREE.CatmullRomCurve3(simplePts);
        const simpleTube = new THREE.Mesh(
          new THREE.TubeGeometry(simpleCurve, 48, 0.11, 10, false),
          simpleMat,
        );
        simpleTube.castShadow = !isSoftwareGl;
        dataGroup.add(simpleTube);

        // Coral Inflation-Adjusted Cash Purchasing Power Tube
        const realCurve = new THREE.CatmullRomCurve3(realPts);
        const realTube = new THREE.Mesh(
          new THREE.TubeGeometry(realCurve, 48, 0.10, 10, false),
          inflationMat,
        );
        realTube.castShadow = !isSoftwareGl;
        dataGroup.add(realTube);
      }

      // Grounded endpoint marker pedestals for clear visual read
      if (simplePts.length > 0) {
        const lastSimple = simplePts[simplePts.length - 1];
        const sOrb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), simpleMat);
        sOrb.position.copy(lastSimple);
        dataGroup.add(sOrb);
      }
      if (realPts.length > 0) {
        const lastReal = realPts[realPts.length - 1];
        const rOrb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), inflationMat);
        rOrb.position.copy(lastReal);
        dataGroup.add(rOrb);
      }

      requestRender();
    };

    rebuildRef.current = rebuildSceneData;

    setPresetRef.current = (preset: CameraPreset) => {
      const cfg = CAMERA_PRESETS[preset];
      _camGoal.set(...cfg.pos);
      _targetGoal.set(...cfg.target);
      transitionActive = true;
      setActivePreset(preset);
      requestRender();
    };

    rebuildSceneData();

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(260, container.clientWidth);
      const h = Math.max(200, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    ro.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    return () => {
      ro.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      disposeGroupChildren(dataGroup);
      gridTex.dispose();
      shadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    rebuildRef.current?.();
  }, [principal, ratePct, inflationPct, years, compoundingPerYear, isDark, sceneMode]);

  const series = generateComparisonSeries(principal, ratePct, inflationPct, years, compoundingPerYear);
  const last = series[series.length - 1];

  if (webglError) {
    return (
      <div className="w-full h-[380px] surface-card flex flex-col items-center justify-center p-6 text-center">
        <p className="font-bold text-base">Thiết bị hiện không hỗ trợ hiển thị 3D WebGL</p>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Hãy chuyển sang tab biểu đồ 2D để xem toàn bộ dữ liệu tương tác.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden rounded-[12px] border border-[var(--border-subtle)] ${
        compact ? 'h-[320px] sm:h-[360px]' : 'h-[400px] sm:h-[470px] lg:h-[540px]'
      }`}
      style={{ backgroundColor: isDark ? '#0E1113' : '#F2F2EC' }}
    >
      {/* Isolated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Minimal Top-Left Legend Overlay (solid rgba, NO backdrop-filter over WebGL) */}
      <div
        className="pointer-events-none absolute top-3 left-3 right-3 sm:right-auto rounded-[10px] px-3 py-2 border border-[var(--border-subtle)] text-[11.5px] sm:text-xs"
        style={{ backgroundColor: isDark ? 'rgba(18,22,26,0.90)' : 'rgba(255,255,255,0.94)' }}
      >
        <div className="text-[11px] font-medium text-[var(--text-muted)]">
          {sceneMode === 'surface'
            ? 'Mặt cong phi tuyến: Thời gian (X) × Lãi suất 0–20% (Z) → Giá trị thực (Y)'
            : 'So sánh cột 3D · Kéo để xoay 360°'}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-medium">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: isDark ? '#BFE87A' : '#1B5E4A' }} />
            Lãi kép: <strong className="tabular-nums">{formatShortVND(last?.compound ?? 0)}</strong>
          </span>
          {sceneMode === 'columns' ? (
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: isDark ? '#B7A5F6' : '#5B21B6' }} />
              Lãi đơn: <strong className="tabular-nums">{formatShortVND(last?.simple ?? 0)}</strong>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: isDark ? '#F29572' : '#B84A27' }} />
              Đường r={ratePct.toFixed(1)}% (thực): <strong className="tabular-nums">{formatShortVND(last?.realCompound ?? 0)}</strong>
            </span>
          )}
          {sceneMode === 'columns' && (
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: isDark ? '#F29572' : '#B84A27' }} />
              Tiền mặt thực: <strong className="tabular-nums">{formatShortVND(last?.cashAfterInflation ?? 0)}</strong>
            </span>
          )}
        </div>
      </div>

      {/* Collapsible Bottom Control Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(95%,860px)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="mb-1.5 inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1 text-[11px] font-medium border border-[var(--border-subtle)] cursor-pointer transition-colors"
          style={{
            backgroundColor: isDark ? 'rgba(21,25,29,0.92)' : 'rgba(255,255,255,0.95)',
            color: 'var(--text-primary)',
          }}
        >
          {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          {dockOpen ? 'Ẩn điều khiển' : 'Hiện điều khiển 3D'}
        </button>

        {dockOpen && (
          <div
            className="w-full rounded-[10px] p-3 sm:p-3.5 border border-[var(--border-subtle)] shadow-lg"
            style={{
              backgroundColor: isDark ? 'rgba(21,25,29,0.95)' : 'rgba(255,255,255,0.97)',
              color: 'var(--text-primary)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-subtle)]">
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex p-0.5 rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-primary)]">
                  <button
                    type="button"
                    onClick={() => setSceneMode('surface')}
                    className={`px-2.5 py-1 text-[11.5px] rounded-[5px] cursor-pointer whitespace-nowrap ${
                      sceneMode === 'surface' ? 'segment-active' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    Mặt cong 3D
                  </button>
                  <button
                    type="button"
                    onClick={() => setSceneMode('columns')}
                    className={`px-2.5 py-1 text-[11.5px] rounded-[5px] cursor-pointer whitespace-nowrap ${
                      sceneMode === 'columns' ? 'segment-active' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    Cột so sánh
                  </button>
                </div>

                {(['overview', 'angle', 'front'] as CameraPreset[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPresetRef.current?.(key)}
                    className={`px-2.5 py-1 text-[11.5px] rounded-[7px] transition-colors whitespace-nowrap cursor-pointer ${
                      activePreset === key
                        ? 'nav-item-active border border-[var(--border-highlight)]'
                        : 'border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    {CAMERA_PRESETS[key].label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPresetRef.current?.('overview')}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-medium rounded-[7px] border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Đặt lại góc
              </button>
            </div>

            {onChangeParams && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <label className="block">
                  <div className="flex justify-between mb-1">
                    <span className="text-[var(--text-secondary)]">Lãi suất năm</span>
                    <span className="font-mono font-semibold tabular-nums">{ratePct.toFixed(1)}%</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={20}
                    step={0.5}
                    value={ratePct}
                    onChange={(e) => onChangeParams({ ratePct: Number(e.target.value) })}
                    className="fin-slider w-full"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between mb-1">
                    <span className="text-[var(--text-secondary)]">Lạm phát/năm</span>
                    <span className="font-mono font-semibold tabular-nums">{inflationPct.toFixed(1)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={12}
                    step={0.2}
                    value={inflationPct}
                    onChange={(e) => onChangeParams({ inflationPct: Number(e.target.value) })}
                    className="fin-slider w-full"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between mb-1">
                    <span className="text-[var(--text-secondary)]">Số năm</span>
                    <span className="font-mono font-semibold tabular-nums">{years} năm</span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={25}
                    step={1}
                    value={years}
                    onChange={(e) => onChangeParams({ years: Number(e.target.value) })}
                    className="fin-slider w-full"
                  />
                </label>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
