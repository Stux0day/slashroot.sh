// Calculs communs aux deux présentations de la section « expérience »
// (ExperienceGit.astro et ExperienceChronologie.astro).

import type { Experience } from '../data/site';

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

/** « Septembre 2022 » → { annee: 2022, mois: 8 } (mois de 0 à 11). */
export function lireDate(date: string): { annee: number; mois: number } {
  const [mot, annee] = date.trim().split(/\s+/);
  const mois = MOIS.indexOf(mot.toLowerCase());
  return { annee: Number(annee), mois: mois < 0 ? 0 : mois };
}

/** « Septembre 2022 » → « sept. 2022 », comme une date courte de git. */
export function dateCourte(date: string): string {
  const { annee, mois } = lireDate(date);
  return `${MOIS_COURTS[mois]} ${annee}`;
}

/** « Septembre 2022 » → 2022,67 : position sur une échelle en années. */
export function dateDecimale(date: string): number {
  const { annee, mois } = lireDate(date);
  return annee + mois / 12;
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
