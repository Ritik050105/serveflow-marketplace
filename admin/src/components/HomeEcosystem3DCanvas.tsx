'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { TRADE_SPECS_ORDER, type TradeCategoryKey } from '@/lib/tradeSpecs';

interface CameraPreset {
  position: [number, number, number];
  target: [number, number, number];
  zoneCenter: [number, number, number];
}

const OVERVIEW_PRESET: CameraPreset = {
  position: [7.1, 5.2, 7.6],
  target: [0.1, 0.85, 0.0],
  zoneCenter: [0.0, 0.12, 0.0],
};

// Coordinates mapped to Blender Z-up -> glTF Y-up space: (BlenderX, BlenderZ, -BlenderY)
const CAMERA_PRESETS: Record<TradeCategoryKey, CameraPreset> = {
  'Home Cleaning': {
    position: [-3.9, 3.6, 5.2],
    target: [-0.85, 0.5, 1.0],
    zoneCenter: [-0.55, 0.12, 1.05],
  },
  Plumbing: {
    position: [-4.6, 4.1, 2.8],
    target: [-2.0, 1.05, -1.25],
    zoneCenter: [-2.18, 0.12, -1.45],
  },
  Electrician: {
    position: [0.2, 3.9, 4.4],
    target: [-0.35, 1.55, -1.3],
    zoneCenter: [-0.55, 0.12, -1.75],
  },
  'AC Repair': {
    position: [6.4, 3.8, 3.9],
    target: [2.6, 1.15, -1.2],
    zoneCenter: [2.85, 0.12, -1.25],
  },
  Carpentry: {
    position: [4.8, 3.3, 5.2],
    target: [1.65, 0.75, 1.1],
    zoneCenter: [1.65, 0.12, 1.1],
  },
};

function resolveTradeFromMesh(obj: THREE.Object3D): TradeCategoryKey | undefined {
  const custom = obj.userData?.mender_trade as TradeCategoryKey | undefined;
  if (custom) return custom;
  const n = obj.name;
  if (n.startsWith('Zone_Cleaning') || n.startsWith('Cleaning_')) return 'Home Cleaning';
  if (n.startsWith('Zone_Plumbing') || n.startsWith('Plumbing_')) return 'Plumbing';
  if (n.startsWith('Zone_Electrical') || n.startsWith('Electrical_')) return 'Electrician';
  if (n.startsWith('Zone_AC') || n.startsWith('AC_')) return 'AC Repair';
  if (n.startsWith('Zone_Carpentry') || n.startsWith('Carpentry_')) return 'Carpentry';
  return undefined;
}

