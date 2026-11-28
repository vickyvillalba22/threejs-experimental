"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

const IMAGE_URL = "/imgs/legend_demo.png";
const MAX_RIPPLES = 12;

const vertexShader = `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform sampler2D uTexture;
  uniform vec2 uResolution;
  uniform float uImageAspect;
  uniform float uTime;
  uniform vec4 uRipples[${MAX_RIPPLES}];
  uniform int uRippleCount;

  varying vec2 vUv;

  vec2 coverUv(vec2 uv) {
    float viewportAspect = uResolution.x / uResolution.y;
    vec2 scale = vec2(1.0);

    if (viewportAspect > uImageAspect) {
      scale.y = viewportAspect / uImageAspect;
    } else {
      scale.x = uImageAspect / viewportAspect;
    }

    return (uv - 0.5) * scale + 0.5;
  }

  void main() {
    if (vUv.x > 0.505) discard;

    vec2 sampleUv = coverUv(vUv);
    vec2 totalDistortion = vec2(0.0);
    float rippleLight = 0.0;

    for (int index = 0; index < ${MAX_RIPPLES}; index += 1) {
      if (index >= uRippleCount) break;

      vec2 origin = uRipples[index].xy;
      float age = uRipples[index].z;
      float strength = uRipples[index].w;
      float distanceToRipple = distance(vUv, origin);
      float waveFront = age * 0.42;
      float distanceFromFront = distanceToRipple - waveFront;
      float ring = exp(-abs(distanceFromFront) * 34.0) * exp(-age * 1.8);
      float wave = sin(distanceFromFront * 70.0) * ring;
      vec2 direction = normalize(vUv - origin + vec2(0.0001));

      totalDistortion += direction * wave * strength * 0.014;
      rippleLight += ring * strength;
    }

    sampleUv += totalDistortion;
    vec4 color = texture2D(uTexture, sampleUv);
    float edgeFade = smoothstep(0.0, 0.035, vUv.x)
      * (1.0 - smoothstep(0.46, 0.505, vUv.x));
    vec3 glassTint = vec3(0.16, 0.23, 0.28) * rippleLight * 0.12;
    float sheen = rippleLight * 0.12;
    float liquidAlpha = min(rippleLight * 0.72, 0.82);

    color.rgb += glassTint + vec3(sheen);
    color.a *= edgeFade * liquidAlpha;
    gl_FragColor = color;
  }
`;

export default function LegendLiquidEffect() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.className =
      "pointer-events-none absolute inset-0 h-full w-[200%]";
    renderer.domElement.setAttribute("aria-hidden", "true");
    container.appendChild(renderer.domElement);

    const ripples = [];
    const texture = new THREE.TextureLoader().load(
      IMAGE_URL,
      (loadedTexture) => {
        loadedTexture.colorSpace = THREE.SRGBColorSpace;
        loadedTexture.needsUpdate = true;
      },
    );
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTexture: { value: texture },
        uResolution: { value: new THREE.Vector2(1, 1) },
        uImageAspect: { value: 1 },
        uTime: { value: 0 },
        uRippleCount: { value: 0 },
        uRipples: {
          value: Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4()),
        },
      },
      vertexShader,
      fragmentShader,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    scene.add(plane);

    let animationFrameId = null;
    let isDisposed = false;
    const clock = new THREE.Clock();

    function resize() {
      const width = Math.max(window.innerWidth, 1);
      const height = Math.max(window.innerHeight, 1);
      renderer.setSize(width, height, false);
      material.uniforms.uResolution.value.set(width, height);
    }

    function updatePointer(event) {
      const x = event.clientX / Math.max(window.innerWidth, 1);
      const y = 1 - event.clientY / Math.max(window.innerHeight, 1);

      ripples.push({
        x,
        y,
        startedAt: clock.getElapsedTime(),
        strength: 0.7,
      });

      if (ripples.length > MAX_RIPPLES) ripples.shift();
    }

    function animate() {
      if (isDisposed) return;

      const elapsed = clock.getElapsedTime();
      const activeRipples = ripples.filter(
        (ripple) => elapsed - ripple.startedAt < 2.4,
      );
      ripples.splice(0, ripples.length, ...activeRipples);

      material.uniforms.uTime.value = elapsed;
      material.uniforms.uRippleCount.value = ripples.length;
      ripples.forEach((ripple, index) => {
        const age = elapsed - ripple.startedAt;
        material.uniforms.uRipples.value[index].set(
          ripple.x,
          ripple.y,
          age,
          ripple.strength,
        );
      });

      renderer.render(scene, camera);
      animationFrameId = window.requestAnimationFrame(animate);
    }

    const image = new window.Image();
    image.onload = () => {
      material.uniforms.uImageAspect.value = image.width / image.height;
    };
    image.src = IMAGE_URL;

    container.addEventListener("pointermove", updatePointer);
    window.addEventListener("resize", resize);
    resize();
    animate();

    return () => {
      isDisposed = true;
      container.removeEventListener("pointermove", updatePointer);
      window.removeEventListener("resize", resize);
      if (animationFrameId) window.cancelAnimationFrame(animationFrameId);
      texture.dispose();
      material.dispose();
      plane.geometry.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="pointer-events-auto absolute inset-y-0 left-0 z-[2] w-1/2 overflow-visible"
      aria-label="Efecto de agua sobre la imagen de Legend"
    />
  );
}
