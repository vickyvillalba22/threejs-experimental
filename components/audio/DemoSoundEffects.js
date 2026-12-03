const SOUND_EFFECTS_DIRECTORY = "/audio/sound_effects";
const DEFAULT_VOLUME = 0.55;
const DEFAULT_MAX_INSTANCES = 1;

export const DEMO_SOUND_EFFECTS = Object.freeze({
  cards: `${SOUND_EFFECTS_DIRECTORY}/cards.mp3`,
  carrusel: `${SOUND_EFFECTS_DIRECTORY}/carrusel.mp3`,
  fire: `${SOUND_EFFECTS_DIRECTORY}/fire.ogg`,
  glass: `${SOUND_EFFECTS_DIRECTORY}/glass.wav`,
  magic: `${SOUND_EFFECTS_DIRECTORY}/magic.mp3`,
  reveal: `${SOUND_EFFECTS_DIRECTORY}/reveal.mp3`,
  shush: `${SOUND_EFFECTS_DIRECTORY}/shush.wav`,
  typewriter: `${SOUND_EFFECTS_DIRECTORY}/typewriter.wav`,
  water: `${SOUND_EFFECTS_DIRECTORY}/water.mp3`,
});

// Volumen base de cada efecto. Los valores van de 0 (silencio) a 1 (máximo).
// Si necesitás ajustar un sonido, hacelo acá en lugar de buscar sus usos.
export const DEMO_SOUND_VOLUMES = Object.freeze({
  cards: 0.55,
  carrusel: 0.25,
  fire: 0.55,
  glass: 0.55,
  magic: 0.45,
  reveal: 0.55,
  shush: 0.60,
  typewriter: 0.55,
  water: 0.55,
});

// Volumen base de las pistas de música utilizadas por la experiencia.
export const DEMO_MUSIC_VOLUMES = Object.freeze({
  ambient: 0.18,
  final: 0.35,
  official: 0.35,
});

const audioPools = new Map();
const directionalBufferCache = new Map();
const directionalControllers = new Set();
const SOUND_STATE_EVENT = "demo-sound-state-change";
let masterVolume = 1;
let isEnabled = true;
let sharedAudioContext = null;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function canUseAudio() {
  return (
    typeof window !== "undefined" &&
    typeof window.Audio === "function"
  );
}

function getAudioContext() {
  if (!canUseAudio()) return null;

  if (!sharedAudioContext) {
    const AudioContextConstructor =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextConstructor) return null;

    sharedAudioContext = new AudioContextConstructor();
  }

  return sharedAudioContext;
}

function resolveSoundSource(sound) {
  if (typeof sound !== "string") return null;

  return (
    DEMO_SOUND_EFFECTS[sound] ||
    (sound.startsWith("/") ? sound : null)
  );
}

export function getDemoSoundVolume(sound) {
  const configuredVolume = DEMO_SOUND_VOLUMES[sound];

  return Number.isFinite(configuredVolume)
    ? configuredVolume
    : DEFAULT_VOLUME;
}

function createReversedBuffer(context, buffer) {
  const reversedBuffer = context.createBuffer(
    buffer.numberOfChannels,
    buffer.length,
    buffer.sampleRate,
  );

  for (let channelIndex = 0; channelIndex < buffer.numberOfChannels; channelIndex += 1) {
    const sourceChannel = buffer.getChannelData(channelIndex);
    const reversedChannel = reversedBuffer.getChannelData(channelIndex);

    for (let sampleIndex = 0; sampleIndex < sourceChannel.length; sampleIndex += 1) {
      reversedChannel[sampleIndex] =
        sourceChannel[sourceChannel.length - sampleIndex - 1];
    }
  }

  return reversedBuffer;
}

