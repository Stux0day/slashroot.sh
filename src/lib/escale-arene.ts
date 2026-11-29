import { dessinerCircuit } from './circuit-travaux';
import { dessinerClub } from './club-end-of-line';
import { contactAuSol, dessinerCombattant, type Pinceau, type Pose } from './duel';

/** En secondes. Le mix du club boucle sur deux mesures à 120 BPM. */
const PERIODES = { pile: 2.9, reseau: 4.8, club: 4 };
const FONDU_SORTIE = 0.14;
/** Hauteur du dessin au-dessus des semelles, projection et sauts compris. */
export const HAUTEUR_ESCALE = 52;
export type Escale = { geste: keyof typeof PERIODES; age: number; presence: number };

export function ouvrirEscale(niveau: number, dernier: number): Escale {
  const geste = niveau === dernier ? 'club' : niveau === 1 ? 'pile' : 'reseau';
  return { geste, age: 0, presence: 1 };
}

/** Suspendre le geste hors champ ; au départ, le fondre sans
 *  attendre la fin du tour. Une inversion du défilement reprend le même geste. */
export function avancerEscale(escale: Escale, dt: number, enVue: boolean, rester: boolean) {
  if (!enVue) return rester;
  escale.age += dt;
  const variation = (rester ? dt : -dt) / FONDU_SORTIE;
  escale.presence = Math.max(0, Math.min(1, escale.presence + variation));
  return escale.presence > 0;
}

function lisser(u: number) {
  const t = Math.max(0, Math.min(1, u));
  return t * t * (3 - 2 * t);
}

/** Lever, tenir, puis relâcher un geste, en secondes depuis l'arrivée. */
const enveloppe = (t: number, debut: number, fin: number, fondu: number) =>
  lisser(Math.min(t - debut, fin - t) / fondu);

// Vue de dessus ; le contexte projette les plaques tournantes en perspective.
const LAME = new Path2D('M-7 -7 H7 V7 H-7 Z');
const PISTE = new Path2D('M-5 1.5 H-2.5 L0 -1 H4');

function projeter(p: Pinceau, pilote: Pose, t: number, fondu: number, echelle: number) {
  const { ctx, couleurs } = p;
  const main = enveloppe(t, 0, 2.55, 0.38) * fondu;
  const balance = Math.sin(3.6 * t);
  const souffle = -(1.2 + balance) * main;
  ctx.save();
  ctx.translate(pilote.x, pilote.y);
  ctx.scale(pilote.face * echelle, echelle);
  ctx.translate(14, -21 + souffle);
  ctx.fillStyle = ctx.strokeStyle = couleurs[pilote.teinte];
  ctx.lineWidth = 1.25;
  for (let i = 0; i < 3; i++) {
    const ouvert = enveloppe(t, 0.3 + 0.14 * i, 2.25 - 0.09 * i, 0.32) * fondu;
    if (!ouvert) continue;
    ctx.save();
    const hauteur = 5 + 5 * i + 1.4 * Math.sin(4 * t - 0.6 * i);
    ctx.translate(0, -hauteur * ouvert);
    ctx.scale(ouvert, 0.43 * ouvert);
    ctx.rotate(Math.PI / 4 + 1.6 * t - 0.16 * i);
    ctx.globalAlpha = 0.2 * ouvert;
    ctx.fill(LAME);
    ctx.globalAlpha = 0.95 * ouvert;
    ctx.stroke(LAME);
    ctx.stroke(PISTE);
    ctx.restore();
  }
  ctx.restore();
  dessinerCombattant(p, { ...pilote, bras: 'projeter', amplitudeBras: main * (0.94 + 0.06 * balance), souffle }, echelle);
}

function deployerReseau(p: Pinceau, pilotes: Pose[], meneur: number, t: number, fondu: number, echelle: number) {
  // Même en cas de rappel interrompu, éteindre les fils avant de décoller
  // les mains ; dans l'autre sens, finir de s'agenouiller avant de rallumer.
  const maintien = lisser(fondu / 0.45);
  const lumiere = lisser((fondu - 0.45) / 0.55);
  const prises = pilotes.map((pilote, i) => {
    const retard = i === meneur ? 0 : 0.22;
    const flexion = 0.48;
    const depuisContact = t - retard - flexion;
    const lever = i === meneur ? 4.27 : 4.39;
    const appui = lisser((t - retard) / flexion) * (1 - lisser((t - lever) / 0.38)) * maintien;
    const pose: Pose = { ...pilote, bras: 'deployer', amplitudeBras: appui };
    const ouvert = lisser((depuisContact - 0.045) / 0.94) * lisser((lever - t) / 0.55);
    return { pose, contact: contactAuSol(pilote, echelle), depuisContact, ouvert };
  });
  dessinerCircuit(p, prises, meneur, t, lumiere, echelle);
  for (const { pose } of prises) dessinerCombattant(p, pose, echelle);
}

export function dessinerEscale(p: Pinceau, pilotes: Pose[], escale: Escale | null, echelle: number) {
  if (!escale) {
    for (const pilote of pilotes) dessinerCombattant(p, pilote, echelle);
    return;
  }
  const periode = PERIODES[escale.geste];
  const t = escale.age % periode;
  const meneur = Math.floor(escale.age / periode) % 2;
  const fondu = lisser(escale.presence);
  switch (escale.geste) {
    case 'pile':
      pilotes.forEach((pilote, i) => projeter(p, pilote, t - (i === meneur ? 0 : 0.18), fondu, echelle));
      break;
    case 'reseau':
      deployerReseau(p, pilotes, meneur, t, fondu, echelle);
      break;
    case 'club':
      dessinerClub(p, pilotes, t / periode, lisser(escale.age / 0.45) * fondu, echelle);
      break;
  }
}
