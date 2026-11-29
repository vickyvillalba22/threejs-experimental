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

const audioPools = new Map();
let masterVolume = 1;
let isEnabled = true;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function canUseAudio() {
  return (
    typeof window !== "undefined" &&
    typeof window.Audio === "function"
  );
}

function resolveSoundSource(sound) {
  if (typeof sound !== "string") return null;

  return (
    DEMO_SOUND_EFFECTS[sound] ||
    (sound.startsWith("/") ? sound : null)
  );
}

function normalizeMaxInstances(value) {
  const parsedValue = Number(value);

  if (!Number.isFinite(parsedValue)) {
    return DEFAULT_MAX_INSTANCES;
  }

  return Math.max(1, Math.floor(parsedValue));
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
    lastPlayedAt: 0,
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

function updateAudioVolume(record) {
  record.audio.volume = isEnabled
    ? clamp(record.baseVolume * masterVolume, 0, 1)
    : 0;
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
    : DEFAULT_VOLUME;

  record.audio.pause();
  record.audio.currentTime = 0;
  record.baseVolume = volume;
  record.lastPlayedAt = performance.now();
  updateAudioVolume(record);

  if (Number.isFinite(Number(options.playbackRate))) {
    record.audio.playbackRate = clamp(Number(options.playbackRate), 0.25, 4);
  }

  const playPromise = record.audio.play();

  if (!playPromise || typeof playPromise.then !== "function") {
    return Promise.resolve(true);
  }

  return playPromise.then(
    () => true,
    () => false,
  );
}

export function stopDemoSound(sound) {
  const source = resolveSoundSource(sound);
  if (!source) return;

  audioPools.get(source)?.forEach((record) => {
    record.audio.pause();
    record.audio.currentTime = 0;
  });
}

export function stopAllDemoSounds() {
  audioPools.forEach((pool) => {
    pool.forEach((record) => {
      record.audio.pause();
      record.audio.currentTime = 0;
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
}

/**
 * Releases cached audio elements. This is intentionally explicit so the
 * cache can survive navigation between demo scenes without reloading files.
 */
export function disposeDemoSoundEffects() {
  audioPools.forEach((pool) => {
    pool.forEach((record) => {
      record.audio.pause();
      record.audio.removeAttribute("src");
      record.audio.load();
    });
  });

  audioPools.clear();
}
