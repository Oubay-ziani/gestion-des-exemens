import { hashPassword, randomHex } from './crypto';
import type { AuthState, LoginResult, PublicUser, Role, StoredUser } from '../types';

export const MAX_ATTEMPTS = 5;
export const LOCK_MS = 10 * 60_000; // verrouillage 10 minutes après 5 échecs
export const RESET_MS = 30 * 60_000; // lien valable 30 minutes

/** Vérifie la forme des données enregistrées (évite d’utiliser d’anciens comptes incompatibles). */
export function isAuthState(x: unknown): x is AuthState {
  if (!x || typeof x !== 'object') return false;
  const s = x as Partial<AuthState>;
  return Array.isArray(s.users) && s.users.every((u) => typeof u.username === 'string' && typeof u.email === 'string' && typeof u.passwordHash === 'string') && typeof s.attempts === 'object' && typeof s.resets === 'object';
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const emailValid = (email: string): boolean => EMAIL.test(email.trim());

/** Longueur du mot de passe : 8 à 128 caractères (comme le schéma d’inscription). */
export function passwordErrors(pw: string): string[] {
  if (pw.length < 8) return ['Le mot de passe doit contenir au moins 8 caractères.'];
  if (pw.length > 128) return ['Le mot de passe ne doit pas dépasser 128 caractères.'];
  return [];
}

export const toPublic = ({ salt: _salt, passwordHash: _hash, ...rest }: StoredUser): PublicUser => rest;

const low = (s: string) => s.trim().toLowerCase();

/**
 * Recherche un compte par nom d’utilisateur ou par courriel.
 * Un identifiant contenant « @ » est un courriel ; sinon c’est le nom d’utilisateur.
 */
export const findByIdentifier = (state: AuthState, identifier: string): StoredUser | undefined => {
  const key = low(identifier);
  return state.users.find((u) => (key.includes('@') ? low(u.email) === key : low(u.username) === key));
};

/**
 * Connexion avec nom d’utilisateur (ou courriel) et mot de passe.
 * Le rôle vient du compte. Erreurs : identifiants incorrects (sans précision), compte en attente,
 * verrouillage après 5 échecs pendant 10 minutes (même avec le bon mot de passe).
 */
export async function attemptLogin(
  state: AuthState,
  identifier: string,
  password: string,
  now: number,
): Promise<{ state: AuthState; result: LoginResult }> {
  const key = low(identifier);
  const current = state.attempts[key] ?? { count: 0 };

  if (current.lockedUntil && current.lockedUntil > now) {
    return { state, result: { ok: false, reason: 'locked', minutes: Math.ceil((current.lockedUntil - now) / 60_000) } };
  }

  const user = findByIdentifier(state, identifier);
  const passwordOk = user ? (await hashPassword(password, user.salt)) === user.passwordHash : false;

  if (!user || !passwordOk) {
    const count = current.count + 1;
    const lockedUntil = count >= MAX_ATTEMPTS ? now + LOCK_MS : undefined;
    const next = { ...state, attempts: { ...state.attempts, [key]: { count: lockedUntil ? 0 : count, lockedUntil } } };
    if (lockedUntil) return { state: next, result: { ok: false, reason: 'locked', minutes: 10 } };
    return { state: next, result: { ok: false, reason: 'invalid' } };
  }

  const nextState = { ...state, attempts: { ...state.attempts, [key]: { count: 0 } } };
  if (user.status === 'en_attente') return { state: nextState, result: { ok: false, reason: 'pending' } };
  return { state: nextState, result: { ok: true, user: toPublic(user) } };
}

/* ---------- Inscription : mêmes contraintes que le schéma serveur ---------- */

export interface SignupInput {
  matricule: string;
  code: string;
  username: string;
  email: string;
  password: string;
  confirm_password: string;
}

export type SignupErrors = Partial<Record<keyof SignupInput, string>>;

const inRange = (v: string, min: number, max: number) => v.length >= min && v.length <= max;

/**
 * Validation de l’inscription, identique au schéma :
 * matricule 1–50 · code 1–255 · username 3–100 · email valide · password 8–128 · confirm_password identique.
 */
export function validateSignup(state: AuthState, input: SignupInput): SignupErrors {
  const e: SignupErrors = {};
  if (!inRange(input.matricule, 1, 50)) e.matricule = 'Le matricule doit contenir entre 1 et 50 caractères.';
  else if (state.users.some((u) => low(u.matricule) === low(input.matricule))) e.matricule = 'Ce matricule est déjà enregistré.';

  if (!inRange(input.code, 1, 255)) e.code = 'Le code doit contenir entre 1 et 255 caractères.';

  if (!inRange(input.username, 3, 100)) e.username = 'Le nom d’utilisateur doit contenir entre 3 et 100 caractères.';
  else if (input.username.includes('@')) e.username = 'Le nom d’utilisateur ne peut pas contenir « @ ».';
  else if (state.users.some((u) => low(u.username) === low(input.username))) e.username = 'Ce nom d’utilisateur est déjà pris.';

  if (!emailValid(input.email)) e.email = 'Adresse courriel invalide.';
  else if (state.users.some((u) => low(u.email) === low(input.email))) e.email = 'Un compte existe déjà avec cette adresse.';

  if (!inRange(input.password, 8, 128)) e.password = 'Le mot de passe doit contenir entre 8 et 128 caractères.';
  if (input.confirm_password !== input.password) e.confirm_password = 'Les mots de passe ne correspondent pas.';
  else if (!inRange(input.confirm_password, 8, 128)) e.confirm_password = 'Le mot de passe doit contenir entre 8 et 128 caractères.';
  return e;
}

/** Crée un compte « en attente » : il ne peut pas se connecter tant que l’administrateur ne l’a pas validé. */
export async function signup(state: AuthState, input: SignupInput): Promise<{ state: AuthState; errors: SignupErrors }> {
  const errors = validateSignup(state, input);
  if (Object.keys(errors).length) return { state, errors };
  const salt = randomHex(16);
  const user: StoredUser = {
    id: `u${Date.now().toString(36)}`,
    name: input.username.trim(),
    username: input.username.trim(),
    code: input.code.trim(),
    matricule: input.matricule.trim(),
    email: input.email.trim(),
    role: 'etudiant', // rôle provisoire : l’administrateur le confirme à la validation
    department: 'Informatique',
    speciality: 'À renseigner',
    status: 'en_attente',
    salt,
    passwordHash: await hashPassword(input.password, salt),
  };
  return { state: { ...state, users: [...state.users, user] }, errors: {} };
}

/* ---------- Validation des comptes par l’administrateur ---------- */

export function approveAccount(state: AuthState, id: string, role: Role): AuthState {
  return { ...state, users: state.users.map((u) => (u.id === id ? { ...u, status: 'actif', role } : u)) };
}

export function rejectAccount(state: AuthState, id: string): AuthState {
  return { ...state, users: state.users.filter((u) => u.id !== id) };
}

/* ---------- Mot de passe ---------- */

export async function changePassword(
  state: AuthState,
  userId: string,
  current: string,
  next: string,
  confirm: string,
): Promise<{ state: AuthState; error?: 'current' | 'length' | 'confirm' }> {
  const user = state.users.find((u) => u.id === userId);
  if (!user) return { state, error: 'current' };
  if ((await hashPassword(current, user.salt)) !== user.passwordHash) return { state, error: 'current' };
  if (passwordErrors(next).length) return { state, error: 'length' };
  if (next !== confirm) return { state, error: 'confirm' };
  const salt = randomHex(16);
  const passwordHash = await hashPassword(next, salt);
  return { state: { ...state, users: state.users.map((u) => (u.id === userId ? { ...u, salt, passwordHash } : u)) } };
}

/* ---------- Réinitialisation ---------- */

/** Demande par nom d’utilisateur ou courriel. Le jeton n’est retourné que si le compte existe. */
export function requestReset(state: AuthState, identifier: string, now: number): { state: AuthState; token?: string } {
  const user = findByIdentifier(state, identifier);
  if (!user) return { state };
  const token = randomHex(24);
  return { state: { ...state, resets: { ...state.resets, [token]: { email: user.email, expires: now + RESET_MS } } }, token };
}

export async function resetPassword(
  state: AuthState,
  token: string,
  password: string,
  confirm: string,
  now: number,
): Promise<{ state: AuthState; error?: 'token' | 'expired' | 'policy' | 'confirm' }> {
  const entry = state.resets[token];
  if (!entry) return { state, error: 'token' };
  if (entry.expires < now) return { state, error: 'expired' };
  if (passwordErrors(password).length) return { state, error: 'policy' };
  if (password !== confirm) return { state, error: 'confirm' };
  const salt = randomHex(16);
  const passwordHash = await hashPassword(password, salt);
  const users = state.users.map((u) => (u.email.toLowerCase() === entry.email.toLowerCase() ? { ...u, salt, passwordHash } : u));
  const resets = { ...state.resets };
  delete resets[token]; // jeton à usage unique
  const attempts = { ...state.attempts };
  delete attempts[entry.email.toLowerCase()];
  return { state: { ...state, users, resets, attempts } };
}
