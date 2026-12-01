import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ENTITIES } from '../config/entities';
import { ROLE_LABELS } from '../lib/roles';
import { useAuth } from '../store/AuthContext';
import type { EntityKey, Role } from '../types';

interface NavItem { label: string; to: string }
interface NavGroup { title: string; items: NavItem[] }

const ADMIN_NAV: NavGroup[] = [
  { title: 'Tableau de bord', items: [{ label: 'Vue d’ensemble', to: '/admin' }] },
  {
    title: 'Gestion générale',
    items: (['years', 'semesters', 'levels', 'groups'] as EntityKey[]).map((k) => ({ label: ENTITIES[k].title, to: `/admin/${k}` })),
  },
  {
    title: 'Personnes',
    items: [
      ...(['teachers', 'students'] as EntityKey[]).map((k) => ({ label: ENTITIES[k].title, to: `/admin/${k}` })),
      { label: 'Comptes et validations', to: '/admin/comptes' },
    ],
  },
  {
    title: 'Ressources',
    items: (['modules', 'rooms'] as EntityKey[]).map((k) => ({ label: ENTITIES[k].title, to: `/admin/${k}` })),
  },
];

const NAV: Record<Role, NavGroup[]> = {
  admin: ADMIN_NAV,
  enseignant: [{ title: 'Mon espace', items: [{ label: 'Mes modules', to: '/enseignant' }] }],
  etudiant: [{ title: 'Mon espace', items: [{ label: 'Mon profil académique', to: '/etudiant' }] }],
};

export function AppShell() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  if (!user) return null;

  const logout = () => {
    signOut();
    navigate('/connexion', { replace: true });
  };

  return (
    <div className={`app ${open ? 'nav-open' : ''}`}>
      <a className="skip" href="#contenu">Aller au contenu</a>
      <aside className="sidebar" aria-label="Menu principal">
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <span className="brand-name">PlanExam</span>
          <span className="brand-sub">Département d’informatique</span>
        </Link>
        <nav>
          {NAV[user.role].map((g) => (
            <div key={g.title} className="nav-group">
              <p className="nav-title">{g.title}</p>
              {g.items.map((i) => (
                <NavLink key={i.to + i.label} to={i.to} end={i.to === '/admin' || i.to === '/enseignant' || i.to === '/etudiant'} className="nav-item" onClick={() => setOpen(false)}>
                  {i.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      {open && <button type="button" className="scrim" aria-label="Fermer le menu" onClick={() => setOpen(false)} />}

      <div className="main">
        <header className="topbar">
          <button type="button" className="menu-btn" aria-expanded={open} aria-controls="menu" onClick={() => setOpen((o) => !o)}>
            <span aria-hidden="true">☰</span> <span className="sr-only">Menu</span>
          </button>
          <Link to="/profil" className="who" title="Mon profil">
            <strong>{user.username}</strong>
            <span className="small muted">{ROLE_LABELS[user.role]}</span>
          </Link>
          <button type="button" className="btn btn-secondary" onClick={logout}>Se déconnecter</button>
        </header>
        <main className="content" id="contenu">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
