import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { seedState } from '../data/seed';
import * as auth from '../lib/auth';
import type { AuthState, LoginResult, PublicUser, Role, StoredUser } from '../types';

// Clés propres à ce projet : évite le conflit avec les anciens projets sur le même site (localhost).
const STATE_KEY = 'planexam-tp4.auth.v2';
const SESSION_KEY = 'planexam-tp4.session';

function loadState(): AuthState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (auth.isAuthState(parsed)) return parsed;
    }
  } catch {
    /* données illisibles : comptes de démonstration */
  }
  return seedState;
}

export type ChangePasswordResult = 'ok' | 'current' | 'length' | 'confirm';

interface AuthApi {
  user: PublicUser | null;
  accounts: StoredUser[];
  signIn: (identifier: string, password: string) => Promise<LoginResult>;
  signUp: (input: auth.SignupInput) => Promise<auth.SignupErrors>;
  requestReset: (identifier: string) => string | undefined;
  resetPassword: (token: string, password: string, confirm: string) => Promise<'ok' | 'token' | 'expired' | 'policy' | 'confirm'>;
  changePassword: (current: string, next: string, confirm: string) => Promise<ChangePasswordResult>;
  approveAccount: (id: string, role: Role) => void;
  rejectAccount: (id: string) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthApi | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(loadState);
  const [sessionId, setSessionId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  });

  const commit = useCallback((next: AuthState) => {
    setState(next);
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(next));
    } catch {
      /* stockage indisponible : mémoire seulement */
    }
  }, []);

  const user = useMemo<PublicUser | null>(() => {
    const u = state.users.find((x) => x.id === sessionId && x.status === 'actif');
    return u ? auth.toPublic(u) : null;
  }, [state.users, sessionId]);

  const signIn = useCallback<AuthApi['signIn']>(
    async (identifier, password) => {
      const { state: next, result } = await auth.attemptLogin(state, identifier, password, Date.now());
      commit(next);
      if (result.ok) {
        localStorage.setItem(SESSION_KEY, result.user.id);
        setSessionId(result.user.id);
      }
      return result;
    },
    [state, commit],
  );

  const signUp = useCallback<AuthApi['signUp']>(
    async (input) => {
      const res = await auth.signup(state, input);
      if (Object.keys(res.errors).length === 0) commit(res.state);
      return res.errors;
    },
    [state, commit],
  );

  const requestReset = useCallback(
    (identifier: string) => {
      const res = auth.requestReset(state, identifier, Date.now());
      commit(res.state);
      return res.token;
    },
    [state, commit],
  );

  const resetPassword = useCallback<AuthApi['resetPassword']>(
    async (token, password, confirm) => {
      const res = await auth.resetPassword(state, token, password, confirm, Date.now());
      if (res.error) return res.error;
      commit(res.state);
      return 'ok';
    },
    [state, commit],
  );

  const changePassword = useCallback<AuthApi['changePassword']>(
    async (current, next, confirm) => {
      if (!user) return 'current';
      const res = await auth.changePassword(state, user.id, current, next, confirm);
      if (res.error) return res.error;
      commit(res.state);
      return 'ok';
    },
    [state, user, commit],
  );

  const approveAccount = useCallback((id: string, role: Role) => commit(auth.approveAccount(state, id, role)), [state, commit]);
  const rejectAccount = useCallback((id: string) => commit(auth.rejectAccount(state, id)), [state, commit]);

  const signOut = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    setSessionId(null);
  }, []);

  const value = useMemo<AuthApi>(
    () => ({ user, accounts: state.users, signIn, signUp, requestReset, resetPassword, changePassword, approveAccount, rejectAccount, signOut }),
    [user, state.users, signIn, signUp, requestReset, resetPassword, changePassword, approveAccount, rejectAccount, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthApi {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return ctx;
}
