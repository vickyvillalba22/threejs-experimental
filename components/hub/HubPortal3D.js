"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const MODEL_URL = "/models/puerta-hub-1.glb";
const ROSE_MODEL_URL = "/models/main%20objects/pride_rose.glb";
const AWAKENING_DURATION = 2400;
const PORTAL_ENTRY_DURATION = 1200;
const PORTAL_ENTRY_START_SCALE = 0.84;
const PORTAL_HORIZONTAL_OFFSET = -1;
const PORTAL_VERTICAL_OFFSET = -0.55;
const PORTAL_CAMERA_Y = 0.5;
const PORTAL_FACING_ROTATION_Y = THREE.MathUtils.degToRad(0);;
const ROSE_CENTER_DURATION = 1100;
const ROSE_CENTER_DISTANCE = 4.6;
const ROSE_CENTER_SCALE = 1;
const ROSE_CENTER_OFFSET_X = -0.35;
const ROSE_CENTER_OFFSET_Y = -0.35;
const ROSE_FOCUS_DURATION = 650;
const ROSE_FOCUS_VEIL_OPACITY = 0.42;
const ROSE_REVEAL_BRIGHTNESS = 0.45;
const PORTAL_SCALE_MULTIPLIER = 3.4 / 2.4;
const PORTAL_DESIRED_HEIGHT = 2.4 * PORTAL_SCALE_MULTIPLIER;
const PORTAL_COMPOSITION_CENTER_Y = PORTAL_DESIRED_HEIGHT / 2;
const PORTAL_STONE_COLOR = "#a6a6a6";
const PORTAL_EDGE_OPACITY = 0.45;
const PORTAL_GLOW_BASE_INTENSITY = 0.3;
const PORTAL_GLOW_CHARGE_INTENSITY = 2;
const PORTAL_EFFECT_PLANE_SIZE = 10;
const PORTAL_GLOW_RADIUS = 0.29;
const PORTAL_GLOW_CORE_RADIUS = 0.012;
const PORTAL_RING_MAX_RADIUS = 0.39;
const PORTAL_RING_WIDTH = 0.026;
const PORTAL_FLASH_RADIUS = 0.14;

let hubAssetsPromise = null;

function loadGLTF(loader, url) {
  return new Promise((resolve, reject) => {
    loader.load(url, resolve, undefined, reject);
  });
}

export function preloadHubAssets() {
  if (!hubAssetsPromise) {
    const loader = new GLTFLoader();
    hubAssetsPromise = Promise.all([
      loadGLTF(loader, MODEL_URL),
      loadGLTF(loader, ROSE_MODEL_URL),
    ]).catch((error) => {
      hubAssetsPromise = null;
      throw error;
    });
  }

  return hubAssetsPromise;
}

function cloneSceneForUse(sourceScene) {
  const scene = sourceScene.clone(true);

  scene.traverse((object) => {
    if (object.isMesh && object.geometry) {
      object.geometry = object.geometry.clone();
    }
  });

  return scene;
}

function createGlowMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      color: { value: new THREE.Color("#f0f0f0") },
      intensity: { value: 1 },
    },
    vertexShader: `
      varying vec2 vUv;

      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 color;
      uniform float intensity;
      varying vec2 vUv;

      void main() {
        float distanceFromCenter = distance(vUv, vec2(0.5));
        float glow = smoothstep(${PORTAL_GLOW_RADIUS}, ${PORTAL_GLOW_CORE_RADIUS}, distanceFromCenter);
        glow *= glow * 0.22 * intensity;
        gl_FragColor = vec4(color, glow);
      }
    `,
  });
}

