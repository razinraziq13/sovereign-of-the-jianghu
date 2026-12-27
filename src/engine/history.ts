import type { GameState, HistoryEntry } from './types';

// Routine activity should never push key events out of the chronicle.
export function prependHistory(state: GameState, entry: HistoryEntry) {
  let recent = 0;
  let milestones = 0;
  state.historyBook = [entry, ...state.historyBook].filter(item => item.milestone ? ++milestones <= 100 : ++recent <= 200);
}