function loadDirectionalBuffers(source, context) {
  const cachedBuffers = directionalBufferCache.get(source);
  if (cachedBuffers) return cachedBuffers;

  const buffersPromise = fetch(source)
    .then((response) => {
      if (!response.ok) {
        throw new Error(`No se pudo cargar el audio demo: ${source}`);
      }

      return response.arrayBuffer();
    })
    .then((arrayBuffer) => context.decodeAudioData(arrayBuffer))
    .then((forwardBuffer) => ({
      duration: forwardBuffer.duration,
      forward: forwardBuffer,
      reverse: createReversedBuffer(context, forwardBuffer),
    }))
    .catch((error) => {
      directionalBufferCache.delete(source);
      throw error;
    });

  directionalBufferCache.set(source, buffersPromise);
  return buffersPromise;
}

function normalizeMaxInstances(value) {
  const parsedValue = Number(value);

  if (!Number.isFinite(parsedValue)) {
    return DEFAULT_MAX_INSTANCES;
  }

  return Math.max(1, Math.floor(parsedValue));
}

function normalizeFadeDuration(value) {
  const parsedValue = Number(value);

  if (!Number.isFinite(parsedValue)) {
    return 0;
  }

  return Math.max(0, parsedValue);
}

function createAudioRecord(source) {
  const audio = new window.Audio();

  audio.preload = "auto";
  audio.src = source;
  audio.playsInline = true;
  audio.setAttribute("aria-hidden", "true");

  return {
    audio,
    baseVolume: DEFAULT_VOLUME,
    fadeFrame: null,
    lastPlayedAt: 0,
    playRequestId: 0,
  };
}

function getAudioPool(source, maxInstances = DEFAULT_MAX_INSTANCES) {
  let pool = audioPools.get(source);

  if (!pool) {
    pool = [];
    audioPools.set(source, pool);
  }

  while (pool.length < maxInstances) {
    pool.push(createAudioRecord(source));
  }

  return pool;
}

function getReusableAudio(pool) {
  const availableAudio = pool.find(
    (record) => record.audio.paused || record.audio.ended,
  );

  if (availableAudio) {
    return availableAudio;
  }

  return pool.reduce((oldestRecord, record) =>
    record.lastPlayedAt < oldestRecord.lastPlayedAt
      ? record
      : oldestRecord,
  );
}

function cancelAudioFade(record) {
  if (record.fadeFrame === null || typeof window === "undefined") {
    return;
  }

  window.cancelAnimationFrame(record.fadeFrame);
  record.fadeFrame = null;
}

function fadeAudio(record, targetVolume, duration, onComplete) {
  cancelAudioFade(record);

  const safeTargetVolume = clamp(targetVolume, 0, 1);
  const fadeDuration = normalizeFadeDuration(duration);

  if (fadeDuration === 0) {
    record.audio.volume = safeTargetVolume;
    onComplete?.();
    return;
  }

  const startedAt = performance.now();
  const startingVolume = record.audio.volume;

  function animate(now) {
    const progress = clamp((now - startedAt) / fadeDuration, 0, 1);
    record.audio.volume =
      startingVolume + (safeTargetVolume - startingVolume) * progress;

    if (progress < 1) {
      record.fadeFrame = window.requestAnimationFrame(animate);
      return;
    }

    record.fadeFrame = null;
    onComplete?.();
  }

  record.fadeFrame = window.requestAnimationFrame(animate);
}

function updateAudioVolume(record) {
  cancelAudioFade(record);
  record.audio.volume = isEnabled
    ? clamp(record.baseVolume * masterVolume, 0, 1)
    : 0;
}

export function getDemoSoundEnabled() {
  return isEnabled;
}

export function subscribeToDemoSoundState(listener) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStateChange = () => {
    listener(isEnabled);
  };

  window.addEventListener(SOUND_STATE_EVENT, handleStateChange);
  return () => window.removeEventListener(SOUND_STATE_EVENT, handleStateChange);
}

/**
 * Creates a directional loop for interactions that need to follow a gesture.
 * The buffer is decoded once and a reversed copy is used for backward motion.
 */
