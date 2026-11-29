import type { Pinceau, Point, Pose } from './duel';
import { transparent } from './fond';

type Appui = { contact: Point; pose: Pose; depuisContact: number; ouvert: number };
type PointPiste = readonly [avance: number, profondeur: number];
type Piste = readonly PointPiste[];

// Plan de la gravure : 0 et 200 sont les deux paumes sur le bord de la dalle.
// Deux dérivations quittent et reprennent la piste à des endroits différents.
const LARGEUR = 200;
const CENTRE = 106;
const AXE = 17;
const FUITE = 0.58;
const RAYON = 8;
const VIA_G: PointPiste = [26, 10];
const REPRISE_HAUTE: PointPiste = [127, AXE];
const DEPART_BAS: PointPiste = [67, AXE];
const VIA_D: PointPiste = [163, 10];
const PRINCIPALE: Piste = [
  [0, 0], [4, 0], [14, 10], VIA_G, [45, 10], [52, AXE], DEPART_BAS,
  REPRISE_HAUTE, [137, AXE], [144, 10], VIA_D, [178, 10], [184, 4], [196, 4], [LARGEUR, 0],
];
const HAUTE: Piste = [VIA_G, [42, 26], [70, 26], [75, 31], [113, 31], REPRISE_HAUTE];
const BASSE: Piste = [DEPART_BAS, [78, 6], [99, 6], [103, 2.8], [145, 2.8], [150, 7.8], [160, 7.8], VIA_D];
const RETOUR: Piste = [
  ...PRINCIPALE.filter(([x]) => x < VIA_G[0]), ...HAUTE,
  ...PRINCIPALE.filter(([x]) => x > REPRISE_HAUTE[0]),
];
const GRAVURES = [
  { piste: PRINCIPALE, epaisseur: 1.55, intensite: 0.76, retard: 0 },
  { piste: HAUTE, epaisseur: 1.05, intensite: 0.59, retard: 0.11 },
  { piste: BASSE, epaisseur: 0.95, intensite: 0.50, retard: 0.20 },
];
const EMPREINTE = new Path2D('M-3.5 -.6 Q-2.8 -1.65 0 -1.65 Q2.8 -1.65 3.5 -.6 Q2.2 .05 0 0 Q-2.2 .05 -3.5 -.6 Z');
const VIA = new Path2D('M-1.65 0 A1.65 1.65 0 1 0 1.65 0 A1.65 1.65 0 1 0 -1.65 0 Z');
const DISQUE = new Path2D('M-8 0 A8 8 0 1 0 8 0 A8 8 0 1 0 -8 0 Z');
const borner = (u: number) => Math.max(0, Math.min(1, u));

/** Ajoute un seul trait continu, même si sa tête ou sa queue est dans un coude. */
function troncon(ctx: CanvasRenderingContext2D, piste: Piste, debut: number, fin: number) {
  if (debut >= fin) return;
  let premier = true;
  for (let i = 1; i < piste.length; i++) {
    const [a, za] = piste[i - 1];
    const [b, zb] = piste[i];
    const u = Math.max(a, debut);
    const v = Math.min(b, fin);
    if (v <= u) continue;
    const pente = (zb - za) / (b - a);
    if (premier) {
      ctx.moveTo(u, za + (u - a) * pente);
      premier = false;
    }
    ctx.lineTo(v, za + (v - a) * pente);
  }
}

function filament(
  ctx: CanvasRenderingContext2D, piste: Piste, queue: number, tete: number, teinte: string, pointe: string, alpha: number,
) {
  const a = Math.min(queue, tete);
  const b = Math.max(queue, tete);
  if (b <= piste[0][0] || a >= piste[piste.length - 1][0]) return;
  const degrade = ctx.createLinearGradient(queue, 0, tete, 0);
  degrade.addColorStop(0, transparent(teinte));
  degrade.addColorStop(0.78, teinte);
  degrade.addColorStop(1, pointe);
  ctx.beginPath();
  troncon(ctx, piste, a, b);
  ctx.strokeStyle = degrade;
  ctx.lineWidth = 4.5;
  ctx.globalAlpha = 0.22 * alpha;
  ctx.stroke();
  ctx.lineWidth = 2.1;
  ctx.globalAlpha = alpha;
  ctx.stroke();
  // Le point chaud reste bref dans les virages ; la traînée seule s'étire.
  const nez = tete - 0.065 * (tete - queue);
  ctx.beginPath();
  troncon(ctx, piste, Math.min(nez, tete), Math.max(nez, tete));
  ctx.strokeStyle = pointe;
  ctx.lineWidth = 2.65;
  ctx.stroke();
}

