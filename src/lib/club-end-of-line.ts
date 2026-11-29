import { BAS_PLATEFORME, SILHOUETTE, dessinerCombattant, type Pinceau, type Pose } from './duel';
import { pinceauTenue } from './tenues-duel';

// Le costume commun reprend le bleu pétrole, le reflet glacé et le cyan
// électrique du thème Tron (src/styles/themes/tron.css), de jour comme de nuit.
const BLEUS = { base: '#0b6b7e', reflet: '#d6f6ff', lumiere: '#00e5ff' };
const COSTUME = {
  veste: new Path2D(
    'M-2.5 -1.9 L-7.3 -.55 Q-8.5 -.15 -8.8 1.6 L-7.9 4.2 L-6.5 5.1 L-5.5 8.2 L-6.2 11.9 ' +
    'L-1.1 12.25 L.15 10.55 L1.5 12.15 L6.15 11.7 L5.5 8.3 L6.5 4.95 L8.1 3.95 L8.75 1.25 ' +
    'Q8.25 -.3 6.75 -.65 L2.5 -1.9 Z',
  ),
  revers: new Path2D('M-2.7 -1.8 L-5.55 -.45 L-4.2 1.5 L-5.05 2.15 L-.25 8.85 L-.15 6 Z M2.6 -1.8 L5.45 -.45 L4.1 1.55 L4.95 2.15 L.35 8.65 L.25 6 Z'),
  chemise: new Path2D('M-2.5 -1.7 L0 -.6 L2.45 -1.7 L2.05 2 L.05 7.4 L-1.95 2 Z M3.35 4.45 L4.45 3.5 L5.05 4.05 L5.85 3.55 L5.55 4.7 L3.35 5.25 Z'),
  col: new Path2D('M-2.45 -1.7 L0 -.55 L-1.15 1.55 Z M2.4 -1.7 L.05 -.55 L1.2 1.5 Z'),
  cravate: new Path2D('M-.9 -.3 H.9 L.45 1.05 L1.05 4.15 L.1 5.95 L-.85 4.15 L-.28 1.05 Z'),
  couture: new Path2D(
    'M-8.25 .85 L-7.45 -.05 L-4.9 -.8 L-5.4 .25 Z M4.85 -.8 L7.45 -.05 L8.25 .85 L5.4 .25 Z ' +
    'M-5.3 -.15 L-4.65 -.65 L-3.45 1.65 L-4.2 2.2 L-.35 7.35 L-.15 8.85 L-5.1 2.15 L-4.25 1.5 Z ' +
    'M4.6 -.65 L5.25 -.15 L4.15 1.5 L5 2.15 L.3 8.65 L.4 7.2 L4.12 2.15 L3.4 1.6 Z',
  ),
  boutons: new Path2D('M-.45 8.9 H.45 V9.8 H-.45 Z M-.45 10.55 H.45 V11.45 H-.45 Z'),
  manchette: new Path2D('M-2.2 -1.5 L-1.1 -1.35 L-1.1 1.35 L-2.2 1.55 Z'),
};
const CASQUES = {
  // Guy-Man : une seule verrière jusqu'au menton. La matrice de LED épouse
  // sa courbure, entre l'écouteur visible de trois quarts et la tempe opposée.
  guyMan: {
    hauteur: 8.9,
    inclinaison: 0.075,
    coque: new Path2D(
      'M-5.65 -3.5 C-5.85 -7.1 -3.55 -9.55 -.4 -9.6 C3.55 -9.7 6.02 -6.25 6.4 -2.6 Q6.7 .15 5.7 3.4 ' +
      'L4.35 7.15 Q4.05 8.2 3.05 8.55 L.75 8.6 Q-1.7 8.25 -3.4 5.75 L-5.7 4.1 L-6.7 .45 L-6.6 -2.3 Z',
    ),
    vitre: new Path2D(
      'M-4.8 -3.25 C-4.9 -6.85 -2.9 -9 -.35 -9.12 C3.05 -9.2 5.65 -5.95 5.98 -2.7 Q6.35 -.05 5.28 3.45 ' +
      'L4.1 6.75 Q1.1 7.9 -1.9 6.35 L-3.95 3.2 L-4.85 1.25 Z',
    ),
    joints: new Path2D('M-6.25 -2.1 Q-5.65 -3.15 -5.15 -2.1 Q-4.7 -.95 -5 .18 Q-5.4 1.45 -5.98 .85 Q-6.5 -.05 -6.25 -2.1 Z M-6 1.55 L-5.1 2 L-4.2 4.2 L-5.1 3.65 Z'),
    aretes: new Path2D('M-5.95 -2.5 Q-5.1 -3.35 -4.9 -1.9 M-3.5 -6.9 Q-.8 -9.6 2.05 -7.6 M5.35 -4.35 L5.85 -3 M.6 7.85 Q2.05 8.25 3.2 7.85'),
    bandeau: new Path2D(
      'M-4.38 -1.95 C-1.75 -.43 .95 .48 3.4 .58 Q5.25 .68 5.98 -.24 L5.67 1.88 Q4.85 3.07 3.04 2.98 ' +
      'C.32 2.85 -2.23 1.65 -4.62 .42 Z',
    ),
    trame: new Path2D(
      'M-3.2 -2 L-3.58 1.7 M-1.98 -1.5 L-2.37 2.25 M-.76 -1.2 L-1.12 2.85 M.46 -1 L.13 3.3 ' +
      'M1.7 -.6 L1.4 3.45 M2.9 -.5 L2.67 3.5 M4.05 -.55 L3.88 3.55 M5.09 -.8 L4.94 3.1 ' +
      'M-4.8 -.8 C-.85 1.56 4.25 3.32 6.15 .65',
    ),
  },
  // Thomas : le bandeau rectiligne traverse la monture chromée ; le dôme
  // et la mentonnière sombres restent visibles de part et d'autre.
  thomas: {
    hauteur: 7.2,
    inclinaison: 0,
    coque: new Path2D(
      'M-5.55 -3.3 Q-5.2 -7.92 -.2 -8.05 Q4.55 -8.05 5.6 -3.4 L6.32 -3.22 L6.62 -2.25 V.92 L5.93 1.88 ' +
      'L5.1 1.98 L4.35 4.52 L2.8 5.95 Q.2 6.8 -2.5 6.02 L-4.35 4.68 L-4.98 2.1 L-5.92 1.92 L-6.57 .98 V-2.45 L-6.1 -3.2 Z',
    ),
    vitre: new Path2D(
      'M-5 -3.55 Q-4.55 -7.45 -.3 -7.65 Q3.8 -7.65 5.08 -3.58 Q.2 -4.02 -5 -3.33 Z ' +
      'M-5.6 -2.9 H5.55 V1.39 H-5.55 Z M-4.5 2.1 L4.6 1.95 L3.92 4.25 L2.58 5.52 Q.1 6.19 -2.4 5.25 L-3.68 4.18 Z',
    ),
    joints: new Path2D('M-6.22 -2.45 H-5.88 V1.05 L-6.22 .65 Z M5.88 -2.55 H6.22 V.62 L5.84 1.1 Z'),
    aretes: new Path2D('M-4.4 -4.8 Q-1.5 -8.25 2.1 -6.7 M-5.4 -3.12 H5.31 M-5.3 1.68 H5.12 M-2.2 5.72 L-.2 6.05'),
    bandeau: new Path2D('M-5.18 -2.28 H5.15 L5.35 -1.81 V-.05 L5.03 .39 H-5.04 L-5.36 -.1 V-1.82 Z'),
    trame: new Path2D('M-5.7 -1.64 H5.7'),
  },
};
type Casque = (typeof CASQUES)[keyof typeof CASQUES];
const DESSUS = new Path2D('M-34 -16.4 H34 L40 -11.3 H-40 Z');
const FACADE = new Path2D('M-40 -11.3 H40 L38 -2.3 L35.3 -.4 H-35.3 L-38 -2.3 Z');
const LISERE = new Path2D('M-39 -10.6 H39 M-36.5 -8 V-4 M36.5 -8 V-4');

