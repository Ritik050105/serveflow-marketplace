'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export type TradeZoneId = 'ac' | 'plumbing' | 'electrical' | 'cleaning' | 'carpentry';
export type CameraPresetId = 'overview' | 'curb' | 'interior';
export type TimeOfDayMode = 'live' | 'morning' | 'afternoon' | 'dusk' | 'night';

export interface HomeEcosystem3DCanvasProps {
  activeZone: TradeZoneId | null;
  cameraPreset: CameraPresetId;
  timeMode: TimeOfDayMode;
  liveSystemsActive: boolean;
  onSelectZone: (zone: TradeZoneId | null) => void;
  autoRotate: boolean;
  reducedMotion: boolean;
  resetSignal: number;
  zoomStep: number;
  onTelemetryTick?: (hourDecimal: number, isNightLights: boolean) => void;
}

interface CameraTargetSpec {
  pos: [number, number, number];
  target: [number, number, number];
}

const PRESET_CAMERAS: Record<CameraPresetId, CameraTargetSpec> = {
  overview: { pos: [7.2, 5.2, 8.2], target: [0.0, 0.75, 0.25] },
  curb: { pos: [-3.3, 1.85, 8.3], target: [-0.45, 0.92, 0.15] },
  interior: { pos: [0.25, 1.55, 3.55], target: [-1.45, 0.92, -0.35] },
};

const ZONE_CAMERAS: Record<TradeZoneId, CameraTargetSpec> = {
  ac: { pos: [3.2, 2.35, 3.9], target: [0.4, 1.2, -0.6] },
  plumbing: { pos: [4.6, 2.65, 2.3], target: [2.2, 1.25, -1.65] },
  electrical: { pos: [1.65, 2.55, 2.95], target: [-0.75, 1.55, -0.05] },
  cleaning: { pos: [-0.15, 2.3, 3.45], target: [-1.45, 0.45, 0.45] },
  carpentry: { pos: [-0.85, 2.35, 3.5], target: [-2.85, 1.0, -0.4] },
};

const ZONE_ANCHOR_NAMES: Record<TradeZoneId, string> = {
  ac: 'Zone_AC',
  plumbing: 'Zone_Plumbing',
  electrical: 'Zone_Electrical',
  cleaning: 'Zone_Cleaning',
  carpentry: 'Zone_Carpentry',
};

const ZONE_DEFAULT_POS: Record<TradeZoneId, [number, number, number]> = {
  ac: [-1.55, 1.95, -2.05],
  plumbing: [2.6, 1.2, -1.62],
  electrical: [-1.2, 1.75, 0.08],
  cleaning: [-1.35, 0.36, 0.95],
  carpentry: [-3.0, 1.05, -0.45],
};

function computeHourDecimal(mode: TimeOfDayMode): number {
  if (mode === 'morning') return 8.2;
  if (mode === 'afternoon') return 14.4;
  if (mode === 'dusk') return 18.6;
  if (mode === 'night') return 21.8;
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
}

interface AtmosphereState {
  zenith: THREE.Color;
  horizon: THREE.Color;
  fog: THREE.Color;
  sunPos: THREE.Vector3;
  sunColor: THREE.Color;
  sunIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  nightFactor: number;
}

