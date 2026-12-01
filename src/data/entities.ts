import type { EntityMap } from '../types';

/** Données de démonstration des entités du département. */
export const entitySeed: EntityMap = {
  years: [
    { id: 'y1', label: '2026-2027', start: '2026-09-01', end: '2027-07-31', current: true },
    { id: 'y0', label: '2025-2026', start: '2025-09-01', end: '2026-07-31', current: false },
  ],
  semesters: [
    { id: 's1', name: 'Semestre 1', yearId: 'y1', start: '2026-09-01', end: '2027-01-31' },
    { id: 's2', name: 'Semestre 2', yearId: 'y1', start: '2027-02-01', end: '2027-06-30' },
  ],
  levels: [
    { id: 'l1', name: 'L1', parcours: 'Tronc commun' },
    { id: 'l2', name: 'L2', parcours: 'Tronc commun' },
    { id: 'l3', name: 'L3 IG', parcours: 'Génie logiciel' },
    { id: 'm1', name: 'M1', parcours: 'Data science' },
  ],
  groups: [
    { id: 'g1', name: 'L3 IG · Groupe A', levelId: 'l3', semesterId: 's1' },
    { id: 'g2', name: 'L3 IG · Groupe B', levelId: 'l3', semesterId: 's1' },
    { id: 'g3', name: 'L2 · Groupe A', levelId: 'l2', semesterId: 's1' },
  ],
  teachers: [
    { id: 't1', matricule: 'ENS-0042', name: 'Dr. Benali Yasmine', email: 'benali@univ.dz', speciality: 'Systèmes distribués' },
    { id: 't2', matricule: 'ENS-0051', name: 'Pr. Haddad Karim', email: 'haddad@univ.dz', speciality: 'Bases de données' },
    { id: 't3', matricule: 'ENS-0060', name: 'M. Kaci Anis', email: 'kaci@univ.dz', speciality: 'Réseaux' },
  ],
  students: [
    { id: 'st1', matricule: 'E2024001', name: 'Sara Ben Ali', email: 'sara.benali@univ.dz', levelId: 'l3', speciality: 'Génie logiciel', groupId: 'g1' },
    { id: 'st2', matricule: 'E2024002', name: 'Youcef Amrani', email: 'youcef.amrani@univ.dz', levelId: 'l2', speciality: 'Tronc commun', groupId: 'g3' },
  ],
  modules: [
    { id: 'm1', code: 'INF301', name: 'Algorithmique avancée', semesterId: 's1', teacherId: 't1', status: 'Actif' },
    { id: 'm2', code: 'INF302', name: 'Systèmes distribués', semesterId: 's2', teacherId: 't1', status: 'En préparation' },
    { id: 'm3', code: 'INF215', name: 'Réseaux informatiques', semesterId: 's1', teacherId: 't3', status: 'Archivé' },
    { id: 'm4', code: 'INF214', name: 'Bases de données', semesterId: 's1', teacherId: 't2', status: 'Actif' },
  ],
  rooms: [
    { id: 'r1', name: 'Amphi A', capacity: 240, location: 'Bloc A, rez-de-chaussée' },
    { id: 'r2', name: 'Labo 3', capacity: 32, location: 'Bloc C, 1er étage' },
    { id: 'r3', name: 'Salle 204', capacity: 60, location: 'Bloc B, 2e étage' },
  ],
};
