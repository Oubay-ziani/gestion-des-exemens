import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Field } from '../components/ui';
import { useAuth } from '../store/AuthContext';

export function ForgotPassword() {
  const { requestReset } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [demoLink, setDemoLink] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) return setError('Saisissez votre nom d’utilisateur ou votre courriel.');
    setError('');
    const token = requestReset(identifier);
    // Même message que le compte existe ou non (pas de fuite d’information).
    setSent(true);
    setDemoLink(token ? `/reinitialiser-mot-de-passe?token=${token}` : null);
  };

  return (
    <div className="centered">
      <div className="card auth-card">
        <h1 className="h1-sm">Mot de passe oublié</h1>
        {sent ? (
          <>
            <Alert tone="ok" title="Demande enregistrée">Si le compte existe, un lien de réinitialisation a été envoyé. Il expire dans 30 minutes.</Alert>
            {demoLink && <p className="small" style={{ marginTop: 14 }}>Démonstration (aucun courriel réel n’est envoyé) : <Link to={demoLink}>ouvrir le lien</Link></p>}
            <p style={{ marginTop: 16 }}><Link to="/connexion">Retour à la connexion</Link></p>
          </>
        ) : (
          <form onSubmit={submit} noValidate>
            <p className="muted">Saisissez votre nom d’utilisateur ou votre courriel. Nous vous enverrons un lien de réinitialisation.</p>
            <Field label="Nom d’utilisateur ou courriel" value={identifier} onChange={(e) => setIdentifier(e.target.value)} error={error} />
            <Button type="submit" className="btn-block">Envoyer le lien</Button>
            <p className="small links"><Link to="/connexion">Retour à la connexion</Link></p>
          </form>
        )}
      </div>
    </div>
  );
}