function createParticles() {
  const count = 120;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const scales = new Float32Array(count);
  const speeds = new Float32Array(count);

  for (let index = 0; index < count; index += 1) {
    const i = index * 3;
    const angle = Math.random() * Math.PI * 2;
    const radius = 1.8 + Math.random() * 1.25;

    // Las partículas se distribuyen alrededor del arco en distintos niveles
    // para que puedan rodearlo también en profundidad.
    positions[i] = Math.cos(angle) * radius;
    positions[i + 1] = (Math.random() - 0.5) * 2.8;
    positions[i + 2] = Math.sin(angle) * (0.62 + Math.random() * 0.42);
    phases[index] = Math.random() * Math.PI * 2;
    scales[index] = 0.55 + Math.random() * 0.9;
    speeds[index] = 0.45 + Math.random() * 0.65;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("phase", new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute("particleScale", new THREE.BufferAttribute(scales, 1));
  geometry.setAttribute("particleSpeed", new THREE.BufferAttribute(speeds, 1));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSize: { value: 0.045 },
      uOpacity: { value: 0.62 },
      uViewportHeight: { value: 1 },
      uCharge: { value: 0 },
      uBurst: { value: 0 },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uSize;
      uniform float uViewportHeight;
      uniform float uCharge;
      uniform float uBurst;
      attribute float phase;
      attribute float particleScale;
      attribute float particleSpeed;
      varying float vParticleAlpha;

      void main() {
        vec3 animatedPosition = position;
        float motion = uTime * particleSpeed + phase;

        // Durante la carga todas las partículas rodean el arco en el mismo
        // sentido, usando X/Z para producir una órbita horizontal real.
        float baseAngle = atan(position.z / 0.85, position.x);
        float horizontalRadius = length(vec2(position.x, position.z / 0.85));
        float orbitAngle = uCharge * 2.8 + particleSpeed * uCharge * 0.12;
        float horizontalAngle = baseAngle + orbitAngle;
        vec3 orbitPosition = vec3(
          cos(horizontalAngle) * horizontalRadius,
          position.y,
          sin(horizontalAngle) * horizontalRadius * 0.85
        );

        float collapse = smoothstep(0.0, 0.28, uBurst) * (1.0 - smoothstep(0.28, 0.48, uBurst));
        float explosion = sin(uBurst * 3.14159265);
        float radiusScale = 1.0 - collapse * 0.78 + explosion * 1.8;
        animatedPosition = orbitPosition * radiusScale;
        animatedPosition.x += sin(motion) * (0.12 + uCharge * 0.08);
        animatedPosition.y += cos(motion * 0.8) * (0.16 + uCharge * 0.08);
        animatedPosition.z += sin(motion * 0.6) * 0.08 + sin(uBurst * 3.14159265 + phase) * 0.3;

        vec4 modelPosition = modelViewMatrix * vec4(animatedPosition, 1.0);
        gl_Position = projectionMatrix * modelPosition;
        gl_PointSize = uSize * particleScale * (uViewportHeight / max(-modelPosition.z, 1.0));
        vParticleAlpha = 0.65 + sin(motion * 1.4) * 0.2;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying float vParticleAlpha;

      void main() {
        float distanceFromCenter = distance(gl_PointCoord, vec2(0.5));
        float particle = smoothstep(0.5, 0.08, distanceFromCenter);
        gl_FragColor = vec4(vec3(0.92), particle * vParticleAlpha * uOpacity);
      }
    `,
  });

  return new THREE.Points(geometry, material);
}

function createFogPlane(position, scale, opacity) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: Math.random() * 10 },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec3 animatedPosition = position;
        animatedPosition.x += sin(uTime * 0.18 + position.y * 2.0) * 0.12;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(animatedPosition, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        float horizontalFade = smoothstep(0.0, 0.32, vUv.x) * (1.0 - smoothstep(0.68, 1.0, vUv.x));
        float verticalFade = smoothstep(0.0, 0.55, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
        float drift = 0.85 + sin(uTime * 0.24 + vUv.x * 5.0) * 0.15;
        float alpha = horizontalFade * verticalFade * drift * uOpacity;
        gl_FragColor = vec4(vec3(0.8), alpha);
      }
    `,
  });

  const fog = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.45), material);
  fog.position.set(...position);
  fog.scale.setScalar(scale);
  fog.renderOrder = 0;
  return fog;
}

function createEdgeMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      edgeColor: { value: new THREE.Color(PORTAL_STONE_COLOR) },
      edgeOpacity: { value: PORTAL_EDGE_OPACITY },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPosition;

      void main() {
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -viewPosition.xyz;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 edgeColor;
      uniform float edgeOpacity;
      varying vec3 vNormal;
      varying vec3 vViewPosition;

      void main() {
        vec3 viewDirection = normalize(vViewPosition);
        float rim = pow(1.0 - abs(dot(normalize(vNormal), viewDirection)), 2.8);
        gl_FragColor = vec4(edgeColor, rim * edgeOpacity);
      }
    `,
  });
}

function createBurstMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uProgress: { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;

      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uProgress;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        float distanceFromCenter = distance(vUv, vec2(0.5));
        float ringPosition = uProgress * ${PORTAL_RING_MAX_RADIUS};
        float ring = 1.0 - smoothstep(0.0, ${PORTAL_RING_WIDTH}, abs(distanceFromCenter - ringPosition));
        float flash = 1.0 - smoothstep(0.0, ${PORTAL_FLASH_RADIUS}, uProgress);
        float alpha = (ring * (1.0 - uProgress) + flash * 0.16) * uOpacity;
        gl_FragColor = vec4(vec3(1.0), alpha);
      }
    `,
  });
}

