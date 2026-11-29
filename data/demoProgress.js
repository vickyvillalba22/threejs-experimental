export const DEMO_PROGRESS_SCENES = [
  "/demo/hubDemo",
  "/demo/tiendaDemo",
  "/demo/carruselDemo",
  "/demo/legendDemo",
  "/demo/finalDemo",
];

export function getDemoProgress(pathname) {
  const sceneIndex = DEMO_PROGRESS_SCENES.indexOf(pathname);

  return {
    current: sceneIndex === -1 ? 0 : sceneIndex + 1,
    total: DEMO_PROGRESS_SCENES.length,
  };
}
