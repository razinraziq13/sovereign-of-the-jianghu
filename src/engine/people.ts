import { prependHistory } from './history';
import { SEASONS } from './data';
import type { GameState } from './types';

export const PEOPLE = [
  { id: 'liu', name: 'Elder Liu', portrait: 'male_grandmaster', role: 'Outer court mentor', goal: 'Prepare his students for the next trial', task: 'Train Liu’s outer disciples', reply: 'A good teacher shows the student where to look. Will you lead a practice session?' },
  { id: 'qing', name: 'Master Qing', portrait: 'female_grandmaster', role: 'Scripture keeper', goal: 'Restore a damaged sword manual', task: 'Help Qing restore the manual', reply: 'The footwork is still legible. Try the sequence with me and we can recover the missing verse.' },
  { id: 'yue', name: 'Yue Jin', portrait: 'female_youth_unmarked', role: 'Medicine apprentice', goal: 'Build a practice for travelers', task: 'Help Yue prepare remedies', reply: 'I have enough for three travelers. Helping me prepare the next batch would keep the clinic open.' },
  { id: 'chen', name: 'Chen Wu', portrait: 'male_youth_unmarked', role: 'Escort apprentice', goal: 'Lead his first caravan', task: 'Drill with Chen’s escort', reply: 'We know the road. We could use a little practice holding formation.' },
  { id: 'zhen', name: 'Blade Zhen', portrait: 'male_youth_scar', role: 'Visiting swordsman', goal: 'Perfect a new guard', task: 'Spar with Blade Zhen', reply: 'I can hold the opening stance. The trouble begins when my opponent steps inside it.' },
  { id: 'shen', name: 'Sister Shen', portrait: 'female_youth_scar', role: 'Mountain guide', goal: 'Reopen the mist trail', task: 'Help Shen mark the trail', reply: 'Two markers have gone missing since winter. Walk with me and we can replace them.' },
] as const;

export type PersonId = (typeof PEOPLE)[number]['id'];
export type PersonAction = 'talk' | 'train' | 'help' | 'promise';
type PromiseStatus = 'open' | 'kept' | 'broken';
export interface PersonRecord {
  trust: number;
  lastActionSeason: number;
  promise?: { due: number; status: PromiseStatus };
  memories: { season: number; text: string }[];
}

export function seasonNumber(state: GameState): number {
  return state.calendar.year * 4 + state.calendar.seasonIndex;
}

export function seasonLabel(season: number): string {
  return `${SEASONS[season % 4]}, Year ${Math.floor(season / 4)}`;
}

export function personRecord(state: GameState, id: PersonId): PersonRecord {
  return state.people?.[id] ?? { trust: 0, lastActionSeason: -1, memories: [] };
}

export function recordPersonalEvent(state: GameState, text: string, id: string, category: 'life' | 'upper_realm' = 'life', milestone = false) {
  prependHistory(state, {
    id: `${seasonNumber(state)}-${id}-${Math.random().toString(36).slice(2, 9)}`,
    year: state.calendar.year, season: SEASONS[state.calendar.seasonIndex], age: state.cultivator.age,
    category, summary: text, milestone,
  });
}

function remember(state: GameState, record: PersonRecord, text: string) {
  record.memories = [{ season: seasonNumber(state), text }, ...record.memories].slice(0, 12);
}

export function interactWithPerson(input: GameState, id: PersonId, action: PersonAction): GameState {
  const person = PEOPLE.find((candidate) => candidate.id === id);
  if (!person || !input.cultivator.alive) return input;
  const prior = personRecord(input, id);
  const now = seasonNumber(input);
  if (action === 'talk' && prior.memories.length) return input;
  if (action === 'promise' && prior.promise?.status === 'open') return input;
  const spendsAction = action === 'train' || action === 'help';
  if (spendsAction && (input.calendar.actionsRemaining <= 0 || prior.lastActionSeason === now)) return input;
  if (action === 'help' && input.cultivator.spiritStones < 40) return input;

  const next = structuredClone(input);
  const record = personRecord(next, id);
  (next.people ??= {})[id] = record;
  if (action === 'talk') {
    remember(next, record, `Met ${person.name} at the Stronghold.`);
  } else if (action === 'promise') {
    record.promise = { due: now + 1, status: 'open' };
    remember(next, record, `Promised to help by the end of ${seasonLabel(now + 1)}.`);
  } else {
    next.calendar.actionsRemaining -= 1;
    record.lastActionSeason = now;
    if (action === 'help') next.cultivator.spiritStones -= 40;
    record.trust = Math.min(100, record.trust + (action === 'help' ? 12 : 8));
    remember(next, record, `${person.name} remembers your help: ${person.task.toLowerCase()}.`);
    if (record.promise?.status === 'open') {
      record.promise.status = 'kept';
      record.trust = Math.min(100, record.trust + 10);
      const message = `Kept a promise to ${person.name}. ${person.goal}.`;
      remember(next, record, message);
      recordPersonalEvent(next, message, person.id);
    }
  }
  return next;
}

export function closePersonalRelationships(state: GameState) {
  for (const record of Object.values(state.people ?? {})) {
    if (!record) continue;
    record.trust = 0;
    record.lastActionSeason = -1;
    delete record.promise;
  }
}

export function promisesDueThisSeason(state: GameState) {
  return PEOPLE.filter(person => {
    const promise = state.people?.[person.id]?.promise;
    return promise?.status === 'open' && promise.due <= seasonNumber(state);
  });
}

export function settlePromises(state: GameState) {
  for (const person of PEOPLE) {
    const record = state.people?.[person.id];
    if (!record || record.promise?.status !== 'open' || record.promise.due >= seasonNumber(state)) continue;
    record.promise.status = 'broken';
    record.trust = Math.max(-100, record.trust - 20);
    const message = `Missed the deadline for your promise to ${person.name}.`;
    remember(state, record, message);
    recordPersonalEvent(state, message, person.id);
  }
}