export function createDemoSoundDirectionController(
  sound,
  {
    fadeIn = 1200,
    fadeOut = 900,
    playbackRate = 1,
    volume,
  } = {},
) {
  const source = resolveSoundSource(sound);
  const context = getAudioContext();

  if (!source || !context) {
    return {
      start: () => Promise.resolve(false),
      setDirection: () => {},
      setVolume: () => {},
      stop: () => {},
      dispose: () => {},
    };
  }

  const requestedVolume = Number(volume);
  let controllerVolume = Number.isFinite(requestedVolume)
    ? clamp(requestedVolume, 0, 1)
    : getDemoSoundVolume(sound);
  const safePlaybackRate = clamp(Number(playbackRate) || 1, 0.25, 4);
  const safeFadeIn = normalizeFadeDuration(fadeIn);
  const safeFadeOut = normalizeFadeDuration(fadeOut);
  const crossfadeDuration = 0.025;
  let active = false;
  let disposed = false;
  let direction = 1;
  let position = 0;
  let buffersPromise = null;
  let currentSource = null;
  let masterGain = null;
  let cleanupTimer = null;
  let sourceRequestId = 0;

  const directionalControllerListener = () => {
    if (!masterGain) return;

    fadeMasterGain(getTargetVolume(), 80);
  };
  directionalControllers.add(directionalControllerListener);

  function cancelCleanup() {
    if (cleanupTimer === null) return;

    window.clearTimeout(cleanupTimer);
    cleanupTimer = null;
  }

  function ensureMasterGain() {
    if (masterGain) return masterGain;

    masterGain = context.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(context.destination);
    cancelCleanup();
    return masterGain;
  }

  function getTargetVolume() {
    return isEnabled ? clamp(controllerVolume * masterVolume, 0, 1) : 0;
  }

  function fadeMasterGain(targetVolume, duration) {
    const gain = ensureMasterGain();
    const now = context.currentTime;
    const safeTargetVolume = clamp(targetVolume, 0, 1);
    const fadeSeconds = normalizeFadeDuration(duration) / 1000;

    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);

    if (fadeSeconds === 0) {
      gain.gain.setValueAtTime(safeTargetVolume, now);
      return;
    }

    gain.gain.linearRampToValueAtTime(
      safeTargetVolume,
      now + fadeSeconds,
    );
  }

  function getCurrentPosition() {
    if (!currentSource) return position;

    const elapsed =
      (context.currentTime - currentSource.startedAt) *
      safePlaybackRate;
    const rawPosition =
      currentSource.positionAtStart + currentSource.direction * elapsed;
    const duration = currentSource.duration;

    position = ((rawPosition % duration) + duration) % duration;
    return position;
  }

  function stopSource(sourceState, when = context.currentTime) {
    if (!sourceState) return;

    try {
      sourceState.source.stop(when);
    } catch {
      // The source may already have been stopped during a direction change.
    }
  }

  function startSource(buffers, startPosition, now) {
    if (!active || disposed) return;

    const duration = buffers.duration;
    const sourceBuffer = direction === 1 ? buffers.forward : buffers.reverse;
    const source = context.createBufferSource();
    const sourceGain = context.createGain();
    const offset =
      direction === 1
        ? startPosition
        : Math.max(0, duration - startPosition - 0.0001);

    source.buffer = sourceBuffer;
    source.loop = true;
    source.loopStart = 0;
    source.loopEnd = duration;
    source.playbackRate.value = safePlaybackRate;
    sourceGain.gain.setValueAtTime(0, now);
    sourceGain.gain.linearRampToValueAtTime(1, now + crossfadeDuration);
    source.connect(sourceGain);
    sourceGain.connect(ensureMasterGain());
    source.start(now, offset);

    currentSource = {
      direction,
      duration,
      positionAtStart: startPosition,
      source,
      sourceGain,
      startedAt: now,
    };
  }

  function switchDirection(nextDirection) {
    const normalizedDirection = nextDirection < 0 ? -1 : 1;
    if (direction === normalizedDirection) return;

    direction = normalizedDirection;
    const requestId = sourceRequestId + 1;
    sourceRequestId = requestId;
    if (!active) return;

    let currentPosition = position;

    if (currentSource) {
      currentPosition = getCurrentPosition();
      const previousSource = currentSource;
      const now = context.currentTime;
      currentSource = null;
      previousSource.sourceGain.gain.cancelScheduledValues(now);
      previousSource.sourceGain.gain.setValueAtTime(
        previousSource.sourceGain.gain.value,
        now,
      );
      previousSource.sourceGain.gain.linearRampToValueAtTime(
        0,
        now + crossfadeDuration,
      );
      stopSource(previousSource, now + crossfadeDuration + 0.005);
    }

    if (buffersPromise) {
      buffersPromise.then((buffers) => {
        if (
          !active ||
          disposed ||
          requestId !== sourceRequestId ||
          currentSource
        ) {
          return;
        }

        position = currentPosition;
        startSource(buffers, currentPosition, context.currentTime);
      });
    }
  }

  function start() {
    if (disposed) return Promise.resolve(false);

    active = true;
    ensureMasterGain();
    cancelCleanup();

    const resumePromise =
      context.state === "suspended"
        ? context.resume()
        : Promise.resolve();

    if (!buffersPromise) {
      buffersPromise = loadDirectionalBuffers(source, context);
    }

    return Promise.all([resumePromise, buffersPromise]).then(
      ([, buffers]) => {
        if (!active || disposed) return false;

        if (!currentSource) {
          startSource(buffers, position, context.currentTime);
        }

        fadeMasterGain(getTargetVolume(), safeFadeIn);
        return true;
      },
      () => false,
    );
  }

  function setDirection(nextDirection) {
    switchDirection(nextDirection);
  }

  function setVolume(nextVolume) {
    const normalizedVolume = clamp(Number(nextVolume) || 0, 0, 1);
    controllerVolume = normalizedVolume;
    if (!masterGain) return;

    fadeMasterGain(getTargetVolume(), 20);
  }

  function stop() {
    if (disposed) return;

    active = false;
    sourceRequestId += 1;
    position = getCurrentPosition();
    const sourceToStop = currentSource;
    currentSource = null;
    const now = context.currentTime;
    const duration = safeFadeOut;

    if (sourceToStop) {
      sourceToStop.sourceGain.gain.cancelScheduledValues(now);
      sourceToStop.sourceGain.gain.setValueAtTime(
        sourceToStop.sourceGain.gain.value,
        now,
      );
      sourceToStop.sourceGain.gain.linearRampToValueAtTime(
        0,
        now + duration / 1000,
      );
      stopSource(
        sourceToStop,
        now + Math.max(duration, 25) / 1000,
      );
    }

    if (!masterGain) return;

    fadeMasterGain(0, duration);
    cancelCleanup();
    cleanupTimer = window.setTimeout(
      () => {
        if (masterGain) {
          masterGain.disconnect();
          masterGain = null;
        }
        cleanupTimer = null;
      },
      Math.max(duration, 80) + 40,
    );
  }

  function dispose() {
    if (disposed) return;

    disposed = true;
    active = false;
    sourceRequestId += 1;
    stopSource(currentSource);
    currentSource = null;
    cancelCleanup();
    masterGain?.disconnect();
    masterGain = null;
    directionalControllers.delete(directionalControllerListener);
  }

  const controller = {
    start,
    setDirection,
    setVolume,
    stop,
    dispose,
  };

  return controller;
}

