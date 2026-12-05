// Calculs communs aux présentations de la section « expérience »
// (Experience*.astro).

import type { ActiviteParallele, Experience } from '../data/site';

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

/** « Septembre 2022 » → { annee: 2022, mois: 8 } (mois de 0 à 11) ;
 *  « 2022 » → { annee: 2022, mois: null }. */
export function lireDate(date: string): { annee: number; mois: number | null } {
  const mots = date.trim().split(/\s+/);
  if (mots.length === 1) return { annee: Number(mots[0]), mois: null };
  const mois = MOIS.indexOf(mots[0].toLowerCase());
  return { annee: Number(mots[1]), mois: mois < 0 ? null : mois };
}

/** « Septembre 2022 » → « sept. 2022 », comme une date courte de git ;
 *  « 2022 » reste « 2022 ». */
export function dateCourte(date: string): string {
  const { annee, mois } = lireDate(date);
  return mois === null ? String(annee) : `${MOIS_COURTS[mois]} ${annee}`;
}

/** « Septembre 2022 » → 2022,67 : position sur une échelle en années. */
export function dateDecimale(date: string): number {
  const { annee, mois } = lireDate(date);
  return annee + (mois ?? 0) / 12;
}

/** Nom court pour les écrans façon terminal : premier mot, minuscules, sans
 *  accent (« Communauté de communes » → « communaute »). */
export function nomCourt(nom: string): string {
  return nom
    .split(/[\s–-]+/)[0]
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

export interface Parallele extends ActiviteParallele {
  /** Début en année décimale. */
  depuis: number;
  /** « depuis 2022 », « depuis sept. 2022 ». */
  periode: string;
}

/** Activités parallèles, avec leurs dates prêtes à afficher. */
export function preparerParalleles(liste: ActiviteParallele[]): Parallele[] {
  return liste.map((a) => ({ ...a, depuis: dateDecimale(a.debut), periode: `depuis ${dateCourte(a.debut)}` }));
}

export interface Employeur {
  entreprise: string;
  note?: string;
  /** Postes du plus récent au plus ancien. */
  postes: Experience[];
  /** Début et fin en années décimales. La fin est le début de l'employeur
   *  suivant (plus récent), ou `maintenant` pour l'actuel. */
  debut: number;
  fin: number;
  /** « 2020 – 2026 », « 2026 – aujourd'hui ». */
  periode: string;
  actuel: boolean;
}

/** Regroupe les postes consécutifs d'un même employeur, dans l'ordre de la
 *  liste (du plus récent au plus ancien). */
export function regrouperParEmployeur(experiences: Experience[], maintenant = new Date()): Employeur[] {
  const groupes: Omit<Employeur, 'debut' | 'fin' | 'periode' | 'actuel'>[] = [];
  for (const poste of experiences) {
    const dernier = groupes.at(-1);
    if (dernier && dernier.entreprise === poste.entreprise) dernier.postes.push(poste);
    else groupes.push({ entreprise: poste.entreprise, note: poste.note, postes: [poste] });
  }
  const aujourdhui = maintenant.getFullYear() + maintenant.getMonth() / 12;
  return groupes.map((g, i) => {
    const debut = dateDecimale(g.postes.at(-1)!.debut);
    const fin = i === 0 ? aujourdhui : dateDecimale(groupes[i - 1].postes.at(-1)!.debut);
    const anneeDebut = Math.floor(debut);
    const anneeFin = i === 0 ? 'aujourd’hui' : String(Math.floor(fin));
    return {
      ...g,
      debut,
      fin,
      periode: String(anneeDebut) === anneeFin ? anneeFin : `${anneeDebut} – ${anneeFin}`,
      actuel: i === 0,
    };
  });
}
