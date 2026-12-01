"use client";

import styles from "./DemoParticleLoader.module.css";

const PARTICLE_COUNT = 88;
const START_ANGLE = 30;
const ARC_LENGTH = 300;

function createParticle(index) {
  const progress = index / (PARTICLE_COUNT - 1);
  const angle =
    START_ANGLE
    + progress * ARC_LENGTH
    + Math.sin(index * 2.17) * 1.8;
  const size = 1.2 + ((index * 17) % 10) * 0.13;
  const opacity = 0.42 + ((index * 23) % 58) / 100;
  const delay = -((index * 37) % 2400);

  return {
    angle: `${angle}deg`,
    delay: `${delay}ms`,
    opacity,
    size: `${size}px`,
  };
}

const PARTICLES = Array.from(
  { length: PARTICLE_COUNT },
  (_, index) => createParticle(index),
);

export default function DemoParticleLoader({ className = "" }) {
  return (
    <div className={`${styles.loader} ${className}`} aria-hidden="true">
      <div className={styles.halo} />
      <div className={styles.orbit}>
        {PARTICLES.map((particle, index) => (
          <span
            key={index}
            className={styles.particleOrbit}
            style={{ "--particle-angle": particle.angle }}
          >
            <span
              className={styles.particle}
              style={{
                "--particle-delay": particle.delay,
                "--particle-opacity": particle.opacity,
                "--particle-size": particle.size,
              }}
            />
          </span>
        ))}
      </div>
    </div>
  );
}
