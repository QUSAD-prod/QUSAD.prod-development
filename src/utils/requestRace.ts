export const months = ['may', 'june', 'july'] as const;
export type Month = typeof months[number];

// Времена подобраны для демонстрации, это не замеры реального сервиса.
export const latency = { may: 1900, june: 520, july: 850 };
type Query = { id: number; month: Month };
interface Race {
  selected: Query;
  before: Query;
  after: Query;
  pending: Query[];
  replies: Query[];
}
type Action = { type: 'start' | 'finish'; query: Query } | { type: 'reset' };

const first: Query = { id: 0, month: 'july' };
export const initialRace: Race = {
  selected: first, before: first, after: first, pending: [], replies: [],
};

export function raceReducer(state: Race, action: Action): Race {
  if (action.type === 'reset') return initialRace;
  const { query } = action;
  if (action.type === 'start') {
    return {
      ...state, selected: query,
      pending: [...state.pending, query],
      replies: state.pending.length ? state.replies : [],
    };
  }
  if (!state.pending.some((item) => item.id === query.id)) return state;
  return {
    ...state,
    before: query,
    after: query.id === state.selected.id ? query : state.after,
    pending: state.pending.filter((item) => item.id !== query.id),
    replies: [...state.replies.slice(-3), query],
  };
}
