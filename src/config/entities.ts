import type { EntityKey, EntityMap, Item } from '../types';

export type FieldType = 'text' | 'email' | 'number' | 'date' | 'checkbox' | 'select' | 'ref';

export interface FieldSpec {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  /** La valeur doit être unique dans l’entité (comparaison sans accents ni casse). */
  unique?: boolean;
  /** Pour type « select ». */
  options?: { value: string; label: string }[];
  /** Pour type « ref » : entité liée. */
  ref?: EntityKey;
  /** Pour type « ref » : le choix est limité aux éléments dont refField = valeur du champ filterBy. */
  filterBy?: string;
  refField?: string;
  min?: number;
  pattern?: RegExp;
  patternHint?: string;
  placeholder?: string;
  hint?: string;
  /** Autres noms acceptés dans un fichier d’import. */
  aliases?: string[];
}

export interface Column {
  label: string;
  render: (item: Item & Record<string, unknown>, data: EntityMap) => React.ReactNode;
}

export interface EntityConfig {
  key: EntityKey;
  title: string;
  singular: string;
  intro: string;
  fields: FieldSpec[];
  columns: Column[];
  labelOf: (item: Item & Record<string, unknown>, data: EntityMap) => string;
  /** Peut être importé depuis un fichier CSV. */
  importable: boolean;
}

const STATUS_OPTIONS = [
  { value: 'Actif', label: 'Actif' },
  { value: 'En préparation', label: 'En préparation' },
  { value: 'Archivé', label: 'Archivé' },
];

const find = <T extends Item>(list: T[], id: unknown): T | undefined => list.find((i) => i.id === id);

