// Dessin du duel au disque lumineux, partagé par l'encart de l'accueil
// (src/components/panneaux/DuelDisques.astro) et l'arène du hero
// (src/components/ArenaHero.astro) : combattants, disques portés et en vol,
// plateformes, bouclier de parade, désagrégation, matérialisation, étincelles.
// La simulation — où l'on se tient, quand on lance, sur quoi le disque
// rebondit — reste propre à chaque scène.
//
// Deux styles de combattants : « classique », qui reprend le fond « disques »
// écrit pour le téléphone (silhouettes à liserés de néon au milieu des
// membres), et « neon » (combinaisons sombres cernées de néon, en garde, que
// l'arène du hero anime d'une image à l'autre). Les cotes sont celles d'un
// combattant de 34 px de haut ; `echelle` l'agrandit autour de ses pieds.

import { etincelle, transparent } from './fond';

export type Couleur = '--signal' | '--text';
export type Bras = 'garde' | 'armer' | 'lancer' | 'parer';
export type Point = { x: number; y: number };

/** Ce qu'il faut pour dessiner : le contexte et les couleurs du thème. */
export interface Pinceau {
  ctx: CanvasRenderingContext2D;
  /** Valeurs de --text, --signal et --void, relues sur :root. */
  couleurs: Record<string, string>;
  /** Vrai en thème clair. */
  jour: boolean;
  /** Style « pixel » : dessin net, sans halo ni flaque de lumière (tramés,
   *  ils semaient des points autour des combattants), liserés épaissis à un
   *  gros pixel. */
  net?: boolean;
  /** Les combattants se tiennent sur un sol (l'arène du hero) : pas de
   *  plateforme sous leurs pieds. Posée sur le filet, celle de flynn y
   *  traçait un trait blanc. */
  surSol?: boolean;
}

/** Couleur des points vifs : l'encre du texte de nuit, presque blanche ; de
 *  jour, cette encre est sombre et se perdrait dans le néon, qui la remplace. */
export const vif = (p: Pinceau, teinte: Couleur) => (p.jour ? p.couleurs[teinte] : p.couleurs['--text']);

/** Étendue d'un combattant autour de ses pieds : 34 px au-dessus, 10 px
 *  dessous (reflet de sa plateforme compris), 17 px de chaque côté. */
export const SILHOUETTE = { haut: 34, bas: 10, demiLargeur: 17 };
/** Hauteur, au-dessus des pieds, du buste — là où le disque touche — et de la
 *  main qui lance. */
export const BUSTE = 17;
export const MAIN = 24;

/** Durées de vie des effets, en secondes. */
export const VIE = { gerbe: 0.35, anneau: 0.45, voxel: 0.8, tranches: 0.65 };
/** Tranches d'une silhouette qui se désagrège. */
export const TRANCHES = 7;

/** Ce que la scène sait d'un combattant au moment de le dessiner. */
export interface Pose {
  /** Pieds en (x, y). */
  x: number;
  y: number;
  /** 1 s'il regarde vers la droite, -1 vers la gauche. */
  face: number;
  teinte: Couleur;
  bras: Bras;
  disque: 'dos' | 'main' | null;
  /** Matérialisation, de 0 à 1 ; 1 une fois debout. */
  apparition: number;
  /** Force du bouclier de parade, de 1 à 0 ; 0 sans parade. */
  bouclier: number;
  /** Abscisse de départ d'un pas de côté en cours (images fantômes), ou null. */
  depuis: number | null;
  /** Style « neon » : l'allure du moment ; à défaut, la garde de `bras`. */
  allure?: Allure;
}

/** Style de dessin des combattants : « classique », liserés au milieu des
 *  membres, ou « neon », combinaison sombre cernée de néon, en garde. */
export type Style = 'classique' | 'neon';

/** Ce qui anime un combattant en style « neon », d'une image à l'autre. */
export interface Allure {
  /** Coudes et mains, comme dans POSES, interpolés d'une pose à l'autre. */
  bras: number[];
  /** Flexion des genoux : de combien les hanches descendent, en unités du
   *  dessin (0 : jambes tendues). */
  flexion: number;
  /** Buste penché vers l'adversaire (positif) ou en arrière (négatif). */
  penche: number;
  /** Foulée pendant un pas de côté, de -1 à 1 (0 : pieds en garde). */
  foulee: number;
}

