import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Info, RotateCcw, X } from 'lucide-react';
import {
  calculateFormula,
  formatShortVND,
  formatVND,
  generateComparisonSeries,
  generateLoanSchedule,
} from '../../engines/financialEngine.ts';

export type Lesson3DMode = 'bai5' | 'bai6' | 'bai7';

interface SelectedPartMeta {
  badge: string;
  title: string;
  value: string;
  meaning: string;
  color: string;
}

function makeAxisLabel(text: string, colorHex: string, isDark: boolean): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Pill background
  ctx.fillStyle = isDark ? 'rgba(14, 17, 19, 0.85)' : 'rgba(255, 255, 255, 0.92)';
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(10, 8, 236, 48, 24);
  ctx.fill();
  ctx.stroke();

  ctx.font = 'bold 22px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillStyle = isDark ? '#F2F1EC' : '#151917';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.1, 0.52, 1);
  return sprite;
}

function addAxes3D(
  group: THREE.Group,
  xLabel: string,
  yLabel: string,
  zLabel: string,
  isDark: boolean,
) {
  const origin = new THREE.Vector3(-3.3, 0.04, 2.3);
  const axisMatX = new THREE.LineBasicMaterial({ color: isDark ? 0x67e8f9 : 0x0284c7 });
  const axisMatY = new THREE.LineBasicMaterial({ color: isDark ? 0xbfe87a : 0x15803d });
  const axisMatZ = new THREE.LineBasicMaterial({ color: isDark ? 0xf29572 : 0xc2410c });

  const xGeom = new THREE.BufferGeometry().setFromPoints([origin, new THREE.Vector3(3.3, 0.04, 2.3)]);
  const yGeom = new THREE.BufferGeometry().setFromPoints([origin, new THREE.Vector3(-3.3, 4.35, 2.3)]);
  const zGeom = new THREE.BufferGeometry().setFromPoints([origin, new THREE.Vector3(-3.3, 0.04, -2.5)]);

  group.add(new THREE.Line(xGeom, axisMatX));
  group.add(new THREE.Line(yGeom, axisMatY));
  group.add(new THREE.Line(zGeom, axisMatZ));

  // Small arrowhead cones
  const xCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.28, 12),
    new THREE.MeshBasicMaterial({ color: isDark ? 0x67e8f9 : 0x0284c7 }),
  );
  xCone.rotation.z = -Math.PI / 2;
  xCone.position.set(3.36, 0.04, 2.3);
  group.add(xCone);

  const yCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.28, 12),
    new THREE.MeshBasicMaterial({ color: isDark ? 0xbfe87a : 0x15803d }),
  );
  yCone.position.set(-3.3, 4.42, 2.3);
  group.add(yCone);

  const zCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.28, 12),
    new THREE.MeshBasicMaterial({ color: isDark ? 0xf29572 : 0xc2410c }),
  );
  zCone.rotation.x = -Math.PI / 2;
  zCone.position.set(-3.3, 0.04, -2.56);
  group.add(zCone);

  const sX = makeAxisLabel(xLabel, isDark ? '#67e8f9' : '#0284c7', isDark);
  sX.position.set(3.6, 0.42, 2.3);
  group.add(sX);

  const sY = makeAxisLabel(yLabel, isDark ? '#bfe87a' : '#15803d', isDark);
  sY.position.set(-3.3, 4.82, 2.3);
  group.add(sY);

  const sZ = makeAxisLabel(zLabel, isDark ? '#f29572' : '#c2410c', isDark);
  sZ.position.set(-3.3, 0.42, -2.85);
  group.add(sZ);
}

interface LessonModels3DProps {
  mode: Lesson3DMode;
  isDark: boolean;
  compact?: boolean;
  // Shared overrides when driven from parent Lab
  principal?: number;
  ratePct?: number;
  inflationPct?: number;
  years?: number;
}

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

