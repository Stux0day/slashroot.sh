import { BAS_PLATEFORME, BUSTE, dessinerCombattant, type Pinceau, type Pose } from './duel';
import { dessinerEscale, type Escale } from './escale-arene';
import { dessinerSillage } from './sillage';

/** Sur un filet, les bornes délimitent toute la zone d'atterrissage. */
export type Palier =
  | { appui: 'piste'; sol: number }
  | { appui: 'filet'; sol: number; gauche: number; droite: number };
export type Passage = { phase: 'chute' | 'rappel'; age: number };

const FISSURE = 0.21;
const RECEPTION = 0.26;
const RAPPEL = 0.7;
const RETARD_DAEMON = 0.08;
/** Portion du vol encore lumineuse derrière chaque pilote, en secondes. */
const VIE_SILLAGE = 0.4;
const RAYON_SILLAGE = 7;
const POINTS_SILLAGE = 16;
const borner = (u: number) => Math.max(0, Math.min(1, u));
const lisser = (u: number) => u * u * (3 - 2 * u);
/** Chute libre en pixels CSS ; borner sa durée pour les sections très longues. */
const GRAVITE = 920;
const tempsDeVol = (profondeur: number) => Math.max(0.48, Math.min(1.35, Math.sqrt(2 * profondeur / GRAVITE)));

export const dureePassage = (phase: Passage['phase'], profondeur: number) =>
  RETARD_DAEMON + (phase === 'rappel' ? RAPPEL : FISSURE + tempsDeVol(profondeur) + RECEPTION);

// Une dalle vue en perspective, ouverte le long de deux arêtes irrégulières.
const BRECHE = new Path2D('M-22 1 L-15 -3 L-9 -2 L-4 -6 L3 -4 L9 -5 L17 -2 L22 1 V3 H-22 Z');
const FISSURES = new Path2D('M-32 -4 L-24 -3 L-22 0 L-15 -3 L-9 -2 L-4 -6 L3 -4 L9 -5 L17 -2 L22 0 L29 -2 M-4 -6 L-8 -9 L-14 -10 M9 -5 L14 -8 L21 -8');
const ECLAT = new Path2D('M-4 -1 L3 -2 L1 3 Z');
const ENVOLS = [-29, -15, -5, 12, 25];

function dessinerBreche(p: Pinceau, pilote: Pose, vitre: number, echelle: number, ouverture: number) {
  if (ouverture <= 0) return;
  const { ctx, couleurs } = p;
  ctx.save();
  ctx.translate(pilote.x, vitre);
  ctx.scale(echelle * ouverture, echelle);
  ctx.fillStyle = couleurs['--void'];
  ctx.fill(BRECHE);
  ctx.strokeStyle = couleurs[pilote.teinte];
  ctx.lineWidth = 0.85;
  ctx.globalAlpha = 0.68 * ouverture;
  ctx.stroke(FISSURES);
  ctx.restore();
}

/** Les éclats tournent et retombent après les pieds. */
function dessinerEclats(p: Pinceau, haut: Pose, vitre: number, profondeur: number, echelle: number, u: number) {
  const { ctx, couleurs } = p;
  for (const [i, vitesse] of ENVOLS.entries()) {
    ctx.save();
    ctx.translate(
      haut.x + vitesse * (0.4 + u) * echelle,
      vitre + profondeur * u ** 2 - 36 * echelle * u * (1 - u),
    );
    ctx.scale(echelle, echelle);
    ctx.rotate(vitesse * u * 0.18);
    ctx.globalAlpha = (1 - u ** 2) * 0.85;
    ctx.fillStyle = couleurs['--rule'];
    ctx.fill(ECLAT);
    ctx.strokeStyle = couleurs[i % 2 ? '--dim' : haut.teinte];
    ctx.lineWidth = 0.7;
    ctx.stroke(ECLAT);
    ctx.restore();
  }
}

/** Un paquet de lumière remonte le trajet entre les deux balayages. */
function dessinerRappel(p: Pinceau, bas: Pose, haut: Pose, echelle: number, u: number) {
  const { ctx, couleurs } = p;
  const trajet = lisser(borner((u - 0.2) / 0.6));
  const x = bas.x + (haut.x - bas.x) * trajet;
  const y = bas.y + (haut.y - bas.y) * trajet - 16 * echelle;
  ctx.save();
  ctx.strokeStyle = couleurs[haut.teinte];
  ctx.globalAlpha = 0.48 * Math.sin(Math.PI * u);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(bas.x, bas.y - 16 * echelle);
  ctx.lineTo(haut.x, haut.y - 16 * echelle);
  ctx.stroke();
  ctx.fillStyle = couleurs[haut.teinte];
  ctx.globalAlpha = Math.sin(Math.PI * trajet);
  ctx.fillRect(x - 6 * echelle, y, 12 * echelle, 2);
  ctx.restore();
  const apparition = lisser(Math.abs(2 * u - 1));
  dessinerCombattant(p, { ...(u >= 0.5 ? haut : bas), apparition }, echelle);
}

