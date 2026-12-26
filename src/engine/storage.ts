import type { GameState, SaveEnvelope } from './types';

export const SAVE_STORAGE_KEY = 'sotj_save_v1';

export function serializeSave(state: GameState, nowMs = Date.now()): string {
  const envelope: SaveEnvelope = {
    schema: 'sovereign-of-the-jianghu',
    version: 1,
    savedAt: nowMs,
    state,
  };
  return JSON.stringify(envelope, null, 2);
}

export function deserializeSave(raw: string): GameState {
  const parsed = JSON.parse(raw) as Partial<SaveEnvelope>;
  if (
    !parsed ||
    parsed.schema !== 'sovereign-of-the-jianghu' ||
    parsed.version !== 1 ||
    !parsed.state ||
    !parsed.state.cultivator ||
    !parsed.state.stronghold ||
    !parsed.state.calendar
  ) {
    throw new Error('Invalid save file format or unsupported schema version.');
  }
  return parsed.state;
}

export function saveToLocalStorage(state: GameState): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, serializeSave(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadFromLocalStorage(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    return deserializeSave(raw);
  } catch {
    return null;
  }
}

export function clearLocalStorage(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