function createStudioMaterials(isDark: boolean, isSoftwareGl: boolean) {
  return {
    concrete: new THREE.MeshStandardMaterial({
      color: isDark ? 0x262d33 : 0xe6e4dd,
      roughness: 0.78,
      metalness: 0.05,
    }),
    darkSlate: new THREE.MeshStandardMaterial({
      color: isDark ? 0x161b1f : 0x2a3338,
      roughness: 0.56,
      metalness: 0.34,
    }),
    emerald: new THREE.MeshStandardMaterial({
      color: isDark ? 0xbfe87a : 0x1b4d3e,
      roughness: 0.36,
      metalness: 0.2,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: isDark ? 0xd8b470 : 0xc59b5f,
      roughness: 0.26,
      metalness: 0.86,
    }),
    aluminum: new THREE.MeshStandardMaterial({
      color: isDark ? 0x8f9aa3 : 0xcfd5d8,
      roughness: 0.32,
      metalness: 0.72,
    }),
    terracotta: new THREE.MeshStandardMaterial({
      color: isDark ? 0xf29572 : 0xd97742,
      roughness: 0.44,
      metalness: 0.14,
    }),
    violet: new THREE.MeshStandardMaterial({
      color: isDark ? 0xb7a5f6 : 0x5b4b8a,
      roughness: 0.38,
      metalness: 0.25,
    }),
    smokedGlass: new THREE.MeshPhysicalMaterial({
      color: isDark ? 0x7ea198 : 0x96b0aa,
      roughness: 0.12,
      metalness: 0.05,
      transmission: isSoftwareGl ? 0 : 0.62,
      thickness: 0.35,
      transparent: true,
      opacity: isSoftwareGl ? 0.34 : 0.86,
      depthWrite: false,
    }),
  };
}

function disposeGroup(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    child.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (obj.material instanceof THREE.MeshBasicMaterial) {
          obj.material.dispose();
        }
      } else if (obj instanceof THREE.Line) {
        obj.geometry.dispose();
        if (obj.material instanceof THREE.Material) obj.material.dispose();
      } else if (obj instanceof THREE.Sprite) {
        obj.material.map?.dispose();
        obj.material.dispose();
      }
    });
    group.remove(child);
  }
}

