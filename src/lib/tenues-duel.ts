import type { Pinceau, Pose } from './duel';

/** Patrons dans le repère du pilote, regard vers la droite, origine à
 *  l'épaule. La bordure du casque, sa vitre et sa lumière sont distinctes :
 *  le visage reste lisible même lorsque la visière ne fait que quelques pixels. */
const TENUES = {
  // Flynn : cuir de piste ajusté, verrière panoramique et bande en écharpe.
  '--text': {
    carrure: 4.5,
    epaisseur: 1,
    buste: new Path2D(
      'M-5.1 .15 Q-5 -1.65 -3 -1.95 L-1.8 -2.55 H1.6 L2.45 -1.7 Q5.2 -1.75 5.15 .6 ' +
      'Q5 3.1 3.3 4.85 L2.95 7.8 L1.55 8.85 L-2.65 7.9 L-3.55 5.7 Q-5.1 3 -5.1 .15Z',
    ),
    plastron: new Path2D(
      'M-4.7 -.25 Q-3.95 -1.75 -2.9 -1.55 Q-.2 .55 3.85 -.55 Q4.65 .55 4.1 2.1 Q1.25 4 -1.25 3.4Z ' +
      'M-3.55 3.6 L-.7 4.95 L-.5 5.55 L-2.95 4.75Z M-2.95 5.6 L-.75 6.65 L-.6 7.3 L-2.55 6.45Z',
    ),
    circuit: new Path2D('M-4.65 -.9 Q-3 .15 -.8 .7 Q2.65 1.65 2.65 4.35 V7.3 L1.2 8.35 V4.65 Q1.25 2.8 -1.5 2 Q-3.65 1.45 -4.85 .35Z'),
    casque: new Path2D(
      'M-4.8 -3.8 C-5.15 -7.9 -2.75 -10.65 .7 -10.65 Q4.4 -10.65 5.15 -7.3 ' +
      'L5.55 -5.4 L4.65 -4.7 L4.05 -2.5 L2.2 -1.35 L-.65 -1.7 L-2.15 -3.2Z',
    ),
    calotte: new Path2D(
      'M-4.25 -5.7 Q-4.25 -9.8 .6 -10.05 Q2.95 -10.2 3.95 -8.6 Q-.95 -9.55 -4.25 -5.7Z ' +
      'M-2.8 -4.25 Q-.55 -3.45 1.7 -3.75 L3.3 -4.05 L1.4 -2.9 L-.4 -2.85Z',
    ),
    vitre: new Path2D('M-3.95 -6 Q-.65 -5.8 4.95 -7.6 L5.3 -5.55 L3.9 -3.9 Q.3 -3.6 -3.2 -4.7Z'),
    visiere: new Path2D('M-3.6 -5.95 Q.8 -5.9 5.1 -7.45 L5.35 -6.25 Q1.4 -4.45 -2.95 -4.8Z'),
  },
  // Daemon : plastron à pans coupés, épaulières débordantes et optique fendue.
  '--signal': {
    carrure: 5.45,
    epaisseur: 1.2,
    buste: new Path2D(
      'M-7 1.7 L-6 -1.6 L-3.8 -2.65 L-2.2 -2.2 L-1.65 -2.9 H1.85 L2.6 -1.95 ' +
      'L4.8 -2.5 L6.85 -.9 L7.4 1.8 L5.15 3 L3.5 5.8 L3.3 7.4 L.75 9.05 L-3.15 7.6 L-3.65 5.15 L-5.2 2.8Z',
    ),
    plastron: new Path2D(
      'M-6.5 1 L-5.7 -1.35 L-3.95 -2.1 L-4.55 .85Z M3.05 -.8 L4.75 -2.05 L6.25 -.6 L6.65 1.3 L4.35 1.95Z ' +
      'M-3.9 1.85 L.65 3.2 L4.25 1.65 L3.1 5.1 L.5 6.9 L-2.9 5Z',
    ),
    circuit: new Path2D(
      'M-4.6 .25 L.55 2.25 L4.5 .35 L4.15 2.05 L.55 4 L-4.15 2.05Z ' +
      'M-2.85 4.6 L.5 5.9 L3.1 4.45 L2.8 5.85 L.55 7.3 L-2.6 5.95Z',
    ),
    casque: new Path2D('M-4.95 -7.95 L-2.8 -10.45 L2.35 -10.65 L4.85 -8.55 L5.65 -6.3 L4.95 -4.95 L4.65 -2.85 L2 -1.15 L-1.8 -1.85 L-4.4 -3.6Z'),
    calotte: new Path2D('M-4.4 -7.8 L-2.55 -9.9 L2.1 -10.1 L3.1 -9.25 L-1.35 -8.95 L-3.4 -6.5Z M2.25 -2.1 L4.3 -4.5 L4.05 -3.15Z'),
    vitre: new Path2D('M-4.1 -7.55 L.85 -6.4 L5.05 -7.9 L5.35 -6.25 L4.2 -4.55 L.7 -3.8 L-3.8 -5Z'),
    visiere: new Path2D('M-4.15 -7.1 L.15 -6.15 L.45 -4.55 L-3.65 -5.7Z M1.55 -6.15 L5.1 -7.65 L4.85 -5.9 L1.35 -4.55Z'),
  },
};

