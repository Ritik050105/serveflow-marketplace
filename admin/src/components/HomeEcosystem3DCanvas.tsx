'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { TRADE_SPECS_ORDER, type TradeCategoryKey } from '@/lib/tradeSpecs';

interface CameraPreset {
  position: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: Record<TradeCategoryKey, CameraPreset> = {
  'Home Cleaning': { position: [-4.4, 3.6, 4.9], target: [-1.5, 0.45, 0.85] },
  Plumbing: { position: [-4.2, 4.1, 3.2], target: [-1.6, 1.0, -1.45] },
  Electrician: { position: [0.4, 3.8, 4.6], target: [0.75, 1.4, -1.8] },
  'AC Repair': { position: [5.4, 3.8, 3.8], target: [2.2, 1.15, -0.85] },
  Carpentry: { position: [4.6, 3.4, 4.9], target: [1.35, 0.75, 1.05] },
};

const MESH_TO_TRADE: Record<string, TradeCategoryKey> = {
  Zone_Cleaning: 'Home Cleaning',
  Cleaning_Sofa_Base: 'Home Cleaning',
  Cleaning_Sofa_Back: 'Home Cleaning',
  Cleaning_Sofa_Cushion_L: 'Home Cleaning',
  Cleaning_Sofa_Cushion_R: 'Home Cleaning',
  Cleaning_Table_Top: 'Home Cleaning',
  Cleaning_Beacon: 'Home Cleaning',
  Zone_Plumbing: 'Plumbing',
  Plumbing_Vanity: 'Plumbing',
  Plumbing_Basin: 'Plumbing',
  Plumbing_Faucet_Stem: 'Plumbing',
  Plumbing_Pipe_Main: 'Plumbing',
  Plumbing_Pipe_Cold: 'Plumbing',
  Plumbing_Crossbar: 'Plumbing',
  Plumbing_Valve: 'Plumbing',
  Zone_Electrical: 'Electrician',
  Electrical_Inner_Bus: 'Electrician',
  Electrical_Breaker_Row1: 'Electrician',
  Electrical_Breaker_Row2: 'Electrician',
  Electrical_Conduit: 'Electrician',
  Electrical_Pendant_Hub: 'Electrician',
  Zone_AC: 'AC Repair',
  AC_Louver_Vane: 'AC Repair',
  AC_Condenser_Body: 'AC Repair',
  AC_Condenser_FanRing: 'AC Repair',
  AC_Condenser_Core: 'AC Repair',
  AC_LineSet: 'AC Repair',
  Zone_Carpentry: 'Carpentry',
  Carpentry_Top: 'Carpentry',
  Carpentry_Drawer_1: 'Carpentry',
  Carpentry_Drawer_2: 'Carpentry',
  Carpentry_Door_Right: 'Carpentry',
  Carpentry_Pull_1: 'Carpentry',
  Carpentry_Pull_2: 'Carpentry',
  Carpentry_Sawhorse_Trim: 'Carpentry',
};

export function HomeEcosystem3DCanvas({
  activeTrade,
  onSelectTrade,
  reducedMotion = false,
}: {
  activeTrade: TradeCategoryKey;
  onSelectTrade: (trade: TradeCategoryKey) => void;
  reducedMotion?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const targetGoalRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0.9, 0));
  const posGoalRef = useRef<THREE.Vector3>(new THREE.Vector3(6.4, 4.9, 6.8));
  const lerpPendingRef = useRef(false);
  const [webglFallback, setWebglFallback] = useState(false);
  const [modelLoaded, setModelLoaded] = useState(false);

  useEffect(() => {
    const preset = CAMERA_PRESETS[activeTrade];
    posGoalRef.current.set(...preset.position);
    targetGoalRef.current.set(...preset.target);
    lerpPendingRef.current = true;
  }, [activeTrade]);

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      setWebglFallback(true);
      return;
    }

    const width = Math.max(mount.clientWidth, 320);
    const height = Math.max(mount.clientHeight, 360);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(6.4, 4.9, 6.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minPolarAngle = Math.PI * 0.2;
    controls.maxPolarAngle = Math.PI * 0.44;
    controls.target.set(0, 0.9, 0);

    // Three-point warm architectural lighting
    const hemiLight = new THREE.HemisphereLight('#f9f8f6', '#2a1228', 1.35);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#ffffff', 2.0);
    keyLight.position.set(6, 10, 7);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#5a75ff', 0.85);
    rimLight.position.set(-6, 5, -5);
    scene.add(rimLight);

    // Subtle ground grid ring in Three.js
    const grid = new THREE.GridHelper(10, 14, 0x4b2748, 0x351a33);
    grid.position.y = -0.36;
    scene.add(grid);

    let rootGroup: THREE.Object3D | null = null;
    const loader = new GLTFLoader();
    loader.load(
      '/models/mender-home-ecosystem.glb',
      (gltf) => {
        rootGroup = gltf.scene;
        scene.add(rootGroup);
        setModelLoaded(true);
      },
      undefined,
      () => {
        setWebglFallback(true);
      },
    );

    // Click raycasting for interactive trade hotspot meshes
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      lerpPendingRef.current = false;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6 || !rootGroup || !renderer) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(rootGroup.children, true);
      for (const hit of hits) {
        const mapped = MESH_TO_TRADE[hit.object.name] ?? (hit.object.userData?.mender_trade as TradeCategoryKey | undefined);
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
      const nextH = Math.max(mount.clientHeight, 360);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
    });
    resizeObserver.observe(mount);

    let rafId = 0;
    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      if (lerpPendingRef.current) {
        const alpha = reducedMotion ? 1 : 0.08;
        camera.position.lerp(posGoalRef.current, alpha);
        controls.target.lerp(targetGoalRef.current, alpha);
        if (camera.position.distanceTo(posGoalRef.current) < 0.05) {
          lerpPendingRef.current = false;
        }
      } else if (!reducedMotion && rootGroup) {
        rootGroup.rotation.y = Math.sin(performance.now() * 0.00028) * 0.08;
      }
      controls.update();
      renderer?.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      if (renderer) {
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
      }
      controls.dispose();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const m of mats) m.dispose();
        }
      });
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentElement === mount) {
          mount.removeChild(renderer.domElement);
        }
      }
    };
  }, [onSelectTrade, reducedMotion]);

  if (webglFallback) {
    return (
      <div className="flex h-full min-h-[380px] flex-col items-center justify-center bg-[#170816] p-6 text-center">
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
    <div className="relative h-full min-h-[380px] w-full sm:min-h-[460px]">
      <div ref={containerRef} className="h-full min-h-[380px] w-full cursor-grab active:cursor-grabbing sm:min-h-[460px]" />
      {!modelLoaded && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#1F0C1E]/70">
          <div className="flex items-center gap-2 rounded-full border border-[#4B2748] bg-[#170816] px-4 py-2 text-xs font-semibold text-[#F9F8F6]">
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-[#F5BE3B] border-t-transparent" />
            Loading Blender 3D Home Scene...
          </div>
        </div>
      )}
    </div>
  );
}
