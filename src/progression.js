export const SCENE_IDS = ['north-gate', 'bandstand', 'rose-path', 'duck-pond', 'playground', 'yew-maze', 'cricket-pavilion', 'greenhouse', 'keeper-cottage', 'south-gate'];
export const TOTAL_SCENES = 10;

export function createInitialProgress() {
  return { activeScene: SCENE_IDS[0], discoveredClues: [] };
}

function normalizeProgress(candidate) {
  if (!candidate || typeof candidate !== 'object') return createInitialProgress();

  const requestedClues = new Set(
    Array.isArray(candidate.discoveredClues)
      ? candidate.discoveredClues.filter((id) => typeof id === 'string')
      : [],
  );
  const discoveredClues = [];

  for (const sceneId of SCENE_IDS) {
    if (!requestedClues.has(sceneId)) break;
    discoveredClues.push(sceneId);
  }

  const activeIndex = SCENE_IDS.indexOf(candidate.activeScene);
  const furthestUnlockedIndex = discoveredClues.length;
  const safeIndex = activeIndex >= 0 && activeIndex <= furthestUnlockedIndex
    ? activeIndex
    : Math.min(furthestUnlockedIndex, SCENE_IDS.length - 1);

  return { activeScene: SCENE_IDS[safeIndex], discoveredClues };
}

export function serializeProgress(progress) {
  return JSON.stringify(normalizeProgress(progress));
}

export function restoreProgress(serialized) {
  try {
    return normalizeProgress(JSON.parse(serialized));
  } catch {
    return createInitialProgress();
  }
}

export function canOpenScene(progress, sceneId) {
  const sceneIndex = SCENE_IDS.indexOf(sceneId);
  return sceneIndex >= 0 && sceneIndex <= progress.discoveredClues.length;
}

export function discoverClue(progress, sceneId = progress.activeScene) {
  if (sceneId !== progress.activeScene) return progress;
  if (!SCENE_IDS.includes(sceneId)) return progress;
  if (progress.discoveredClues.includes(sceneId)) return progress;
  if (!canOpenScene(progress, sceneId)) return progress;

  return { ...progress, discoveredClues: [...progress.discoveredClues, sceneId] };
}

export function openScene(progress, sceneId) {
  if (!canOpenScene(progress, sceneId)) return progress;
  return { ...progress, activeScene: sceneId };
}
