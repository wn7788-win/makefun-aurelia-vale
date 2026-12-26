// A quiet autosave in localStorage: position, coins, quest progress,
// discovered landmarks and collected shards survive a page reload.

const KEY = 'aurelia-vale-save-v1';

export function saveGame(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify({
      x: state.player.x, y: state.player.y,
      coins: state.quests.coins,
      shards: state.quests.shards,
      questIndex: state.quests.index,
      finished: state.quests.finished,
      discovered: [...state.quests.discovered],
      takenShards: state.shards.filter((s) => s.taken).map((s) => s.id),
      dayTime: state.dayTime,
    }));
  } catch {
    // Private mode or a full store: the game simply does not persist.
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearSave() {
  try { localStorage.removeItem(KEY); } catch { /* nothing to clear */ }
}