/**
 * Preloads one effect without playing it.
 *
 * Nothing is preloaded automatically. Call this only for an effect that is
 * expected shortly, preferably after the first user interaction.
 */
export function preloadDemoSound(sound, options = {}) {
  if (!canUseAudio()) return false;

  const source = resolveSoundSource(sound);
  if (!source) return false;

  const maxInstances = normalizeMaxInstances(options.maxInstances ?? 1);
  const pool = getAudioPool(source, maxInstances);

  pool.forEach((record) => record.audio.load());

  return true;
}

export function preloadDemoSounds(sounds = [], options = {}) {
  if (!Array.isArray(sounds)) return false;

  sounds.forEach((sound) => {
    preloadDemoSound(sound, options);
  });

  return true;
}

/**
 * Plays a demo sound effect without causing a React render.
 *
 * The returned promise resolves to false when the browser blocks playback
 * until a user gesture or when the effect cannot be resolved.
 */
export function playDemoSound(sound, options = {}) {
  if (!isEnabled || !canUseAudio()) {
    return Promise.resolve(false);
  }

  const source = resolveSoundSource(sound);
  if (!source) return Promise.resolve(false);

  const maxInstances = normalizeMaxInstances(
    options.maxInstances ?? DEFAULT_MAX_INSTANCES,
  );
  const pool = getAudioPool(source, maxInstances);
  const record = getReusableAudio(pool);
  const requestedVolume = Number(options.volume);
  const volume = Number.isFinite(requestedVolume)
    ? clamp(requestedVolume, 0, 1)
    : getDemoSoundVolume(sound);

  record.audio.pause();
  cancelAudioFade(record);
  record.audio.currentTime = 0;
  record.audio.loop = Boolean(options.loop);
  record.baseVolume = volume;
  record.lastPlayedAt = performance.now();
  record.playRequestId += 1;
  const playRequestId = record.playRequestId;

  if (Number.isFinite(Number(options.playbackRate))) {
    record.audio.playbackRate = clamp(Number(options.playbackRate), 0.25, 4);
  }

  const fadeIn = normalizeFadeDuration(options.fadeIn);
  const targetVolume = isEnabled
    ? clamp(record.baseVolume * masterVolume, 0, 1)
    : 0;

  if (fadeIn > 0) {
    record.audio.volume = 0;
    fadeAudio(record, targetVolume, fadeIn);
  } else {
    updateAudioVolume(record);
  }

  const playPromise = record.audio.play();

  if (!playPromise || typeof playPromise.then !== "function") {
    return Promise.resolve(true);
  }

  return playPromise.then(
    () => record.playRequestId === playRequestId,
    () => {
      if (record.playRequestId !== playRequestId) {
        return false;
      }

      cancelAudioFade(record);
      record.audio.volume = 0;
      return false;
    },
  );
}