// Une pièce articulée va de 0 à 1 en longueur, et de -1 à 1 en largeur.
// Le liseré s'interrompt avant le joint, qui reste en tissu souple.
const PROTECTION = new Path2D('M-.075 -.32 Q-.05 -.88 .18 -1 L.5 -.91 L.94 -.51 L1.04 -.1 L.97 .48 L.28 .83 Q.05 .86 -.045 .49Z');
const FACETTE = new Path2D('M.025 -.5 L.2 -.95 L.48 -.84 L.92 -.51 L.71 .06 L.18 -.06Z');
const LISERE = new Path2D('M.1 -.59 L.23 -.76 L.88 -.48 L.77 -.16 L.25 -.31 L.13 -.17Z');
const BOTTE = new Path2D('M-1.45 -2.8 L.95 -3.05 L1.4 -1.55 L3.15 -.85 L3.3 -.15 Q1.25 .25 -1.7 -.05Z');
const SEMELLE = new Path2D('M-.45 -.85 L2.05 -.9 L3.05 -.55 L2.9 -.2 H-.6Z');
const GANT = new Path2D('M-1.2 -.7 L-.45 -1.18 L.75 -1.1 L1.5 -.45 L1.35 .65 L.5 1.1 L-.85 .9Z');
const JOINTURE = new Path2D('M-.5 -.91 L.6 -.86 L1.18 -.36 L.7 -.13 L-.38 -.34Z');
const COMBINAISON = new Path2D('M-1.85 -4.35 L1.55 -4.05 L2 -.8 H-2.1Z M-3.15 5.7 L3.2 6.1 L3.65 9.25 L1.35 11 L-1 10.8 L-3.55 9.4Z');
const CEINTURE = new Path2D('M-3 8.5 L.9 9.45 L3.25 8.3 L3.35 9.1 L1.05 10.2 L-3.2 9.25Z');
const RAYON_DISQUE_PORTE = 3.85;
/** Origine des bras dans le repère des semelles. */
export const HAUTEUR_EPAULE = 21;

type Corps = Pick<Pose, 'face' | 'teinte' | 'disque' | 'eclat'> & {
  bras: number[];
  jambes: number[];
  alpha: number;
  dy?: number;
  /** De face en garde (0), de profil sur la moto (1). */
  profil?: number;
  /** Du buste droit (0) au poids porté sur la paume avant (1). */
  appuiSol?: number;
};

/** Même dessin des matières sur la piste et derrière les platines : une
 *  coque, un méplat qui accroche la lumière et un liseré à l'extérieur. */
export function pinceauTenue(
  ctx: CanvasRenderingContext2D,
  encres: { base: string; reflet: string; lumiere: string },
  alpha: number,
  epaisseur = 1,
) {
  const { base, reflet, lumiere } = encres;

  const remplir = (forme: Path2D, couleur: string, opacite = 1) => {
    ctx.fillStyle = couleur;
    ctx.globalAlpha = alpha * opacite;
    ctx.fill(forme);
  };
  const piece = (ax: number, ay: number, bx: number, by: number, largeur: number, relief: number) => {
    const dx = bx - ax;
    const dy = by - ay;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.scale(Math.hypot(dx, dy), largeur * epaisseur);
    remplir(PROTECTION, base);
    remplir(FACETTE, reflet, 0.36 * relief);
    remplir(LISERE, lumiere, relief);
    ctx.restore();
  };
  const avantBras = (cx: number, cy: number, mx: number, my: number, relief: number, recul = 0, paume = 0) => {
    const angle = Math.atan2(my - cy, mx - cx);
    // En prise, la pose donne le centre du disque : les doigts en serrent le bord.
    const poignetX = mx - Math.cos(angle) * recul;
    const poignetY = my - Math.sin(angle) * recul;
    piece(cx, cy, poignetX, poignetY, 1.8, relief);
    ctx.save();
    ctx.translate(poignetX, poignetY);
    ctx.rotate(angle * (1 - paume));
    if (paume) ctx.scale(1 + 0.55 * paume, 1 - 0.35 * paume);
    remplir(GANT, base);
    remplir(JOINTURE, reflet, 0.68 * relief);
    ctx.restore();
  };
  const coque = (contour: Path2D, meplat: Path2D) => {
    remplir(contour, base);
    ctx.strokeStyle = reflet;
    ctx.lineWidth = 0.45;
    ctx.globalAlpha = alpha * 0.42;
    ctx.stroke(contour);
    remplir(meplat, reflet, 0.23);
  };
  const circuit = (forme: Path2D) => {
    ctx.strokeStyle = lumiere;
    ctx.globalAlpha = alpha * 0.18;
    ctx.lineWidth = 1.35;
    ctx.stroke(forme);
    remplir(forme, lumiere);
  };
  return { remplir, piece, avantBras, coque, circuit };
}

