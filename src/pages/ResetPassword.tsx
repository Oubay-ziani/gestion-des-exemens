import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, Button, Field } from '../components/ui';
import { useAuth } from '../store/AuthContext';

const ERRORS: Record<string, { title: string; body: string }> = {
  token: { title: 'Lien invalide', body: 'Ce lien n’est pas valide. Refaites une demande de réinitialisation.' },
  expired: { title: 'Lien expiré', body: 'Ce lien a expiré (30 minutes). Refaites une demande.' },
  policy: { title: 'Mot de passe trop faible', body: '8 caractères minimum, avec une majuscule et un chiffre.' },
  confirm: { title: 'Confirmation différente', body: 'Les deux mots de passe ne correspondent pas.' },
};

export function ResetPassword() {
  const { resetPassword } = useAuth();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [failure, setFailure] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const res = await resetPassword(token, password, confirm);
    if (res === 'ok') setDone(true);
    else setFailure(res);
  };

  return (
    <div className="centered">
      <div className="card auth-card">
        <h1 className="h1-sm">Nouveau mot de passe</h1>
        {done ? (
          <>
            <Alert tone="ok" title="Mot de passe modifié">Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.</Alert>
            <p style={{ marginTop: 16 }}><Link to="/connexion">Se connecter</Link></p>
          </>
        ) : (
          <form onSubmit={submit} noValidate>
            {failure && <div style={{ marginBottom: 14 }}><Alert tone="err" title={ERRORS[failure].title}>{ERRORS[failure].body}</Alert></div>}
            <Field label="Nouveau mot de passe" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} hint="8 caractères minimum, une majuscule et un chiffre." />
            <Field label="Confirmer le mot de passe" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            <Button type="submit" className="btn-block" disabled={!token}>Enregistrer le mot de passe</Button>
            {!token && <p className="small muted" style={{ marginTop: 12 }}>Ouvrez le lien reçu par courriel pour continuer.</p>}
          </form>
        )}
      </div>
    </div>
  );
}
