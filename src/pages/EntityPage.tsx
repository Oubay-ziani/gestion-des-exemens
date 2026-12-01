import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Autocomplete, type Option } from '../components/Autocomplete';
import { Alert, Badge, Button, Field, Modal, PageHeader, SelectField, Spinner } from '../components/ui';
import { ENTITIES, ENTITY_ORDER, type FieldSpec } from '../config/entities';
import { norm, planImport, type Errors, type ImportPlan, type Row } from '../lib/records';
import { parseCsv } from '../lib/csv';
import { useData } from '../store/DataContext';
import { useToast } from '../store/ToastContext';
import type { EntityKey, Item } from '../types';

const delay = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
type FormValues = Record<string, string | boolean>;

export function isEntityKey(v: string | undefined): v is EntityKey {
  return !!v && (ENTITY_ORDER as string[]).includes(v);
}

/** Page générique de gestion d’une entité : liste, ajout, modification, suppression, import. */
export function EntityPage() {
  const { entity } = useParams();
  if (!isEntityKey(entity)) return <Alert tone="err" title="Page introuvable">Cette rubrique n’existe pas.</Alert>;
  return <EntityView key={entity} entity={entity} />;
}

function blankValues(entity: EntityKey): FormValues {
  const v: FormValues = {};
  for (const f of ENTITIES[entity].fields) v[f.key] = f.type === 'checkbox' ? false : f.type === 'select' ? f.options?.[0]?.value ?? '' : '';
  return v;
}

function valuesFromItem(entity: EntityKey, item: Item & Row): FormValues {
  const v: FormValues = {};
  for (const f of ENTITIES[entity].fields) {
    const raw = item[f.key];
    v[f.key] = f.type === 'checkbox' ? Boolean(raw) : raw === undefined || raw === null ? '' : String(raw);
  }
  return v;
}