export function stopDemoSound(sound, options = {}) {
  const source = resolveSoundSource(sound);
  if (!source) return;

  const fadeOut = normalizeFadeDuration(options.fadeOut);

  audioPools.get(source)?.forEach((record) => {
    record.playRequestId += 1;

    if (fadeOut > 0 && !record.audio.paused) {
      fadeAudio(record, 0, fadeOut, () => {
        record.audio.pause();
        record.audio.currentTime = 0;
        record.audio.loop = false;
      });
      return;
    }

    cancelAudioFade(record);
    record.audio.pause();
    record.audio.currentTime = 0;
    record.audio.loop = false;
    record.audio.volume = 0;
  });
}

export function stopAllDemoSounds() {
  audioPools.forEach((pool) => {
    pool.forEach((record) => {
      record.playRequestId += 1;
      cancelAudioFade(record);
      record.audio.pause();
      record.audio.currentTime = 0;
      record.audio.loop = false;
      record.audio.volume = 0;
    });
  });
}

export function setDemoSoundVolume(value) {
  const nextVolume = Number(value);
  if (!Number.isFinite(nextVolume)) return;

  masterVolume = clamp(nextVolume, 0, 1);
  audioPools.forEach((pool) => {
    pool.forEach(updateAudioVolume);
  });
}

export function setDemoSoundEnabled(value) {
  isEnabled = Boolean(value);
  audioPools.forEach((pool) => {
    pool.forEach(updateAudioVolume);
  });
  directionalControllers.forEach((updateVolume) => updateVolume());

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(SOUND_STATE_EVENT, {
        detail: { enabled: isEnabled },
      }),
    );
  }
}

/**
 * Releases cached audio elements. This is intentionally explicit so the
 * cache can survive navigation between demo scenes without reloading files.
 */
export function disposeDemoSoundEffects() {
  audioPools.forEach((pool) => {
    pool.forEach((record) => {
      record.playRequestId += 1;
      cancelAudioFade(record);
      record.audio.pause();
      record.audio.removeAttribute("src");
      record.audio.load();
    });
  });

  audioPools.clear();
}
