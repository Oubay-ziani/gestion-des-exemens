import { ENTITIES, type FieldSpec } from '../config/entities';
import type { EntityKey, EntityMap, Item } from '../types';

export type Row = Record<string, unknown>;
export type Errors = Record<string, string>;

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Minuscules, sans accents, espaces réduits : sert aux comparaisons et aux recherches. */
export const norm = (s: string): string =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

export const labelFor = (data: EntityMap, entity: EntityKey, id: string): string => {
  const item = (data[entity] as unknown as Array<Item & Row>).find((i) => i.id === id);
  return item ? ENTITIES[entity].labelOf(item, data) : '—';
};

/** Nombre d’éléments qui font référence à un élément (pour bloquer une suppression). */
export function usageCount(data: EntityMap, entity: EntityKey, id: string): number {
  let count = 0;
  for (const cfg of Object.values(ENTITIES)) {
    for (const f of cfg.fields) {
      if (f.type !== 'ref' || f.ref !== entity) continue;
      count += (data[cfg.key] as unknown as Array<Row>).filter((i) => i[f.key] === id).length;
    }
  }
  return count;
}

/**
 * Valide les valeurs saisies pour une entité.
 * `data` sert aux vérifications de références et d’unicité ; `editingId` exclut l’élément modifié.
 */
export function validateRecord(entity: EntityKey, values: Record<string, string | boolean>, data: EntityMap, editingId?: string): Errors {
  const cfg = ENTITIES[entity];
  const errors: Errors = {};
  const list = data[entity] as unknown as Array<Row & Item>;

  for (const f of cfg.fields as FieldSpec[]) {
    if (f.type === 'checkbox') continue;
    const raw = String(values[f.key] ?? '').trim();
    if (!raw) {
      if (f.required) errors[f.key] = 'Ce champ est obligatoire.';
      continue;
    }
    switch (f.type) {
      case 'email':
        if (!EMAIL.test(raw)) errors[f.key] = 'Adresse courriel invalide.';
        break;
      case 'number': {
        const n = Number(raw);
        if (!Number.isInteger(n) || n < (f.min ?? 0)) errors[f.key] = `Nombre entier supérieur ou égal à ${f.min ?? 0}.`;
        break;
      }
      case 'date':
        if (Number.isNaN(Date.parse(raw))) errors[f.key] = 'Date invalide.';
        break;
      case 'select':
        if (!f.options?.some((o) => o.value === raw)) errors[f.key] = 'Choix invalide.';
        break;
      case 'ref': {
        const target = (data[f.ref as EntityKey] as unknown as Array<Row & Item>).find((i) => i.id === raw);
        if (!target) {
          errors[f.key] = 'Élément introuvable. Choisissez une valeur dans la liste.';
          break;
        }
        if (f.filterBy) {
          const parent = String(values[f.filterBy] ?? '');
          if (parent && target[f.refField ?? ''] !== parent) errors[f.key] = 'Ce choix ne correspond pas au niveau sélectionné.';
        }
        break;
      }
    }
    if (!errors[f.key] && f.pattern && !f.pattern.test(raw)) errors[f.key] = f.patternHint ?? 'Format invalide.';
    if (!errors[f.key] && f.unique && list.some((i) => i.id !== editingId && norm(String(i[f.key] ?? '')) === norm(raw)))
      errors[f.key] = 'Cette valeur existe déjà.';
  }

  // Règle transversale : la date de fin suit la date de début.
  if (!errors.start && !errors.end && values.start && values.end && typeof values.start === 'string' && typeof values.end === 'string') {
    if (Date.parse(values.end) <= Date.parse(values.start)) errors.end = 'La date de fin doit être après la date de début.';
  }
  return errors;
}

/** Transforme des valeurs de formulaire en élément de base de données. */
export function toItem(entity: EntityKey, values: Record<string, string | boolean>, id: string): Row & Item {
  const item: Row & Item = { id };
  for (const f of ENTITIES[entity].fields) {
    const v = values[f.key];
    if (f.type === 'checkbox') item[f.key] = Boolean(v);
    else if (f.type === 'number') item[f.key] = Number(String(v ?? '').trim());
    else item[f.key] = String(v ?? '').trim();
  }
  return item;
}

/* ---------- Import de fichiers ---------- */

/** Associe un en-tête de fichier à un champ de l’entité (libellé, alias ou clé). */
export function fieldForHeader(entity: EntityKey, header: string): FieldSpec | undefined {
  const h = norm(header);
  return (ENTITIES[entity].fields as FieldSpec[]).find(
    (f) => norm(f.label) === h || norm(f.key) === h || (f.aliases ?? []).some((a) => norm(a) === h),
  );
}

/** Une valeur de référence peut être écrite avec son libellé (« L3 IG ») ou son identifiant. */
function resolveRefs(entity: EntityKey, values: Record<string, string>, data: EntityMap): Record<string, string> {
  const out = { ...values };
  for (const f of ENTITIES[entity].fields as FieldSpec[]) {
    if (f.type !== 'ref' || !out[f.key]) continue;
    const raw = out[f.key];
    const target = (data[f.ref as EntityKey] as unknown as Array<Row & Item>).find(
      (i) => i.id === raw || norm(ENTITIES[f.ref as EntityKey].labelOf(i, data)) === norm(raw),
    );
    if (target) out[f.key] = target.id;
  }
  return out;
}

export interface ImportPlan {
  missingColumns: string[];
  valid: { line: number; item: Row & Item }[];
  invalid: { line: number; values: Record<string, string>; errors: Errors }[];
}

/**
 * Prépare un import. Rien n’est enregistré ici : on valide chaque ligne
 * (y compris les doublons à l’intérieur du fichier) et on retourne le plan.
 */
export function planImport(entity: EntityKey, table: string[][], data: EntityMap): ImportPlan {
  const cfg = ENTITIES[entity];
  const [header = [], ...body] = table;
  const fields = header.map((h) => fieldForHeader(entity, h));
  const present = new Set(fields.filter(Boolean).map((f) => f!.key));
  const missingColumns = cfg.fields.filter((f) => f.required && !present.has(f.key)).map((f) => f.label);
  const plan: ImportPlan = { missingColumns, valid: [], invalid: [] };
  if (missingColumns.length) return plan;

  // Copie de travail : permet de détecter les doublons entre lignes du même fichier.
  const working: EntityMap = { ...data, [entity]: [...(data[entity] as unknown as Row[])] } as EntityMap;

  body.forEach((cells, index) => {
    const line = index + 2;
    if (cells.every((c) => c.trim() === '')) return;
    const raw: Record<string, string> = {};
    fields.forEach((f, j) => {
      if (f) raw[f.key] = (cells[j] ?? '').trim();
    });
    const values = resolveRefs(entity, raw, working);
    const errors = validateRecord(entity, values, working);
    if (Object.keys(errors).length) {
      plan.invalid.push({ line, values: raw, errors });
      return;
    }
    const item = toItem(entity, values, `${entity}-${Date.now()}-${index}`);
    (working[entity] as unknown as Row[]).push(item);
    plan.valid.push({ line, item });
  });
  return plan;
}
