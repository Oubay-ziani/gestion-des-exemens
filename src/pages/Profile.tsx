import { useState, type FormEvent } from 'react';
import { Alert, Badge, Button, Field, PageHeader } from '../components/ui';
import { ROLE_LABELS } from '../lib/roles';
import { useAuth, type ChangePasswordResult } from '../store/AuthContext';
import { useToast } from '../store/ToastContext';

const MESSAGES: Record<Exclude<ChangePasswordResult, 'ok'>, string> = {
  current: 'Le mot de passe actuel est incorrect.',
  length: 'Le nouveau mot de passe doit contenir entre 8 et 128 caractères.',
  confirm: 'Les deux nouveaux mots de passe ne correspondent pas.',
};

/** Profil de l’utilisateur connecté : informations et changement de mot de passe (tous profils). */
export function Profile() {
  const { user, changePassword } = useAuth();
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<Exclude<ChangePasswordResult, 'ok'> | null>(null);
  const [busy, setBusy] = useState(false);
  if (!user) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await changePassword(current, next, confirm);
    setBusy(false);
    if (res === 'ok') {
      setCurrent(''); setNext(''); setConfirm(''); setError(null);
      toast.notify('ok', 'Mot de passe modifié', 'Utilisez le nouveau mot de passe à votre prochaine connexion.');
    } else {
      setError(res);
      toast.notify('err', 'Modification impossible', MESSAGES[res]);
    }
  };

  return (
    <>
      <PageHeader title="Mon profil" subtitle="Vos informations et la sécurité de votre compte" />
      <div className="grid-2">
        <section className="card">
          <h2>Informations</h2>
          <dl className="details">
            <dt>Nom d’utilisateur</dt><dd>{user.username}</dd>
            <dt>Courriel</dt><dd>{user.email}</dd>
            <dt>Matricule</dt><dd>{user.matricule}</dd>
            <dt>Code</dt><dd>{user.code}</dd>
            <dt>Profil</dt><dd><Badge tone="info">{ROLE_LABELS[user.role]}</Badge></dd>
            <dt>Département</dt><dd>{user.department}</dd>
            <dt>Statut</dt><dd><Badge tone="ok">Compte actif</Badge></dd>
          </dl>
        </section>
        <section className="card">
          <h2>Changer le mot de passe</h2>
          <form onSubmit={submit} noValidate>
            {error && <div style={{ marginBottom: 14 }}><Alert tone="err" title="Modification impossible">{MESSAGES[error]}</Alert></div>}
            <Field label="Mot de passe actuel" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
            <Field label="Nouveau mot de passe" type="password" autoComplete="new-password" maxLength={128} value={next} onChange={(e) => setNext(e.target.value)} hint="8 à 128 caractères" required />
            <Field label="Confirmer le nouveau mot de passe" type="password" autoComplete="new-password" maxLength={128} value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
            <div className="form-actions"><Button type="submit" busy={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</Button></div>
          </form>
        </section>
      </div>
    </>
  );
}
