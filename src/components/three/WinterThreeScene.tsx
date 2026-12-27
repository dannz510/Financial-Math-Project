import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

interface WinterThreeSceneProps {
  active: boolean;
}

const CHARACTER_ASSET = '/models/winter/christmas_characters.glb';
const CHARACTERS = [
  { nodes: ['WBA_Character_Santa', 'WBA_Sleigh_GRP'], y: 0.16, duration: 34, direction: 1, phase: 0.23, size: 0.68 },
  { nodes: ['WBA_Character_Reindeer'], y: 0.3, duration: 29, direction: -1, phase: 0.78, size: 0.55 },
  { nodes: ['WBA_Character_Snowman'], y: 0.72, duration: 31, direction: -1, phase: 0.23, size: 0.6 },
  { nodes: ['WBA_Character_Gingerbread'], y: 0.86, duration: 26, direction: 1, phase: 0.72, size: 0.52 },
] as const;

function disposeObjectResources(root: THREE.Object3D): void {
  const disposedTextures = new Set<THREE.Texture>();
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach((material) => {
      Object.values(material).forEach((value) => {
        if (value instanceof THREE.Texture && !disposedTextures.has(value)) {
          disposedTextures.add(value);
          value.dispose();
        }
      });
      material.dispose();
    });
  });
}

export function WinterThreeScene({ active }: WinterThreeSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || !active) return;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    camera.position.z = 20;
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xdaf5ff, 2.2));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(-4, 8, 12);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0x7dd3fc, 1.3);
    fillLight.position.set(5, -3, 8);
    scene.add(fillLight);

    const getBounds = () => ({
      width: window.innerWidth / 100,
      height: window.innerHeight / 100,
    });
    const resize = () => {
      const { width, height } = getBounds();
      camera.left = -width / 2;
      camera.right = width / 2;
      camera.top = height / 2;
      camera.bottom = -height / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', resize);
    resize();

    const snowCount = 150;
    const snowPositions = new Float32Array(snowCount * 3);
    const snowSpeeds = new Float32Array(snowCount);
    const { width, height } = getBounds();
    for (let i = 0; i < snowCount; i += 1) {
      snowPositions[i * 3] = (Math.random() - 0.5) * width;
      snowPositions[i * 3 + 1] = (Math.random() - 0.5) * height;
      snowPositions[i * 3 + 2] = 1 + Math.random() * 4;
      snowSpeeds[i] = 0.12 + Math.random() * 0.22;
    }
    const snowGeometry = new THREE.BufferGeometry();
    snowGeometry.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
    const snow = new THREE.Points(
      snowGeometry,
      new THREE.PointsMaterial({ color: 0xdaf5ff, size: 0.035, transparent: true, opacity: 0.78, depthWrite: false }),
    );
    scene.add(snow);

    const animatedModels: Array<{
      group: THREE.Group;
      direction: number;
      duration: number;
      y: number;
      phase: number;
    }> = [];
    const loader = new GLTFLoader();
    let disposed = false;
    loader.load(
      CHARACTER_ASSET,
      (gltf) => {
        if (disposed) {
          disposeObjectResources(gltf.scene);
          return;
        }
        gltf.scene.updateMatrixWorld(true);
        CHARACTERS.forEach((config) => {
          const model = new THREE.Group();
          for (const nodeName of config.nodes) {
            const source = gltf.scene.getObjectByName(nodeName);
            if (!source) {
              console.error(`Winter character node is missing: ${nodeName}`);
              continue;
            }
            const clone = source.clone(true);
            clone.applyMatrix4(source.matrixWorld);
            model.add(clone);
          }
          if (model.children.length === 0) return;

          model.updateMatrixWorld(true);
          const bounds = new THREE.Box3().setFromObject(model);
          const size = bounds.getSize(new THREE.Vector3());
          const center = bounds.getCenter(new THREE.Vector3());
          const maxDimension = Math.max(size.x, size.y, size.z);
          if (!Number.isFinite(maxDimension) || maxDimension <= 0) {
            console.error(`Winter character has invalid dimensions: ${config.nodes.join(', ')}`);
            return;
          }
          model.position.sub(center);
          model.scale.setScalar(config.size / maxDimension);
          model.traverse((object) => {
            if (object instanceof THREE.Mesh) {
              object.frustumCulled = false;
              object.castShadow = false;
              object.receiveShadow = false;
            }
          });

          const group = new THREE.Group();
          group.add(model);
          scene.add(group);
          animatedModels.push({
            group,
            direction: config.direction,
            duration: config.duration,
            y: config.y,
            phase: config.phase,
          });
        });
      },
      undefined,
      (error) => console.error(`Unable to load winter GLB: ${CHARACTER_ASSET}`, error),
    );

    let frameId = 0;
    const sceneStartedAt = performance.now();
    let previousFrameAt = sceneStartedAt;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const render = () => {
      frameId = window.requestAnimationFrame(render);
      const now = performance.now();
      const delta = Math.min((now - previousFrameAt) / 1000, 0.05);
      const elapsed = (now - sceneStartedAt) / 1000;
      previousFrameAt = now;
      const bounds = getBounds();

      const positions = snowGeometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < snowCount; i += 1) {
        const yIndex = i * 3 + 1;
        let y = positions.array[yIndex] as number;
        if (!reduceMotion) y -= snowSpeeds[i] * delta * 60;
        if (y < -bounds.height / 2) {
          y = bounds.height / 2;
          positions.array[i * 3] = (Math.random() - 0.5) * bounds.width;
        }
        positions.array[yIndex] = y;
      }
      positions.needsUpdate = true;

      animatedModels.forEach((item) => {
        const progress = reduceMotion ? item.phase : ((elapsed / item.duration + item.phase) % 1);
        const x = item.direction > 0 ? bounds.width / 2 - 0.35 : -bounds.width / 2 + 0.35;
        const bob = reduceMotion ? 0 : Math.sin(elapsed * 1.8) * 0.035;
        const drift = reduceMotion ? 0 : Math.sin(progress * Math.PI * 2) * 0.12;
        item.group.position.set(x + drift, bounds.height * (0.5 - item.y) + bob, 4);
        item.group.rotation.y = (item.direction > 0 ? Math.PI : 0) + Math.sin(elapsed * 0.6 + item.phase * 8) * 0.08;
      });
      renderer.render(scene, camera);
    };
    render();

    return () => {
      disposed = true;
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(frameId);
      disposeObjectResources(scene);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [active]);

  if (!active) return null;
  return <div ref={mountRef} className="winter-model-stage" aria-hidden="true" />;
}
