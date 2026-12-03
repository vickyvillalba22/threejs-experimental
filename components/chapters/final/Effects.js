import * as THREE from "three";

function createWishStarTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) return null;

  const gradient = context.createRadialGradient(64, 64, 2, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255, 255, 245, 1)");
  gradient.addColorStop(0.18, "rgba(255, 244, 190, 0.95)");
  gradient.addColorStop(0.45, "rgba(255, 224, 130, 0.42)");
  gradient.addColorStop(1, "rgba(255, 224, 130, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);

  return new THREE.CanvasTexture(canvas);
}

function createArrivalPulseTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) return null;

  context.beginPath();
  context.arc(64, 64, 39, 0, Math.PI * 2);
  context.strokeStyle = "rgba(255, 235, 165, 0.95)";
  context.lineWidth = 5;
  context.shadowColor = "rgba(255, 224, 130, 0.9)";
  context.shadowBlur = 10;
  context.stroke();

  return new THREE.CanvasTexture(canvas);
}

function createBurstTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) return null;

  const center = 128;
  const glow = context.createRadialGradient(center, center, 2, center, center, 112);
  glow.addColorStop(0, "rgba(255, 255, 245, 1)");
  glow.addColorStop(0.16, "rgba(255, 243, 181, 0.96)");
  glow.addColorStop(0.42, "rgba(255, 220, 130, 0.42)");
  glow.addColorStop(1, "rgba(255, 220, 130, 0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.save();
  context.translate(center, center);
  context.globalCompositeOperation = "lighter";
  context.shadowColor = "rgba(255, 232, 153, 0.9)";
  context.shadowBlur = 12;

  for (let index = 0; index < 8; index += 1) {
    context.save();
    context.rotate((Math.PI * 2 * index) / 8);
    const rayGradient = context.createLinearGradient(0, 0, 0, -112);
    rayGradient.addColorStop(0, "rgba(255, 255, 245, 0.95)");
    rayGradient.addColorStop(0.22, "rgba(255, 232, 153, 0.8)");
    rayGradient.addColorStop(1, "rgba(255, 220, 130, 0)");
    context.fillStyle = rayGradient;
    context.beginPath();
    context.moveTo(-3, -8);
    context.lineTo(3, -8);
    context.lineTo(1, -104);
    context.lineTo(-1, -104);
    context.closePath();
    context.fill();
    context.restore();
  }

  context.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function disposeArrivalVisual(visual) {
  visual.traverse((child) => {
    if (Array.isArray(child.material)) {
      child.material.forEach((material) => material.dispose());
    } else {
      child.material?.dispose();
    }
  });
}

function createArrivalVisual(arrivalPulseTexture, burstTexture) {
  const visual = new THREE.Group();
  visual.name = "WishArrivalVisual";

  const burst = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: burstTexture,
      color: "#fff2b8",
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  burst.name = "WishBurst";

  const ringA = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: arrivalPulseTexture,
      color: "#fff7cf",
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  ringA.name = "WishPulseA";

  const ringB = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: arrivalPulseTexture,
      color: "#ffedb0",
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  ringB.name = "WishPulseB";

  visual.add(burst, ringA, ringB);
  visual.userData.burst = burst;
  visual.userData.ringA = ringA;
  visual.userData.ringB = ringB;
  visual.userData.pulseStart = null;
  visual.visible = false;
  return visual;
}

function hashString(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const WISH_REVEAL_GAP = 0.52;
const WISH_REVEAL_DURATION = 0.9;
const ARRIVAL_PULSE_DURATION = 0.85;
const LOOP_PULSE_DURATION = 2.4;
const DEFAULT_WISH_ZONE = Object.freeze({
  maxX: 4,
  maxY: 9.5,
  maxZ: 12,
  minX: -4,
  minY: 4,
  minZ: 7,
});

function easeOutCubic(value) {
  return 1 - (1 - value) ** 3;
}

function updateLoopPulse(visual, elapsed, pulseStart) {
  if (!visual?.userData || pulseStart === null) return;

  const { burst, ringA, ringB } = visual.userData;
  const loopElapsed = Math.max(elapsed - pulseStart - ARRIVAL_PULSE_DURATION, 0);
  const loopProgress = (loopElapsed % LOOP_PULSE_DURATION) / LOOP_PULSE_DURATION;
  const secondaryProgress = (loopProgress + 0.5) % 1;

  visual.visible = true;
  burst.visible = false;

  ringA.visible = true;
  ringA.material.opacity = (1 - loopProgress) ** 1.35 * 0.72;
  const loopScale = 0.3 + easeOutCubic(loopProgress) * 1.62;
  ringA.scale.set(loopScale, loopScale, 1);

  ringB.visible = true;
  ringB.material.opacity = (1 - secondaryProgress) ** 1.35 * 0.58;
  const secondaryLoopScale = 0.3 + easeOutCubic(secondaryProgress) * 1.38;
  ringB.scale.set(secondaryLoopScale, secondaryLoopScale, 1);
}

function createWishStar(wish, index, isRevealing, wishStarTexture, wishZone) {
  const hash = hashString(wish.id);
  const xProgress = (hash % 1000) / 1000;
  const yProgress = ((hash >>> 8) % 1000) / 1000;
  const zProgress = ((hash >>> 18) % 1000) / 1000;
  const x = THREE.MathUtils.lerp(wishZone.minX, wishZone.maxX, xProgress);
  const y = THREE.MathUtils.lerp(wishZone.minY, wishZone.maxY, yProgress);
  const z = THREE.MathUtils.lerp(wishZone.minZ, wishZone.maxZ, zProgress);
  const star = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: wishStarTexture,
      color: "#fff2b8",
      transparent: true,
      opacity: isRevealing ? 0 : 0.86,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );

  star.name = `WishStar-${wish.id}`;
  star.position.set(x, y, z);
  star.userData.baseY = y;
  star.scale.set(isRevealing ? 0.08 : 0.55, isRevealing ? 0.08 : 0.55, 1);
  star.userData.wish = wish;
  star.userData.phase = (hash % 1000) / 1000;
  star.userData.revealIndex = index;
  star.userData.revealOpacity = isRevealing ? 0 : 1;
  star.userData.revealProgress = isRevealing ? 0 : 1;
  star.userData.revealFlash = 0;
  return star;
}

export function createEffects(world, { wishZone = DEFAULT_WISH_ZONE } = {}) {
  const effects = new THREE.Group();
  effects.name = "Effects";
  world.add(effects);

  const wishStars = new THREE.Group();
  wishStars.name = "WishStars";
  effects.add(wishStars);

  const wishStarTexture = createWishStarTexture();
  const arrivalPulseTexture = createArrivalPulseTexture();
  const burstTexture = createBurstTexture();
  let currentSignature = "";
  let hasSyncedOnce = false;
  let revealStartedAt = null;
  let revealingStars = [];
  const arrivalPulses = new THREE.Group();
  arrivalPulses.name = "WishArrivalPulses";
  effects.add(arrivalPulses);

  function syncWishStars(wishes) {
    const signature = wishes.map((wish) => wish.id).join("|");
    if (hasSyncedOnce && signature === currentSignature) return false;
    const isInitialSync = !hasSyncedOnce;
    currentSignature = signature;
    const existingStars = new Map(
      wishStars.children.map((star) => [star.userData.wish?.id, star]),
    );
    const nextStars = [];
    revealingStars = [];

    wishes.forEach((wish) => {
      const existingStar = existingStars.get(wish.id);
      if (existingStar) {
        existingStar.userData.wish = wish;
        existingStar.userData.revealOpacity = 1;
        existingStar.userData.revealProgress = 1;
        existingStar.userData.revealFlash = 0;
        nextStars.push(existingStar);
        existingStars.delete(wish.id);
        return;
      }

      const star = createWishStar(
        wish,
        revealingStars.length,
        true,
        wishStarTexture,
        wishZone,
      );
      const arrivalVisual = createArrivalVisual(arrivalPulseTexture, burstTexture);
      arrivalVisual.position.copy(star.position);
      arrivalVisual.userData.loopPulse = !isInitialSync;
      star.userData.arrivalPulse = arrivalVisual;
      arrivalPulses.add(arrivalVisual);
      revealingStars.push(star);
      nextStars.push(star);
    });

    existingStars.forEach((star) => {
      star.material?.dispose();
      const arrivalVisual = star.userData.arrivalPulse;
      if (arrivalVisual) {
        arrivalVisual.removeFromParent();
        disposeArrivalVisual(arrivalVisual);
      }
    });
    wishStars.clear();
    nextStars.forEach((star) => wishStars.add(star));
    revealStartedAt = revealingStars.length > 0 ? null : revealStartedAt;
    hasSyncedOnce = true;

    return true;
  }

  function updateWishStars(elapsed) {
    let isComplete = true;
    if (revealingStars.length > 0) {
      if (revealStartedAt === null) revealStartedAt = elapsed;

      revealingStars.forEach((star) => {
        const revealDelay = star.userData.revealIndex * WISH_REVEAL_GAP;
        const progress = Math.min(
          Math.max((elapsed - revealStartedAt - revealDelay) / WISH_REVEAL_DURATION, 0),
          1,
        );
        const easedProgress = easeOutCubic(progress);
        const arrivalPulse = Math.sin(progress * Math.PI);
        const scale = 0.08 + easedProgress * 0.47 + arrivalPulse * 0.12;

        star.userData.revealOpacity = easedProgress;
        star.userData.revealProgress = progress;
        star.userData.revealFlash = arrivalPulse;
        star.scale.set(scale, scale, 1);

        const pulse = star.userData.arrivalPulse;
        const pulseStart = revealStartedAt
          + revealDelay
          + WISH_REVEAL_DURATION;
        const pulseProgress = Math.min(
          Math.max((elapsed - pulseStart) / ARRIVAL_PULSE_DURATION, 0),
          1,
        );
        if (pulse?.userData) {
          pulse.userData.pulseStart = pulseStart;
          const { burst, ringA, ringB } = pulse.userData;

          if (pulseProgress < 1) {
            const burstEnvelope = Math.sin(pulseProgress * Math.PI);
            const burstScale = 0.2 + easeOutCubic(pulseProgress) * 1.15;
            const ringScale = 0.18 + easeOutCubic(pulseProgress) * 1.28;

            pulse.visible = true;
            burst.visible = true;
            burst.material.opacity = burstEnvelope * 0.95;
            burst.scale.set(burstScale, burstScale, 1);

            ringA.visible = true;
            ringA.material.opacity = (1 - pulseProgress) * 0.82;
            ringA.scale.set(ringScale, ringScale, 1);

            ringB.visible = pulseProgress > 0.18;
            ringB.material.opacity = Math.max(0, 1 - pulseProgress * 1.2) * 0.46;
            const secondaryScale = 0.16 + easeOutCubic(Math.min(pulseProgress * 1.25, 1)) * 0.95;
            ringB.scale.set(secondaryScale, secondaryScale, 1);
          } else if (pulse.userData.loopPulse) {
            updateLoopPulse(pulse, elapsed, pulseStart);
          } else {
            pulse.visible = false;
          }
        }

        if (progress < 1 || pulseProgress < 1) isComplete = false;
      });
    }

    wishStars.children.forEach((star) => {
      if (revealingStars.includes(star)) return;
      const pulse = star.userData.arrivalPulse;
      if (pulse?.userData.loopPulse) {
        updateLoopPulse(pulse, elapsed, pulse.userData.pulseStart);
      }
    });

    return isComplete;
  }

  return {
    effects,
    particles: wishStars,
    wishStars,
    wishStarTexture,
    syncWishStars,
    updateWishStars,
    arrivalPulseTexture,
    burstTexture,
  };
}
