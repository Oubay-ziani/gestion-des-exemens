import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { RequireAuth, RequireRole } from './components/RequireAuth';
import { EntityPage } from './pages/EntityPage';
import { AdminAccounts } from './pages/AdminAccounts';
import { Profile } from './pages/Profile';
import { AdminDashboard, StudentHome, TeacherHome } from './pages/Dashboards';
import { ForgotPassword } from './pages/ForgotPassword';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { ResetPassword } from './pages/ResetPassword';
import { useAuth } from './store/AuthContext';
import { homeFor } from './lib/roles';

function HomeRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? homeFor(user.role) : '/connexion'} replace />;
}

function Denied() {
  return (
    <div className="centered">
      <div className="card auth-card">
        <p className="code-403">403</p>
        <h1 className="h1-sm">Accès réservé</h1>
        <p className="muted">Votre profil ne permet pas d’accéder à cette page.</p>
        <Link to="/" className="btn btn-primary">Retour à mon espace</Link>
      </div>
    </div>
  );
}

function NotFound() {
  return (
    <div className="centered">
      <div className="card auth-card">
        <h1 className="h1-sm">Page introuvable</h1>
        <p className="muted">Cette adresse n’existe pas.</p>
        <Link to="/" className="btn btn-primary">Retour à l’accueil</Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/connexion" element={<Login />} />
      <Route path="/inscription" element={<Register />} />
      <Route path="/mot-de-passe-oublie" element={<ForgotPassword />} />
      <Route path="/reinitialiser-mot-de-passe" element={<ResetPassword />} />
      <Route path="/403" element={<Denied />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route path="/profil" element={<Profile />} />
          <Route element={<RequireRole roles={['admin']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/comptes" element={<AdminAccounts />} />
            <Route path="/admin/:entity" element={<EntityPage />} />
          </Route>
          <Route element={<RequireRole roles={['enseignant']} />}>
            <Route path="/enseignant" element={<TeacherHome />} />
          </Route>
          <Route element={<RequireRole roles={['etudiant']} />}>
            <Route path="/etudiant" element={<StudentHome />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