/** Le chrome entoure le verre bleu-noir. La lumière vient du bandeau,
 *  dont la forme et la trame restent nettes même à la taille du palier. */
function dessinerCasque(ctx: CanvasRenderingContext2D, casque: Casque, phase: number) {
  const alpha = ctx.globalAlpha;
  const chrome = ctx.createLinearGradient(-6, -4.5, 5.4, 4.2);
  chrome.addColorStop(0, BLEUS.reflet);
  chrome.addColorStop(0.22, '#5a9bab');
  chrome.addColorStop(0.45, '#0d3b4d');
  chrome.addColorStop(0.74, BLEUS.reflet);
  chrome.addColorStop(1, '#498094');
  ctx.fillStyle = chrome;
  ctx.fill(casque.coque);
  ctx.strokeStyle = '#427486';
  ctx.lineWidth = 0.42;
  ctx.stroke(casque.coque);

  const verre = ctx.createRadialGradient(1.4 + Math.sin(phase), -7.35, 0, -0.3, -4.3, 12.7);
  verre.addColorStop(0, '#81c8de');
  verre.addColorStop(0.17, '#23536b');
  verre.addColorStop(0.46, '#0a2335');
  verre.addColorStop(0.78, '#020b14');
  verre.addColorStop(1, '#0a2030');
  ctx.fillStyle = verre;
  ctx.fill(casque.vitre);
  ctx.fillStyle = '#05141c';
  ctx.fill(casque.joints);
  ctx.globalAlpha = 0.74 * alpha;
  ctx.strokeStyle = BLEUS.reflet;
  ctx.lineWidth = 0.4;
  ctx.stroke(casque.aretes);

  ctx.globalAlpha = 0.32 * alpha;
  ctx.strokeStyle = BLEUS.lumiere;
  ctx.lineWidth = 1.4;
  ctx.stroke(casque.bandeau);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#deffff';
  ctx.fill(casque.bandeau);
  ctx.save();
  ctx.clip(casque.bandeau);
  ctx.globalAlpha = 0.64 * alpha;
  ctx.strokeStyle = '#227284';
  ctx.lineWidth = 0.34;
  ctx.stroke(casque.trame);
  ctx.restore();
}

