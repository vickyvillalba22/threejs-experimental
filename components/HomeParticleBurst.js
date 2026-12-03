"use client";

import { useEffect, useRef } from "react";

const PARTICLE_COUNT = 2500;
const PARTICLE_ZONE = 500;
const EMITTER_RADIUS_RATIO = 0.44;
const MAX_EMITTER_RADIUS = 288;

export default function HomeParticleBurst() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }

    const context = canvas.getContext("2d");
    if (!context) {
      return undefined;
    }

    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let centerX = 0;
    let centerY = 0;
    let emitterRadius = 0;
    let particles = [];
    let animationFrame;
    let lastTimestamp = null;

    function resize() {
      const bounds = canvas.getBoundingClientRect();

      width = Math.max(1, bounds.width);
      height = Math.max(1, bounds.height);
      centerX = width / 2;
      centerY = height / 2;
      emitterRadius = Math.min(
        MAX_EMITTER_RADIUS,
        width * EMITTER_RADIUS_RATIO,
      );
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * pixelRatio);
      canvas.height = Math.floor(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      lastTimestamp = null;

      particles = Array.from({ length: PARTICLE_COUNT }, () => {
        const depth = Math.random();

        return {
          angle: Math.random() * Math.PI * 2,
          brightness: 0.18 + depth * 0.7,
          distance: emitterRadius + Math.pow(Math.random(), 2) * PARTICLE_ZONE,
          maxDistance: emitterRadius + PARTICLE_ZONE,
          particleRadius: 0.45 + depth * 1.35,
          speed: 8 + depth * 24,
          spin: (Math.random() - 0.5) * 0.035,
        };
      });
    }

    function draw(timestamp = 0) {
      const elapsed = timestamp / 1000;
      const deltaSeconds =
        lastTimestamp === null
          ? 0
          : Math.min((timestamp - lastTimestamp) / 1000, 0.05);
      lastTimestamp = timestamp;

      context.clearRect(0, 0, width, height);
      context.globalCompositeOperation = "source-over";

      const haloGradient = context.createRadialGradient(
        centerX,
        centerY,
        emitterRadius * 0.82,
        centerX,
        centerY,
        emitterRadius * 1.5,
      );
      haloGradient.addColorStop(0, "rgba(255, 255, 255, 0.08)");
      haloGradient.addColorStop(0.42, "rgba(255, 255, 255, 0.05)");
      haloGradient.addColorStop(1, "rgba(255, 255, 255, 0)");
      context.fillStyle = haloGradient;
      context.fillRect(0, 0, width, height);

      context.globalCompositeOperation = "lighter";

      particles.forEach((particle) => {
        const distanceProgress = Math.min(
          1,
          Math.max(0, (particle.distance - emitterRadius) / PARTICLE_ZONE),
        );
        const innerDensity = Math.pow(1 - distanceProgress, 1.35);

        particle.distance +=
          particle.speed *
          (0.65 + distanceProgress * 1.35) *
          deltaSeconds;
        particle.angle += particle.spin * deltaSeconds;

        if (particle.distance > particle.maxDistance) {
          particle.distance =
            emitterRadius + Math.pow(Math.random(), 2) * PARTICLE_ZONE;
          particle.angle = Math.random() * Math.PI * 2;
        }

        const directionX = Math.cos(particle.angle);
        const directionY = Math.sin(particle.angle);
        const x = centerX + directionX * particle.distance;
        const y = centerY + directionY * particle.distance;
        const pulse =
          0.72 + Math.sin(elapsed * 1.2 + particle.angle) * 0.28;
        const alpha =
          particle.brightness * pulse * (0.16 + innerDensity * 0.84);
        const particleRadius =
          particle.particleRadius * (0.8 + innerDensity * 0.45);

        context.beginPath();
        context.fillStyle = `rgba(237, 237, 237, ${alpha})`;
        context.arc(x, y, particleRadius, 0, Math.PI * 2);
        context.fill();
      });

      context.globalCompositeOperation = "source-over";
    }

    resize();
    draw();

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (!prefersReducedMotion) {
      const animate = (timestamp) => {
        draw(timestamp);
        animationFrame = window.requestAnimationFrame(animate);
      };

      animationFrame = window.requestAnimationFrame(animate);
    }

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      context.clearRect(0, 0, width, height);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
