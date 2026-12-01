import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Alert, Button, Field } from '../components/ui';
import { homeFor } from '../lib/roles';
import { useAuth } from '../store/AuthContext';
import type { LoginResult } from '../types';

const MESSAGES: Record<Exclude<LoginResult, { ok: true }>['reason'], (m?: number) => { title: string; body: string }> = {
  invalid: () => ({ title: 'Identifiants incorrects', body: 'Vérifiez votre nom d’utilisateur ou courriel et votre mot de passe.' }),
  pending: () => ({ title: 'Compte en attente de validation', body: 'L’administrateur doit valider votre inscription avant la première connexion.' }),
  locked: (m) => ({ title: 'Compte verrouillé', body: `Trop de tentatives échouées. Réessayez dans ${m ?? 10} minute(s).` }),
};

export function Login() {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation() as { state?: { from?: string } };
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [idError, setIdError] = useState('');
  const [failure, setFailure] = useState<{ title: string; body: string } | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={location.state?.from ?? homeFor(user.role)} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFailure(null);
    if (!identifier.trim()) {
      setIdError('Saisissez votre nom d’utilisateur ou votre courriel.');
      return;
    }
    setIdError('');
    setBusy(true);
    const result = await signIn(identifier, password);
    setBusy(false);
    if (result.ok) navigate(location.state?.from ?? homeFor(result.user.role), { replace: true });
    else {
      setFailure(MESSAGES[result.reason](result.minutes));
      if (result.reason !== 'pending') setPassword('');
    }
  };

  return (
    <div className="auth-split">
      <aside className="auth-brand">
        <h1 className="brand-title">PlanExam</h1>
        <p className="lead">Planifiez les examens sans conflits.</p>
        <p>Connectez-vous avec votre nom d’utilisateur ou votre courriel. Vous êtes redirigé selon votre profil.</p>
      </aside>
      <main className="centered">
        <form className="card auth-card" onSubmit={submit} noValidate>
          <h1 className="h1-sm">Connexion</h1>
          <p className="muted">Entrez votre nom d’utilisateur ou votre courriel, puis votre mot de passe.</p>
          {failure && <div style={{ marginBottom: 14 }}><Alert tone="err" title={failure.title}>{failure.body}</Alert></div>}
          <Field
            label="Nom d’utilisateur ou courriel"
            autoComplete="username"
            placeholder="sara.benali ou prenom.nom@univ.dz"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            error={idError}
          />
          <Field label="Mot de passe" type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" className="btn-block" busy={busy}>{busy ? 'Vérification…' : 'Se connecter'}</Button>
          <p className="small links">
            <Link to="/mot-de-passe-oublie">Mot de passe oublié ?</Link>
            <Link to="/inscription">Créer un compte</Link>
          </p>
          <p className="small muted">Démonstration (mot de passe <code>Demo2027!</code>) : <code>admin</code> · <code>benali.yasmine</code> · <code>sara.benali</code></p>
        </form>
      </main>
    </div>
  );
}