export const ENTITIES: Record<EntityKey, EntityConfig> = {
  years: {
    key: 'years',
    title: 'Années universitaires',
    singular: 'année universitaire',
    intro: 'Définissez l’année en cours. Une seule année peut être marquée comme en cours.',
    importable: false,
    fields: [
      { key: 'label', label: 'Année universitaire', type: 'text', required: true, unique: true, placeholder: '2026-2027', pattern: /^\d{4}-\d{4}$/, patternHint: 'Format attendu : 2026-2027' },
      { key: 'start', label: 'Date de début', type: 'date', required: true },
      { key: 'end', label: 'Date de fin', type: 'date', required: true },
      { key: 'current', label: 'Année en cours', type: 'checkbox' },
    ],
    columns: [
      { label: 'Année', render: (i) => String(i.label) },
      { label: 'Début', render: (i) => String(i.start) },
      { label: 'Fin', render: (i) => String(i.end) },
      { label: 'Statut', render: (i) => (i.current ? 'En cours' : 'Archivée') },
    ],
    labelOf: (i) => String(i.label),
  },

  semesters: {
    key: 'semesters',
    title: 'Semestres',
    singular: 'semestre',
    intro: 'Chaque semestre appartient à une année universitaire.',
    importable: false,
    fields: [
      { key: 'name', label: 'Nom du semestre', type: 'text', required: true, placeholder: 'Semestre 1' },
      { key: 'yearId', label: 'Année universitaire', type: 'ref', ref: 'years', required: true },
      { key: 'start', label: 'Date de début', type: 'date', required: true },
      { key: 'end', label: 'Date de fin', type: 'date', required: true },
    ],
    columns: [
      { label: 'Semestre', render: (i) => String(i.name) },
      { label: 'Année', render: (i, d) => find(d.years, i.yearId)?.label ?? '—' },
      { label: 'Période', render: (i) => `${i.start} → ${i.end}` },
    ],
    labelOf: (i) => String(i.name),
  },

  levels: {
    key: 'levels',
    title: 'Niveaux et parcours',
    singular: 'niveau',
    intro: 'Les niveaux (L1, L2, L3 IG, M1…) et leur parcours ou spécialité.',
    importable: false,
    fields: [
      { key: 'name', label: 'Niveau', type: 'text', required: true, unique: true, placeholder: 'L3 IG' },
      { key: 'parcours', label: 'Parcours', type: 'text', required: true, placeholder: 'Génie logiciel' },
    ],
    columns: [
      { label: 'Niveau', render: (i) => String(i.name) },
      { label: 'Parcours', render: (i) => String(i.parcours) },
    ],
    labelOf: (i) => String(i.name),
  },

  groups: {
    key: 'groups',
    title: 'Groupes étudiants',
    singular: 'groupe',
    intro: 'Un groupe est rattaché à un niveau et à un semestre.',
    importable: false,
    fields: [
      { key: 'name', label: 'Nom du groupe', type: 'text', required: true, unique: true, placeholder: 'L3 IG · Groupe A' },
      { key: 'levelId', label: 'Niveau', type: 'ref', ref: 'levels', required: true },
      { key: 'semesterId', label: 'Semestre', type: 'ref', ref: 'semesters', required: true },
    ],
    columns: [
      { label: 'Groupe', render: (i) => String(i.name) },
      { label: 'Niveau', render: (i, d) => find(d.levels, i.levelId)?.name ?? '—' },
      { label: 'Semestre', render: (i, d) => find(d.semesters, i.semesterId)?.name ?? '—' },
    ],
    labelOf: (i) => String(i.name),
  },

  teachers: {
    key: 'teachers',
    title: 'Enseignants',
    singular: 'enseignant',
    intro: 'Les enseignants peuvent être responsables de modules.',
    importable: false,
    fields: [
      { key: 'matricule', label: 'Matricule', type: 'text', required: true, unique: true, placeholder: 'ENS-0042', pattern: /^[A-Za-z0-9-]{5,15}$/, patternHint: '5 à 15 caractères : lettres, chiffres, tirets' },
      { key: 'name', label: 'Nom complet', type: 'text', required: true, placeholder: 'Dr. Benali Yasmine' },
      { key: 'email', label: 'Courriel', type: 'email', required: true, unique: true, placeholder: 'prenom.nom@univ.dz' },
      { key: 'speciality', label: 'Spécialité', type: 'text', required: true, placeholder: 'Systèmes distribués' },
    ],
    columns: [
      { label: 'Matricule', render: (i) => String(i.matricule) },
      { label: 'Nom', render: (i) => String(i.name) },
      { label: 'Courriel', render: (i) => String(i.email) },
      { label: 'Spécialité', render: (i) => String(i.speciality) },
    ],
    labelOf: (i) => String(i.name),
  },

  students: {
    key: 'students',
    title: 'Étudiants',
    singular: 'étudiant',
    intro: 'Chaque étudiant a un niveau, une spécialité et un groupe. Le groupe proposé dépend du niveau choisi.',
    importable: true,
    fields: [
      { key: 'matricule', label: 'Matricule', type: 'text', required: true, unique: true, placeholder: 'E2024001', pattern: /^[A-Za-z0-9-]{5,15}$/, patternHint: '5 à 15 caractères : lettres, chiffres, tirets' },
      { key: 'name', label: 'Nom complet', type: 'text', required: true, placeholder: 'Sara Ben Ali' },
      { key: 'email', label: 'Courriel', type: 'email', required: true, unique: true, placeholder: 'prenom.nom@univ.dz' },
      { key: 'levelId', label: 'Niveau', type: 'ref', ref: 'levels', required: true, aliases: ['niveau'] },
      { key: 'speciality', label: 'Spécialité', type: 'text', required: true, placeholder: 'Génie logiciel', aliases: ['specialite'] },
      { key: 'groupId', label: 'Groupe', type: 'ref', ref: 'groups', required: true, filterBy: 'levelId', refField: 'levelId', aliases: ['groupe'], hint: 'Choisissez d’abord le niveau.' },
    ],
    columns: [
      { label: 'Matricule', render: (i) => String(i.matricule) },
      { label: 'Nom', render: (i) => String(i.name) },
      { label: 'Niveau', render: (i, d) => find(d.levels, i.levelId)?.name ?? '—' },
      { label: 'Spécialité', render: (i) => String(i.speciality) },
      { label: 'Groupe', render: (i, d) => find(d.groups, i.groupId)?.name ?? '—' },
    ],
    labelOf: (i) => String(i.name),
  },

  modules: {
    key: 'modules',
    title: 'Modules',
    singular: 'module',
    intro: 'Un module a un nom, un code, un semestre et un enseignant responsable.',
    importable: true,
    fields: [
      { key: 'code', label: 'Code', type: 'text', required: true, unique: true, placeholder: 'INF301' },
      { key: 'name', label: 'Nom du module', type: 'text', required: true, placeholder: 'Algorithmique avancée', aliases: ['nom'] },
      { key: 'semesterId', label: 'Semestre', type: 'ref', ref: 'semesters', required: true },
      { key: 'teacherId', label: 'Enseignant responsable', type: 'ref', ref: 'teachers', required: true, aliases: ['enseignant'] },
      { key: 'status', label: 'Statut', type: 'select', required: true, options: STATUS_OPTIONS },
    ],
    columns: [
      { label: 'Code', render: (i) => String(i.code) },
      { label: 'Module', render: (i) => String(i.name) },
      { label: 'Semestre', render: (i, d) => find(d.semesters, i.semesterId)?.name ?? '—' },
      { label: 'Enseignant', render: (i, d) => find(d.teachers, i.teacherId)?.name ?? '—' },
      { label: 'Statut', render: (i) => String(i.status) },
    ],
    labelOf: (i) => `${i.code} · ${i.name}`,
  },

  rooms: {
    key: 'rooms',
    title: 'Salles',
    singular: 'salle',
    intro: 'Une salle a un nom, une capacité et une localisation.',
    importable: true,
    fields: [
      { key: 'name', label: 'Nom de la salle', type: 'text', required: true, unique: true, placeholder: 'Amphi A', aliases: ['nom'] },
      { key: 'capacity', label: 'Capacité', type: 'number', required: true, min: 1, placeholder: '60' },
      { key: 'location', label: 'Localisation', type: 'text', required: true, placeholder: 'Bloc B, 2e étage' },
    ],
    columns: [
      { label: 'Salle', render: (i) => String(i.name) },
      { label: 'Capacité', render: (i) => `${i.capacity} places` },
      { label: 'Localisation', render: (i) => String(i.location) },
    ],
    labelOf: (i) => String(i.name),
  },
};

export const ENTITY_ORDER: EntityKey[] = ['years', 'semesters', 'levels', 'groups', 'teachers', 'students', 'modules', 'rooms'];
