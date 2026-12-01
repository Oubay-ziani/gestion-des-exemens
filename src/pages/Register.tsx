import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Field } from '../components/ui';
import type { SignupErrors, SignupInput } from '../lib/auth';
import { useAuth } from '../store/AuthContext';

const EMPTY: SignupInput = { matricule: '', code: '', username: '', email: '', password: '', confirm_password: '' };

export function Register() {
  const { signUp } = useAuth();
  const [form, setForm] = useState<SignupInput>(EMPTY);
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<SignupErrors>({});
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const update = (key: keyof SignupInput) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!accepted) return;
    setBusy(true);
    const errs = await signUp(form);
    setBusy(false);
    setErrors(errs);
    if (Object.keys(errs).length === 0) setDone(true);
  };

  if (done) {
    return (
      <div className="centered">
        <div className="card auth-card">
          <Alert tone="ok" title="Demande envoyée">Votre compte sera activé après validation par l’administrateur. Vous pourrez vous connecter ensuite.</Alert>
          <p style={{ marginTop: 16 }}><Link to="/connexion">Retour à la connexion</Link></p>
        </div>
      </div>
    );
  }

  return (
    <div className="centered">
      <form className="card auth-card" onSubmit={submit} noValidate>
        <h1 className="h1-sm">Créer un compte</h1>
        <p className="muted">Réservé aux étudiants et enseignants du département.</p>
        <Alert tone="warn" title="Inscription soumise à validation">L’administrateur valide chaque compte avant la première connexion.</Alert>
        <div style={{ marginTop: 16 }}>
          <Field label="Matricule" placeholder="E2024001" maxLength={50} value={form.matricule} onChange={update('matricule')} error={errors.matricule} hint={errors.matricule ? undefined : '1 à 50 caractères'} />
          <Field label="Code" placeholder="L3IG-2027" maxLength={255} value={form.code} onChange={update('code')} error={errors.code} hint={errors.code ? undefined : '1 à 255 caractères'} />
          <Field label="Nom d’utilisateur" placeholder="sara.benali" maxLength={100} value={form.username} onChange={update('username')} error={errors.username} hint={errors.username ? undefined : '3 à 100 caractères'} />
          <Field label="Courriel" type="email" placeholder="prenom.nom@univ.dz" value={form.email} onChange={update('email')} error={errors.email} />
          <Field label="Mot de passe" type="password" autoComplete="new-password" maxLength={128} value={form.password} onChange={update('password')} error={errors.password} hint={errors.password ? undefined : '8 à 128 caractères'} />
          <Field label="Confirmer le mot de passe" type="password" autoComplete="new-password" maxLength={128} value={form.confirm_password} onChange={update('confirm_password')} error={errors.confirm_password} />
        </div>
        <label className="checkline">
          <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
          J’accepte les conditions d’utilisation et la politique de confidentialité.
        </label>
        {!accepted && <p className="small muted">Acceptez les conditions pour envoyer votre demande.</p>}
        <Button type="submit" className="btn-block" busy={busy} disabled={!accepted}>{busy ? 'Envoi…' : 'Créer mon compte'}</Button>
        <p className="small links"><Link to="/connexion">Déjà inscrit ? Se connecter</Link></p>
      </form>
    </div>
  );
}
