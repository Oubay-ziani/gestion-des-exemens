import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './store/AuthContext';
import { DataProvider } from './store/DataContext';
import { ToastProvider } from './store/ToastContext';
import { seedState } from './data/seed';

function installStorage(initial: Record<string, string>) {
  const store = new Map(Object.entries(initial));
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  } as Storage;
}

const render = (path: string) =>
  renderToString(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <AuthProvider>
          <DataProvider>
            <App />
          </DataProvider>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );

const ADMIN_PAGES = ['/admin', '/admin/years', '/admin/semesters', '/admin/levels', '/admin/groups', '/admin/teachers', '/admin/students', '/admin/modules', '/admin/rooms', '/admin/comptes'];

describe('smoke: pages render per profile', () => {
  it('administrator sees the dashboard and every management page', () => {
    installStorage({ 'planexam-tp4.session': 'u1' });
    for (const p of ADMIN_PAGES) expect(render(p).length).toBeGreaterThan(100);
  });

  it('admin list page shows the add button and the import button for students', () => {
    installStorage({ 'planexam-tp4.session': 'u1' });
    const html = render('/admin/students');
    expect(html).toContain('Ajouter');
    expect(html).toContain('Importer un fichier');
  });

  it('teacher and student land on their own space', () => {
    installStorage({ 'planexam-tp4.session': 'u3' });
    expect(render('/enseignant')).toContain('Mes modules');
    installStorage({ 'planexam-tp4.session': 'u4' });
    expect(render('/etudiant')).toContain('Modules de l’année');
  });

  it('a student cannot open the admin pages', () => {
    installStorage({ 'planexam-tp4.session': 'u4' });
    // La redirection vers /403 est faite dans un effet : on vérifie l’absence du contenu admin.
    expect(render('/admin/modules')).not.toContain('Ajouter un module');
  });

  it('every profile can open its profile page', () => {
    for (const id of ['u1', 'u3', 'u4']) {
      installStorage({ 'planexam-tp4.session': id });
      expect(render('/profil')).toContain('Changer le mot de passe');
    }
  });

  it('public pages render when logged out', () => {
    installStorage({});
    expect(render('/connexion')).toContain('Se connecter');
    expect(render('/connexion')).toContain('Nom d’utilisateur ou courriel');
    expect(render('/inscription')).toContain('Créer mon compte');
    expect(render('/inscription')).toContain('Nom d’utilisateur');
    expect(render('/mot-de-passe-oublie')).toContain('Envoyer le lien');
    expect(render('/403')).toContain('Accès réservé');
  });

  it('the seed accounts exist for each profile', () => {
    const roles = seedState.users.map((u) => u.role);
    expect(roles).toEqual(expect.arrayContaining(['admin', 'enseignant', 'etudiant']));
  });
});