function dessinerDisque(
  p: Pinceau, correction: number, arcs: number[], encres: string[], t: number, lumiere: number, passage: number,
) {
  const { ctx, couleurs, jour } = p;
  const presence = Math.max(...arcs) * lumiere;
  if (!presence) return;
  const verrou = Math.min(...arcs);
  ctx.save();
  ctx.translate(CENTRE, AXE);
  ctx.scale(correction, 1);
  const onde = borner((t - 1.68) / 0.48);
  const halo = ctx.createRadialGradient(0, 0, 3, 0, 0, 15);
  halo.addColorStop(0, couleurs['--signal']);
  halo.addColorStop(1, transparent(couleurs['--signal']));
  ctx.globalAlpha = presence * ((jour ? 0.10 : 0.19) + 0.2 * passage);
  ctx.fillStyle = halo;
  ctx.fillRect(-15, -15, 30, 30);
  ctx.globalAlpha = presence;
  ctx.fillStyle = couleurs['--panel'];
  ctx.fill(DISQUE);
  ctx.beginPath();
  ctx.arc(0, 0, 4.65, 0, 2 * Math.PI);
  ctx.fillStyle = couleurs['--void'];
  ctx.fill();
  ctx.lineCap = 'round';
  for (const [i, avance] of arcs.entries()) {
    if (!avance) continue;
    const prise = i === 0 ? Math.PI : 0;
    const angle = avance * (Math.PI / 2 - 0.10);
    ctx.beginPath();
    ctx.arc(0, 0, RAYON, prise - angle, prise + angle);
    ctx.strokeStyle = encres[i];
    ctx.globalAlpha = 0.18 * presence;
    ctx.lineWidth = 3.8;
    ctx.stroke();
    ctx.globalAlpha = presence;
    ctx.lineWidth = 1.35;
    ctx.stroke();
  }
  // Les trois secteurs du disque d'identité pivotent d'un cran au verrouillage.
  ctx.globalAlpha = verrou * lumiere;
  ctx.strokeStyle = couleurs['--dim'];
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const angle = 2 * Math.PI / 3 * i + 0.72 * onde;
    ctx.moveTo(4.65 * Math.cos(angle), 4.65 * Math.sin(angle));
    ctx.arc(0, 0, 4.65, angle, angle + 1.57);
  }
  ctx.stroke();
  if (passage > 0) {
    ctx.globalAlpha = verrou * lumiere * passage;
    ctx.strokeStyle = couleurs['--text'];
    ctx.stroke();
  }
  if (onde > 0 && onde < 1) {
    ctx.globalAlpha = verrou * lumiere * (1 - onde) ** 2 * 0.65;
    ctx.strokeStyle = couleurs['--signal'];
    ctx.beginPath();
    ctx.arc(0, 0, RAYON + 7 * onde, 0, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}

export function dessinerCircuit(p: Pinceau, prises: Appui[], meneur: number, t: number, lumiere: number, echelle: number) {
  const { ctx, couleurs, jour } = p;
  const [g, d] = prises;
  const largeur = d.contact.x - g.contact.x;
  const unite = Math.min(echelle, Math.abs(largeur) / 150);
  if (!unite || !lumiere) return;
  const encres = prises.map(({ pose }) => couleurs[pose.teinte]);
  for (const [i, { contact, depuisContact, ouvert }] of prises.entries()) {
    if (depuisContact < 0) continue;
    ctx.save();
    ctx.translate(contact.x, contact.y);
    ctx.scale(unite, unite);
    const impact = borner(depuisContact / 0.38);
    if (impact < 1) {
      const rayon = 2 + 8 * impact;
      ctx.beginPath();
      ctx.ellipse(0, -0.2 * rayon, rayon, 0.2 * rayon, 0, 0, 2 * Math.PI);
      ctx.strokeStyle = encres[i];
      ctx.lineWidth = 0.75;
      ctx.globalAlpha = (1 - impact) ** 2 * lumiere;
      ctx.stroke();
    }
    if (ouvert > 0) {
      ctx.globalAlpha = lumiere * borner(ouvert / 0.035);
      ctx.fillStyle = encres[i];
      ctx.fill(EMPREINTE);
    }
    ctx.restore();
  }
  if (!g.ouvert && !d.ouvert) return;

  // Étirer les rails entre les paumes. Les pastilles et le disque gardent
  // leur diamètre quelle que soit la distance entre les deux pilotes.
  const correction = unite * LARGEUR / Math.abs(largeur);
  ctx.save();
  ctx.transform(largeur / LARGEUR, (d.contact.y - g.contact.y) / LARGEUR, 0, -FUITE * unite, g.contact.x, g.contact.y);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const metal = ctx.createLinearGradient(0, 0, LARGEUR, 0);
  metal.addColorStop(0, encres[0]);
  metal.addColorStop(0.46, encres[0]);
  metal.addColorStop(0.61, encres[1]);
  metal.addColorStop(1, encres[1]);
  for (const { piste, epaisseur, intensite, retard } of GRAVURES) {
    const a = CENTRE * borner((g.ouvert - retard) / (1 - retard));
    const b = LARGEUR - (LARGEUR - CENTRE) * borner((d.ouvert - retard) / (1 - retard));
    ctx.beginPath();
    if (a >= b) {
      troncon(ctx, piste, 0, LARGEUR);
    } else {
      troncon(ctx, piste, 0, a);
      troncon(ctx, piste, b, LARGEUR);
    }
    ctx.strokeStyle = metal;
    ctx.globalAlpha = lumiere * intensite * (jour ? 0.10 : 0.17);
    ctx.lineWidth = epaisseur + 2.8;
    ctx.stroke();
    ctx.globalAlpha = lumiere * intensite;
    ctx.lineWidth = epaisseur;
    ctx.stroke();
    if (a > 0 && a < CENTRE) filament(ctx, piste, a - 10 * correction, a, encres[0], encres[0], lumiere);
    if (b < LARGEUR && b > CENTRE) filament(ctx, piste, b + 10 * correction, b, encres[1], jour ? encres[1] : encres[0], lumiere);
  }

  const frontG = CENTRE * g.ouvert;
  const frontD = LARGEUR - (LARGEUR - CENTRE) * d.ouvert;
  for (const [i, [x, z]] of [VIA_G, VIA_D].entries()) {
    const visible = borner((i === 0 ? frontG - x : x - frontD) / 3);
    if (!visible) continue;
    ctx.save();
    ctx.translate(x, z);
    ctx.scale(correction, 1);
    ctx.globalAlpha = visible * lumiere;
    ctx.fillStyle = couleurs['--void'];
    ctx.fill(VIA);
    ctx.strokeStyle = encres[i];
    ctx.lineWidth = 0.85;
    ctx.stroke(VIA);
    ctx.restore();
  }

  let passage = 0;
  if (g.ouvert === 1 && d.ouvert === 1) {
    const retour = t >= 2.72;
    const source = retour ? 1 - meneur : meneur;
    const sens = source === 0 ? 1 : -1;
    const distance = LARGEUR * (t - (retour ? 2.72 : 1.70)) / 0.86;
    const tete = source === 0 ? distance : LARGEUR - distance;
    const teinte = encres[source];
    const vif = jour ? teinte : couleurs['--text'];
    if (!retour) passage = borner(1 - Math.abs(tete - CENTRE) / (13 * correction));
    filament(ctx, retour ? RETOUR : PRINCIPALE, tete - sens * 18 * correction, tete, teinte, vif, lumiere);
    const echo = tete - sens * 8 * correction;
    filament(ctx, BASSE, echo - sens * 10 * correction, echo, teinte, vif, 0.66 * lumiere);
  }
  const rayonX = RAYON * correction;
  const arcs = [borner(1 - (CENTRE - frontG) / rayonX), borner(1 - (frontD - CENTRE) / rayonX)];
  dessinerDisque(p, correction, arcs, encres, t, lumiere, passage);
  ctx.restore();
}
