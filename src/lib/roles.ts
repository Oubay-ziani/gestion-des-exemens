import type { Role } from '../types';

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrateur',
  enseignant: 'Enseignant',
  etudiant: 'Étudiant',
};

/** Page d’accueil selon le profil (redirection après connexion). */
export const homeFor = (role: Role): string => {
  if (role === 'admin') return '/admin';
  if (role === 'enseignant') return '/enseignant';
  return '/etudiant';
};