/** Même costume en selle, en garde et dans les images de désagrégation. */
export function dessinerSilhouette(p: Pinceau, x: number, y: number, c: Corps) {
  const { ctx, couleurs, jour } = p;
  const { alpha, teinte, profil = 0, appuiSol = 0 } = c;
  const tenue = TENUES[teinte];
  const sombre = couleurs[jour ? '--text' : '--void'];
  const graphite = couleurs[jour ? '--text' : '--rule'] ?? sombre;
  const reflet = couleurs[jour ? '--void' : '--text'];
  // En plein jour, les bandes de Flynn sont découpées dans la couleur du papier.
  const lumiere = teinte === '--text' ? reflet : couleurs[teinte];
  const { remplir, piece, avantBras, coque, circuit } = pinceauTenue(ctx, { base: graphite, reflet, lumiere }, alpha, tenue.epaisseur);
  const epaule = -HAUTEUR_EPAULE + (c.dy ?? 0);
  const avanceEpaule = 5.15 * appuiSol;
  const hanche = epaule + 8.5;
  const [coudeX, coudeY, gantX, gantY, coudeArX, coudeArY, gantArX, gantArY] = c.bras;
  const [genouArX, genouArY, piedArX, piedArY, genouX, genouY, piedX, piedY] = c.jambes;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(c.face, 1);
  ctx.lineJoin = 'round';
  const botte = (px: number, py: number, relief: number) => {
    ctx.save();
    ctx.translate(px, py);
    remplir(BOTTE, graphite);
    remplir(SEMELLE, lumiere, relief);
    ctx.restore();
  };
  // Disque d'identité ajouré : une tranche dans le dos, le cercle entier
  // dans la main. Son éclat croît pendant l'armé.
  const disque = (px: number, py: number, largeur: number, eclat: number) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(largeur, 1);
    ctx.globalAlpha = alpha * (0.12 + 0.09 * eclat);
    ctx.lineWidth = 2.8 + eclat * 1.5;
    ctx.strokeStyle = couleurs[teinte];
    ctx.beginPath();
    ctx.arc(0, 0, RAYON_DISQUE_PORTE, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = sombre;
    ctx.lineWidth = 2.35;
    ctx.stroke();
    ctx.strokeStyle = lumiere;
    ctx.lineWidth = 1.15;
    ctx.stroke();
    ctx.strokeStyle = reflet;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, RAYON_DISQUE_PORTE, -1.85, -0.95);
    ctx.stroke();
    ctx.restore();
  };

  if (c.disque === 'dos') disque(avanceEpaule - 4.9, epaule + 2, 0.78 - 0.36 * profil, 0);
  if (c.disque === 'main') disque(gantArX, epaule + gantArY, 1, c.eclat ?? 1);
  piece(avanceEpaule - tenue.carrure, epaule + 1, coudeArX, epaule + coudeArY, 1.65, 0.52);
  avantBras(coudeArX, epaule + coudeArY, gantArX, epaule + gantArY, 0.65, c.disque === 'main' ? RAYON_DISQUE_PORTE : 0);
  piece(-2.1, hanche, genouArX, genouArY, 2.45, 0.5);
  piece(genouArX, genouArY, piedArX, piedArY - 1.35, 1.85, 0.62);
  botte(piedArX, piedArY, 0.62);
  piece(2, hanche, genouX, genouY, 2.5, 0.78);
  piece(genouX, genouY, piedX, piedY - 1.35, 1.95, 0.94);
  botte(piedX, piedY, 0.94);
  piece(avanceEpaule + tenue.carrure, epaule + 0.75, coudeX, epaule + coudeY, 1.75, 0.78);
  avantBras(coudeX, epaule + coudeY, gantX, epaule + gantY, 1, 0, appuiSol);

  ctx.save();
  ctx.translate(avanceEpaule, epaule);
  if (appuiSol) ctx.rotate(0.58 * appuiSol);
  ctx.save();
  ctx.scale(1 - 0.22 * profil, 1);
  remplir(COMBINAISON, graphite);
  remplir(CEINTURE, reflet, 0.34);
  coque(tenue.buste, tenue.plastron);
  circuit(tenue.circuit);
  ctx.restore();

  ctx.translate(0.35, -1.65);
  ctx.rotate(-0.62 * profil);
  ctx.scale(0.82, 0.84);
  coque(tenue.casque, tenue.calotte);
  remplir(tenue.vitre, sombre);
  circuit(tenue.visiere);
  ctx.restore();

  ctx.restore();
}