export function LessonModels3D({
  mode,
  isDark,
  compact = false,
  principal: extPrincipal = 100_000_000,
  ratePct: extRate = 7.4,
  inflationPct: extInflation = 4,
  years: extYears = 10,
}: LessonModels3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [dockOpen, setDockOpen] = useState(!compact);
  const [webglError, setWebglError] = useState(false);
  const [selectedPart, setSelectedPart] = useState<SelectedPartMeta | null>(null);

  // Interactive per-model controls
  const [rate, setRate] = useState(extRate);
  const [inflation, setInflation] = useState(extInflation);
  const [years, setYears] = useState(extYears);
  const [loanMonths, setLoanMonths] = useState(60);
  const [overdueCard, setOverdueCard] = useState(false);
  const [pctNeeds, setPctNeeds] = useState(50);
  const [pctWants, setPctWants] = useState(30);
  const [pvFreq, setPvFreq] = useState(12);

  useEffect(() => {
    setRate(extRate);
    setInflation(extInflation);
    setYears(extYears);
    setSelectedPart(null);
  }, [extRate, extInflation, extYears, mode]);

  const pctSavings = Math.max(5, 100 - pctNeeds - pctWants);
  const stateRef = useRef({
    mode,
    isDark,
    principal: extPrincipal,
    rate,
    inflation,
    years,
    loanMonths,
    overdueCard,
    pctNeeds,
    pctWants,
    pctSavings,
    pvFreq,
  });
  stateRef.current = {
    mode,
    isDark,
    principal: extPrincipal,
    rate,
    inflation,
    years,
    loanMonths,
    overdueCard,
    pctNeeds,
    pctWants,
    pctSavings,
    pvFreq,
  };

  const rebuildRef = useRef<(() => void) | null>(null);
  const resetCamRef = useRef<(() => void) | null>(null);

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

    const width = Math.max(260, container.clientWidth);
    const height = Math.max(220, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(8.6, 6.2, 9.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.35, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.minDistance = 4.2;
    controls.maxDistance = 22;
    controls.update();

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x3b4440, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff8ec, 1.7);
    keyLight.position.set(10, 15, 11);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -9;
    keyLight.shadow.camera.right = 9;
    keyLight.shadow.camera.top = 9;
    keyLight.shadow.camera.bottom = -9;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xaac7bf, 0.72);
    rimLight.position.set(-10, 7, -9);
    scene.add(rimLight);

    const modelGroup = new THREE.Group();
    scene.add(modelGroup);

    let mats = createStudioMaterials(stateRef.current.isDark, isSoftwareGl);
    let lastDark = stateRef.current.isDark;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let camTransition = false;
    let lastTick = performance.now();
    const camGoal = new THREE.Vector3(8.6, 6.2, 9.4);
    const targetGoal = new THREE.Vector3(0, 1.35, 0);

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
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

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, (now - lastTick) / 1000);
        lastTick = now;
        let keepGoing = false;

        if (camTransition) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, camGoal.x, 5.5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, camGoal.y, 5.5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, camGoal.z, 5.5, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, targetGoal.x, 5.5, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, targetGoal.y, 5.5, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, targetGoal.z, 5.5, dt);
          if (camera.position.distanceTo(camGoal) > 0.05) keepGoing = true;
          else camTransition = false;
        }

        const dampChanged = controls.update();
        if (dampChanged && !isSoftwareGl) keepGoing = true;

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
      camTransition = false;
    });
    controls.addEventListener('change', requestRender);

    const disposeMats = (m: ReturnType<typeof createStudioMaterials>) => {
      Object.values(m).forEach((mat) => mat.dispose());
    };

    const rebuild = () => {
      const s = stateRef.current;
      const bgHex = s.isDark ? 0x0e1113 : 0xf4f3ef;
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.Fog(bgHex, 16, 36);
      hemiLight.groundColor.setHex(s.isDark ? 0x1a2024 : 0xc7c2b4);

      if (s.isDark !== lastDark) {
        disposeMats(mats);
        mats = createStudioMaterials(s.isDark, isSoftwareGl);
        lastDark = s.isDark;
      }

      disposeGroup(modelGroup);

      // Shared architectural pedestal plinth
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.75, 0.32, 6), mats.concrete);
      plinth.position.y = -0.16;
      plinth.receiveShadow = true;
      modelGroup.add(plinth);

      const trim = new THREE.Mesh(new THREE.TorusGeometry(4.28, 0.045, 10, 6), mats.brass);
      trim.rotation.x = Math.PI / 2;
      trim.rotation.z = Math.PI / 6;
      trim.position.y = 0.01;
      modelGroup.add(trim);

      if (s.mode === 'bai5') {
        // BÀI 5: Tháp giá trị & Cơn lốc CPI
        addAxes3D(modelGroup, 'Thời gian (t)', 'Giá trị (₫)', 'Nhóm chỉ số', s.isDark);
        const series = generateComparisonSeries(s.principal, s.rate, s.inflation, Math.max(2, s.years), 12);
        const maxVal = Math.max(s.principal * 1.4, series[series.length - 1]?.compound ?? s.principal);
        const steps = 6;

        for (let i = 0; i < steps; i++) {
          const idx = Math.round((i / (steps - 1)) * (series.length - 1));
          const row = series[idx];
          const x = -2.2 + i * 0.88;

          // Back row: Simple Interest stepped aluminum blocks
          const hSimple = Math.max(0.28, (row.simple / maxVal) * 3.8);
          const sCol = new THREE.Mesh(new THREE.BoxGeometry(0.42, hSimple, 0.42), mats.aluminum);
          sCol.position.set(x, hSimple / 2, -1.45);
          sCol.castShadow = !isSoftwareGl;
          sCol.receiveShadow = true;
          sCol.userData.meta = {
            badge: 'Lãi đơn · Cột bạc',
            title: `Mốc ${row.label}`,
            value: formatVND(row.simple),
            meaning: 'Chỉ tính lãi trên vốn gốc ban đầu P, không nhập lãi vào gốc qua từng năm.',
            color: '#94a3b8',
          } satisfies SelectedPartMeta;
          modelGroup.add(sCol);

          // Center row: Compound Interest emerald cylinder + brass cap
          const hComp = Math.max(0.32, (row.compound / maxVal) * 3.8);
          const cCol = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, hComp, 20), mats.emerald);
          cCol.position.set(x, hComp / 2, -0.15);
          cCol.castShadow = !isSoftwareGl;
          cCol.userData.meta = {
            badge: 'Lãi kép · Trụ xanh',
            title: `Mốc ${row.label}`,
            value: formatVND(row.compound),
            meaning: 'Tiền lãi sinh ra tiếp tục nhập gốc mỗi tháng (ghép n = 12), tạo đường tăng trưởng mũ.',
            color: '#4ade80',
          } satisfies SelectedPartMeta;
          modelGroup.add(cCol);

          const cCap = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.08, 20), mats.brass);
          cCap.position.set(x, hComp + 0.04, -0.15);
          cCap.userData.meta = cCol.userData.meta;
          modelGroup.add(cCap);

          // Front row: Shrinking CPI Purchasing Power blocks (terracotta erosion)
          const ratio = Math.max(0.18, row.cashAfterInflation / Math.max(1, s.principal));
          const sizeBlock = 0.68 * Math.cbrt(ratio);
          const gBox = new THREE.Mesh(new THREE.BoxGeometry(sizeBlock, sizeBlock, sizeBlock), mats.terracotta);
          gBox.position.set(x, sizeBlock / 2, 1.35);
          gBox.castShadow = !isSoftwareGl;
          gBox.userData.meta = {
            badge: 'Sức mua sau CPI · Khối cam',
            title: `Mốc ${row.label}`,
            value: formatVND(row.cashAfterInflation),
            meaning: `Giá trị thật còn lại của ${formatShortVND(s.principal)} ₫ tiền mặt sau khi bị lạm phát ${s.inflation.toFixed(1)}%/năm bào mòn.`,
            color: '#fb923c',
          } satisfies SelectedPartMeta;
          modelGroup.add(gBox);

          // Smoked glass ghost frame showing original nominal purchasing power
          const ghost = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.68), mats.smokedGlass);
          ghost.position.set(x, 0.34, 1.35);
          ghost.renderOrder = 2;
          modelGroup.add(ghost);
        }
      } else if (s.mode === 'bai6') {
        // BÀI 6: Cầu trượt dư nợ & Bánh răng trả góp
        addAxes3D(modelGroup, 'Tháng trả góp', 'Số tiền / tháng', 'Dư nợ gốc', s.isDark);
        const schedule = generateLoanSchedule(500_000_000, Math.max(3, s.rate), s.loanMonths);
        const cols = 8;
        const maxPayment = Math.max(1, schedule.monthlyPayment);

        for (let i = 0; i < cols; i++) {
          const idx = Math.round((i / (cols - 1)) * (schedule.rows.length - 1));
          const r = schedule.rows[idx];
          const x = -2.45 + i * 0.7;
          const pH = Math.max(0.18, (r.principalPart / maxPayment) * 2.8);
          const iH = Math.max(0.08, (r.interestPart / maxPayment) * 2.8);

          // Principal growing bottom block
          const pBlock = new THREE.Mesh(new THREE.BoxGeometry(0.46, pH, 0.46), mats.emerald);
          pBlock.position.set(x, pH / 2, 0.35);
          pBlock.castShadow = !isSoftwareGl;
          pBlock.userData.meta = {
            badge: 'Phần trả gốc · Khối xanh',
            title: `Tháng thứ ${r.month}`,
            value: formatVND(r.principalPart),
            meaning: 'Phần tiền trừ thẳng vào nợ gốc. Càng về sau dư nợ càng nhỏ nên phần gốc tăng dần.',
            color: '#4ade80',
          } satisfies SelectedPartMeta;
          modelGroup.add(pBlock);

          // Interest shrinking top block
          const iBlock = new THREE.Mesh(new THREE.BoxGeometry(0.46, iH, 0.46), mats.terracotta);
          iBlock.position.set(x, pH + iH / 2, 0.35);
          iBlock.castShadow = !isSoftwareGl;
          iBlock.userData.meta = {
            badge: 'Phần trả lãi · Khối cam',
            title: `Tháng thứ ${r.month}`,
            value: formatVND(r.interestPart),
            meaning: 'Tiền lãi tháng này = dư nợ đầu tháng × (r/12). Tháng đầu lãi cao nhất rồi co nhỏ dần.',
            color: '#fb923c',
          } satisfies SelectedPartMeta;
          modelGroup.add(iBlock);

          // Brass ring collar separating principal & interest
          const ring = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.04, 0.51), mats.brass);
          ring.position.set(x, pH, 0.35);
          modelGroup.add(ring);

          // Back rail: remaining balance slide
          const remH = Math.max(0.12, (r.remainingBalance / 500_000_000) * 2.9);
          const balCol = new THREE.Mesh(new THREE.BoxGeometry(0.28, remH, 0.28), mats.darkSlate);
          balCol.position.set(x, remH / 2, -1.2);
          balCol.userData.meta = {
            badge: 'Dư nợ còn lại · Cột tối',
            title: `Cuối tháng ${r.month}`,
            value: formatVND(r.remainingBalance),
            meaning: 'Tổng số tiền gốc còn nợ ngân hàng sau khi đã thanh toán xong tháng này.',
            color: '#64748b',
          } satisfies SelectedPartMeta;
          modelGroup.add(balCol);
        }

        // Toggleable Overdue Credit Card Warning Spire (30%/năm)
        if (s.overdueCard) {
          const spireH = 4.35;
          const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, spireH, 8), mats.terracotta);
          spire.position.set(2.95, spireH / 2, 1.35);
          spire.castShadow = !isSoftwareGl;
          spire.userData.meta = {
            badge: 'Cảnh báo quá hạn thẻ tín dụng',
            title: 'Lãi phạt ~30%/năm',
            value: '+30% / năm',
            meaning: 'Nếu chỉ trả tối thiểu 5% sau 45–55 ngày miễn lãi, dư nợ thẻ bị tính lãi rất cao theo từng ngày.',
            color: '#f97316',
          } satisfies SelectedPartMeta;
          modelGroup.add(spire);

          const halo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 12, 28), mats.brass);
          halo.rotation.x = Math.PI / 2;
          halo.position.set(2.95, spireH + 0.22, 1.35);
          modelGroup.add(halo);
        }
      } else {
        // BÀI 7: Phễu dòng tiền 50/30/20 & Đích PV
        addAxes3D(modelGroup, 'Nhóm phân bổ', 'Tỷ trọng / Vốn', 'Chiều sâu mô hình', s.isDark);
        const pvRes = calculateFormula('FIN-08', {
          A: 100_000_000,
          rPct: Math.max(1, s.rate),
          n: s.pvFreq,
          t: Math.max(1, Math.min(10, s.years)),
        });
        const pvRatio = Math.min(0.96, Math.max(0.2, pvRes.primaryValue / 100_000_000));

        // 3-channel architectural funnel on the left
        const funnelOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.55, 1.25, 24), mats.aluminum);
        funnelOuter.position.set(-1.55, 2.55, 0);
        funnelOuter.castShadow = !isSoftwareGl;
        funnelOuter.userData.meta = {
          badge: 'Thu nhập đầu vào',
          title: 'Phễu dòng tiền 50/30/20',
          value: '100% thu nhập',
          meaning: 'Mọi khoản thu nhập hàng tháng đi qua phễu này để tách thành 3 nhóm chi tiêu rõ ràng.',
          color: '#94a3b8',
        } satisfies SelectedPartMeta;
        modelGroup.add(funnelOuter);

        const funnelRim = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.06, 12, 32), mats.brass);
        funnelRim.rotation.x = Math.PI / 2;
        funnelRim.position.set(-1.55, 3.17, 0);
        modelGroup.add(funnelRim);

        // 3 proportional 50/30/20 tanks
        const tanks: Array<{
          x: number;
          pct: number;
          mat: THREE.Material;
          meta: SelectedPartMeta;
        }> = [
          {
            x: -2.45,
            pct: s.pctNeeds,
            mat: mats.emerald,
            meta: {
              badge: 'Bể xanh lá · Thiết yếu',
              title: 'Chi tiêu bắt buộc',
              value: `${s.pctNeeds}% thu nhập`,
              meaning: 'Ăn uống, học phí, đi lại, sinh hoạt cơ bản hàng tháng.',
              color: '#4ade80',
            },
          },
          {
            x: -1.55,
            pct: s.pctWants,
            mat: mats.violet,
            meta: {
              badge: 'Bể tím · Cá nhân',
              title: 'Mong muốn & giải trí',
              value: `${s.pctWants}% thu nhập`,
              meaning: 'Mua sắm, du lịch, sở thích cá nhân — có thể linh hoạt tiết giảm khi cần.',
              color: '#a78bfa',
            },
          },
          {
            x: -0.65,
            pct: s.pctSavings,
            mat: mats.terracotta,
            meta: {
              badge: 'Bể cam · Tiết kiệm & Đầu tư',
              title: 'Tích lũy tương lai',
              value: `${s.pctSavings}% thu nhập`,
              meaning: 'Khoản tiền bơm thẳng sang ống mục tiêu PV để sinh lãi kép và dự phòng rủi ro.',
              color: '#fb923c',
            },
          },
        ];
        tanks.forEach((t) => {
          const h = Math.max(0.25, (t.pct / 100) * 2.6);
          const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.68, h, 0.92), t.mat);
          mesh.position.set(t.x, h / 2, 0.2);
          mesh.castShadow = !isSoftwareGl;
          mesh.userData.meta = t.meta;
          modelGroup.add(mesh);

          const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, Math.max(0.2, 2.0 - h), 10), mats.darkSlate);
          pipe.position.set(t.x, h + Math.max(0.2, 2.0 - h) / 2, 0.2);
          modelGroup.add(pipe);
        });

        // Brass conduit connecting Savings tank to Target Vault A
        const conduit = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.14, 0.22), mats.brass);
        conduit.position.set(0.65, 0.52, 0);
        modelGroup.add(conduit);

        // Target Future Value A glass cylinder + Inner Required PV Brass Core
        const vaultH = 3.2;
        const coreH = Math.max(0.35, pvRatio * vaultH);
        const vaultCore = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, coreH, 24), mats.brass);
        vaultCore.position.set(1.95, coreH / 2, 0);
        vaultCore.castShadow = !isSoftwareGl;
        vaultCore.userData.meta = {
          badge: 'Lõi đồng · Giá trị hiện tại (PV)',
          title: 'Vốn cần bỏ hôm nay',
          value: formatVND(pvRes.primaryValue),
          meaning: `Số vốn ban đầu để sau ${Math.max(1, Math.min(10, s.years))} năm (lãi ${s.rate.toFixed(1)}%/năm, ghép ${s.pvFreq} lần/năm) đạt đúng 100.000.000 ₫.`,
          color: '#d8b470',
        } satisfies SelectedPartMeta;
        modelGroup.add(vaultCore);

        const vaultGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, vaultH, 28), mats.smokedGlass);
        vaultGlass.position.set(1.95, vaultH / 2, 0);
        vaultGlass.renderOrder = 2;
        modelGroup.add(vaultGlass);

        const vaultCap = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 12, 32), mats.darkSlate);
        vaultCap.rotation.x = Math.PI / 2;
        vaultCap.position.set(1.95, vaultH, 0);
        modelGroup.add(vaultCap);
      }

      requestRender();
    };

    rebuildRef.current = rebuild;
    resetCamRef.current = () => {
      camGoal.set(8.6, 6.2, 9.4);
      targetGoal.set(0, 1.35, 0);
      camTransition = true;
      requestRender();
    };

    rebuild();

    // Raycasting click/tap to inspect individual 3D pillars & blocks
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 6) return; // ignore orbit drags
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(modelGroup.children, true);
      const hitWithMeta = hits.find((h) => h.object.userData?.meta);
      if (hitWithMeta) {
        setSelectedPart(hitWithMeta.object.userData.meta as SelectedPartMeta);
      } else {
        setSelectedPart(null);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const ro = new ResizeObserver(() => {
      const w = Math.max(240, container.clientWidth);
      const h = Math.max(200, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    ro.observe(container);

    if (!isSoftwareGl) renderer.compile(scene, camera);

    return () => {
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      ro.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.dispose();
      disposeGroup(modelGroup);
      disposeMats(mats);
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    rebuildRef.current?.();
  }, [mode, isDark, extPrincipal, rate, inflation, years, loanMonths, overdueCard, pctNeeds, pctWants, pvFreq]);

  const titles: Record<Lesson3DMode, { kicker: string; name: string; legend: string }> = {
    bai5: {
      kicker: 'Mô hình 3D Bài 5',
      name: 'Tháp giá trị & Cơn lốc CPI',
      legend: 'Bạc: Lãi đơn · Xanh: Lãi kép · Cam: Sức mua còn lại sau lạm phát',
    },
    bai6: {
      kicker: 'Mô hình 3D Bài 6',
      name: 'Cầu trượt dư nợ & Bánh răng trả góp',
      legend: 'Xanh: Phần trả gốc (tăng dần) · Cam: Phần trả lãi (giảm dần) · Cột tối: Dư nợ',
    },
    bai7: {
      kicker: 'Mô hình 3D Bài 7',
      name: 'Phễu dòng tiền 50/30/20 & Đích PV',
      legend: '3 bể: Thiết yếu / Cá nhân / Tiết kiệm · Lõi đồng: Vốn PV cần bỏ hôm nay',
    },
  };

  const pvNow = calculateFormula('FIN-08', {
    A: 100_000_000,
    rPct: Math.max(1, rate),
    n: pvFreq,
    t: Math.max(1, Math.min(10, years)),
  });

  if (webglError) {
    return (
      <div className="w-full h-[320px] surface-card flex items-center justify-center p-6 text-center text-sm text-[var(--text-secondary)]">
        Thiết bị chưa hỗ trợ hiển thị WebGL 3D. Bạn vẫn có thể dùng biểu đồ 2D bên dưới.
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden rounded-[12px] border border-[var(--border-subtle)] ${
        compact ? 'h-[360px] sm:h-[400px]' : 'h-[400px] sm:h-[460px] lg:h-[520px]'
      }`}
      style={{ backgroundColor: isDark ? '#0E1113' : '#F4F3EF' }}
    >
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Clean Top-Left Legend (solid rgba, zero backdrop-filter over WebGL) */}
      <div
        className="pointer-events-none absolute top-3 left-3 max-w-[min(92%,390px)] rounded-[10px] px-3 py-2 border border-[var(--border-subtle)]"
        style={{ backgroundColor: isDark ? 'rgba(18,22,26,0.92)' : 'rgba(255,255,255,0.94)' }}
      >
        <div className="text-[10.5px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
          {titles[mode].kicker} · {titles[mode].name}
        </div>
        <div className="mt-0.5 text-[11.5px] text-[var(--text-secondary)]">{titles[mode].legend}</div>
        <div className="mt-1 inline-flex items-center gap-1 text-[10.5px] accent-text font-medium">
          <Info className="h-3 w-3 shrink-0" />
          Chạm vào từng cột/khối 3D để xem thẻ ý nghĩa
        </div>
      </div>

      {/* Floating Selected 3D Pillar Pill Card */}
      {selectedPart && (
        <div
          className="absolute top-3 right-3 z-20 max-w-[260px] rounded-[12px] p-3.5 border-2 shadow-xl text-xs space-y-1.5"
          style={{
            backgroundColor: isDark ? 'rgba(14,19,24,0.96)' : 'rgba(255,255,255,0.98)',
            borderColor: selectedPart.color,
            color: 'var(--text-primary)',
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <span
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold"
              style={{
                backgroundColor: `${selectedPart.color}22`,
                color: selectedPart.color,
              }}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: selectedPart.color }} />
              {selectedPart.badge}
            </span>
            <button
              type="button"
              onClick={() => setSelectedPart(null)}
              className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer shrink-0"
              aria-label="Đóng thẻ thông tin"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="font-semibold text-[13px]">{selectedPart.title}</div>
          <div className="font-mono font-bold text-sm" style={{ color: selectedPart.color }}>
            {selectedPart.value}
          </div>
          <p className="text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
            {selectedPart.meaning}
          </p>
        </div>
      )}

      {/* Collapsible Bottom Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(95%,780px)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="mb-1.5 inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1 text-[11px] font-medium border border-[var(--border-subtle)] cursor-pointer"
          style={{
            backgroundColor: isDark ? 'rgba(21,25,29,0.94)' : 'rgba(255,255,255,0.96)',
            color: 'var(--text-primary)',
          }}
        >
          {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          {dockOpen ? 'Ẩn điều khiển 3D' : 'Hiện điều khiển 3D'}
        </button>

        {dockOpen && (
          <div
            className="w-full rounded-[10px] p-3 border border-[var(--border-subtle)] shadow-lg space-y-2.5 text-xs"
            style={{
              backgroundColor: isDark ? 'rgba(21,25,29,0.96)' : 'rgba(255,255,255,0.97)',
              color: 'var(--text-primary)',
            }}
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
              <span className="font-medium text-[var(--text-secondary)]">
                {mode === 'bai7'
                  ? `Mục tiêu 100tr → PV cần ngay: ${formatShortVND(pvNow.primaryValue)} ₫`
                  : 'Kéo chuột xoay 360° · Cuộn để phóng to'}
              </span>
              <button
                type="button"
                onClick={() => resetCamRef.current?.()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[7px] border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-3 w-3" />
                Đặt lại góc
              </button>
            </div>

            {mode === 'bai5' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block">
                  <div className="flex justify-between mb-1">
                    <span>Lãi suất (r)</span>
                    <span className="font-mono font-semibold">{rate.toFixed(1)}%</span>
                  </div>
                  <input type="range" min={1} max={18} step={0.5} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="fin-slider w-full" />
                </label>
                <label className="block">
                  <div className="flex justify-between mb-1">
                    <span>Lạm phát CPI (g)</span>
                    <span className="font-mono font-semibold">{inflation.toFixed(1)}%</span>
                  </div>
                  <input type="range" min={0} max={12} step={0.5} value={inflation} onChange={(e) => setInflation(Number(e.target.value))} className="fin-slider w-full" />
                </label>
                <label className="block">
                  <div className="flex justify-between mb-1">
                    <span>Số năm (t)</span>
                    <span className="font-mono font-semibold">{years} năm</span>
                  </div>
                  <input type="range" min={3} max={25} step={1} value={years} onChange={(e) => setYears(Number(e.target.value))} className="fin-slider w-full" />
                </label>
              </div>
            )}

            {mode === 'bai6' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                <label className="block">
                  <div className="flex justify-between mb-1">
                    <span>Lãi suất vay (r)</span>
                    <span className="font-mono font-semibold">{rate.toFixed(1)}%</span>
                  </div>
                  <input type="range" min={3} max={18} step={0.2} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="fin-slider w-full" />
                </label>
                <label className="block">
                  <div className="flex justify-between mb-1">
                    <span>Kỳ hạn vay</span>
                    <span className="font-mono font-semibold">{loanMonths} tháng</span>
                  </div>
                  <input type="range" min={12} max={120} step={6} value={loanMonths} onChange={(e) => setLoanMonths(Number(e.target.value))} className="fin-slider w-full" />
                </label>
                <button
                  type="button"
                  onClick={() => setOverdueCard((v) => !v)}
                  className={`py-2 px-3 rounded-[8px] font-semibold border cursor-pointer transition-colors ${
                    overdueCard
                      ? 'border-orange-500 bg-orange-500/15 text-orange-500'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  {overdueCard ? 'Đang bật: Lãi thẻ 30%/năm' : 'Bật cảnh báo thẻ quá hạn'}
                </button>
              </div>
            )}

            {mode === 'bai7' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block">
                  <div className="flex justify-between mb-1">
                    <span>Thiết yếu</span>
                    <span className="font-mono font-semibold">{pctNeeds}%</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={75}
                    step={5}
                    value={pctNeeds}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setPctNeeds(next);
                      if (next + pctWants > 95) setPctWants(Math.max(5, 95 - next));
                    }}
                    className="fin-slider w-full"
                  />
                </label>
                <label className="block">
                  <div className="flex justify-between mb-1">
                    <span>Cá nhân</span>
                    <span className="font-mono font-semibold">{pctWants}%</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={Math.max(5, 95 - pctNeeds)}
                    step={5}
                    value={pctWants}
                    onChange={(e) => setPctWants(Number(e.target.value))}
                    className="fin-slider w-full"
                  />
                </label>
                <label className="block">
                  <div className="flex justify-between mb-1">
                    <span>Tần suất ghép (n)</span>
                    <span className="font-mono font-semibold">{pvFreq} lần/năm</span>
                  </div>
                  <input type="range" min={1} max={365} step={1} value={pvFreq} onChange={(e) => setPvFreq(Number(e.target.value))} className="fin-slider w-full" />
                </label>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