/** Dans le repère des épaules, la main extérieure quitte sa platine pour
 *  écouter au casque. La main intérieure reste sur la table de mixage. */
function dessinerDJ(ctx: CanvasRenderingContext2D, casque: Casque, cote: -1 | 1, phase: number) {
  const alpha = ctx.globalAlpha;
  const matiere = pinceauTenue(ctx, BLEUS, alpha);
  const ecoute = Math.max(0, Math.cos(phase)) ** 2;
  const niveauCasque = -casque.hauteur + 0.65 * Math.cos(8 * phase);
  ctx.save();
  ctx.translate(cote * 15, -29.3);
  ctx.lineJoin = 'round';
  ctx.save();
  ctx.scale(1.22, 1.2);
  ctx.fillStyle = BLEUS.base;
  ctx.fillRect(-1.8, -3.4, 3.6, 3.8);
  matiere.coque(COSTUME.veste, COSTUME.revers);
  matiere.remplir(COSTUME.chemise, BLEUS.reflet);
  matiere.remplir(COSTUME.cravate, BLEUS.base);
  matiere.remplir(COSTUME.col, '#ffffff');
  matiere.circuit(COSTUME.couture);
  matiere.remplir(COSTUME.boutons, BLEUS.reflet, 0.72);
  ctx.restore();

  // Les mains se répondent en miroir ; la pochette reste du côté du cœur.
  ctx.scale(-cote, 1);
  ctx.save();
  ctx.translate(0, niveauCasque);
  ctx.rotate(casque.inclinaison + 0.045 * Math.sin(4 * phase) - 0.055 * ecoute);
  ctx.scale(0.93, 0.86);
  dessinerCasque(ctx, casque, phase);
  ctx.restore();

  const manche = (epaule: number, xCoude: number, yCoude: number, xMain: number, yMain: number) => {
    // Le drap de la manche reste continu au pli du coude.
    ctx.beginPath();
    ctx.moveTo(epaule, 1);
    ctx.lineTo(xCoude, yCoude);
    ctx.lineTo(xMain, yMain);
    ctx.lineWidth = 2.9;
    ctx.strokeStyle = BLEUS.base;
    ctx.stroke();
    matiere.piece(epaule, 1, xCoude, yCoude, 2.2, 0.58);
    matiere.avantBras(xCoude, yCoude, xMain, yMain, 0.7);
    ctx.save();
    ctx.translate(xMain, yMain);
    ctx.rotate(Math.atan2(yMain - yCoude, xMain - xCoude));
    matiere.remplir(COSTUME.manchette, BLEUS.reflet);
    ctx.restore();
  };
  const scratch = 2.4 * Math.sin(4 * phase);
  const niveauPlatine = 15.7;
  const niveauMain = niveauPlatine + (niveauCasque - 0.7 - niveauPlatine) * ecoute;
  manche(-8.9, -11.3 - 1.3 * ecoute, 8 - 7.8 * ecoute, -5.7 + scratch * (1 - ecoute), niveauMain);
  manche(8.9, 10.4, 8.8, 11.2 + 1.8 * Math.sin(2 * phase), niveauPlatine);
  ctx.restore();
}