export default function HubPortal3D({
  onAwaken,
  onRoseRevealed,
  onDemoPhaseChange,
  onReady,
}) {
  const containerRef = useRef(null);
  const holdTimerRef = useRef(null);
  const awakenedRef = useRef(false);
  const roseCenterReachedRef = useRef(false);
  const roseRevealCompletedRef = useRef(false);
  const roseInteractionRef = useRef(null);
  const onAwakenRef = useRef(onAwaken);
  const onRoseRevealedRef = useRef(onRoseRevealed);
  const onDemoPhaseChangeRef = useRef(onDemoPhaseChange);
  const onReadyRef = useRef(onReady);
  const chargeTargetRef = useRef(0);
  const burstStartRef = useRef(null);
  const holdStartRef = useRef(null);
  const [isCharging, setIsCharging] = useState(false);
  const [isAwakened, setIsAwakened] = useState(false);

  useEffect(() => {
    onAwakenRef.current = onAwaken;
  }, [onAwaken]);

  useEffect(() => {
    onRoseRevealedRef.current = onRoseRevealed;
  }, [onRoseRevealed]);

  useEffect(() => {
    onDemoPhaseChangeRef.current = onDemoPhaseChange;
  }, [onDemoPhaseChange]);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  function notifyDemoPhase(phase) {
    onDemoPhaseChangeRef.current?.({ phase });
  }

  function completeAwakening() {
    if (awakenedRef.current) return;
    awakenedRef.current = true;
    holdStartRef.current = null;
    chargeTargetRef.current = 1;
    burstStartRef.current = performance.now();
    setIsCharging(false);
    setIsAwakened(true);
    onRoseRevealedRef.current?.();
    notifyDemoPhase("arc-completed");
    window.clearTimeout(holdTimerRef.current);
  }

  function beginAwakening(event) {
    if (awakenedRef.current) return;
    if (event?.pointerId !== undefined && event.currentTarget.setPointerCapture) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    window.clearTimeout(holdTimerRef.current);
    holdStartRef.current = performance.now();
    chargeTargetRef.current = 1;
    setIsCharging(true);
    holdTimerRef.current = window.setTimeout(completeAwakening, AWAKENING_DURATION);
  }

  function cancelAwakening(event) {
    if (awakenedRef.current) return;
    if (event?.pointerId !== undefined && event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    window.clearTimeout(holdTimerRef.current);
    holdStartRef.current = null;
    chargeTargetRef.current = 0;
    setIsCharging(false);
  }

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, PORTAL_CAMERA_Y, 9.2);

    const devicePixelRatio = window.devicePixelRatio || 1;
    const renderer = new THREE.WebGLRenderer({
      antialias: devicePixelRatio <= 1.25,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.42;
    renderer.domElement.setAttribute("aria-hidden", "true");
    container.appendChild(renderer.domElement);

      const portal = new THREE.Group();
      // Bajamos el conjunto completo para mantener alineados el arco, la rosa,
      // las partículas y los efectos visuales.
      portal.position.set(
        PORTAL_HORIZONTAL_OFFSET,
        PORTAL_VERTICAL_OFFSET,
        0,
      );
      portal.rotation.y = PORTAL_FACING_ROTATION_Y;
      portal.scale.setScalar(PORTAL_ENTRY_START_SCALE);
      scene.add(portal);

    const ambientLight = new THREE.HemisphereLight("#eeeeee", "#111111", 2.7);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight("#ffffff", 4.8);
    keyLight.position.set(-3, 4, 5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight("#ffffff", 1.5);
    fillLight.position.set(3, 1, 4);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight("#ffffff", 15, 10, 2);
    rimLight.position.set(0, 1.2, 3.8);
    scene.add(rimLight);

    const frontLight = new THREE.PointLight("#ffffff", 8, 8, 2);
    frontLight.position.set(-2.8, 2.5, 2.8);
    scene.add(frontLight);

    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(PORTAL_EFFECT_PLANE_SIZE, PORTAL_EFFECT_PLANE_SIZE),
      createGlowMaterial(),
    );
    const glowMaterial = glow.material;
     glow.position.set(0, PORTAL_COMPOSITION_CENTER_Y, -1.6);
    portal.add(glow);

    const burst = new THREE.Mesh(
      new THREE.PlaneGeometry(PORTAL_EFFECT_PLANE_SIZE, PORTAL_EFFECT_PLANE_SIZE),
      createBurstMaterial(),
    );
    const burstMaterial = burst.material;
     burst.position.set(0, PORTAL_COMPOSITION_CENTER_Y, 1.1);
    burst.renderOrder = 3;
    portal.add(burst);

    const focusVeil = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 20),
      new THREE.MeshBasicMaterial({
        color: "#050509",
        transparent: true,
        side: THREE.DoubleSide,
        opacity: 0,
        depthWrite: false,
        depthTest: false,
      }),
    );
    focusVeil.position.set(0, 0, 2.2);
    focusVeil.renderOrder = 3.5;
    portal.add(focusVeil);

    const farParticles = createParticles();
    farParticles.material.uniforms.uSize.value = 0.032;
    farParticles.material.uniforms.uOpacity.value = 0.42;
     farParticles.position.y = PORTAL_COMPOSITION_CENTER_Y;
    farParticles.position.z = -0.8;
    portal.add(farParticles);

    const nearParticles = createParticles();
    nearParticles.material.uniforms.uSize.value = 0.065;
    nearParticles.material.uniforms.uOpacity.value = 0.78;
     nearParticles.position.y = PORTAL_COMPOSITION_CENTER_Y;
    nearParticles.position.z = 0.35;
    portal.add(nearParticles);

    const fogBack = createFogPlane([0, -1.9, -1.3], 1, 0.16);
    const fogFront = createFogPlane([0.3, -1.7, 0.55], 0.82, 0.1);
    portal.add(fogBack, fogFront);

    let animationFrame;
    let disposed = false;
    let model = null;
    let rose = null;
    let roseScale = 0;
    let roseRevealMin = 0;
    let roseRevealMax = 1;
    const roseRevealUniform = { value: 0 };
    const roseColorRecoveryUniform = { value: 0 };
    const backgroundFocusUniform = { value: 0 };
    let edgeMaterials = [];
    let particleTime = 0;
    let chargeProgress = 0;
    let entranceStartAt = null;
    let roseCenterStartAt = null;
    let roseFocusStartAt = null;
    let roseCenterStartPosition = null;
    let roseCenterTargetPosition = null;
    let roseCenterStartScale = null;
    let roseCenterTargetScale = null;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    roseInteractionRef.current = (event) => {
      if (!rose || roseCenterStartAt !== null) return;
      if (roseRevealUniform.value < 0.999) return;

      const hasPointerPosition = Number.isFinite(event?.clientX) && Number.isFinite(event?.clientY);
      if (hasPointerPosition) {
        const bounds = renderer.domElement.getBoundingClientRect();
        pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
        pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
        camera.updateMatrixWorld();
        rose.updateWorldMatrix(true, true);
        raycaster.setFromCamera(pointer, camera);

        if (raycaster.intersectObject(rose, true).length === 0) return;
      }

      roseCenterStartAt = performance.now();
      roseCenterStartPosition = rose.position.clone();
      roseCenterTargetPosition = new THREE.Vector3(
        ROSE_CENTER_OFFSET_X,
        camera.position.y + ROSE_CENTER_OFFSET_Y,
        camera.position.z - ROSE_CENTER_DISTANCE,
      );
      portal.worldToLocal(roseCenterTargetPosition);
      roseCenterStartScale = rose.scale.clone();
      roseCenterTargetScale = rose.scale.clone().multiplyScalar(ROSE_CENTER_SCALE);
      notifyDemoPhase("rose-selected");
    };

    const handleCanvasPointerDown = (event) => {
      if (!awakenedRef.current) return;
      event.stopPropagation();
      roseInteractionRef.current?.(event);
    };

    renderer.domElement.addEventListener("pointerdown", handleCanvasPointerDown);

    function setupPortalModel(gltf) {
      model = cloneSceneForUse(gltf.scene);
      const bounds = new THREE.Box3().setFromObject(model);
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      // Dejamos aire alrededor del arco para que se lea completo en el hub.
      const scale = PORTAL_DESIRED_HEIGHT / Math.max(size.y, 0.001);

      model.position.sub(center);
      model.scale.setScalar(scale);
      // El modelo ya está centrado con respecto a su bounding box.
      // Mantenerlo en 0 evita que la base del arco quede fuera del canvas.
      model.position.y = 0;

      model.traverse((object) => {
        if (!object.isMesh) return;

        object.castShadow = false;
        object.receiveShadow = false;
        object.material = object.material.clone();

        // Conservamos la textura original de piedra, pero desaturamos su
        // lectura desde el material para mantener el lenguaje monocromático.
        object.material.color.set(PORTAL_STONE_COLOR);
        object.material.metalness = 0.08;
        object.material.roughness = 0.9;
        object.material.emissive.set("#080808");
        object.material.emissiveIntensity = 0.08;
        if (object.material.map) {
          object.material.map.colorSpace = THREE.SRGBColorSpace;
          object.material.map.anisotropy = renderer.capabilities.getMaxAnisotropy();
        }
        object.material.onBeforeCompile = (shader) => {
          shader.uniforms.uBackgroundFocus = backgroundFocusUniform;
          shader.fragmentShader = `
            uniform float uBackgroundFocus;
            ${shader.fragmentShader}
          `.replace(
            "#include <map_fragment>",
            `#include <map_fragment>
            float stoneLuminance = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
            stoneLuminance = pow(max(stoneLuminance, 0.001), 0.72);
            diffuseColor.rgb = vec3(stoneLuminance);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10, 0.10, 0.12), uBackgroundFocus * 0.62);`,
          );
        };
        object.material.needsUpdate = true;
      });

      portal.add(model);

      const edgeModel = model.clone(true);
      edgeModel.scale.multiplyScalar(1.012);
      edgeModel.renderOrder = 2;
      edgeMaterials = [];
      edgeModel.traverse((object) => {
        if (!object.isMesh) return;
        object.geometry = object.geometry.clone();
        object.material = createEdgeMaterial();
        edgeMaterials.push(object.material);
        object.renderOrder = 2;
      });
      portal.add(edgeModel);
    }

    function setupRoseModel(gltf) {
      rose = cloneSceneForUse(gltf.scene);
      const bounds = new THREE.Box3().setFromObject(rose);
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      const desiredHeight = 1.05 * PORTAL_SCALE_MULTIPLIER;

      rose.position.sub(center);
      roseScale = desiredHeight / Math.max(size.y, 0.001);
      rose.scale.setScalar(roseScale);
      rose.position.y = -0.08;
      // La rosa debe quedar por delante de la piedra cuando empieza a aparecer.
      rose.position.z = 1.2;
      roseRevealMin = (bounds.min.y - center.y) * roseScale + rose.position.y;
      roseRevealMax = (bounds.max.y - center.y) * roseScale + rose.position.y;

      rose.traverse((object) => {
        if (!object.isMesh) return;

        object.castShadow = false;
        object.receiveShadow = false;
        object.renderOrder = 4;
        const hasMaterialArray = Array.isArray(object.material);
        const materials = hasMaterialArray
          ? object.material.map((material) => material.clone())
          : [object.material.clone()];
        materials.forEach((material) => {
          material.transparent = true;
          material.opacity = 1;
          material.depthWrite = false;
          material.depthTest = false;
          if (material.map) {
            material.map.colorSpace = THREE.SRGBColorSpace;
            material.map.needsUpdate = true;
          }

          material.onBeforeCompile = (shader) => {
            shader.uniforms.uRoseReveal = roseRevealUniform;
            shader.uniforms.uRoseRevealMin = { value: roseRevealMin };
            shader.uniforms.uRoseRevealMax = { value: roseRevealMax };
            shader.uniforms.uRoseColorRecovery = roseColorRecoveryUniform;

            shader.vertexShader = `
              varying vec3 vRoseWorldPosition;
              ${shader.vertexShader}
            `.replace(
              "#include <begin_vertex>",
              `#include <begin_vertex>
              vRoseWorldPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
            );
            shader.fragmentShader = `
              uniform float uRoseReveal;
              uniform float uRoseRevealMin;
              uniform float uRoseRevealMax;
              uniform float uRoseColorRecovery;
              varying vec3 vRoseWorldPosition;
              ${shader.fragmentShader}
            `.replace(
              "#include <opaque_fragment>",
              `
              float roseHeight = clamp(
                (vRoseWorldPosition.y - uRoseRevealMin) / max(uRoseRevealMax - uRoseRevealMin, 0.001),
                0.0,
                1.0
              );
              float roseNoise = fract(sin(dot(vRoseWorldPosition * 8.0, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
              float roseFormation = roseHeight + (roseNoise - 0.5) * 0.18;
              float roseThreshold = 1.12 - uRoseReveal * 1.12;
              float roseVisibility = smoothstep(roseThreshold - 0.08, roseThreshold + 0.08, roseFormation);
              float roseEdge = 1.0 - smoothstep(0.0, 0.13, abs(roseFormation - roseThreshold));
              diffuseColor.a *= roseVisibility;
              outgoingLight += vec3(1.0, 0.22, 0.32) * roseEdge * roseVisibility * 0.85;
              outgoingLight *= mix(
                ${ROSE_REVEAL_BRIGHTNESS.toFixed(2)},
                1.0,
                uRoseColorRecovery
              );
              #include <opaque_fragment>`,
            );
          };
          material.needsUpdate = true;
        });

        object.material = hasMaterialArray
          ? materials
          : materials[0];
      });

      const diffuseTextureIndex =
        gltf.parser.json.materials?.[0]?.extensions?.KHR_materials_pbrSpecularGlossiness
          ?.diffuseTexture?.index;

      let diffuseMapPromise = Promise.resolve();

      if (diffuseTextureIndex !== undefined) {
        diffuseMapPromise = gltf.parser.getDependency("texture", diffuseTextureIndex).then((diffuseMap) => {
          if (disposed) return;

          diffuseMap.colorSpace = THREE.SRGBColorSpace;
          diffuseMap.needsUpdate = true;

          rose.traverse((object) => {
            if (!object.isMesh) return;

            const materials = Array.isArray(object.material)
              ? object.material
              : [object.material];

            materials.forEach((material) => {
              material.map = diffuseMap;
              material.metalness = 0;
              material.roughness = 1;
              material.needsUpdate = true;
            });
          });
        });
      }

      portal.add(rose);
      return diffuseMapPromise;
    }

    preloadHubAssets()
      .then(([portalGltf, roseGltf]) => {
        if (disposed) return;

        setupPortalModel(portalGltf);
        return Promise.resolve(setupRoseModel(roseGltf)).then(() => {
          const compilePromise = renderer.compileAsync
            ? renderer.compileAsync(scene, camera)
            : Promise.resolve(renderer.compile(scene, camera));

          return compilePromise;
        });
      })
      .catch((error) => {
        console.error("No se pudo preparar el portal del hub", error);
      })
      .finally(() => {
        if (disposed) return;
        entranceStartAt = performance.now();
        onReadyRef.current?.();
      });

    function resize() {
      const height = Math.max(container.clientHeight, 1);
      const width = Math.max(container.clientWidth, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      const viewportHeight = height * renderer.getPixelRatio();
      farParticles.material.uniforms.uViewportHeight.value = viewportHeight;
      nearParticles.material.uniforms.uViewportHeight.value = viewportHeight;
    }

    function animate() {
      animationFrame = window.requestAnimationFrame(animate);
      const now = performance.now();
      particleTime += 0.008;
      chargeProgress += (chargeTargetRef.current - chargeProgress) * 0.075;
      const entranceProgress = entranceStartAt === null
        ? 0
        : Math.min((now - entranceStartAt) / PORTAL_ENTRY_DURATION, 1);
      const entranceEase = 1 - (1 - entranceProgress) ** 3;
      const entranceActive = entranceStartAt !== null && entranceProgress < 1;
      const entranceBurstProgress = entranceStartAt === null ? 0 : entranceProgress;
      const holdProgress = awakenedRef.current
        ? 1
        : holdStartRef.current === null
        ? 0
        : Math.min((now - holdStartRef.current) / AWAKENING_DURATION, 1);
      const burstProgress = burstStartRef.current === null
        ? 0
        : Math.min((now - burstStartRef.current) / 820, 1);
      const visibleBurstProgress = awakenedRef.current
        ? burstProgress
        : entranceBurstProgress;
      const burstActive = awakenedRef.current
        ? burstStartRef.current !== null
        : entranceActive;

      if (entranceStartAt !== null) {
        portal.scale.setScalar(
          PORTAL_ENTRY_START_SCALE +
            (1 - PORTAL_ENTRY_START_SCALE) * entranceEase,
        );
      }

      // La rosa reserva su último tramo para sincronizarlo con el destello
      // que comienza cuando el arco termina de despertar.
      const roseProgress = awakenedRef.current
        ? 0.68 + Math.min(burstProgress / 0.24, 1) * 0.32
        : Math.pow(holdProgress, 2.4) * 0.68;

        if (rose) {
          roseRevealUniform.value = roseProgress;
          roseColorRecoveryUniform.value = 0;

          if (roseProgress >= 0.999 && !roseRevealCompletedRef.current) {
            roseRevealCompletedRef.current = true;
            notifyDemoPhase("rose-revealed");
          }

          if (roseCenterStartAt !== null) {
          const centerProgress = Math.min(
            (performance.now() - roseCenterStartAt) / ROSE_CENTER_DURATION,
            1,
          );
            const centerEase = 1 - (1 - centerProgress) ** 3;
            roseColorRecoveryUniform.value = centerEase;
            rose.position.lerpVectors(roseCenterStartPosition, roseCenterTargetPosition, centerEase);
          rose.scale.lerpVectors(roseCenterStartScale, roseCenterTargetScale, centerEase);

            if (centerProgress >= 1 && !roseCenterReachedRef.current) {
              roseCenterReachedRef.current = true;
              roseFocusStartAt = performance.now();
              notifyDemoPhase("rose-approach-complete");
              onAwakenRef.current?.();
            }
        }
      }

      const roseFocusProgress = roseFocusStartAt === null
        ? 0
        : Math.min((performance.now() - roseFocusStartAt) / ROSE_FOCUS_DURATION, 1);
      const roseFocusEase = 1 - (1 - roseFocusProgress) ** 3;
      backgroundFocusUniform.value = roseFocusEase;
      focusVeil.material.opacity = roseFocusEase * ROSE_FOCUS_VEIL_OPACITY;

      farParticles.material.uniforms.uTime.value = particleTime;
      nearParticles.material.uniforms.uTime.value = particleTime + 1.8;
      farParticles.material.uniforms.uOpacity.value = 0.42 * entranceEase;
      nearParticles.material.uniforms.uOpacity.value = 0.78 * entranceEase;
      farParticles.material.uniforms.uCharge.value = chargeProgress;
      nearParticles.material.uniforms.uCharge.value = chargeProgress;
      farParticles.material.uniforms.uBurst.value = burstProgress;
      nearParticles.material.uniforms.uBurst.value = burstProgress;
      glowMaterial.uniforms.intensity.value =
        PORTAL_GLOW_BASE_INTENSITY +
        chargeProgress * PORTAL_GLOW_CHARGE_INTENSITY +
        (entranceActive ? (1 - entranceProgress) * 1.4 : 0);
      burstMaterial.uniforms.uProgress.value = visibleBurstProgress;
      burstMaterial.uniforms.uOpacity.value = burstActive ? 1 : 0;
      edgeMaterials.forEach((material) => {
        material.uniforms.edgeOpacity.value =
          (0.8 + chargeProgress * 0.8 + (1 - burstProgress) * 0.4) *
          entranceEase *
          (1 - roseFocusEase * 0.65);
      });
      fogBack.material.uniforms.uTime.value = particleTime;
      fogFront.material.uniforms.uTime.value = particleTime + 2.4;
      farParticles.rotation.y = particleTime * 0.035;
      nearParticles.rotation.y = particleTime * 0.06;
      renderer.render(scene, camera);
    }

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    resize();
    animate();

    return () => {
      disposed = true;
      roseInteractionRef.current = null;
      renderer.domElement.removeEventListener("pointerdown", handleCanvasPointerDown);
      window.cancelAnimationFrame(animationFrame);
      window.clearTimeout(holdTimerRef.current);
      holdStartRef.current = null;
      resizeObserver.disconnect();
      renderer.dispose();

      scene.traverse((object) => {
        if (!object.isMesh && !object.isPoints) return;
        object.geometry?.dispose();

        if (Array.isArray(object.material)) {
          object.material.forEach((material) => material.dispose());
        } else {
          object.material?.dispose();
        }
      });

      renderer.domElement.remove();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 h-full w-full overflow-hidden ${isCharging ? "cursor-wait" : "cursor-pointer"}`}
      aria-label="Portal espectral de entrada a Caraval"
      role="button"
      tabIndex={0}
      aria-pressed={isAwakened}
      onPointerDown={beginAwakening}
      onPointerUp={cancelAwakening}
      onPointerCancel={cancelAwakening}
      onPointerLeave={(event) => {
        cancelAwakening(event);
      }}
      onKeyDown={(event) => {
        if ((event.key === "Enter" || event.key === " ") && !event.repeat) {
          event.preventDefault();
          if (awakenedRef.current) {
            roseInteractionRef.current?.(event);
          } else {
            beginAwakening(event);
          }
        }
      }}
      onKeyUp={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          cancelAwakening(event);
        }
      }}
    />
  );
}