/** Silhouette figée qui se désagrège, tranche par tranche. */
export type Fantome = { x: number; y: number; face: number; teinte: Couleur; age: number; vitesses: number[] };
/** Trait d'étincelle projeté. */
export type Gerbe = { x: number; y: number; vx: number; vy: number; age: number; teinte: Couleur };
export type Anneau = { x: number; y: number; age: number; teinte: Couleur };
export type Voxel = { x: number; y: number; vx: number; vy: number; age: number; teinte: Couleur };

export const entre = (min: number, max: number) => min + Math.random() * (max - min);

// ---------- Combattant ----------

/** Petit disque porté : anneau, halo et moyeu. `eclat` l'avive quand il est
 *  armé. */
const disquePorte = (p: Pinceau, x: number, y: number, teinte: Couleur, eclat: number) => {
  const { ctx } = p;
  const neon = p.couleurs[teinte];
  ctx.fillStyle = neon;
  // L'opacité en cours est celle de la silhouette qui porte le disque.
  const base = ctx.globalAlpha;
  ctx.globalAlpha = base * (0.15 + 0.25 * eclat);
  ctx.beginPath();
  ctx.arc(x, y, 6 + 3 * eclat, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = base;
  ctx.strokeStyle = neon;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, y, 3.6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = vif(p, teinte);
  ctx.beginPath();
  ctx.arc(x, y, 1.1, 0, Math.PI * 2);
  ctx.fill();
};

/** Coudes et mains, bras avant (vers l'adversaire) puis bras arrière, par
 *  rapport à l'épaule. */
export const POSES: Record<Bras, number[]> = {
  garde: [6, 5, 8, 1, -5, 6, -5, 10],
  armer: [4, 5, 7, 9, -7, -2, -9, -7],
  lancer: [8, -1, 13, -3, -6, 4, -8, 10],
  parer: [7, 2, 8, -6, -4, 6, -3, 11],
};

/** Silhouette, pieds en (x, y) : combinaison pleine dans la couleur du fond,
 *  liserés et halo de néon, visière, circuit de poitrine, disque dans le dos
 *  ou en main. */
const silhouette = (
  p: Pinceau,
  x: number,
  y: number,
  face: number,
  teinte: Couleur,
  bras: Bras,
  disque: Pose['disque'],
  ecart: number,
  alpha: number,
) => {
  const { ctx } = p;
  const neon = p.couleurs[teinte];
  const fond = p.couleurs['--void'];
  const f = face;
  const epaule = y - 21;
  const taille = y - 12;
  const genou = y - 6;
  const [cax, cay, max, may, crx, cry, mrx, mry] = POSES[bras];

  const membres = () => {
    ctx.beginPath();
    ctx.moveTo(x - 2.5, taille);
    ctx.lineTo(x - 2.5 - ecart * 0.4, genou);
    ctx.lineTo(x - ecart, y);
    ctx.moveTo(x + 2.5, taille);
    ctx.lineTo(x + 2.5 + ecart * 0.4, genou);
    ctx.lineTo(x + ecart, y);
    ctx.moveTo(x + f * 4.5, epaule + 1);
    ctx.lineTo(x + f * cax, epaule + cay);
    ctx.lineTo(x + f * max, epaule + may);
    ctx.moveTo(x - f * 4.5, epaule + 1);
    ctx.lineTo(x + f * crx, epaule + cry);
    ctx.lineTo(x + f * mrx, epaule + mry);
  };
  const buste = () => {
    ctx.beginPath();
    ctx.moveTo(x - 5, epaule);
    ctx.lineTo(x + 5, epaule);
    ctx.lineTo(x + 3, taille);
    ctx.lineTo(x - 3, taille);
    ctx.closePath();
  };
  const casque = () => {
    ctx.beginPath();
    ctx.ellipse(x, y - 26, 3.6, 4.2, 0, 0, Math.PI * 2);
  };

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Halo de néon, large et pâle.
  ctx.strokeStyle = neon;
  ctx.globalAlpha = 0.22 * alpha;
  ctx.lineWidth = 5;
  membres();
  ctx.stroke();
  buste();
  ctx.stroke();
  casque();
  ctx.stroke();

  // 2. Combinaison pleine, dans la couleur du fond.
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = fond;
  ctx.lineWidth = 3.2;
  membres();
  ctx.stroke();
  ctx.fillStyle = fond;
  buste();
  ctx.fill();
  casque();
  ctx.fill();

  // 3. Liserés lumineux, visière et circuit de poitrine.
  ctx.strokeStyle = neon;
  ctx.lineWidth = 1;
  membres();
  ctx.stroke();
  buste();
  ctx.stroke();
  casque();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, epaule + 1.5);
  ctx.lineTo(x, taille - 1.5);
  ctx.moveTo(x - 3, epaule + 4);
  ctx.lineTo(x + 3, epaule + 4);
  ctx.moveTo(x - f * 0.5, y - 26.5);
  ctx.lineTo(x + f * 3.6, y - 26.5);
  ctx.stroke();

  // 4. Le disque : dans le dos au repos, levé derrière l'épaule à l'armé.
  if (disque === 'dos') disquePorte(p, x - f * 6, epaule + 4, teinte, 0);
  if (disque === 'main') disquePorte(p, x + f * mrx, epaule + mry, teinte, 1);
  ctx.globalAlpha = 1;
};

