import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { entitySeed } from '../data/entities';
import { toItem, usageCount, validateRecord, type Errors, type ImportPlan, type Row } from '../lib/records';
import type { EntityKey, EntityMap, Item } from '../types';

const KEY = 'planexam-tp4.data.v1';

function load(): EntityMap {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as EntityMap;
  } catch {
    /* données illisibles : on repart des données de démonstration */
  }
  return entitySeed;
}

type SaveResult = { ok: true } | { ok: false; errors: Errors };
type RemoveResult = { ok: true } | { ok: false; message: string };

interface DataApi {
  data: EntityMap;
  /** Ajoute (sans editingId) ou modifie un élément. Valide avant d’enregistrer. */
  save: (entity: EntityKey, values: Record<string, string | boolean>, editingId?: string) => SaveResult;
  remove: (entity: EntityKey, id: string) => RemoveResult;
  importPlan: (entity: EntityKey, plan: ImportPlan) => number;
}

const DataContext = createContext<DataApi | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<EntityMap>(load);

  const commit = useCallback((next: EntityMap) => {
    setData(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* stockage indisponible : les données restent en mémoire */
    }
  }, []);

  const save = useCallback<DataApi['save']>(
    (entity, values, editingId) => {
      const errors = validateRecord(entity, values, data, editingId);
      if (Object.keys(errors).length) return { ok: false, errors };
      const id = editingId ?? `${entity}-${Date.now().toString(36)}`;
      const item = toItem(entity, values, id);
      const current = data[entity] as unknown as Array<Row & Item>;
      let list = editingId ? current.map((i) => (i.id === id ? item : i)) : [...current, item];
      // Une seule année universitaire peut être marquée « en cours ».
      if (entity === 'years' && item.current === true) {
        list = list.map((y) => (y.id === id ? y : { ...y, current: false }));
      }
      commit({ ...data, [entity]: list } as EntityMap);
      return { ok: true };
    },
    [data, commit],
  );

  const remove = useCallback<DataApi['remove']>(
    (entity, id) => {
      const used = usageCount(data, entity, id);
      if (used > 0) return { ok: false, message: `Suppression impossible : cet élément est utilisé par ${used} autre(s) élément(s).` };
      commit({ ...data, [entity]: (data[entity] as unknown as Item[]).filter((i) => i.id !== id) } as EntityMap);
      return { ok: true };
    },
    [data, commit],
  );

  const importPlan = useCallback<DataApi['importPlan']>(
    (entity, plan) => {
      const items = plan.valid.map((v) => v.item);
      commit({ ...data, [entity]: [...(data[entity] as unknown as Item[]), ...items] } as EntityMap);
      return items.length;
    },
    [data, commit],
  );

  const api = useMemo<DataApi>(() => ({ data, save, remove, importPlan }), [data, save, remove, importPlan]);
  return <DataContext.Provider value={api}>{children}</DataContext.Provider>;
}

export function useData(): DataApi {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData doit être utilisé dans DataProvider');
  return ctx;
}
