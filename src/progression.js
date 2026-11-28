export const TOTAL_SCENES = 10;

export const PLAYABLE_SCENES = ['north-gate', 'bandstand'];

export function createInitialProgress() {
  return {
    activeScene: PLAYABLE_SCENES[0],
    discoveredClues: [],
  };
}

export function canOpenScene(progress, sceneId) {
  const sceneIndex = PLAYABLE_SCENES.indexOf(sceneId);

  if (sceneIndex < 0) return false;
  if (sceneIndex === 0) return true;

  return progress.discoveredClues.includes(PLAYABLE_SCENES[sceneIndex - 1]);
}

export function discoverClue(progress, sceneId = progress.activeScene) {
  if (sceneId !== progress.activeScene) return progress;
  if (progress.discoveredClues.includes(sceneId)) return progress;

  return {
    ...progress,
    discoveredClues: [...progress.discoveredClues, sceneId],
  };
}

export function openScene(progress, sceneId) {
  if (!canOpenScene(progress, sceneId)) return progress;

  return {
    ...progress,
    activeScene: sceneId,
  };
}
