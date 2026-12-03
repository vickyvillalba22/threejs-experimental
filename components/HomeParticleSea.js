"use client";

import { useEffect, useRef } from "react";

const PARTICLE_COUNT = 1000;
const ATTRACTION_RADIUS = 220;
const ATTRACTION_STRENGTH = 0.2;
const MAX_ATTRACTION_OFFSET = 34;
const RETURN_SPRING = 0.08;

export default function HomeParticleSea() {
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
    let particles = [];
    let animationFrame;
    let lastTimestamp = null;
    const mouse = {
      active: false,
      x: 0,
      y: 0,
    };

    function resize() {
      const bounds = canvas.getBoundingClientRect();

      width = Math.max(1, bounds.width);
      height = Math.max(1, bounds.height);
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * pixelRatio);
      canvas.height = Math.floor(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      lastTimestamp = null;

      const particleCount = Math.min(
        PARTICLE_COUNT,
        Math.max(220, Math.floor((width * height) / 900)),
      );

      particles = Array.from({ length: particleCount }, () => {
        const depth = Math.random();

        return {
          baseX: Math.random() * width,
          brightness: 0.2 + depth * 0.65,
          phase: Math.random() * Math.PI * 2,
          radius: 0.45 + depth * 1.25,
          speed: 15 + depth * 65,
          trailLength: 3 + depth * 15,
          y: Math.random() * height,
          offsetX: 0,
          offsetY: 0,
        };
      });
    }

    function handleMouseMove(event) {
      mouse.x = event.clientX;
      mouse.y = event.clientY;
      mouse.active = true;
    }

    function relaxParticles() {
      mouse.active = false;
    }

    function draw(timestamp = 0) {
      const elapsed = timestamp / 1000;
      const deltaSeconds =
        lastTimestamp === null
          ? 0
          : Math.min((timestamp - lastTimestamp) / 1000, 0.05);
      lastTimestamp = timestamp;
      const canvasBounds = canvas.getBoundingClientRect();
      const mouseX = Math.max(
        0,
        Math.min(width, mouse.x - canvasBounds.left),
      );
      const mouseY = Math.max(
        0,
        Math.min(height, mouse.y - canvasBounds.top),
      );

      context.clearRect(0, 0, width, height);
      context.globalCompositeOperation = "lighter";

      const atmosphere = context.createLinearGradient(0, 0, 0, height);
      atmosphere.addColorStop(0, "rgba(184, 187, 195, 0)");
      atmosphere.addColorStop(1, "rgba(184, 187, 195, 0.08)");
      context.fillStyle = atmosphere;
      context.fillRect(0, 0, width, height);

      particles.forEach((particle) => {
        particle.y += particle.speed * deltaSeconds;

        if (particle.y - particle.trailLength > height) {
          particle.y = -Math.random() * 80 - particle.trailLength;
          particle.baseX = Math.random() * width;
        }

        const wind =
          Math.sin(elapsed * 0.7 + particle.phase) * (3 + particle.speed * 0.025);
        const movingX = particle.baseX + wind;
        const homeY = particle.y;
        const distanceToMouse = Math.hypot(
          movingX - mouseX,
          homeY - mouseY,
        );
        const attraction = mouse.active
          ? Math.max(0, 1 - distanceToMouse / ATTRACTION_RADIUS)
          : 0;
        const targetOffsetX = Math.max(
          -MAX_ATTRACTION_OFFSET,
          Math.min(
            MAX_ATTRACTION_OFFSET,
            (mouseX - movingX) * attraction * ATTRACTION_STRENGTH,
          ),
        );
        const targetOffsetY = Math.max(
          -MAX_ATTRACTION_OFFSET,
          Math.min(
            MAX_ATTRACTION_OFFSET,
            (mouseY - homeY) * attraction * ATTRACTION_STRENGTH,
          ),
        );

        particle.offsetX +=
          (targetOffsetX - particle.offsetX) * RETURN_SPRING;
        particle.offsetY +=
          (targetOffsetY - particle.offsetY) * RETURN_SPRING;

        const x = movingX + particle.offsetX;
        const y = homeY + particle.offsetY;
        const alpha =
          particle.brightness *
          (0.72 + Math.sin(elapsed * 1.2 + particle.phase) * 0.28) +
          attraction * 0.28;
        const radius = particle.radius * (1 + attraction * 0.65);
        const trailEndY =
          y - particle.trailLength * (0.7 + particle.speed / 180);
        const trailGradient = context.createLinearGradient(
          x,
          trailEndY,
          x,
          y,
        );
        trailGradient.addColorStop(0, "rgba(237, 237, 237, 0)");
        trailGradient.addColorStop(1, `rgba(237, 237, 237, ${alpha * 0.72})`);

        context.beginPath();
        context.strokeStyle = trailGradient;
        context.lineWidth = radius;
        context.moveTo(x, y);
        context.lineTo(x - wind * 0.08, trailEndY);
        context.stroke();

        context.beginPath();
        context.fillStyle = `rgba(237, 237, 237, ${alpha})`;
        context.arc(x, y, radius, 0, Math.PI * 2);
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

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("blur", relaxParticles);
    window.addEventListener("mouseleave", relaxParticles);
    resizeObserver.observe(canvas);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("blur", relaxParticles);
      window.removeEventListener("mouseleave", relaxParticles);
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
