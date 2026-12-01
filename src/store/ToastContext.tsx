import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';

export type ToastTone = 'ok' | 'err' | 'info' | 'warn';
interface Toast { id: number; tone: ToastTone; title: string; text?: string }

interface ToastApi {
  notify: (tone: ToastTone, title: string, text?: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

/** Messages de succès, d’erreur et d’information, affichés en haut à droite. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const notify = useCallback((tone: ToastTone, title: string, text?: string) => {
    const id = nextId.current++;
    setToasts((list) => [...list, { id, tone, title, text }]);
    window.setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 4500);
  }, []);

  const api = useMemo(() => ({ notify }), [notify]);
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.tone}`} role={t.tone === 'err' ? 'alert' : 'status'}>
            <strong>{t.title}</strong>
            {t.text && <span>{t.text}</span>}
            <button type="button" className="toast-close" aria-label="Fermer le message" onClick={() => setToasts((list) => list.filter((x) => x.id !== t.id))}>×</button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast doit être utilisé dans ToastProvider');
  return ctx;
}