export function surPalier(pilote: Pose, paliers: readonly Palier[], niveau: number, echelle: number): Pose {
  const palier = paliers[niveau];
  if (palier.appui === 'piste') return pilote;
  // Garder un peu de l'élan de la course ou de la glissade. Un pilote
  // immobile dérive d'à peine un pas dans la direction de sa garde.
  const sens = pilote.depuis === null ? pilote.face : Math.sign(pilote.x - pilote.depuis);
  const enMouvement = pilote.foulee != null || pilote.depuis !== null;
  const derive = sens * (enMouvement ? 22 : 10) * echelle;
  const marque = Math.max(palier.gauche, Math.min(palier.droite, pilote.x + derive));
  // Un filet sur deux, resserrer l'écart sans quitter la moitié du pilote.
  // Le filet suivant le ramène sur sa marque, même après un rappel.
  const versCentre = (palier.gauche + palier.droite) / 2 - marque;
  const pas = Math.sign(versCentre) * Math.min(Math.abs(versCentre) / 4, 48 * echelle);
  return {
    x: niveau % 2 === 0 ? marque + pas : marque,
    y: palier.sol,
    face: pilote.face,
    teinte: pilote.teinte,
    bras: 'garde',
    disque: pilote.disque ? 'dos' : null,
    apparition: 1,
    bouclier: 0,
    depuis: null,
  };
}

function dessinerTrajet(p: Pinceau, haut: Pose, bas: Pose, passage: Passage, echelle: number) {
  const { ctx, couleurs } = p;
  const vitre = haut.y + BAS_PLATEFORME * echelle;
  const t = Math.max(0, passage.age - (haut.teinte === '--signal' ? RETARD_DAEMON : 0));
  if (passage.phase === 'rappel') {
    const rappel = borner(t / RAPPEL);
    dessinerBreche(p, haut, vitre, echelle, 1 - rappel);
    dessinerRappel(p, bas, haut, echelle, rappel);
    return;
  }

  const fissure = borner(t / FISSURE);
  dessinerBreche(p, haut, vitre, echelle, lisser(fissure));
  if (t < FISSURE) {
    const appui = (haut.souffle ?? 0) + 1.5 * Math.sin(Math.PI * fissure) ** 2;
    dessinerCombattant(p, { ...haut, souffle: appui }, echelle);
    return;
  }
  const profondeur = bas.y - haut.y;
  const vol = tempsDeVol(profondeur);
  const depuisRupture = t - FISSURE;
  const chute = borner(depuisRupture / vol);
  const impact = borner((depuisRupture - vol) / RECEPTION);
  const position = (u: number) => ({
    x: haut.x + (bas.x - haut.x) * lisser(u),
    y: haut.y + profondeur * u ** 2,
  });
  const pieds = position(chute);
  // Le ruban suit les positions déjà traversées par le dos du pilote.
  // À la réception sa tête s'arrête, puis sa queue la rejoint et s'éteint.
  const resteSillage = 1 - impact;
  const debutTrace = Math.max(0, chute - VIE_SILLAGE * resteSillage / vol);
  if (debutTrace < chute) {
    const trace = Array.from({ length: POINTS_SILLAGE }, (_, i) =>
      position(debutTrace + (chute - debutTrace) * i / POINTS_SILLAGE),
    );
    ctx.save();
    ctx.translate(-4 * haut.face * echelle, -BUSTE * echelle);
    dessinerSillage(
      ctx, trace, pieds, RAYON_SILLAGE * echelle * resteSillage, Math.PI * chute,
      couleurs[haut.teinte], couleurs[p.jour ? '--void' : '--text'],
    );
    ctx.restore();
  }
  const debris = borner(depuisRupture / (vol + RECEPTION));
  dessinerEclats(p, haut, vitre, bas.y - vitre, echelle, debris);
  if (chute < 1) {
    dessinerCombattant(p, {
      ...bas,
      ...pieds,
      repli: Math.sin(Math.PI * chute) ** 2,
      plateforme: false,
    }, echelle);
    return;
  }
  const rayon = (8 + 22 * impact) * echelle;
  ctx.save();
  ctx.strokeStyle = couleurs[haut.teinte];
  ctx.globalAlpha = 0.65 * (1 - impact);
  ctx.beginPath();
  ctx.ellipse(bas.x, bas.y + BAS_PLATEFORME * echelle, rayon, rayon * 0.12, 0, Math.PI, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
  // Les pieds restent sur le filet ; le bassin s'abaisse puis la garde se redresse.
  const amorti = 4.5 * Math.sin(Math.PI * impact) * (1 - impact);
  dessinerCombattant(p, { ...bas, souffle: amorti }, echelle);
}

export function dessinerPassage(
  p: Pinceau, trajets: { haut: Pose; bas: Pose }[], passage: Passage | null, escale: Escale | null, echelle: number,
) {
  if (passage) {
    for (const { haut, bas } of trajets) dessinerTrajet(p, haut, bas, passage, echelle);
  } else {
    for (const { haut } of trajets) dessinerBreche(p, haut, haut.y + BAS_PLATEFORME * echelle, echelle, 1);
    dessinerEscale(p, trajets.map(({ bas }) => bas), escale, echelle);
  }
}