function sampleAtmosphere(hour: number): AtmosphereState {
  // Smooth normalized solar curve: sun rises around 6.0, peaks 12.5, sets 19.0
  const dayPhase = Math.sin(((hour - 6.0) / 13.0) * Math.PI);
  const sunElev = THREE.MathUtils.clamp(dayPhase, -0.35, 1.0);
  const daylight = THREE.MathUtils.smoothstep(sunElev, -0.08, 0.38);
  const golden = THREE.MathUtils.clamp(1.0 - Math.abs(sunElev - 0.14) * 3.8, 0.0, 1.0) * THREE.MathUtils.smoothstep(sunElev, -0.15, 0.06);
  const nightFactor = 1.0 - THREE.MathUtils.smoothstep(sunElev, -0.06, 0.24);

  // Sun sweeps from East (+X) through South (+Z overhead) to West (-X)
  const angle = ((hour - 6.0) / 12.0) * Math.PI;
  const radius = 16.0;
  const sunX = Math.cos(angle) * radius;
  const sunY = Math.max(2.2, Math.sin(angle) * 14.0);
  const sunZ = 7.5;

  const nightZenith = new THREE.Color('#090d1c');
  const dayZenith = new THREE.Color('#3b73b8');
  const duskZenith = new THREE.Color('#27335e');

  const nightHorizon = new THREE.Color('#131b31');
  const dayHorizon = new THREE.Color('#cfe3f5');
  const duskHorizon = new THREE.Color('#f09d67');

  const zenith = nightZenith.clone().lerp(dayZenith, daylight).lerp(duskZenith, golden * 0.72);
  const horizon = nightHorizon.clone().lerp(dayHorizon, daylight).lerp(duskHorizon, golden * 0.85);
  const fog = horizon.clone().lerp(new THREE.Color('#1a2236'), nightFactor * 0.35);

  const sunColor = new THREE.Color('#fff5e6').lerp(new THREE.Color('#ff9d52'), golden).lerp(new THREE.Color('#7ca3f0'), nightFactor * 0.7);
  const sunIntensity = Math.max(0.28, daylight * 2.15 + golden * 0.65);

  const hemiSky = zenith.clone().lerp(horizon, 0.55);
  const hemiGround = new THREE.Color('#283622').lerp(new THREE.Color('#0f1612'), nightFactor * 0.75);
  const hemiIntensity = 0.42 + daylight * 0.58;

  return {
    zenith,
    horizon,
    fog,
    sunPos: new THREE.Vector3(sunX, sunY, sunZ),
    sunColor,
    sunIntensity,
    hemiSky,
    hemiGround,
    hemiIntensity,
    nightFactor,
  };
}

function makeSoftCircleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.45)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function HomeEcosystem3DCanvas({
  activeZone,
  cameraPreset,
  timeMode,
  liveSystemsActive,
  onSelectZone,
  autoRotate,
  reducedMotion,
  resetSignal,
  zoomStep,
  onTelemetryTick,
}: HomeEcosystem3DCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [loadProgress, setLoadProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [webglError, setWebglError] = useState(false);

  const activeZoneRef = useRef(activeZone);
  const cameraPresetRef = useRef(cameraPreset);
  const timeModeRef = useRef(timeMode);
  const liveSystemsRef = useRef(liveSystemsActive);
  const autoRotateRef = useRef(autoRotate);
  const reducedMotionRef = useRef(reducedMotion);
  const onSelectZoneRef = useRef(onSelectZone);
  const onTelemetryRef = useRef(onTelemetryTick);

  activeZoneRef.current = activeZone;
  cameraPresetRef.current = cameraPreset;
  timeModeRef.current = timeMode;
  liveSystemsRef.current = liveSystemsActive;
  autoRotateRef.current = autoRotate;
  reducedMotionRef.current = reducedMotion;
  onSelectZoneRef.current = onSelectZone;
  onTelemetryRef.current = onTelemetryTick;

  const camAnimRef = useRef<{
    active: boolean;
    desiredPos: THREE.Vector3;
    desiredTarget: THREE.Vector3;
  }>({
    active: false,
    desiredPos: new THREE.Vector3(...PRESET_CAMERAS.overview.pos),
    desiredTarget: new THREE.Vector3(...PRESET_CAMERAS.overview.target),
  });

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  useEffect(() => {
    const spec = activeZone ? ZONE_CAMERAS[activeZone] : PRESET_CAMERAS[cameraPreset];
    camAnimRef.current.desiredPos.set(...spec.pos);
    camAnimRef.current.desiredTarget.set(...spec.target);
    camAnimRef.current.active = true;
  }, [activeZone, cameraPreset, resetSignal]);

  useEffect(() => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl || zoomStep === 0) return;
    const dir = new THREE.Vector3().subVectors(cam.position, ctrl.target);
    const factor = zoomStep > 0 ? 0.86 : 1.15;
    const nextLen = THREE.MathUtils.clamp(dir.length() * factor, 3.0, 18.0);
    dir.normalize().multiplyScalar(nextLen);
    camAnimRef.current.desiredPos.copy(ctrl.target).add(dir);
    camAnimRef.current.desiredTarget.copy(ctrl.target);
    camAnimRef.current.active = true;
  }, [zoomStep]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'default',
        alpha: false,
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#cfe3f5', 0.018);

    // 1. Real-Time Procedural Atmospheric Sky Dome
    const skyUniforms = {
      topColor: { value: new THREE.Color('#3b73b8') },
      bottomColor: { value: new THREE.Color('#cfe3f5') },
      groundColor: { value: new THREE.Color('#273d23') },
      offset: { value: 2.0 },
      exponent: { value: 0.65 },
    };
    const skyMat = new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform vec3 groundColor;
        uniform float offset;
        uniform float exponent;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition + vec3(0.0, offset, 0.0)).y;
          vec3 sky = mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0));
          vec3 finalCol = mix(groundColor, sky, smoothstep(-0.18, 0.02, h));
          gl_FragColor = vec4(finalCol, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(52, 24, 16), skyMat);
    scene.add(skyDome);

    // Extended Horizon Lawn Skirt (sits safely below Blender Yard_Lawn_Ground bottom -0.40)
    const skirtGeo = new THREE.PlaneGeometry(96, 96);
    skirtGeo.rotateX(-Math.PI / 2);
    const skirtMat = new THREE.MeshStandardMaterial({
      color: '#254221',
      roughness: 0.96,
      metalness: 0.0,
    });
    const lawnSkirt = new THREE.Mesh(skirtGeo, skirtMat);
    lawnSkirt.position.y = -0.415;
    lawnSkirt.receiveShadow = true;
    scene.add(lawnSkirt);

    // 2. Camera & Smooth Orbit Controls
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
    camera.position.set(...PRESET_CAMERAS.overview.pos);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...PRESET_CAMERAS.overview.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.8;
    controls.maxDistance = 19.5;
    controls.minPolarAngle = 0.18;
    controls.maxPolarAngle = Math.PI / 2.04; // prevent dipping underground!
    controls.update();
    controlsRef.current = controls;

    // 3. Real-Time Dynamic Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#b5d5f5', '#2b3b24', 0.92);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#fff5e6', 2.1);
    sunLight.position.set(10, 13, 8);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 36;
    sunLight.shadow.camera.left = -10.5;
    sunLight.shadow.camera.right = 10.5;
    sunLight.shadow.camera.top = 9.5;
    sunLight.shadow.camera.bottom = -9.5;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);

    // Warm indoor & garden real-time practical lights (dim at noon, ignite at dusk/night)
    const loungeLampLight = new THREE.PointLight('#ffbe6b', 0.6, 8.5, 1.5);
    loungeLampLight.position.set(-1.55, 2.15, 0.10);
    scene.add(loungeLampLight);

    const bathMirrorLight = new THREE.PointLight('#ffdfaa', 0.45, 5.5, 1.6);
    bathMirrorLight.position.set(1.2, 1.65, -1.55);
    scene.add(bathMirrorLight);

    const yardBollardLightA = new THREE.PointLight('#ffc875', 0.0, 5.0, 1.8);
    yardBollardLightA.position.set(-2.32, 0.52, 4.35);
    scene.add(yardBollardLightA);

    const yardBollardLightB = new THREE.PointLight('#ffc875', 0.0, 5.0, 1.8);
    yardBollardLightB.position.set(3.85, 0.52, -0.4);
    scene.add(yardBollardLightB);

    // 4. Interactive Beacon Pins + Active Particle Systems
    const markerGroup = new THREE.Group();
    scene.add(markerGroup);
    const markerMeshes: Map<TradeZoneId, THREE.Mesh> = new Map();
    const lampEmissiveMats: THREE.MeshStandardMaterial[] = [];

    const dotTex = makeSoftCircleTexture();

    // Cool AC Mist Particles (36 particles)
    const AC_COUNT = 36;
    const acPos = new Float32Array(AC_COUNT * 3);
    const acPhase = new Float32Array(AC_COUNT);
    const acOrigin = new THREE.Vector3(-1.55, 1.98, -1.96);
    for (let i = 0; i < AC_COUNT; i++) {
      acPhase[i] = Math.random();
      acPos[i * 3] = acOrigin.x;
      acPos[i * 3 + 1] = acOrigin.y;
      acPos[i * 3 + 2] = acOrigin.z;
    }
    const acGeo = new THREE.BufferGeometry();
    acGeo.setAttribute('position', new THREE.BufferAttribute(acPos, 3));
    const acMat = new THREE.PointsMaterial({
      size: 0.14,
      map: dotTex,
      color: '#a8d8ff',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const acParticles = new THREE.Points(acGeo, acMat);
    scene.add(acParticles);

    // Rainfall Shower Water Droplets (44 droplets)
    const SHOWER_COUNT = 44;
    const showerPos = new Float32Array(SHOWER_COUNT * 3);
    const showerLife = new Float32Array(SHOWER_COUNT);
    const showerOrigin = new THREE.Vector3(2.82, 2.02, -1.86);
    for (let i = 0; i < SHOWER_COUNT; i++) {
      showerLife[i] = Math.random();
      showerPos[i * 3] = showerOrigin.x + (Math.random() - 0.5) * 0.22;
      showerPos[i * 3 + 1] = 0.15 + Math.random() * 1.85;
      showerPos[i * 3 + 2] = showerOrigin.z + (Math.random() - 0.5) * 0.22;
    }
    const showerGeo = new THREE.BufferGeometry();
    showerGeo.setAttribute('position', new THREE.BufferAttribute(showerPos, 3));
    const showerMat = new THREE.PointsMaterial({
      size: 0.055,
      map: dotTex,
      color: '#c4ebff',
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const showerParticles = new THREE.Points(showerGeo, showerMat);
    scene.add(showerParticles);

    // Animated node handles resolved from Blender GLB
    let ceilingFanRotor: THREE.Object3D | null = null;
    let acFanRotor: THREE.Object3D | null = null;
    let robovacUnit: THREE.Object3D | null = null;
    let disposed = false;

    const loader = new GLTFLoader();
    loader.load(
      '/models/mender-home-ecosystem.glb',
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
            if (mat && mat.name && mat.name.includes('Warm_Lamp_Glow')) {
              lampEmissiveMats.push(mat);
            }
          }
          if (obj.name === 'Ceiling_Fan_Rotor') ceilingFanRotor = obj;
          if (obj.name === 'AC_Fan_Rotor') acFanRotor = obj;
          if (obj.name === 'Robovac_Unit') robovacUnit = obj;
          if (obj.name === 'AC_Vent_Emitter') {
            obj.getWorldPosition(acOrigin);
          }
          if (obj.name === 'Shower_Emitter') {
            obj.getWorldPosition(showerOrigin);
          }
        });

        scene.add(root);
        root.updateMatrixWorld(true);

        // Bind clickable beacons to Blender Zone empties
        (Object.keys(ZONE_ANCHOR_NAMES) as TradeZoneId[]).forEach((zoneId) => {
          const anchor = root.getObjectByName(ZONE_ANCHOR_NAMES[zoneId]);
          const worldPos = new THREE.Vector3(...ZONE_DEFAULT_POS[zoneId]);
          if (anchor) anchor.getWorldPosition(worldPos);

          const pinGeo = new THREE.SphereGeometry(0.11, 20, 20);
          const pinMat = new THREE.MeshStandardMaterial({
            color: '#2244FF',
            emissive: '#1834D9',
            emissiveIntensity: 0.9,
            roughness: 0.18,
            metalness: 0.25,
          });
          const pin = new THREE.Mesh(pinGeo, pinMat);
          pin.position.copy(worldPos);
          pin.userData = { zoneId, baseY: worldPos.y };
          markerGroup.add(pin);
          markerMeshes.set(zoneId, pin);
        });

        setLoadProgress(100);
        setReady(true);
      },
      (evt) => {
        if (evt.total > 0) {
          setLoadProgress(Math.min(95, Math.round((evt.loaded / evt.total) * 100)));
        }
      },
      () => {
        if (!disposed) setWebglError(true);
      },
    );

    // 5. Raycast Interaction for Trade Zone Selection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
      camAnimRef.current.active = false;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(Array.from(markerMeshes.values()), false);
      if (hits.length > 0) {
        const hitZone = hits[0].object.userData.zoneId as TradeZoneId | undefined;
        if (hitZone) {
          onSelectZoneRef.current(activeZoneRef.current === hitZone ? null : hitZone);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(Array.from(markerMeshes.values()), false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 300);
      const h = Math.max(container.clientHeight, 300);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // 6. Real-Time Animation & Atmosphere Loop
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let telemetryAccumulator = 1.0;

    const animate = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      // Real-time Solar & Atmosphere evaluation
      const hour = computeHourDecimal(timeModeRef.current);
      const atmo = sampleAtmosphere(hour);
      skyUniforms.topColor.value.copy(atmo.zenith);
      skyUniforms.bottomColor.value.copy(atmo.horizon);
      skyUniforms.groundColor.value.copy(atmo.hemiGround);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(atmo.fog);
      }
      sunLight.position.copy(atmo.sunPos);
      sunLight.color.copy(atmo.sunColor);
      sunLight.intensity = atmo.sunIntensity;
      hemiLight.color.copy(atmo.hemiSky);
      hemiLight.groundColor.copy(atmo.hemiGround);
      hemiLight.intensity = atmo.hemiIntensity;

      // Warm house & garden lamps scale up smoothly in Dusk / Night
      const lampGain = 0.55 + atmo.nightFactor * 3.1;
      loungeLampLight.intensity = lampGain;
      bathMirrorLight.intensity = 0.4 + atmo.nightFactor * 1.9;
      yardBollardLightA.intensity = atmo.nightFactor * 2.2;
      yardBollardLightB.intensity = atmo.nightFactor * 2.2;
      for (const m of lampEmissiveMats) {
        m.emissiveIntensity = 0.95 + atmo.nightFactor * 2.4;
      }

      telemetryAccumulator += dt;
      if (telemetryAccumulator >= 1.0) {
        telemetryAccumulator = 0;
        onTelemetryRef.current?.(hour, atmo.nightFactor > 0.45);
      }

      // Live Physical Systems
      const simulate = !reducedMotionRef.current && liveSystemsRef.current;

      if (simulate) {
        if (ceilingFanRotor) ceilingFanRotor.rotation.y += dt * 2.45;
        if (acFanRotor) acFanRotor.rotation.x += dt * 7.2;

        // Autonomous Robovac rounded patrol in open front parquet (x: -2.45..-0.55, z: 1.25..1.92)
        if (robovacUnit) {
          const t = elapsed * 0.42;
          const nextX = -1.5 + Math.cos(t) * 0.88;
          const nextZ = 1.58 + Math.sin(t * 2.0) * 0.28;
          const dx = -Math.sin(t) * 0.88;
          const dz = Math.cos(t * 2.0) * 0.56;
          robovacUnit.position.x = nextX;
          robovacUnit.position.z = nextZ;
          robovacUnit.rotation.y = Math.atan2(dx, dz);
        }

        // Cool AC Mist stream
        acParticles.visible = true;
        const acAttr = acGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < AC_COUNT; i++) {
          acPhase[i] += dt * 0.62;
          if (acPhase[i] > 1.0) acPhase[i] -= 1.0;
          const p = acPhase[i];
          const spread = (Math.sin(i * 19.3) * 0.5) * (0.28 + p * 0.5);
          acAttr.setXYZ(
            i,
            acOrigin.x + spread,
            acOrigin.y - p * p * 0.92 + Math.sin(p * 6 + i) * 0.03,
            acOrigin.z + p * 2.35,
          );
        }
        acAttr.needsUpdate = true;

        // Rainfall Shower droplets
        showerParticles.visible = true;
        const shAttr = showerGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < SHOWER_COUNT; i++) {
          showerLife[i] += dt * 1.15;
          if (showerLife[i] > 1.0) showerLife[i] -= 1.0;
          const p = showerLife[i];
          const rx = ((Math.sin(i * 12.7) * 0.5) * (0.11 + p * 0.09));
          const rz = ((Math.cos(i * 23.1) * 0.5) * (0.11 + p * 0.09));
          const y = THREE.MathUtils.lerp(showerOrigin.y, 0.12, p * p * 0.8 + p * 0.2);
          shAttr.setXYZ(i, showerOrigin.x + rx, y, showerOrigin.z + rz);
        }
        shAttr.needsUpdate = true;
      } else if (!liveSystemsRef.current) {
        acParticles.visible = false;
        showerParticles.visible = false;
      }

      // Beacon pins pulse + highlight active zone
      markerMeshes.forEach((pin, zoneId) => {
        const isSel = activeZoneRef.current === zoneId;
        const mat = pin.material as THREE.MeshStandardMaterial;
        const baseY = (pin.userData.baseY as number) ?? 1.0;
        const bob = reducedMotionRef.current ? 0 : Math.sin(elapsed * 2.4 + zoneId.length) * 0.04;
        pin.position.y = baseY + bob;
        pin.scale.setScalar(isSel ? 1.42 : 1.0);
        mat.color.set(isSel ? '#F5BE3B' : '#2244FF');
        mat.emissive.set(isSel ? '#D97706' : '#1834D9');
        mat.emissiveIntensity = isSel ? 1.5 : 0.85;
      });

      // Smooth Camera Flight
      if (camAnimRef.current.active) {
        const lerpAlpha = Math.min(1, dt * 4.5);
        camera.position.lerp(camAnimRef.current.desiredPos, lerpAlpha);
        controls.target.lerp(camAnimRef.current.desiredTarget, lerpAlpha);
        if (
          camera.position.distanceTo(camAnimRef.current.desiredPos) < 0.03 &&
          controls.target.distanceTo(camAnimRef.current.desiredTarget) < 0.03
        ) {
          camAnimRef.current.active = false;
        }
      }

      controls.autoRotate =
        autoRotateRef.current &&
        !activeZoneRef.current &&
        cameraPresetRef.current === 'overview' &&
        !reducedMotionRef.current &&
        !camAnimRef.current.active;
      controls.autoRotateSpeed = 0.55;
      controls.update();

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      controls.dispose();
      dotTex.dispose();
      acGeo.dispose();
      acMat.dispose();
      showerGeo.dispose();
      showerMat.dispose();
      skyDome.geometry.dispose();
      skyMat.dispose();
      skirtGeo.dispose();
      skirtMat.dispose();
      scene.traverse((node) => {
        if ((node as THREE.Mesh).isMesh) {
          const m = node as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material?.dispose();
          }
        }
      });
      renderer.dispose();
    };
  }, []);

  if (webglError) {
    return (
      <div className="flex h-full min-h-[380px] flex-col items-center justify-center rounded-2xl border border-[#4B2748] bg-[#170816] p-6 text-center text-[#F9F8F6]">
        <p className="text-sm font-semibold">Interactive 3D Viewport Fallback</p>
        <p className="mt-1 max-w-md text-xs text-[#D8C7D6]">
          Select a zone pill to preview live AC, plumbing, electrical, cleaning, and carpentry options.
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-full min-h-[390px] w-full overflow-hidden rounded-2xl border border-[#4B2748] bg-[#0e1524]">
      <div
        ref={mountRef}
        className="h-full min-h-[390px] w-full"
        aria-label="Interactive real-time landscaped residential property with active home systems"
      />
      {!ready && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0e1524]/85 text-[#F9F8F6]">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#4B2748] border-t-[#F5BE3B]" />
          <p className="text-xs font-semibold tracking-wide text-[#D8C7D6]">
            Streaming Real-Time Home &amp; Yard ({loadProgress}%)
          </p>
        </div>
      )}
    </div>
  );
}