/** Les deux sillons et les trois secteurs d'un disque d'identité, vus à plat. */
function dessinerPlatines(p: Pinceau, phase: number) {
  const { ctx, couleurs } = p;
  for (const cote of [-1, 1]) {
    ctx.save();
    ctx.translate(19 * cote, -13.75);
    ctx.scale(1, 0.31);
    ctx.rotate(cote * 2 * phase + 0.72 * Math.sin(4 * phase));
    ctx.fillStyle = couleurs['--void'];
    ctx.strokeStyle = couleurs['--dim'];
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 7.4, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = couleurs[cote < 0 ? '--text' : '--signal'];
    ctx.beginPath();
    ctx.arc(0, 0, 3.4, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.lineWidth = 1.65;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, 6.7, 0, 0.85);
      ctx.stroke();
      ctx.rotate(2 * Math.PI / 3);
    }
    ctx.restore();
  }
  ctx.fillStyle = couleurs['--dim'];
  ctx.fillRect(-5.2, -13.1, 10.4, 1);
  ctx.fillStyle = couleurs['--text'];
  ctx.fillRect(3.2 * Math.sin(phase) - 0.8, -14.1, 1.6, 2.8);
}

function dessinerFacade(p: Pinceau, phase: number) {
  const { ctx, couleurs } = p;
  ctx.fillStyle = couleurs['--panel'];
  ctx.fill(FACADE);
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = couleurs['--rule'];
  ctx.stroke(FACADE);
  ctx.strokeStyle = couleurs['--dim'];
  ctx.stroke(LISERE);
  ctx.fillStyle = couleurs['--void'];
  ctx.fillRect(-26.6, -9.7, 53.2, 8);
  ctx.fillStyle = couleurs['--text'];
  ctx.font = `500 6.5px ${p.police ?? 'monospace'}`;
  ctx.textAlign = 'center';
  ctx.fillText('END OF LINE', 0, -3.45);

  // Vumètres stéréo : les segments vides gardent leur contour, comme les vies.
  const alpha = ctx.globalAlpha;
  for (const cote of [-1, 1]) {
    const niveau = 1.7 + Math.cos(8 * phase + cote * 0.6) + 0.3 * cote * Math.cos(phase);
    for (let i = 0; i < 3; i++) {
      const x = (28 + 2.7 * i) * cote - 1;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = couleurs['--rule'];
      ctx.lineWidth = 0.55;
      ctx.strokeRect(x, -6.9, 2.1, 2.5);
      ctx.globalAlpha = alpha * Math.max(0, Math.min(1, niveau - i));
      ctx.fillStyle = couleurs[cote < 0 ? '--text' : '--signal'];
      ctx.fillRect(x, -6.9, 2.1, 2.5);
    }
  }
  ctx.globalAlpha = alpha;
}

function dessinerCabine(p: Pinceau, phase: number) {
  const { ctx, couleurs } = p;
  ctx.fillStyle = couleurs['--rule'];
  ctx.fill(DESSUS);
  dessinerPlatines(p, phase);
  dessinerDJ(ctx, CASQUES.guyMan, -1, phase);
  dessinerDJ(ctx, CASQUES.thomas, 1, phase + Math.PI);
  dessinerFacade(p, phase);
}

/** Le mix et les pas partagent la même phrase, sans refaire entrer la cabine
 *  entre deux tours. Les dalles des pilotes gardent leur marque sur le filet. */
export function dessinerClub(p: Pinceau, pilotes: Pose[], tour: number, presence: number, echelle: number) {
  const { ctx } = p;
  const [flynn, daemon] = pilotes;
  const phase = 2 * Math.PI * tour;
  const place = Math.abs(daemon.x - flynn.x) - 2 * SILHOUETTE.demiLargeur * echelle;
  // 80 unités de façade, plus une marge de chaque côté des danseurs.
  const taille = Math.min(echelle, Math.max(0, place) / 88);
  ctx.save();
  ctx.translate((flynn.x + daemon.x) / 2, flynn.y + BAS_PLATEFORME * echelle);
  ctx.scale(taille, taille);
  ctx.translate(0, -2 * (1 - presence));
  ctx.globalAlpha = presence;
  dessinerCabine(p, phase);
  ctx.restore();

  const temps = (1 - Math.cos(8 * phase)) / 2;
  for (const [i, pilote] of pilotes.entries()) {
    const pas = (1 - Math.cos(4 * phase + i * Math.PI)) / 2;
    const accent = (1 + Math.cos(phase + i * Math.PI)) / 2;
    const bond = pas ** 2 * (0.35 + 0.65 * accent) * presence;
    dessinerCombattant(p, {
      ...pilote,
      bras: 'danser',
      amplitudeBras: presence * (0.2 + 0.5 * accent + 0.3 * temps),
      souffle: 2.6 * temps * presence,
      saut: 4 * bond,
      repli: 0.65 * bond,
    }, echelle);
  }
}
