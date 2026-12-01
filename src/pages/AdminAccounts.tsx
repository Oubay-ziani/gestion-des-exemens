import { useMemo, useState } from 'react';
import { Badge, Button, PageHeader, SelectField, Alert } from '../components/ui';
import { ROLE_LABELS } from '../lib/roles';
import { useAuth } from '../store/AuthContext';
import { useToast } from '../store/ToastContext';
import type { Role } from '../types';

const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: 'etudiant', label: ROLE_LABELS.etudiant },
  { value: 'enseignant', label: ROLE_LABELS.enseignant },
  { value: 'admin', label: ROLE_LABELS.admin },
];

/** Validation des inscriptions : l’administrateur choisit le profil puis valide, ou refuse. */
export function AdminAccounts() {
  const { accounts, approveAccount, rejectAccount } = useAuth();
  const toast = useToast();
  const [roles, setRoles] = useState<Record<string, Role>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const pending = useMemo(() => accounts.filter((a) => a.status === 'en_attente'), [accounts]);
  const active = useMemo(() => accounts.filter((a) => a.status === 'actif'), [accounts]);

  const approve = async (id: string, name: string) => {
    setBusy(id);
    await new Promise((r) => window.setTimeout(r, 300));
    approveAccount(id, roles[id] ?? 'etudiant');
    setBusy(null);
    toast.notify('ok', 'Compte validé', `${name} peut maintenant se connecter.`);
  };

  const reject = async (id: string, name: string) => {
    setBusy(id);
    await new Promise((r) => window.setTimeout(r, 300));
    rejectAccount(id);
    setBusy(null);
    toast.notify('info', 'Inscription refusée', `La demande de ${name} a été supprimée.`);
  };

  return (
    <>
      <PageHeader title="Comptes et validations" subtitle={`${pending.length} demande(s) en attente · ${active.length} compte(s) actif(s)`} />
      {pending.length > 0 && <div style={{ marginBottom: 16 }}><Alert tone="warn" title={`${pending.length} inscription(s) à valider`}>Choisissez le profil avant de valider.</Alert></div>}

      <section className="card" style={{ marginBottom: 16 }}>
        <h2>En attente de validation</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">Nom d’utilisateur</th><th scope="col">Courriel</th><th scope="col">Matricule</th><th scope="col">Code</th><th scope="col">Profil</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {pending.length === 0 && <tr><td colSpan={6} className="empty-cell">Aucune demande en attente.</td></tr>}
              {pending.map((a) => (
                <tr key={a.id}>
                  <td><strong>{a.username}</strong></td>
                  <td>{a.email}</td>
                  <td>{a.matricule}</td>
                  <td>{a.code}</td>
                  <td style={{ minWidth: 200 }}>
                    <SelectField label="Profil" value={roles[a.id] ?? 'etudiant'} onChange={(e) => setRoles((r) => ({ ...r, [a.id]: e.target.value as Role }))} options={ROLE_OPTIONS} />
                  </td>
                  <td className="row-actions">
                    <Button busy={busy === a.id} onClick={() => void approve(a.id, a.username)}>Valider</Button>
                    <Button variant="danger" disabled={busy === a.id} onClick={() => void reject(a.id, a.username)}>Refuser</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Comptes actifs</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">Nom d’utilisateur</th><th scope="col">Courriel</th><th scope="col">Profil</th></tr></thead>
            <tbody>
              {active.map((a) => (
                <tr key={a.id}>
                  <td><strong>{a.username}</strong></td>
                  <td>{a.email}</td>
                  <td><Badge tone="info">{ROLE_LABELS[a.role]}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
