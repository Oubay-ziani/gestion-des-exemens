import { Link } from 'react-router-dom';
import { Badge, Kpi, PageHeader, statusTone, Alert } from '../components/ui';
import { ENTITIES, ENTITY_ORDER } from '../config/entities';
import { useAuth } from '../store/AuthContext';
import { useData } from '../store/DataContext';
import type { EntityKey, Item, Module } from '../types';
import { labelFor } from '../lib/records';

/** Tableau de bord administrateur : indicateurs importants en premier, puis raccourcis. */
export function AdminDashboard() {
  const { user } = useAuth();
  const { data } = useData();
  const current = data.years.find((y) => y.current);
  const statusCount = (s: Module['status']) => data.modules.filter((m) => m.status === s).length;
  const semesters = current ? data.semesters.filter((s) => s.yearId === current.id) : [];

  return (
    <>
      <PageHeader title={`Bonjour, ${user?.name.split(' ')[0] ?? ''}`} subtitle={current ? `Année universitaire en cours : ${current.label}` : 'Aucune année universitaire en cours'} />
      {!current && <div style={{ marginBottom: 16 }}><Alert tone="warn" title="Définissez l’année en cours">Ajoutez une année universitaire et marquez-la comme « en cours ».</Alert></div>}

      <div className="kpi-grid">
        <Kpi label="Étudiants" value={data.students.length} sub={`${data.levels.length} niveaux`} tone="info" />
        <Kpi label="Enseignants" value={data.teachers.length} sub="Responsables de modules" />
        <Kpi label="Modules actifs" value={statusCount('Actif')} sub={`${statusCount('En préparation')} en préparation`} tone="ok" />
        <Kpi label="Salles" value={data.rooms.length} sub={`${data.rooms.reduce((a, r) => a + r.capacity, 0)} places au total`} />
      </div>

      <div className="grid-2 section">
        <section className="card">
          <h2>Modules par statut</h2>
          <ul className="list">
            <li><span><Badge tone="ok">Actif</Badge></span><strong>{statusCount('Actif')}</strong></li>
            <li><span><Badge tone="warn">En préparation</Badge></span><strong>{statusCount('En préparation')}</strong></li>
            <li><span><Badge tone="neutral">Archivé</Badge></span><strong>{statusCount('Archivé')}</strong></li>
          </ul>
        </section>
        <section className="card">
          <h2>Année en cours</h2>
          {current ? (
            <>
              <p className="small muted">Du {current.start} au {current.end}</p>
              <ul className="list">
                {semesters.length === 0 && <li className="muted">Aucun semestre pour cette année.</li>}
                {semesters.map((s) => (
                  <li key={s.id}><span>{s.name}</span><span className="small muted">{s.start} → {s.end}</span></li>
                ))}
              </ul>
            </>
          ) : <p className="muted">Aucune année en cours.</p>}
        </section>
      </div>

      <section className="section">
        <h2 className="h2-gap">Gérer les données</h2>
        <div className="shortcut-grid">
          {ENTITY_ORDER.map((k: EntityKey) => (
            <Link key={k} to={`/admin/${k}`} className="card shortcut">
              <span className="muted small">{ENTITIES[k].title}</span>
              <strong>{(data[k] as unknown as Item[]).length}</strong>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}

/** Espace enseignant : ses modules et leur statut. */
export function TeacherHome() {
  const { user } = useAuth();
  const { data } = useData();
  const teacher = data.teachers.find((t) => t.matricule === user?.matricule);
  if (!teacher) {
    return (
      <>
        <PageHeader title={`Bonjour, ${user?.name ?? ''}`} />
        <Alert tone="warn" title="Profil enseignant non rattaché">Votre matricule n’est pas encore enregistré comme enseignant. Contactez l’administration.</Alert>
      </>
    );
  }
  const modules = data.modules.filter((m) => m.teacherId === teacher.id);
  return (
    <>
      <PageHeader title={`Bonjour, ${teacher.name}`} subtitle={teacher.speciality} />
      <div className="kpi-grid">
        <Kpi label="Mes modules" value={modules.length} />
        <Kpi label="Actifs" value={modules.filter((m) => m.status === 'Actif').length} tone="ok" />
        <Kpi label="En préparation" value={modules.filter((m) => m.status === 'En préparation').length} tone="warn" />
      </div>
      <section className="section">
        <h2 className="h2-gap">Mes modules</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">Code</th><th scope="col">Module</th><th scope="col">Semestre</th><th scope="col">Statut</th></tr></thead>
            <tbody>
              {modules.length === 0 && <tr><td colSpan={4} className="empty-cell">Aucun module ne vous est encore attribué.</td></tr>}
              {modules.map((m) => (
                <tr key={m.id}>
                  <td><strong>{m.code}</strong></td>
                  <td>{m.name}</td>
                  <td>{labelFor(data, 'semesters', m.semesterId)}</td>
                  <td><Badge tone={statusTone(m.status)}>{m.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

/** Espace étudiant : profil académique et modules de l’année en cours. */
export function StudentHome() {
  const { user } = useAuth();
  const { data } = useData();
  const student = data.students.find((s) => s.matricule === user?.matricule);
  if (!student) {
    return (
      <>
        <PageHeader title={`Bonjour, ${user?.name ?? ''}`} />
        <Alert tone="warn" title="Profil étudiant non rattaché">Votre matricule n’est pas encore enregistré dans la liste des étudiants.</Alert>
      </>
    );
  }
  const current = data.years.find((y) => y.current);
  const semesterIds = data.semesters.filter((s) => s.yearId === current?.id).map((s) => s.id);
  const modules = data.modules.filter((m) => semesterIds.includes(m.semesterId) && m.status !== 'Archivé');
  return (
    <>
      <PageHeader title={`Bonjour, ${student.name.split(' ')[0]}`} subtitle={`Matricule ${student.matricule}`} />
      <div className="kpi-grid">
        <Kpi label="Niveau" value={labelFor(data, 'levels', student.levelId)} sub={data.levels.find((l) => l.id === student.levelId)?.parcours} tone="info" />
        <Kpi label="Groupe" value={labelFor(data, 'groups', student.groupId)} />
        <Kpi label="Spécialité" value={student.speciality} />
      </div>
      <section className="section">
        <h2 className="h2-gap">Modules de l’année {current?.label ?? ''}</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">Code</th><th scope="col">Module</th><th scope="col">Enseignant</th><th scope="col">Statut</th></tr></thead>
            <tbody>
              {modules.length === 0 && <tr><td colSpan={4} className="empty-cell">Aucun module pour le moment.</td></tr>}
              {modules.map((m) => (
                <tr key={m.id}>
                  <td><strong>{m.code}</strong></td>
                  <td>{m.name}</td>
                  <td>{labelFor(data, 'teachers', m.teacherId)}</td>
                  <td><Badge tone={statusTone(m.status)}>{m.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
