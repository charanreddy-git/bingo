export let adminKey = '';
export let gridState = new Array(25).fill(-1);
export let gridQuestionsMap = {};
let gridChangeListeners = [];

export function setAdminKey(key) {
  adminKey = key;
}

export function setGridData(state, map) {
  gridState = state;
  gridQuestionsMap = map;
  gridChangeListeners.forEach(fn => fn());
}

export function updateGridState(state) {
  gridState = state;
  gridChangeListeners.forEach(fn => fn());
}

export function onGridChange(fn) {
  gridChangeListeners.push(fn);
}