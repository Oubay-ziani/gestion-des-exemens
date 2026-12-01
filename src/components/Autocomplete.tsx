import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { norm } from '../lib/records';

export interface Option { value: string; label: string; hint?: string }

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  required?: boolean;
  error?: string;
  hint?: string;
  placeholder?: string;
  emptyText?: string;
}

/** Champ à saisie guidée : on tape quelques lettres, on choisit dans la liste (clavier ou souris). */
export function Autocomplete({ label, value, onChange, options, required, error, hint, placeholder, emptyText = 'Aucun résultat' }: Props) {
  const id = useId();
  const [query, setQuery] = useState<string | null>(null); // null = affiche le libellé choisi
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);
  const text = query ?? selected?.label ?? '';
  const filtered = useMemo(() => {
    const q = norm(query ?? '');
    return options.filter((o) => norm(o.label).includes(q)).slice(0, 8);
  }, [options, query]);

  const choose = (opt: Option) => {
    onChange(opt.value);
    setQuery(null);
    setOpen(false);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, filtered.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter' && open && filtered[active]) { e.preventDefault(); choose(filtered[active]); }
    else if (e.key === 'Escape') { setOpen(false); setQuery(null); }
  };

  return (
    <div className={`field ac ${error ? 'field-error' : ''}`} ref={boxRef}>
      <label htmlFor={id}>{label}{required && <span className="req" aria-hidden="true"> *</span>}</label>
      <input
        id={id}
        role="combobox"
        autoComplete="off"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
        placeholder={placeholder}
        value={text}
        onFocus={() => { setOpen(true); setActive(0); }}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(0); if (!e.target.value) onChange(''); }}
        onBlur={() => window.setTimeout(() => { setOpen(false); setQuery(null); }, 150)}
        onKeyDown={onKey}
      />
      {open && (
        <ul id={`${id}-list`} role="listbox" className="ac-list">
          {filtered.length === 0 && <li className="ac-empty">{emptyText}</li>}
          {filtered.map((o, i) => (
            <li
              key={o.value}
              role="option"
              aria-selected={i === active}
              className={i === active ? 'active' : ''}
              onMouseDown={(e) => { e.preventDefault(); choose(o); }}
              onMouseEnter={() => setActive(i)}
            >
              <span>{o.label}</span>
              {o.hint && <small className="muted">{o.hint}</small>}
            </li>
          ))}
        </ul>
      )}
      {error ? <span id={`${id}-err`} className="error-text">{error}</span> : hint && <span id={`${id}-hint`} className="hint">{hint}</span>}
    </div>
  );
}