function EntityView({ entity }: { entity: EntityKey }) {
  const cfg = ENTITIES[entity];
  const data = useData();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [form, setForm] = useState<{ editingId?: string; values: FormValues } | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState('');
  const [deleting, setDeleting] = useState<(Item & Row) | null>(null);
  const [importing, setImporting] = useState(false);
  const [busy, setBusy] = useState(false);

  const items = data.data[entity] as unknown as Array<Item & Row>;
  const rows = useMemo(() => {
    const q = norm(query);
    return items.filter((i) => !q || norm(cfg.labelOf(i, data.data)).includes(q) || cfg.columns.some((c) => norm(String(c.render(i, data.data))).includes(q)));
  }, [items, query, cfg, data.data]);

  const openCreate = () => {
    setForm({ values: blankValues(entity) });
    setErrors({});
    setFormError('');
  };
  const openEdit = (item: Item & Row) => {
    setForm({ editingId: item.id, values: valuesFromItem(entity, item) });
    setErrors({});
    setFormError('');
  };

  /** Modifier un champ efface les choix qui en dépendent (ex. le groupe quand le niveau change). */
  const setValue = (key: string, value: string | boolean) => {
    if (!form) return;
    const values = { ...form.values, [key]: value };
    for (const f of cfg.fields) if (f.filterBy === key) values[f.key] = '';
    setForm({ ...form, values });
  };

  const submit = async () => {
    if (!form) return;
    setBusy(true);
    await delay(350); // traitement : le loader reste visible
    const result = data.save(entity, form.values, form.editingId);
    setBusy(false);
    if (result.ok) {
      toast.notify('ok', form.editingId ? 'Modification enregistrée' : 'Ajout réussi', `${cfg.singular[0].toUpperCase()}${cfg.singular.slice(1)} enregistré.`);
      setForm(null);
    } else {
      setErrors(result.errors);
      setFormError('Certains champs sont incorrects. Corrigez-les puis réessayez.');
      toast.notify('err', 'Enregistrement impossible', 'Vérifiez les champs signalés.');
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    await delay(300);
    const result = data.remove(entity, deleting.id);
    setBusy(false);
    setDeleting(null);
    if (result.ok) toast.notify('ok', 'Suppression effectuée', `« ${cfg.labelOf(deleting, data.data)} » a été supprimé.`);
    else toast.notify('err', 'Suppression impossible', result.message);
  };

  const fields = cfg.fields;

  return (
    <>
      <PageHeader
        title={cfg.title}
        subtitle={`${items.length} élément(s) · ${cfg.intro}`}
        actions={
          <>
            {cfg.importable && <Button variant="secondary" onClick={() => setImporting(true)}>Importer un fichier</Button>}
            <Button onClick={openCreate}>Ajouter</Button>
          </>
        }
      />

      <div className="toolbar">
        <input
          className="search"
          type="search"
          aria-label={`Rechercher dans ${cfg.title.toLowerCase()}`}
          placeholder="Rechercher…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && <Button variant="ghost" onClick={() => setQuery('')}>Effacer</Button>}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {cfg.columns.map((c) => <th key={c.label} scope="col">{c.label}</th>)}
              <th scope="col" className="actions-col"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={cfg.columns.length + 1} className="empty-cell">{items.length === 0 ? `Aucun ${cfg.singular} pour le moment. Cliquez sur « Ajouter ».` : 'Aucun résultat pour cette recherche.'}</td></tr>
            )}
            {rows.map((item) => (
              <tr key={item.id}>
                {cfg.columns.map((c, i) => <td key={c.label}>{i === 0 ? <strong>{c.render(item, data.data)}</strong> : c.render(item, data.data)}</td>)}
                <td className="row-actions">
                  <Button variant="ghost" onClick={() => openEdit(item)} aria-label={`Modifier ${cfg.labelOf(item, data.data)}`}>Modifier</Button>
                  <Button variant="danger" onClick={() => setDeleting(item)} aria-label={`Supprimer ${cfg.labelOf(item, data.data)}`}>Supprimer</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {form && (
        <Modal title={form.editingId ? `Modifier : ${cfg.singular}` : `Ajouter un ${cfg.singular}`} onClose={() => !busy && setForm(null)} wide>
          <form noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
            {formError && <div style={{ marginBottom: 14 }}><Alert tone="err" title="Formulaire incomplet">{formError}</Alert></div>}
            <div className="grid-form">
              {fields.map((f) => renderField(f, form.values, setValue, errors, data.data))}
            </div>
            <p className="small muted">Les champs marqués d’un * sont obligatoires.</p>
            <div className="form-actions">
              <Button variant="secondary" type="button" onClick={() => setForm(null)} disabled={busy}>Annuler</Button>
              <Button type="submit" busy={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</Button>
            </div>
            {busy && <div className="loading-line"><Spinner label="Enregistrement en cours" /></div>}
          </form>
        </Modal>
      )}

      {deleting && (
        <Modal title="Confirmer la suppression" onClose={() => !busy && setDeleting(null)}>
          <p>Supprimer <strong>« {cfg.labelOf(deleting, data.data)} »</strong> ? Cette action est définitive.</p>
          <div className="form-actions">
            <Button variant="secondary" onClick={() => setDeleting(null)} disabled={busy}>Annuler</Button>
            <Button variant="danger" busy={busy} onClick={() => void confirmDelete()}>Supprimer</Button>
          </div>
        </Modal>
      )}

      {importing && cfg.importable && <ImportModal entity={entity} onClose={() => setImporting(false)} />}
    </>
  );
}

/** Champ du formulaire selon son type. */
function renderField(f: FieldSpec, values: FormValues, setValue: (k: string, v: string | boolean) => void, errors: Errors, data: ReturnType<typeof useData>['data']) {
  const error = errors[f.key];
  if (f.type === 'checkbox') {
    return (
      <label key={f.key} className="checkline wide">
        <input type="checkbox" checked={Boolean(values[f.key])} onChange={(e) => setValue(f.key, e.target.checked)} />
        {f.label}
      </label>
    );
  }
  if (f.type === 'select') {
    return (
      <SelectField key={f.key} label={f.label} required={f.required} value={String(values[f.key] ?? '')} onChange={(e) => setValue(f.key, e.target.value)} options={f.options ?? []} error={error} />
    );
  }
  if (f.type === 'ref') {
    const parent = f.filterBy ? String(values[f.filterBy] ?? '') : '';
    const target = data[f.ref as EntityKey] as unknown as Array<Item & Row>;
    const options: Option[] = f.filterBy && !parent
      ? []
      : target
          .filter((i) => !f.filterBy || i[f.refField ?? ''] === parent)
          .map((i) => ({ value: i.id, label: ENTITIES[f.ref as EntityKey].labelOf(i, data) }));
    return (
      <Autocomplete
        key={f.key}
        label={f.label}
        required={f.required}
        value={String(values[f.key] ?? '')}
        onChange={(v) => setValue(f.key, v)}
        options={options}
        error={error}
        hint={f.filterBy && !parent ? 'Choisissez d’abord le niveau.' : f.hint}
        placeholder={`Rechercher… (${options.length} choix)`}
        emptyText={f.filterBy && !parent ? 'Choisissez d’abord le niveau' : 'Aucun résultat'}
      />
    );
  }
  const type = f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : f.type === 'email' ? 'email' : 'text';
  return (
    <Field
      key={f.key}
      label={f.label}
      type={type}
      required={f.required}
      min={f.type === 'number' ? f.min : undefined}
      placeholder={f.placeholder}
      value={String(values[f.key] ?? '')}
      onChange={(e) => setValue(f.key, e.target.value)}
      error={error}
      hint={f.hint}
    />
  );
}

/** Import d’un fichier CSV : modèle, vérification ligne par ligne, puis enregistrement des lignes valides. */
function ImportModal({ entity, onClose }: { entity: EntityKey; onClose: () => void }) {
  const cfg = ENTITIES[entity];
  const data = useData();
  const toast = useToast();
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fileName, setFileName] = useState('');
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [fileError, setFileError] = useState('');

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setFileName(file.name);
    setFileError('');
    setPlan(null);
    if (!/\.(csv|txt)$/i.test(file.name)) {
      setFileError('Format non pris en charge. Dans Excel : Fichier › Enregistrer sous › CSV (séparateur point-virgule).');
      return;
    }
    setReading(true);
    await delay(300);
    const table = parseCsv(await file.text());
    setReading(false);
    if (table.length < 2) {
      setFileError('Fichier vide ou illisible : il faut une ligne d’en-têtes et au moins une ligne de données.');
      return;
    }
    setPlan(planImport(entity, table, data.data));
  };

  const doImport = async () => {
    if (!plan) return;
    setBusy(true);
    await delay(400);
    const count = data.importPlan(entity, plan);
    setBusy(false);
    toast.notify('ok', 'Import terminé', `${count} ${cfg.singular}(s) ajouté(s).${plan.invalid.length ? ` ${plan.invalid.length} ligne(s) ignorée(s).` : ''}`);
    onClose();
  };

  const downloadTemplate = () => {
    const header = cfg.fields.map((f) => f.label).join(';');
    const blob = new Blob([`\uFEFF${header}\n`], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `modele-${entity}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const headerNote = cfg.fields.map((f) => (f.ref ? `${f.label} (nom)` : f.label)).join(' ; ');
  const valid = plan?.valid.length ?? 0;
  const invalid = plan?.invalid.length ?? 0;

  return (
    <Modal title={`Importer des ${cfg.title.toLowerCase()}`} onClose={() => !busy && onClose()} wide>
      <div className="stack">
        <p className="small muted">Colonnes attendues : {headerNote}. Les références (niveau, groupe, semestre, enseignant) s’écrivent avec leur nom.</p>
        <div className="row-wrap">
          <Button variant="secondary" onClick={downloadTemplate}>Télécharger le modèle CSV</Button>
          <label className="file-btn">
            <input type="file" accept=".csv,.txt" onChange={(e) => void onFile(e.target.files?.[0])} aria-label="Choisir un fichier CSV" />
            Choisir un fichier
          </label>
          {fileName && <span className="small muted">{fileName}</span>}
        </div>

        {reading && <Spinner label="Lecture du fichier en cours" />}
        {fileError && <Alert tone="err" title="Import impossible">{fileError}</Alert>}

        {plan && plan.missingColumns.length > 0 && (
          <Alert tone="err" title="Colonnes manquantes">Ajoutez les colonnes suivantes à votre fichier : {plan.missingColumns.join(', ')}.</Alert>
        )}

        {plan && plan.missingColumns.length === 0 && (
          <>
            <div className="grid-2-sm">
              <Alert tone="ok" title={`${valid} ligne(s) valide(s)`}>Elles seront ajoutées après confirmation.</Alert>
              <Alert tone={invalid ? 'warn' : 'info'} title={`${invalid} ligne(s) en erreur`}>{invalid ? 'Elles ne seront pas importées.' : 'Aucune erreur détectée.'}</Alert>
            </div>
            {invalid > 0 && (
              <div className="table-wrap">
                <table>
                  <thead><tr><th scope="col">Ligne</th><th scope="col">Erreurs</th></tr></thead>
                  <tbody>
                    {plan.invalid.slice(0, 10).map((r) => (
                      <tr key={r.line}>
                        <td><strong>{r.line}</strong></td>
                        <td>{Object.values(r.errors).map((e) => <Badge key={e} tone="err">{e}</Badge>)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="form-actions">
              <Button variant="secondary" onClick={onClose} disabled={busy}>Annuler</Button>
              <Button busy={busy} disabled={valid === 0} onClick={() => void doImport()}>
                {busy ? 'Import en cours…' : `Importer ${valid} ligne(s)`}
              </Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

