"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const CARD_MODEL_URL = "/models/cards.glb";
const CARD_NAMES = [
  "CherviTuz",
  "Chervi2",
  "Chervi3",
  "Chervi4",
  "Chervi5",
  "Chervi6",
  "Chervi7",
];

function valueFromName(name) {
  return name === "CherviTuz" ? 1 : Number(name.replace("Chervi", ""));
}

function disposeObject(object) {
  object.traverse((child) => {
    child.geometry?.dispose();

    if (Array.isArray(child.material)) {
      child.material.forEach((material) => material.dispose());
    } else {
      child.material?.dispose();
    }
  });
}

function cubicBezier(start, controlA, controlB, end, progress, target) {
  const inverse = 1 - progress;
  target
    .copy(start)
    .multiplyScalar(inverse ** 3)
    .addScaledVector(controlA, 3 * inverse ** 2 * progress)
    .addScaledVector(controlB, 3 * inverse * progress ** 2)
    .addScaledVector(end, progress ** 3);
  return target;
}

export default function DemoCardBurst({
  reducedMotion = false,
  onStart,
  onComplete,
}) {
  const containerRef = useRef(null);
  const onStartRef = useRef(onStart);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onStartRef.current = onStart;
    onCompleteRef.current = onComplete;
  }, [onComplete, onStart]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0, 7.5);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.pointerEvents = "none";
    renderer.domElement.setAttribute("aria-hidden", "true");
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight("#77778a", 1.1);
    const keyLight = new THREE.DirectionalLight("#fff4dc", 4.8);
    keyLight.position.set(3, 5, 4);
    const rimLight = new THREE.PointLight("#d59a72", 70, 12, 2);
    rimLight.position.set(-3, 1, -2);
    scene.add(ambientLight, keyLight, rimLight);

    const burstRoot = new THREE.Group();
    scene.add(burstRoot);

    let isDisposed = false;
    let animationFrameId = null;
    let burstStartedAt = null;
    let burstEndTime = 0;
    let hasCompletedBurst = false;
    let sourceScene = null;
    const loader = new GLTFLoader();
    const cards = [];
    const cardCount = reducedMotion ? 8 : 38;
    const burstDuration = reducedMotion ? 0.8 : 3.2;
    const spawnPoint = new THREE.Vector3(0, -0.86, -0.55);

    loader.load(
      CARD_MODEL_URL,
      (gltf) => {
        if (isDisposed) {
          disposeObject(gltf.scene);
          return;
        }

        const cardGroups = new Map();
        gltf.scene.traverse((object) => {
          if (!object.isMesh || !object.parent) return;
          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];
          const frontMaterial = materials.find((material) =>
            CARD_NAMES.includes(material?.name),
          );
          if (frontMaterial) cardGroups.set(frontMaterial.name, object.parent);
        });

        for (let index = 0; index < cardCount; index += 1) {
          const cardName = CARD_NAMES[index % CARD_NAMES.length];
          const sourceCard = cardGroups.get(cardName);
          if (!sourceCard) continue;

          const card = sourceCard.clone(true);
          card.position.set(0, 0, 0);
          card.rotation.set(0, 0, 0);
          card.quaternion.identity();
          card.scale.setScalar(0.28);
          card.updateMatrixWorld(true);

          const bounds = new THREE.Box3().setFromObject(card);
          const center = bounds.getCenter(new THREE.Vector3());
          card.position.set(-center.x, -center.y, -center.z);
          card.traverse((object) => {
            if (!object.isMesh) return;
            const sourceMaterials = Array.isArray(object.material)
              ? object.material
              : [object.material];
            object.visible = !sourceMaterials.some(
              (material) => material?.name === "Oborot",
            );
            if (!object.visible) return;
            object.frustumCulled = false;
            object.renderOrder = 3;
            const materials = sourceMaterials.map((material) =>
              material?.clone(),
            );
            object.material = Array.isArray(object.material)
              ? materials
              : materials[0];
            materials.forEach((material) => {
              if (!material) return;
              material.side = THREE.DoubleSide;
              material.transparent = true;
              material.opacity = 0;
              material.depthWrite = false;
              material.needsUpdate = true;
            });
          });

          const anchor = new THREE.Group();
          const angle = Math.random() * Math.PI * 2;
          const distance = 2.2 + Math.random() * 3.6;
          const end = new THREE.Vector3(
            Math.cos(angle) * distance,
            -2.8 + Math.random() * 6.2,
            -0.2 + Math.random() * 1.3,
          );
          const controlA = new THREE.Vector3(
            (Math.random() - 0.5) * 1.8,
            -0.3 + Math.random() * 1.9,
            0.5 + Math.random() * 0.8,
          );
          const controlB = new THREE.Vector3(
            end.x * 0.55 + (Math.random() - 0.5) * 1.8,
            end.y * 0.55 + (Math.random() - 0.5) * 2.2,
            0.5 + Math.random() * 0.8,
          );

          anchor.add(card);
          burstRoot.add(anchor);
          cards.push({
            anchor,
            card,
            start: spawnPoint.clone().add(
              new THREE.Vector3(
                (Math.random() - 0.5) * 0.12,
                (Math.random() - 0.5) * 0.12,
                (Math.random() - 0.5) * 0.12,
              ),
            ),
            controlA,
            controlB,
            end,
            delay: Math.random() * 0.55,
            duration: burstDuration + Math.random() * 0.35,
            spin: {
              x: (Math.random() - 0.5) * 8,
              y: (Math.random() - 0.5) * 8,
              z: (Math.random() - 0.5) * 10,
            },
            tilt: (Math.random() - 0.5) * 0.35,
            scale: 0.72 + Math.random() * 0.62,
            materials: [],
          });

          const cardMaterials = [];
          card.traverse((object) => {
            if (!object.isMesh || !object.visible) return;
            const materials = Array.isArray(object.material)
              ? object.material
              : [object.material];
            cardMaterials.push(...materials.filter(Boolean));
          });
          cards[cards.length - 1].materials = cardMaterials;
        }

        sourceScene = gltf.scene;
        burstEndTime = cards.length
          ? Math.max(...cards.map((item) => item.delay + item.duration))
          : 0;
        burstStartedAt = performance.now();
        onStartRef.current?.();
      },
      undefined,
      (error) => {
        console.error("No se pudieron cargar las cartas de la explosión demo", error);
      },
    );

    function resize() {
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    }

    function animate() {
      if (isDisposed) return;

      const elapsed = burstStartedAt
        ? (performance.now() - burstStartedAt) / 1000
        : 0;

      cards.forEach((item) => {
        const progress = Math.min(
          Math.max((elapsed - item.delay) / item.duration, 0),
          1,
        );
        const easedProgress = progress * progress * (3 - 2 * progress);
        const fadeInProgress = Math.min(progress / 0.28, 1);
        const fadeOutProgress = Math.max((progress - 0.82) / 0.18, 0);
        const cardOpacity = fadeInProgress * (1 - fadeOutProgress);
        const position = cubicBezier(
          item.start,
          item.controlA,
          item.controlB,
          item.end,
          easedProgress,
          item.anchor.position,
        );

        item.card.lookAt(camera.position);
        item.card.rotateY(Math.PI);
        item.card.rotateX(item.spin.x * easedProgress);
        item.card.rotateY(item.spin.y * easedProgress);
        item.card.rotateZ(item.tilt + item.spin.z * easedProgress);
        item.card.scale.setScalar(0.28 * item.scale);
        item.anchor.position.copy(position);
        item.materials.forEach((material) => {
          material.opacity = cardOpacity;
        });
      });

      if (
        !hasCompletedBurst &&
        burstStartedAt !== null &&
        elapsed >= burstEndTime
      ) {
        hasCompletedBurst = true;
        onCompleteRef.current?.();
      }

      renderer.render(scene, camera);
      animationFrameId = window.requestAnimationFrame(animate);
    }

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    window.addEventListener("resize", resize);
    resize();
    animate();

    return () => {
      isDisposed = true;
      resizeObserver.disconnect();
      window.removeEventListener("resize", resize);
      if (animationFrameId) window.cancelAnimationFrame(animationFrameId);
      if (sourceScene) disposeObject(sourceScene);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [reducedMotion]);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 z-[6]"
      aria-label="Cartas volando desde el sombrero"
    />
  );
}
