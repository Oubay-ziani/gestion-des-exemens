import { describe, expect, it } from 'vitest';
import { isAuthState, approveAccount, attemptLogin, changePassword, findByIdentifier, LOCK_MS, MAX_ATTEMPTS, passwordErrors, rejectAccount, requestReset, resetPassword, signup, validateSignup, type SignupInput } from './auth';
import { seedState } from '../data/seed';
import type { AuthState } from '../types';

const PW = 'Demo2027!';
const NOW = 1_000_000;
const base: SignupInput = { matricule: 'E2025010', code: 'L3IG-2027', username: 'nour.hamidi', email: 'nour.hamidi@univ.dz', password: 'Motdepasse1', confirm_password: 'Motdepasse1' };

describe('login with username or email', () => {
  it('signs in with the username', async () => {
    expect((await attemptLogin(seedState, 'sara.benali', PW, NOW)).result.ok).toBe(true);
  });
  it('signs in with the email', async () => {
    expect((await attemptLogin(seedState, 'Sara.Benali@univ.dz', PW, NOW)).result.ok).toBe(true);
  });
  it('username is not case sensitive', async () => {
    expect((await attemptLogin(seedState, 'SARA.BENALI', PW, NOW)).result.ok).toBe(true);
  });
  it('the matricule is no longer accepted as login', async () => {
    expect((await attemptLogin(seedState, 'E2024001', PW, NOW)).result).toEqual({ ok: false, reason: 'invalid' });
  });
  it('refuses a wrong password without saying which part is wrong', async () => {
    expect((await attemptLogin(seedState, 'sara.benali', 'Mauvais1', NOW)).result).toEqual({ ok: false, reason: 'invalid' });
  });
  it('refuses an unknown username', async () => {
    expect((await attemptLogin(seedState, 'inconnu', PW, NOW)).result).toEqual({ ok: false, reason: 'invalid' });
  });
  it('refuses a pending account', async () => {
    expect((await attemptLogin(seedState, 'youcef.amrani', PW, NOW)).result).toEqual({ ok: false, reason: 'pending' });
  });
  it('locks after 5 failures, even with the right password', async () => {
    let s: AuthState = seedState;
    for (let i = 0; i < MAX_ATTEMPTS; i++) ({ state: s } = await attemptLogin(s, 'benali.yasmine', 'x', NOW));
    expect((await attemptLogin(s, 'benali.yasmine', PW, NOW + 1000)).result).toMatchObject({ reason: 'locked' });
    expect((await attemptLogin(s, 'benali.yasmine', PW, NOW + LOCK_MS + 1)).result.ok).toBe(true);
  });
  it('finds accounts by username or email', () => {
    expect(findByIdentifier(seedState, 'admin')?.role).toBe('admin');
    expect(findByIdentifier(seedState, 'benali@univ.dz')?.username).toBe('benali.yasmine');
  });
});