export function HomeEcosystem3DCanvas({
  activeTrade,
  onSelectTrade,
  reducedMotion = false,
  renderMode = 'pbr',
  autoOrbit = true,
  quality = 'standard',
  overviewTrigger = 0,
}: {
  activeTrade: TradeCategoryKey;
  onSelectTrade: (trade: TradeCategoryKey) => void;
  reducedMotion?: boolean;
  renderMode?: 'pbr' | 'wireframe';
  autoOrbit?: boolean;
  quality?: 'standard' | 'lightweight';
  overviewTrigger?: number;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const targetGoalRef = useRef<THREE.Vector3>(new THREE.Vector3(...OVERVIEW_PRESET.target));
  const posGoalRef = useRef<THREE.Vector3>(new THREE.Vector3(...OVERVIEW_PRESET.position));
  const reticleGoalRef = useRef<THREE.Vector3>(new THREE.Vector3(...CAMERA_PRESETS[activeTrade].zoneCenter));
  const lerpPendingRef = useRef(false);

  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const rootGroupRef = useRef<THREE.Object3D | null>(null);
  const originalMatsRef = useRef<Map<THREE.Mesh, THREE.Material | THREE.Material[]>>(new Map());
  const wireAmbientRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const wireActiveRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const reticleRef = useRef<THREE.Mesh | null>(null);

  const renderModeRef = useRef(renderMode);
  renderModeRef.current = renderMode;
  const activeTradeRef = useRef(activeTrade);
  activeTradeRef.current = activeTrade;
  const autoOrbitRef = useRef(autoOrbit);
  autoOrbitRef.current = autoOrbit;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const [webglFallback, setWebglFallback] = useState(false);
  const [modelLoaded, setModelLoaded] = useState(false);

  // Sync camera & beacon reticle when activeTrade changes
  useEffect(() => {
    const preset = CAMERA_PRESETS[activeTrade];
    posGoalRef.current.set(...preset.position);
    targetGoalRef.current.set(...preset.target);
    reticleGoalRef.current.set(...preset.zoneCenter);
    lerpPendingRef.current = true;
  }, [activeTrade]);

  // Reset camera to Overview when trigger increments
  useEffect(() => {
    if (overviewTrigger === 0) return;
    posGoalRef.current.set(...OVERVIEW_PRESET.position);
    targetGoalRef.current.set(...OVERVIEW_PRESET.target);
    lerpPendingRef.current = true;
  }, [overviewTrigger]);

  // Sync DPR quality & OrbitControls autoRotate dynamically
  useEffect(() => {
    if (rendererRef.current) {
      const maxDpr = quality === 'lightweight' ? 1 : 1.75;
      rendererRef.current.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    }
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoOrbit && !reducedMotion;
      controlsRef.current.autoRotateSpeed = 0.55;
    }
  }, [quality, autoOrbit, reducedMotion]);

  // Swap PBR Materials <-> Structural Wireframe Materials cleanly
  useEffect(() => {
    const root = rootGroupRef.current;
    if (!root) return;
    root.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      if (!originalMatsRef.current.has(mesh)) {
        originalMatsRef.current.set(mesh, mesh.material);
      }
      if (renderMode === 'wireframe') {
        const trade = resolveTradeFromMesh(mesh);
        mesh.material =
          trade === activeTrade
            ? (wireActiveRef.current ?? mesh.material)
            : (wireAmbientRef.current ?? mesh.material);
      } else {
        const orig = originalMatsRef.current.get(mesh);
        if (orig) mesh.material = orig;
      }
    });
  }, [renderMode, activeTrade, modelLoaded]);

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'default',
      });
    } catch {
      setWebglFallback(true);
      return;
    }
    rendererRef.current = renderer;

    const width = Math.max(mount.clientWidth, 320);
    const height = Math.max(mount.clientHeight, 380);
    const maxDpr = quality === 'lightweight' ? 1 : 1.75;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Physically plausible studio HDRI environment reflections via Three.js RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 0.82;

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 100);
    camera.position.set(...OVERVIEW_PRESET.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controlsRef.current = controls;
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minDistance = 4.2;
    controls.maxDistance = 12.5;
    controls.minPolarAngle = Math.PI * 0.16;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.autoRotate = autoOrbitRef.current && !reducedMotionRef.current;
    controls.autoRotateSpeed = 0.55;
    controls.target.set(...OVERVIEW_PRESET.target);

    // Three-point architectural lighting + soft shadow casting sun
    const hemiLight = new THREE.HemisphereLight('#fffdf8', '#2a1228', 0.85);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#fff6ea', 2.4);
    sunLight.position.set(6.5, 11.5, 6.8);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 28;
    sunLight.shadow.camera.left = -5.5;
    sunLight.shadow.camera.right = 5.5;
    sunLight.shadow.camera.top = 5.5;
    sunLight.shadow.camera.bottom = -5.5;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight('#5f7cff', 0.95);
    rimLight.position.set(-7.0, 5.0, -6.0);
    scene.add(rimLight);

    // Subtle ground contact shadow plane
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      new THREE.ShadowMaterial({ opacity: 0.35 }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.41;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    const grid = new THREE.GridHelper(12, 18, 0x4b2748, 0x351a33);
    grid.position.y = -0.4;
    scene.add(grid);

    // Wireframe toggle materials
    const wireAmbient = new THREE.MeshBasicMaterial({
      color: 0x6b7fff,
      wireframe: true,
      transparent: true,
      opacity: 0.36,
    });
    const wireActive = new THREE.MeshBasicMaterial({
      color: 0xf5be3b,
      wireframe: true,
      transparent: true,
      opacity: 0.95,
    });
    wireAmbientRef.current = wireAmbient;
    wireActiveRef.current = wireActive;

    // Glowing Zone Target Reticle Ring
    const reticleGeom = new THREE.RingGeometry(0.44, 0.56, 36);
    const reticleMat = new THREE.MeshBasicMaterial({
      color: 0xf5be3b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const reticle = new THREE.Mesh(reticleGeom, reticleMat);
    reticle.rotation.x = -Math.PI / 2;
    reticle.position.set(...CAMERA_PRESETS[activeTradeRef.current].zoneCenter);
    scene.add(reticle);
    reticleRef.current = reticle;

    const loader = new GLTFLoader();
    loader.load(
      '/models/mender-home-ecosystem.glb',
      (gltf) => {
        const rootGroup = gltf.scene;
        rootGroup.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            originalMatsRef.current.set(mesh, mesh.material);
          }
        });
        rootGroupRef.current = rootGroup;
        scene.add(rootGroup);
        setModelLoaded(true);
      },
      undefined,
      () => {
        setWebglFallback(true);
      },
    );

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      lerpPendingRef.current = false;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      const rootGroup = rootGroupRef.current;
      if (dist > 6 || !rootGroup || !renderer) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(rootGroup.children, true);
      for (const hit of hits) {
        const mapped = resolveTradeFromMesh(hit.object);
        if (mapped) {
          onSelectTrade(mapped);
          break;
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      if (!mount || !renderer) return;
      const nextW = Math.max(mount.clientWidth, 320);
      const nextH = Math.max(mount.clientHeight, 380);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
    });
    resizeObserver.observe(mount);

    let rafId = 0;
    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      if (lerpPendingRef.current) {
        const alpha = reducedMotionRef.current ? 1 : 0.085;
        camera.position.lerp(posGoalRef.current, alpha);
        controls.target.lerp(targetGoalRef.current, alpha);
        if (camera.position.distanceTo(posGoalRef.current) < 0.06) {
          lerpPendingRef.current = false;
        }
      }
      if (reticleRef.current) {
        reticleRef.current.position.lerp(reticleGoalRef.current, 0.14);
        if (!reducedMotionRef.current) {
          const pulse = 1 + Math.sin(performance.now() * 0.004) * 0.09;
          reticleRef.current.scale.set(pulse, pulse, 1);
        }
      }
      controls.update();
      renderer?.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer?.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer?.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      envTexture.dispose();
      pmremGenerator.dispose();
      wireAmbient.dispose();
      wireActive.dispose();
      reticleGeom.dispose();
      reticleMat.dispose();
      shadowPlane.geometry.dispose();
      (shadowPlane.material as THREE.Material).dispose();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
      });
      originalMatsRef.current.forEach((mat) => {
        const mats = Array.isArray(mat) ? mat : [mat];
        for (const m of mats) m.dispose();
      });
      originalMatsRef.current.clear();
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentElement === mount) {
          mount.removeChild(renderer.domElement);
        }
      }
      rendererRef.current = null;
      controlsRef.current = null;
      rootGroupRef.current = null;
    };
    // Intentionally mounted once cleanly; props update dynamically via refs & side-effect hooks
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (webglFallback) {
    return (
      <div className="flex h-full min-h-[400px] flex-col items-center justify-center bg-[#170816] p-6 text-center">
        <svg viewBox="0 0 440 260" fill="none" className="h-56 w-full max-w-md">
          <path d="M80 120L220 40L360 120V220H80V120Z" stroke="#CDB8CB" strokeWidth="1.5" />
          <path d="M80 120H360M220 40V220" stroke="#4B2748" strokeDasharray="4 4" />
          {TRADE_SPECS_ORDER.map((trade, idx) => {
            const coords = [
              [140, 170],
              [145, 95],
              [220, 125],
              [315, 105],
              [295, 175],
            ][idx];
            const isSelected = activeTrade === trade;
            return (
              <g key={trade} onClick={() => onSelectTrade(trade)} className="cursor-pointer">
                <circle
                  cx={coords[0]}
                  cy={coords[1]}
                  r={isSelected ? 15 : 11}
                  fill={isSelected ? '#2244FF' : '#2A1228'}
                  stroke="#F5BE3B"
                  strokeWidth="1.5"
                />
                <text
                  x={coords[0]}
                  y={coords[1] + 4}
                  textAnchor="middle"
                  fill="#F9F8F6"
                  fontSize="10"
                  fontWeight="700"
                >
                  0{idx + 1}
                </text>
              </g>
            );
          })}
        </svg>
        <p className="mt-2 text-xs text-[#D8C7D6]">
          Interactive blueprint fallback · Select a trade zone below
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-full min-h-[400px] w-full sm:min-h-[480px]">
      <div
        ref={containerRef}
        className="h-full min-h-[400px] w-full cursor-grab active:cursor-grabbing sm:min-h-[480px]"
      />
      {!modelLoaded && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#1F0C1E]/75">
          <div className="flex items-center gap-2 rounded-full border border-[#4B2748] bg-[#170816] px-4 py-2 text-xs font-semibold text-[#F9F8F6]">
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-[#F5BE3B] border-t-transparent" />
            Rendering Blender PBR Home Scene...
          </div>
        </div>
      )}
    </div>
  );
}
