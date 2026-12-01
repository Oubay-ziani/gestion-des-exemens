import { describe, expect, it } from 'vitest';
import { planImport, validateRecord, usageCount, fieldForHeader } from './records';
import { parseCsv } from './csv';
import { entitySeed } from '../data/entities';
import type { EntityMap } from '../types';

const data: EntityMap = entitySeed;

describe('validateRecord', () => {
  it('requires the mandatory fields', () => {
    const e = validateRecord('rooms', { name: '', capacity: '', location: '' }, data);
    expect(e.name).toBeTruthy();
    expect(e.capacity).toBeTruthy();
    expect(e.location).toBeTruthy();
  });

  it('refuses a duplicate name, ignoring case and accents', () => {
    const e = validateRecord('rooms', { name: 'AMPHI a', capacity: '10', location: 'x' }, data);
    expect(e.name).toBe('Cette valeur existe déjà.');
  });

  it('allows keeping the same name when editing that item', () => {
    const e = validateRecord('rooms', { name: 'Amphi A', capacity: '240', location: 'Bloc A' }, data, 'r1');
    expect(e.name).toBeUndefined();
  });

  it('checks the capacity is a positive integer', () => {
    expect(validateRecord('rooms', { name: 'X1', capacity: '0', location: 'x' }, data).capacity).toBeTruthy();
    expect(validateRecord('rooms', { name: 'X1', capacity: '12.5', location: 'x' }, data).capacity).toBeTruthy();
    expect(validateRecord('rooms', { name: 'X1', capacity: '30', location: 'x' }, data).capacity).toBeUndefined();
  });

  it('checks the email format', () => {
    const e = validateRecord('teachers', { matricule: 'ENS-0099', name: 'A B', email: 'pas-un-email', speciality: 'x' }, data);
    expect(e.email).toBe('Adresse courriel invalide.');
  });

  it('checks the academic year format and that the end date follows the start date', () => {
    expect(validateRecord('years', { label: '2026/27', start: '2026-09-01', end: '2027-07-01' }, data).label).toBeTruthy();
    const e = validateRecord('years', { label: '2028-2029', start: '2028-09-01', end: '2028-08-01' }, data);
    expect(e.end).toContain('après');
  });

  it('refuses a group that does not belong to the chosen level', () => {
    const e = validateRecord('students', { matricule: 'E2025999', name: 'Nour', email: 'nour@univ.dz', levelId: 'l2', speciality: 'Tronc commun', groupId: 'g1' }, data);
    expect(e.groupId).toContain('niveau');
  });

  it('refuses a reference that does not exist', () => {
    const e = validateRecord('modules', { code: 'INF999', name: 'Test', semesterId: 'nope', teacherId: 't1', status: 'Actif' }, data);
    expect(e.semesterId).toBeTruthy();
  });

  it('refuses a status that is not in the list', () => {
    const e = validateRecord('modules', { code: 'INF999', name: 'Test', semesterId: 's1', teacherId: 't1', status: 'Inconnu' }, data);
    expect(e.status).toBe('Choix invalide.');
  });
});

describe('usageCount', () => {
  it('counts the items that point to a semester (used to block deletion)', () => {
    expect(usageCount(data, 'semesters', 's1')).toBeGreaterThan(0);
  });
  it('is zero for an unused item', () => {
    expect(usageCount(data, 'rooms', 'r1')).toBe(0);
  });
});

describe('import', () => {
  it('reads CSV with semicolons and quoted fields', () => {
    expect(parseCsv('Nom;"Prénom, junior";Niveau\nA;B;C')).toEqual([['Nom', 'Prénom, junior', 'Niveau'], ['A', 'B', 'C']]);
  });

  it('maps French headers and aliases to fields', () => {
    expect(fieldForHeader('students', 'Niveau')?.key).toBe('levelId');
    expect(fieldForHeader('students', 'Spécialité')?.key).toBe('speciality');
    expect(fieldForHeader('students', 'Groupe')?.key).toBe('groupId');
  });

  it('imports valid student rows, resolving level and group by their names', () => {
    const csv = parseCsv('Matricule;Nom complet;Courriel;Niveau;Spécialité;Groupe\nE2025010;Nour Hamidi;nour@univ.dz;L3 IG;Génie logiciel;L3 IG · Groupe B');
    const plan = planImport('students', csv, data);
    expect(plan.invalid).toEqual([]);
    expect(plan.valid[0].item).toMatchObject({ levelId: 'l3', groupId: 'g2' });
  });

  it('reports invalid rows with their line number and keeps the valid ones', () => {
    const csv = parseCsv('Matricule;Nom complet;Courriel;Niveau;Spécialité;Groupe\nE2025011;Ok;ok@univ.dz;L3 IG;GL;L3 IG · Groupe A\nE2025012;Bad;pas-un-mail;L3 IG;GL;L3 IG · Groupe A\nE2025013;Mauvais;m@univ.dz;L9;GL;L3 IG · Groupe A');
    const plan = planImport('students', csv, data);
    expect(plan.valid.map((v) => v.line)).toEqual([2]);
    expect(plan.invalid.map((i) => i.line)).toEqual([3, 4]);
    expect(plan.invalid[0].errors.email).toBeTruthy();
    expect(plan.invalid[1].errors.levelId).toBeTruthy();
  });

  it('detects duplicates inside the same file', () => {
    const csv = parseCsv('Code;Nom du module;Semestre;Enseignant;Statut\nINF500;A;Semestre 1;Dr. Benali Yasmine;Actif\nINF500;B;Semestre 1;Dr. Benali Yasmine;Actif');
    const plan = planImport('modules', csv, data);
    expect(plan.valid.length).toBe(1);
    expect(plan.invalid[0].errors.code).toBe('Cette valeur existe déjà.');
  });

  it('refuses the file when a required column is missing', () => {
    const plan = planImport('rooms', parseCsv('Nom;Capacité\nSalle 1;30'), data);
    expect(plan.missingColumns).toEqual(['Localisation']);
    expect(plan.valid).toEqual([]);
  });
});