describe('signup validation (same limits as the server schema)', () => {
  it('accepts valid data', () => {
    expect(validateSignup(seedState, base)).toEqual({});
  });
  it('matricule: 1 to 50 characters', () => {
    expect(validateSignup(seedState, { ...base, matricule: '' }).matricule).toBeTruthy();
    expect(validateSignup(seedState, { ...base, matricule: 'x'.repeat(51) }).matricule).toBeTruthy();
  });
  it('code: 1 to 255 characters', () => {
    expect(validateSignup(seedState, { ...base, code: '' }).code).toBeTruthy();
    expect(validateSignup(seedState, { ...base, code: 'x'.repeat(255) }).code).toBeUndefined();
    expect(validateSignup(seedState, { ...base, code: 'x'.repeat(256) }).code).toBeTruthy();
  });
  it('username: 3 to 100 characters', () => {
    expect(validateSignup(seedState, { ...base, username: 'ab' }).username).toBeTruthy();
    expect(validateSignup(seedState, { ...base, username: 'x'.repeat(100) }).username).toBeUndefined();
    expect(validateSignup(seedState, { ...base, username: 'x'.repeat(101) }).username).toBeTruthy();
  });
  it('email must be valid', () => {
    expect(validateSignup(seedState, { ...base, email: 'pas-un-email' }).email).toBeTruthy();
  });
  it('password: 8 to 128 characters', () => {
    expect(validateSignup(seedState, { ...base, password: 'short', confirm_password: 'short' }).password).toBeTruthy();
    expect(validateSignup(seedState, { ...base, password: 'p'.repeat(129), confirm_password: 'p'.repeat(129) }).password).toBeTruthy();
  });
  it('confirm_password must match password', () => {
    expect(validateSignup(seedState, { ...base, confirm_password: 'Autre12345' }).confirm_password).toBe('Les mots de passe ne correspondent pas.');
  });
  it('refuses a username, matricule or email that already exists', () => {
    const e = validateSignup(seedState, { ...base, username: 'ADMIN', matricule: 'ADM-0001', email: 'admin@univ.dz' });
    expect(e.username).toBeTruthy();
    expect(e.matricule).toBeTruthy();
    expect(e.email).toBeTruthy();
  });
});

describe('signup, approval and rejection', () => {
  it('creates a pending account that cannot sign in', async () => {
    const res = await signup(seedState, base);
    expect(res.errors).toEqual({});
    expect((await attemptLogin(res.state, 'nour.hamidi', 'Motdepasse1', NOW)).result).toEqual({ ok: false, reason: 'pending' });
  });

  it('approval activates the account with the chosen role', async () => {
    const res = await signup(seedState, base);
    const id = res.state.users[res.state.users.length - 1].id;
    const approved = approveAccount(res.state, id, 'enseignant');
    const { result } = await attemptLogin(approved, 'nour.hamidi', 'Motdepasse1', NOW);
    expect(result.ok && result.user.role).toBe('enseignant');
  });

  it('rejection removes the pending account', async () => {
    const res = await signup(seedState, base);
    const id = res.state.users[res.state.users.length - 1].id;
    expect(rejectAccount(res.state, id).users.some((u) => u.username === 'nour.hamidi')).toBe(false);
  });
});

describe('password change and reset', () => {
  it('passwordErrors keeps the 8 to 128 rule', () => {
    expect(passwordErrors('abc').length).toBe(1);
    expect(passwordErrors('a'.repeat(128))).toEqual([]);
  });

  it('changes the password when the current one is right', async () => {
    const id = seedState.users[1].id;
    const res = await changePassword(seedState, id, PW, 'Nouveau2027', 'Nouveau2027');
    expect(res.error).toBeUndefined();
    expect((await attemptLogin(res.state, 'benali.yasmine', 'Nouveau2027', NOW)).result.ok).toBe(true);
  });

  it('refuses a wrong current password', async () => {
    const res = await changePassword(seedState, seedState.users[1].id, 'faux', 'Nouveau2027', 'Nouveau2027');
    expect(res.error).toBe('current');
  });

  it('reset by username works once, and not for unknown accounts', async () => {
    expect(requestReset(seedState, 'inconnu', NOW).token).toBeUndefined();
    const { state, token } = requestReset(seedState, 'benali.yasmine', NOW);
    const ok = await resetPassword(state, token!, 'Nouveau2027', 'Nouveau2027', NOW + 1);
    expect(ok.error).toBeUndefined();
    expect((await resetPassword(ok.state, token!, 'Encore2027', 'Encore2027', NOW + 2)).error).toBe('token');
  });
});

describe('saved data compatibility', () => {
  it('accepts the current seed', () => {
    expect(isAuthState(seedState)).toBe(true);
  });
  it('rejects data saved by the earlier project (no usernames), so the new accounts are used', () => {
    const old = { users: [{ id: 'u1', matricule: 'ADM-0001', email: 'chef@univ.dz', passwordHash: 'x' }], attempts: {}, resets: {} };
    expect(isAuthState(old)).toBe(false);
  });
});