/** Style « neon » : les mêmes poses, la garde plus basse. Main levée à hauteur
 *  d'épaule, la combinaison cernée de néon semblait saluer. */
export const POSES_NEON: Record<Bras, number[]> = { ...POSES, garde: [5.5, 6, 8.5, 3.5, -4.5, 6, -4, 10.5] };

/** Style « neon » : la pose, sans mouvement ; l'allure par défaut. */
const garde = (bras: Bras, flexion = 0): Allure => ({ bras: POSES_NEON[bras], flexion, penche: 0, foulee: 0 });

/** Style « neon », pieds en (x, y) : combinaison sombre cernée de néon, en
 *  garde (genoux fléchis, pied avant vers l'adversaire), épaules et ceinture
 *  marquées, lumière de poitrine, visière vive. L'allure donne les bras
 *  (interpolés d'une pose à l'autre), la flexion, le buste penché et la
 *  foulée. Les pièces se dessinent de l'arrière vers l'avant : chacune cerne
 *  de néon celles qu'elle recouvre. */
const silhouetteNeon = (
  p: Pinceau,
  x: number,
  y: number,
  face: number,
  teinte: Couleur,
  a: Allure,
  disque: Pose['disque'],
  alpha: number,
) => {
  const { ctx } = p;
  const neon = p.couleurs[teinte];
  const fond = p.couleurs['--void'];
  const f = face;
  // Le haut du corps se penche ; les hanches restent au-dessus des pieds.
  // Jambes longues et taille fine : une silhouette d'athlète, pas d'armure.
  const h = x + f * a.penche;
  const hanche = y - 13.5 + a.flexion;
  const epaule = y - 22.2 + a.flexion;
  const tete = y - 27 + a.flexion;
  const [cax, cay, max, may, crx, cry, mrx, mry] = a.bras;
  // Pied avant vers l'adversaire, pied arrière en appui ; la foulée les fait
  // passer l'un devant l'autre.
  const piedAv = x + f * (3.6 + 2 * a.foulee);
  const piedAr = x - f * (3.2 - 2 * a.foulee);
  const genou = (hanche + y) / 2;
  const genouAv = (x + f * 1.4 + piedAv) / 2 + f * (1 + 0.5 * a.flexion);
  const genouAr = (x - f * 1.4 + piedAr) / 2 - f * 0.4;

  const trace = (...pts: number[]) => {
    const c = new Path2D();
    c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    return c;
  };
  // Chaque jambe finit par un pied tourné vers l'adversaire.
  const jambeAr = trace(x - f * 1.4, hanche, genouAr, genou, piedAr, y, piedAr + f * 1.3, y);
  const jambeAv = trace(x + f * 1.4, hanche, genouAv, genou, piedAv, y, piedAv + f * 1.7, y);
  const brasAr = trace(h - f * 4.3, epaule + 1, h + f * crx, epaule + cry, h + f * mrx, epaule + mry);
  const brasAv = trace(h + f * 4.3, epaule + 1, h + f * cax, epaule + cay, h + f * max, epaule + may);
  const cou = trace(h + f * 0.3, tete + 2.8, h, epaule + 0.5);
  const buste = new Path2D();
  buste.moveTo(h - 4.9, epaule);
  buste.lineTo(h + 4.9, epaule);
  buste.lineTo(h + 3.9, epaule + 4.2);
  buste.lineTo(x + 2.4, hanche);
  buste.lineTo(x - 2.4, hanche);
  buste.lineTo(h - 3.9, epaule + 4.2);
  buste.closePath();
  const casque = new Path2D();
  casque.ellipse(h + f * 0.4, tete, 3, 3.6, 0, 0, Math.PI * 2);

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Épaisseur du liseré, de part et d'autre réunies : en dessin net, de quoi
  // couvrir un gros pixel de chaque côté.
  const lisere = p.net ? 3.4 : 1.5;

  // 1. Halo de néon, large et pâle, sous l'ensemble.
  if (!p.net) {
    ctx.strokeStyle = neon;
    ctx.globalAlpha = 0.18 * alpha;
    ctx.lineWidth = 6;
    for (const c of [jambeAr, jambeAv, brasAr, brasAv, buste, casque]) ctx.stroke(c);
  }

  // 2. Les pièces, de l'arrière vers l'avant : un trait de néon, puis le corps
  //    sombre par-dessus, qui n'en laisse que le liseré.
  ctx.globalAlpha = alpha;
  const membre = (c: Path2D, largeur: number) => {
    ctx.strokeStyle = neon;
    ctx.lineWidth = largeur + lisere;
    ctx.stroke(c);
    ctx.strokeStyle = fond;
    ctx.lineWidth = largeur;
    ctx.stroke(c);
  };
  const piece = (c: Path2D) => {
    ctx.strokeStyle = neon;
    ctx.lineWidth = lisere;
    ctx.stroke(c);
    ctx.fillStyle = fond;
    ctx.fill(c);
  };
  membre(brasAr, 2.2);
  membre(jambeAr, 2.7);
  membre(jambeAv, 2.7);
  piece(buste);
  membre(cou, 1.6);
  piece(casque);
  membre(brasAv, 2.2);

  // 3. Lumières : ceinture, lumière de poitrine, genoux, et la visière, vive.
  //    En dessin net, seule la visière reste, épaissie : les autres, plus
  //    fines qu'un gros pixel, brouillaient le sprite de gris.
  const lumiere = vif(p, teinte);
  if (!p.net) {
    ctx.strokeStyle = neon;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x - 2.2, hanche - 0.9);
    ctx.lineTo(x + 2.2, hanche - 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(h, epaule + 4.4, 1.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = neon;
    for (const gx of [genouAv, genouAr]) {
      ctx.beginPath();
      ctx.arc(gx, genou, 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = lumiere;
    ctx.beginPath();
    ctx.arc(h, epaule + 4.4, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = lumiere;
  ctx.lineWidth = p.net ? 2 : 1;
  ctx.beginPath();
  ctx.moveTo(h + f * 0.9, tete - 0.4);
  ctx.lineTo(h + f * 3.2, tete - 0.4);
  ctx.stroke();

  // 4. Le disque : dans le dos au repos, levé derrière l'épaule à l'armé.
  if (disque === 'dos') disquePorte(p, h - f * 5.4, epaule + 4.5, teinte, 0);
  if (disque === 'main') disquePorte(p, h + f * mrx, epaule + mry, teinte, 1);
  ctx.globalAlpha = 1;
};

/** Style « neon » : flaque de lumière sur le sol, autour des pieds (l'origine),
 *  comme si la combinaison éclairait la grille. `force` suit la
 *  matérialisation. */
const flaque = (p: Pinceau, teinte: Couleur, force: number) => {
  const { ctx } = p;
  const neon = p.couleurs[teinte];
  const lueur = ctx.createRadialGradient(0, 0, 0, 0, 0, 34);
  lueur.addColorStop(0, neon);
  lueur.addColorStop(1, transparent(neon));
  ctx.save();
  ctx.scale(1, 0.42);
  ctx.globalAlpha = 0.3 * force;
  ctx.fillStyle = lueur;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

/** Plateforme lumineuse sous les pieds, et son reflet. */
const plateforme = (p: Pinceau, x: number, y: number, teinte: Couleur) => {
  const { ctx } = p;
  const neon = p.couleurs[teinte];
  const reflet = ctx.createLinearGradient(0, y + 1, 0, y + 9);
  reflet.addColorStop(0, neon);
  reflet.addColorStop(1, transparent(neon));
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = reflet;
  ctx.fillRect(x - 13, y + 1, 26, 8);
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = neon;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x - 13, y + 1);
  ctx.lineTo(x + 13, y + 1);
  ctx.stroke();
  ctx.globalAlpha = 1;
};

/** Le combattant au complet : images fantômes pendant un pas de côté,
 *  matérialisation de haut en bas sous une ligne de balayage, plateforme,
 *  silhouette, et bouclier de parade. Le dessin se fait autour des pieds,
 *  agrandi de `echelle`, dans le style demandé. */
export function dessinerCombattant(p: Pinceau, c: Pose, echelle = 1, style: Style = 'classique') {
  const { ctx } = p;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.scale(echelle, echelle);
  // Départ du pas de côté, dans le repère des pieds.
  const depuis = c.depuis === null ? null : (c.depuis - c.x) / echelle;
  const ecart = depuis !== null ? 5.5 : 4;
  const allure = c.allure ?? garde(c.bras);
  const corps = (x: number, disque: Pose['disque'], alpha: number) =>
    style === 'neon'
      ? silhouetteNeon(p, x, 0, c.face, c.teinte, allure, disque, alpha)
      : silhouette(p, x, 0, c.face, c.teinte, c.bras, disque, ecart, alpha);

  // Images fantômes, de plus en plus nettes vers la position actuelle.
  if (depuis !== null) {
    for (const part of [0.35, 0.7]) corps(depuis * (1 - part), null, 0.15 + 0.15 * part);
  }

  const progression = c.apparition;
  if (style === 'neon' && !p.net) flaque(p, c.teinte, progression);
  if (progression < 1) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-24, -34, 48, 46 * progression);
    ctx.clip();
  }
  if (!p.surSol) plateforme(p, 0, 0, c.teinte);
  corps(0, c.disque, 1);
  if (progression < 1) {
    ctx.restore();
    const yb = -34 + 46 * progression;
    ctx.strokeStyle = p.couleurs[c.teinte];
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-18, yb);
    ctx.lineTo(18, yb);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = vif(p, c.teinte);
    ctx.stroke();
  }

  // Bouclier de parade : un arc qui s'allume devant le buste.
  if (c.bouclier > 0) {
    const centre = c.face > 0 ? 0 : Math.PI;
    ctx.strokeStyle = p.couleurs[c.teinte];
    ctx.globalAlpha = 0.3 * c.bouclier;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(c.face * 9, -18, 10, centre - 1.1, centre + 1.1);
    ctx.stroke();
    ctx.globalAlpha = c.bouclier;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

/** Silhouette qui se désagrège : chaque tranche horizontale glisse de son côté
 *  en s'effaçant. Agrandie de `echelle` autour des pieds, dans le style
 *  demandé. */
export function dessinerFantome(p: Pinceau, f: Fantome, echelle = 1, style: Style = 'classique') {
  const { ctx } = p;
  const avancement = f.age / VIE.tranches;
  const tranche = 46 / TRANCHES;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(echelle, echelle);
  for (let i = 0; i < TRANCHES; i++) {
    const decalage = f.vitesses[i] * f.age;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-24 + decalage, -34 + i * tranche, 48, tranche);
    ctx.clip();
    ctx.translate(decalage, 0);
    const alpha = (1 - avancement) ** 1.5;
    if (style === 'neon') silhouetteNeon(p, 0, 0, f.face, f.teinte, garde('garde', 0.9), null, alpha);
    else silhouette(p, 0, 0, f.face, f.teinte, 'garde', null, 4, alpha);
    ctx.restore();
  }
  ctx.restore();
}

/** Fantôme et voxels d'une désagrégation, à ajouter aux listes de la scène.
 *  `echelle` : celle à laquelle le combattant est dessiné. */
export function desagregation(c: { x: number; y: number; face: number; teinte: Couleur }, echelle = 1) {
  const fantome: Fantome = {
    x: c.x,
    y: c.y,
    face: c.face,
    teinte: c.teinte,
    age: 0,
    vitesses: Array.from({ length: TRANCHES }, () => entre(25, 90) * (Math.random() < 0.5 ? -1 : 1)),
  };
  const voxels: Voxel[] = Array.from({ length: 10 }, () => {
    const angle = Math.random() * Math.PI * 2;
    const vitesse = entre(30, 120);
    return {
      x: c.x + entre(-6, 6) * echelle,
      y: c.y + (entre(-12, 12) - 15) * echelle,
      vx: Math.cos(angle) * vitesse,
      vy: Math.sin(angle) * vitesse,
      age: 0,
      teinte: c.teinte,
    };
  });
  return { fantome, voxels };
}

// ---------- Disque en vol ----------

/** Rayon de l'anneau d'un disque en vol, à l'échelle 1. */
export const RAYON_DISQUE = 5;

/** Le disque en vol : ruban de lumière, halo, double anneau et trois segments
 *  vifs qui tournent avec lui. Options : `echelle` l'agrandit ; `masque` dit
 *  si un point est caché (derrière le contenu de la page) : ni le disque ni
 *  son ruban ne s'y dessinent. */
export function dessinerDisque(
  p: Pinceau,
  x: number,
  y: number,
  angle: number,
  teinte: Couleur,
  sillage: Point[],
  { echelle = 1, masque }: { echelle?: number; masque?: (x: number, y: number) => boolean } = {},
) {
  const { ctx } = p;
  const neon = p.couleurs[teinte];
  const cache = masque ?? (() => false);
  const n = sillage.length;
  ctx.strokeStyle = neon;
  // Bouts droits : arrondis, les bouts de deux segments voisins se
  // chevauchaient et perlaient le ruban de points plus sombres.
  ctx.lineCap = 'butt';
  for (let i = 1; i < n; i++) {
    const a = sillage[i - 1];
    const b = sillage[i];
    if (cache(a.x, a.y) || cache(b.x, b.y)) continue;
    ctx.globalAlpha = (i / n) * 0.5;
    ctx.lineWidth = (1 + 4 * (i / n)) * echelle;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (cache(x, y)) return;

  const r = RAYON_DISQUE * echelle;
  ctx.fillStyle = neon;
  ctx.globalAlpha = 0.16;
  ctx.beginPath();
  ctx.arc(x, y, 2 * r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 1.4 * echelle;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = echelle;
  ctx.beginPath();
  ctx.arc(x, y, 0.48 * r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = vif(p, teinte);
  ctx.lineWidth = 2.2 * echelle;
  for (let k = 0; k < 3; k++) {
    const a = angle + (k * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(x, y, r, a, a + 0.7);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// ---------- Étincelles ----------

/** Gerbe d'étincelles en traits, projetée en tous sens. */
export function jaillir(x: number, y: number, teinte: Couleur, nombre: number): Gerbe[] {
  return Array.from({ length: nombre }, () => {
    const angle = Math.random() * Math.PI * 2;
    const vitesse = entre(60, 170);
    return { x, y, vx: Math.cos(angle) * vitesse, vy: Math.sin(angle) * vitesse, age: 0, teinte };
  });
}

/** Fait vieillir les effets de dt secondes ; rend ceux qui sont encore en vie. */
export function vieillir(
  effets: { gerbes: Gerbe[]; anneaux: Anneau[]; voxels: Voxel[]; fantomes: Fantome[] },
  dt: number,
) {
  return {
    gerbes: effets.gerbes.filter((g) => {
      g.age += dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      return g.age < VIE.gerbe;
    }),
    anneaux: effets.anneaux.filter((a) => (a.age += dt) < VIE.anneau),
    voxels: effets.voxels.filter((v) => {
      v.age += dt;
      v.x += v.vx * dt;
      v.y += v.vy * dt;
      v.vx *= 0.96;
      v.vy *= 0.96;
      return v.age < VIE.voxel;
    }),
    fantomes: effets.fantomes.filter((f) => (f.age += dt) < VIE.tranches),
  };
}

/** Voxels, gerbes et anneaux, par-dessus le reste. */
export function dessinerEffets(p: Pinceau, effets: { gerbes: Gerbe[]; anneaux: Anneau[]; voxels: Voxel[] }) {
  const { ctx } = p;
  for (const v of effets.voxels) {
    ctx.fillStyle = p.couleurs[v.teinte];
    ctx.globalAlpha = 1 - v.age / VIE.voxel;
    ctx.fillRect(v.x - 1.5, v.y - 1.5, 3, 3);
  }
  ctx.lineCap = 'round';
  for (const g of effets.gerbes) {
    ctx.strokeStyle = vif(p, g.teinte);
    ctx.globalAlpha = 1 - g.age / VIE.gerbe;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x - g.vx * 0.04, g.y - g.vy * 0.04);
    ctx.stroke();
  }
  for (const a of effets.anneaux) {
    ctx.strokeStyle = p.couleurs[a.teinte];
    etincelle(ctx, a.x, a.y, a.age / VIE.anneau);
  }
  ctx.globalAlpha = 1;
}
