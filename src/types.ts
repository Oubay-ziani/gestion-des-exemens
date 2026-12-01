export type Role = 'admin' | 'enseignant' | 'etudiant';
export type AccountStatus = 'actif' | 'en_attente';

export interface StoredUser {
  id: string;
  name: string;
  username: string;
  code: string;
  matricule: string;
  email: string;
  role: Role;
  department: string;
  speciality: string;
  status: AccountStatus;
  salt: string;
  passwordHash: string;
}

export type PublicUser = Omit<StoredUser, 'salt' | 'passwordHash'>;

export interface AuthState {
  users: StoredUser[];
  attempts: Record<string, { count: number; lockedUntil?: number }>;
  resets: Record<string, { email: string; expires: number }>;
}

export type LoginResult =
  | { ok: true; user: PublicUser }
  | { ok: false; reason: 'invalid' | 'pending' | 'locked'; minutes?: number };

/* ---------- Entités de base du département (TP4) ---------- */

export interface AcademicYear { id: string; label: string; start: string; end: string; current: boolean }
export interface Semester { id: string; name: string; yearId: string; start: string; end: string }
export interface Level { id: string; name: string; parcours: string }
export interface Group { id: string; name: string; levelId: string; semesterId: string }
export interface Teacher { id: string; matricule: string; name: string; email: string; speciality: string }
export interface Student { id: string; matricule: string; name: string; email: string; levelId: string; speciality: string; groupId: string }
export type ModuleStatus = 'Actif' | 'En préparation' | 'Archivé';
export interface Module { id: string; code: string; name: string; semesterId: string; teacherId: string; status: ModuleStatus }
export interface Room { id: string; name: string; capacity: number; location: string }

export interface EntityMap {
  years: AcademicYear[];
  semesters: Semester[];
  levels: Level[];
  groups: Group[];
  teachers: Teacher[];
  students: Student[];
  modules: Module[];
  rooms: Room[];
}

export type EntityKey = keyof EntityMap;
export interface Item { id: string }
