"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const HAT_MODEL_URL = "/models/main%20objects/top_hat__free_download.glb";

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

export default function DemoHatReveal({
  reducedMotion = false,
  onSettled,
}) {
  const containerRef = useRef(null);
  const onSettledRef = useRef(onSettled);

  useEffect(() => {
    onSettledRef.current = onSettled;
  }, [onSettled]);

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

    const ambientLight = new THREE.AmbientLight("#77778a", 1.25);
    const keyLight = new THREE.DirectionalLight("#fff4dc", 4.2);
    keyLight.position.set(3, 5, 4);
    const rimLight = new THREE.PointLight("#d59a72", 85, 10, 2);
    rimLight.position.set(-3, 1, -2);
    scene.add(ambientLight, keyLight, rimLight);

    const hatRoot = new THREE.Group();
    scene.add(hatRoot);

    let isDisposed = false;
    let hatObject = null;
    const normalizedOffset = new THREE.Vector3();
    let hatModelScale = 1;
    let animationFrameId = null;
    let revealStartedAt = null;
    let hasSettled = false;
    const loader = new GLTFLoader();
    const revealDelay = reducedMotion ? 0 : 1.15;
    const revealDuration = reducedMotion ? 0 : 2.8;

    loader.load(
      HAT_MODEL_URL,
      (gltf) => {
        if (isDisposed) {
          disposeObject(gltf.scene);
          return;
        }

        hatObject = gltf.scene;
        const bounds = new THREE.Box3().setFromObject(hatObject);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const largestDimension = Math.max(size.x, size.y, size.z);
        hatModelScale = 2.25 / largestDimension;

        normalizedOffset.set(
          -center.x * hatModelScale,
          -center.y * hatModelScale,
          -center.z * hatModelScale,
        );
        hatObject.position.copy(normalizedOffset);
        hatObject.scale.setScalar(hatModelScale);
        hatObject.traverse((object) => {
          if (!object.isMesh) return;

          object.castShadow = false;
          object.receiveShadow = false;
          object.frustumCulled = false;

          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];
          materials.forEach((material) => {
            if (!material) return;
            material.side = THREE.DoubleSide;
            material.color?.set("#16171a");
            if ("roughness" in material) material.roughness = 0.7;
            if ("metalness" in material) material.metalness = 0.12;
            if ("emissive" in material) {
              material.emissive.set("#080808");
              material.emissiveIntensity = 0.14;
            }
            material.needsUpdate = true;
          });
        });

        hatRoot.add(hatObject);
        revealStartedAt = performance.now();
      },
      undefined,
      (error) => {
        console.error("No se pudo cargar el sombrero demo", error);
      },
    );

    function resize() {
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    }

    const clock = new THREE.Clock();

    function animate() {
      if (isDisposed) return;

      const elapsed = clock.getElapsedTime();
      if (hatObject && revealStartedAt !== null) {
        const sinceReveal = (performance.now() - revealStartedAt) / 1000;
        const progress = Math.min(
          Math.max((sinceReveal - revealDelay) / revealDuration, 0),
          1,
        );
        const easedProgress =
          revealDuration === 0
            ? 1
            : progress * progress * (3 - 2 * progress);
        const flightProgress = Math.min(easedProgress, 1);
        const settleBounce =
          progress < 1 ? Math.sin(progress * Math.PI) * 0.28 : 0;

        hatObject.position.x =
          normalizedOffset.x + THREE.MathUtils.lerp(-5.8, 0, flightProgress);
        hatObject.position.y =
          normalizedOffset.y +
          THREE.MathUtils.lerp(4.8, -0.72, flightProgress) +
          settleBounce;
        hatObject.position.z =
          normalizedOffset.z + THREE.MathUtils.lerp(-1.2, 0.15, flightProgress);
        hatObject.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.48, Math.PI, flightProgress);
        hatObject.rotation.y = THREE.MathUtils.lerp(-1.65, 0.18, flightProgress);
        hatObject.rotation.z = THREE.MathUtils.lerp(-0.48, 0, flightProgress);
        hatObject.scale.setScalar(
          hatModelScale * THREE.MathUtils.lerp(0.78, 1, flightProgress),
        );

        if (progress >= 1) {
          hatObject.position.y =
            normalizedOffset.y - 0.72 + Math.sin(elapsed * 1.2) * 0.025;
          hatObject.rotation.y = 0.18 + Math.sin(elapsed * 0.7) * 0.025;
          if (!hasSettled) {
            hasSettled = true;
            onSettledRef.current?.();
          }
        }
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
      if (hatObject) disposeObject(hatObject);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [reducedMotion]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-[4] pointer-events-none"
      aria-label="Sombrero de copa entrando en la escena"
    />
  );
}
