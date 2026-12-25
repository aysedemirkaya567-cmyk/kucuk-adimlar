import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AppState, Goal, Observation, RoutineStep, ScheduleItem, Setting, TokenEvent } from './types';
import { createInitialState, emptyChecklist, uid } from './data/mock';

const KEY = 'kucuk-adimlar-v1';

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed.version === 5) {
        // Eski "kendi sesimle övgü" denemesinin kayıtları artık ayrı ses deposunda tutuluyor
        const st = parsed.settings as unknown as Record<string, unknown>;
        delete st.praiseClips;
        delete st.customPraise;
        return parsed;
      }
    }
  } catch {
    /* bozuk veri — örnek veriye dön */
  }
  return createInitialState();
}

export const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

function useStoreValue() {
  const [state, setState] = useState<AppState>(load);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      setStorageWarning(null);
    } catch {
      setStorageWarning('Tarayıcı depolama alanı doldu. Bazı sesli notlar kaydedilemeyebilir; eski sesli notları silmeyi deneyin.');
    }
  }, [state]);

  // Başka sekmede (ör. veli görünümü) yapılan değişiklikleri al — okul/ev senkron simülasyonu
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue) {
        try {
          setState(JSON.parse(e.newValue));
        } catch {
          /* yok say */
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const update = useCallback((fn: (s: AppState) => AppState) => setState((s) => fn(s)), []);

  const actions = useMemo(
    () => ({
      selectChild: (id: string) => update((s) => ({ ...s, selectedChildId: id })),
      setConsent: (childId: string, audio: boolean) =>
        update((s) => ({
          ...s,
          children: s.children.map((c) =>
            c.id === childId ? { ...c, consent: { audio, date: audio ? new Date().toISOString() : undefined } } : c,
          ),
        })),

      addObservation: (o: Omit<Observation, 'id' | 'at'>) =>
        update((s) => ({ ...s, observations: [{ ...o, id: uid(), at: new Date().toISOString() }, ...s.observations] })),
      updateObservation: (id: string, patch: Partial<Observation>) =>
        update((s) => ({ ...s, observations: s.observations.map((o) => (o.id === id ? { ...o, ...patch } : o)) })),
      deleteObservation: (id: string) => update((s) => ({ ...s, observations: s.observations.filter((o) => o.id !== id) })),

      setGoal: (childId: string, g: Pick<Goal, 'title' | 'icon' | 'target' | 'reward' | 'praise' | 'praiseParent'>) =>
        update((s) => {
          const existing = s.goals.find((x) => x.childId === childId);
          if (existing) {
            const changed = existing.title !== g.title;
            return {
              ...s,
              goals: s.goals.map((x) =>
                x.childId === childId ? { ...x, ...g, round: changed ? x.round + 1 : x.round } : x,
              ),
            };
          }
          return { ...s, goals: [...s.goals, { ...g, id: uid(), childId, round: 1 }] };
        }),
      addToken: (goal: Goal, setting: Setting): TokenEvent => {
        const t: TokenEvent = { id: uid(), childId: goal.childId, goalId: goal.id, round: goal.round, setting, at: new Date().toISOString() };
        update((s) => ({ ...s, tokens: [...s.tokens, t] }));
        return t;
      },
      undoToken: (id: string) => update((s) => ({ ...s, tokens: s.tokens.filter((t) => t.id !== id) })),
      newRound: (goalId: string) =>
        update((s) => ({ ...s, goals: s.goals.map((g) => (g.id === goalId ? { ...g, round: g.round + 1 } : g)) })),

      setSchedule: (items: ScheduleItem[]) => update((s) => ({ ...s, schedule: items })),
      setRoutines: (routines: AppState['routines']) => update((s) => ({ ...s, routines })),
      setRoutineSteps: (routineId: string, steps: RoutineStep[]) =>
        update((s) => ({ ...s, routines: s.routines.map((r) => (r.id === routineId ? { ...r, steps } : r)) })),

      updateChecklist: (childId: string, fn: (c: ReturnType<typeof emptyChecklist>) => ReturnType<typeof emptyChecklist>) =>
        update((s) => ({
          ...s,
          checklists: { ...s.checklists, [childId]: { ...fn(s.checklists[childId] ?? emptyChecklist()), updatedAt: new Date().toISOString() } },
        })),

      setSettings: (patch: Partial<AppState['settings']>) => update((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
      resetDemo: () => setState(createInitialState()),
    }),
    [update],
  );

  return { state, actions, storageWarning };
}

type Store = ReturnType<typeof useStoreValue>;
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue();
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('StoreProvider eksik');
  return v;
}

/** Bir hedefin mevcut turundaki markalar */
export function roundTokens(tokens: TokenEvent[], goal?: Goal) {
  if (!goal) return [];
  return tokens.filter((t) => t.goalId === goal.id && t.round === goal.round);
}
