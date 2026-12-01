import type { AuthState, StoredUser } from '../types';

/**
 * Comptes de démonstration. Mot de passe pour tous : Demo2027!
 * Les empreintes sont calculées avec PBKDF2 (voir lib/crypto.ts).
 */
const account = (
  id: string, name: string, username: string, code: string, matricule: string, email: string, role: StoredUser['role'],
  speciality: string, salt: string, passwordHash: string, status: StoredUser['status'] = 'actif',
): StoredUser => ({ id, name, username, code, matricule, email, role, department: 'Informatique', speciality, status, salt, passwordHash });

export const seedState: AuthState = {
  users: [
    account('u1', 'Dr. Ahmed Belabid', 'admin', 'DIR-2027', 'ADM-0001', 'admin@univ.dz', 'admin', 'Administration', 'salt-chef-2027', 'c99c5b0605fd084b0a87823a346f5ee1324821218565fd89b85f3be38b610307'),
    account('u3', 'Dr. Benali Yasmine', 'benali.yasmine', 'ENS-2027', 'ENS-0042', 'benali@univ.dz', 'enseignant', 'Systèmes distribués', 'salt-ens-2027', '78bf729bd40970f0e6b567ad2198ca256c3879c4e3bb4022f48d8bcb85f27d37'),
    account('u4', 'Sara Ben Ali', 'sara.benali', 'L3IG-2027', 'E2024001', 'sara.benali@univ.dz', 'etudiant', 'Génie logiciel', 'salt-etu-2027', '2f27f0600fdc2a5ad131f64c60d09f6b823ea15f78cc386a800d7b0196ef6aed'),
    account('u5', 'Youcef Amrani', 'youcef.amrani', 'L2-2027', 'E2024002', 'youcef.amrani@univ.dz', 'etudiant', 'Tronc commun', 'salt-att-2027', '68b95694757c6c770ee0bd331cced64502d56e140d732d26f609e11eaa870e94', 'en_attente'),
  ],
  attempts: {},
  resets: {},
};
