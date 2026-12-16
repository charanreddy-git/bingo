export let adminKey = '';
export let gridState = new Array(25).fill(-1);
export let gridQuestionsMap = {};
export let gridDirty = false;
export let contestLifecycle = { phase: 'unscheduled', startTime: 0, duration: 0, serverOffset: 0 };

export function setAdminKey(key) {
  adminKey = key;
}

export function setContestLifecycle(info) {
  contestLifecycle = info;
}

export function setGridData(state, map) {
  gridState = state;
  gridQuestionsMap = map;
  gridDirty = false;
}

export function updateGridState(state) {
  gridState = state;
  gridDirty = true;
}

export function markGridSaved(state) {
  if (state) gridState = state;
  gridDirty = false;
}

export function resetGridCache() {
  gridState = new Array(25).fill(-1);
  gridQuestionsMap = {};
  gridDirty = false;
}