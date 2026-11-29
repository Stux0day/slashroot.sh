// Dessin du duel au disque lumineux, partagé par l'encart de l'accueil
// (src/components/panneaux/DuelDisques.astro) et l'arène du hero
// (src/components/ArenaHero.astro) : combattants, disques portés et en vol,
// plateformes, bouclier de parade, désagrégation, matérialisation, étincelles.
// La simulation — où l'on se tient, quand on lance, sur quoi le disque
// rebondit — reste propre à chaque scène.
//
// Les costumes de Flynn et Daemon sont dessinés dans tenues-duel.ts. Les
// poses gardent le repère d'un combattant de 34 px de haut ; `echelle`
// l'agrandit autour de ses pieds pour l'arène du hero.
//
// L'arène du hero se sert en plus de gestes que l'encart ignore (saut, course,
// rattrapage, victoire, lancer chargé) et d'éclats qui retombent sur son sol :
// ce sont des options, sans elles le dessin est celui de l'encart.

import { etincelle, transparent } from './fond';
import { dessinerSillage } from './sillage';
import { HAUTEUR_EPAULE, dessinerSilhouette } from './tenues-duel';

export type Couleur = '--signal' | '--text';
export type Bras = 'garde' | 'armer' | 'lancer' | 'parer' | 'rattraper' | 'victoire' | 'projeter' | 'deployer' | 'danser';
export type Point = { x: number; y: number };

/** Ce qu'il faut pour dessiner : le contexte et les couleurs du thème. */
export interface Pinceau {
  ctx: CanvasRenderingContext2D;
  /** Valeurs des couleurs du thème (--text, --signal, --void, --rule), relues sur :root. */
  couleurs: Record<string, string>;
  /** Vrai en thème clair. */
  jour: boolean;
  /** Famille monospace du site, lorsque la scène contient du texte. */
  police?: string;
}

/** Couleur des points vifs : l'encre du texte de nuit, presque blanche ; de
 *  jour, cette encre est sombre et se perdrait dans le néon, qui la remplace. */
export const vif = (p: Pinceau, teinte: Couleur) => (p.jour ? p.couleurs[teinte] : p.couleurs['--text']);

/** Étendue d'un combattant autour de ses pieds : 34 px au-dessus, 10 px
 *  dessous (reflet de sa plateforme compris), 17 px de chaque côté. */
export const SILHOUETTE = { haut: 34, bas: 10, demiLargeur: 17 };
/** Du niveau des semelles au bas du reflet de la plateforme, à l'échelle 1. */
export const BAS_PLATEFORME = 4;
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
  /** Passage continu de la garde (0) au geste des bras (1). */
  amplitudeBras?: number;
  disque: 'dos' | 'main' | null;
  /** Matérialisation, de 0 à 1 ; 1 une fois debout. */
  apparition: number;
  /** Faux en chute libre, quand la dalle s'est brisée sous le combattant. */
  plateforme?: boolean;
  /** Force du bouclier de parade, de 1 à 0 ; 0 sans parade. */
  bouclier: number;
  /** Abscisse de départ d'un pas de côté en cours (images fantômes), ou null. */
  depuis: number | null;
  /** Hauteur du saut, à l'échelle 1 : le corps quitte sa plateforme, jambes
   *  repliées. Absente ou nulle : au sol. */
  saut?: number;
  /** En chute libre, repli progressif des jambes : 0 en garde, 1 genoux levés. */
  repli?: number;
  /** Phase de la foulée, en radians, pendant une course : les jambes
   *  balancent. Absente ou null : à l'arrêt. */
  foulee?: number | null;
  /** Éclat du disque tenu en main : 1 à l'armé, jusqu'à 2 au bout d'un lancer
   *  chargé. */
  eclat?: number;
  /** Respiration de la garde : décalage vertical du haut du corps, à
   *  l'échelle 1. */
  souffle?: number;
}

/** Silhouette figée qui se désagrège, tranche par tranche. */
export type Fantome = { x: number; y: number; face: number; teinte: Couleur; age: number; vitesses: number[] };
/** Trait d'étincelle projeté. */
export type Gerbe = { x: number; y: number; vx: number; vy: number; age: number; teinte: Couleur };
export type Anneau = { x: number; y: number; age: number; teinte: Couleur };
/** Éclat d'une désagrégation. `taille` (3 px par défaut) et `vie` (VIE.voxel
 *  par défaut) sont réglables par la scène. */
export type Voxel = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  teinte: Couleur;
  taille?: number;
  vie?: number;
};

export const entre = (min: number, max: number) => min + Math.random() * (max - min);

// ---------- Combattant ----------

// À genou sur la dalle, la paume se pose sur le filet, juste au-delà du bord.
const ABAISSEMENT_APPUI = 8;
const PORTEE_APPUI = 18;

/** Coudes et mains, bras avant (vers l'adversaire) puis bras arrière, par
 *  rapport à l'épaule. */
const POSES: Record<Exclude<Bras, 'garde'>, number[]> = {
  armer: [4, 5, 7, 9, -7, -2, -9, -7],
  lancer: [8, -1, 13, -3, -6, 4, -8, 10],
  parer: [7, 2, 8, -6, -4, 6, -3, 11],
  // Bras avant tendu vers le disque qui revient, main ouverte à hauteur de
  // poitrine : c'est là que le disque se pose.
  rattraper: [8, 2, 13, 1, -5, 6, -6, 10],
  // Bras arrière levé au-dessus du casque, disque en main (le disque « en
  // main » se dessine dans la main arrière, comme à l'armé) ; bras avant le
  // long du corps.
  victoire: [5.5, 6, 6.5, 11, -6, -7, -4.5, -14],
  // Paume sous la projection, puis paume à plat sur le sol (le centre
  // du gant est juste au-dessus du point de contact, sous les doigts).
  projeter: [8, 5, 14, 0, -4.5, 5.5, 1, 3],
  deployer: [14.1, 6.1, PORTEE_APPUI - 0.8, HAUTEUR_EPAULE - ABAISSEMENT_APPUI + BAS_PLATEFORME - 0.72, -1.5, 5.2, 6.5, 6.5],
  danser: [8.5, -3.5, 10, -11.5, -7.5, 4.5, -10, 0.5],
};

/** Genou puis pied de chaque jambe : jambe arrière puis jambe avant,
 *  en coordonnées locales, le personnage regardant vers la droite. */
type Jambes = number[];

/** Jambes en garde, pieds écartés de `ecart` de part et d'autre. */
const auRepos = (ecart: number): Jambes => [
  -1.55 - ecart * 0.28,
  -6.95,
  -ecart - 1,
  0,
  2.6 + ecart * 0.6,
  -6.25,
  ecart,
  0,
];

/** Jambes en course, à la phase `phase` de la foulée : chacune balance d'avant
 *  en arrière, en opposition avec l'autre, le genou plié vers l'avant et le
 *  pied levé pendant qu'il revient vers l'avant. */
const enCourse = (phase: number): Jambes => {
  const jambe = (psi: number, hanche: number) => {
    const avance = Math.sin(psi);
    const leve = Math.max(0, Math.cos(psi));
    return [hanche + avance * 3 + 2.2, -6.5 - leve * 1.8, hanche + avance * 6.5, -leve * 3.5];
  };
  return [...jambe(phase, -1.5), ...jambe(phase + Math.PI, 1.5)];
};

/** Jambes repliées pendant un saut, genoux vers l'avant. */
const EN_SAUT: Jambes = [2, -9, -3.5, -4, 6.5, -8.5, 1, -3.5];
// Tibia arrière couché, pied avant à plat et genou sous la main libre.
const A_GENOU: Jambes = [-2, -0.9, -10.4, 0, 7.5, -6.4, 8.3, 0];

const GUIDON = [7.5, 1, 12, -5.5, 4.5, 3, 10.5, -5.5];
const CALE_PIEDS = [7.5, -16, 2, -5, 10, -14, 5, -4];
// Flynn garde un appui arrière léger ; Daemon se campe plus largement,
// coudes ouverts. La mise à pied aboutit exactement à la garde du duel.
const GARDES = {
  '--text': { bras: [6.4, 5.8, 9.2, 1.1, -6.15, 5.3, -5.5, 9.8], pieds: auRepos(4), glisse: auRepos(5.5) },
  '--signal': { bras: [8.3, 4.9, 9.7, 0.2, -8, 4.7, -7, 8.8], pieds: auRepos(5.8), glisse: auRepos(7.3) },
};

const interpolerPose = (depart: number[], arrivee: number[], u: number) =>
  depart.map((v, i) => v + (arrivee[i] - v) * u);

/** Ancrage du réseau dans le sol, indépendant de la hauteur du gant en vol. */
export function contactAuSol(c: Pose, echelle: number): Point {
  return {
    x: c.x + c.face * PORTEE_APPUI * echelle,
    y: c.y + BAS_PLATEFORME * echelle,
  };
}

/** Le même combattant sur sa moto (sol en y=0, avant vers la droite). À la
 *  descente, il lâche le guidon et déplie les jambes jusqu'à la garde. */
export function dessinerPilote(p: Pinceau, teinte: Couleur, descente: number, impulsion = 4) {
  const { ctx } = p;
  const enSelle = 1 - descente;

  ctx.save();
  // Bascule autour du bassin ; une courte impulsion dégage les pieds de la selle.
  ctx.translate(-6 * enSelle, -12 - 2.5 * enSelle - impulsion * Math.sin(Math.PI * descente));
  ctx.rotate(0.84 * enSelle);
  dessinerSilhouette(p, 0, 12, {
    face: 1,
    teinte,
    bras: interpolerPose(GUIDON, GARDES[teinte].bras, descente),
    jambes: interpolerPose(CALE_PIEDS, GARDES[teinte].pieds, descente),
    disque: 'dos',
    alpha: 1,
    profil: enSelle,
  });
  ctx.restore();
}

// Une dalle de 26 px, vue en perspective depuis le bord de la piste.
const PLATEFORME = {
  dessus: new Path2D('M-13 -.3 L-9.5 -2.5 H9.5 L13 -.3 L10 1.3 H-10Z'),
  tranche: new Path2D('M-13 -.3 L-10 1.3 H10 L13 -.3 V1.1 L10 3.1 H-10 L-13 1.1Z'),
  coins: new Path2D('M-12 -.35 L-9.3 -1.9 H-7 M7 -1.9 H9.3 L12 -.35'),
  lisere: new Path2D('M-12.5 .65 L-9.7 2.15 H-3 L-2.2 1.55 M2.2 1.55 L3 2.15 H9.7 L12.5 .65'),
  reflet: new Path2D('M-10 3 H10 L8 4 H-8Z'),
};

/** Dessin dans le repère des pieds. La dalle s'allume à la descente de moto
 *  et pâlit quand le combattant saute. */
export function dessinerPlateforme(p: Pinceau, teinte: Couleur, intensite: number) {
  const { ctx, couleurs, jour } = p;
  const neon = couleurs[teinte];
  ctx.save();
  const reflet = ctx.createLinearGradient(0, 3, 0, BAS_PLATEFORME);
  reflet.addColorStop(0, neon);
  reflet.addColorStop(1, transparent(neon));
  ctx.globalAlpha = 0.22 * intensite;
  ctx.fillStyle = reflet;
  ctx.fill(PLATEFORME.reflet);

  ctx.globalAlpha = intensite;
  ctx.fillStyle = couleurs[jour ? '--text' : '--void'];
  ctx.fill(PLATEFORME.tranche);
  ctx.fillStyle = couleurs['--rule'];
  ctx.fill(PLATEFORME.dessus);

  ctx.lineJoin = 'bevel';
  ctx.lineCap = 'butt';
  ctx.strokeStyle = neon;
  ctx.lineWidth = 0.7;
  ctx.globalAlpha = 0.55 * intensite;
  ctx.stroke(PLATEFORME.coins);
  ctx.strokeStyle = jour && teinte === '--text' ? couleurs['--void'] : neon;
  ctx.lineWidth = 1;
  ctx.globalAlpha = intensite;
  ctx.stroke(PLATEFORME.lisere);
  ctx.restore();
}

/** Le combattant au complet : images fantômes pendant un pas de côté,
 *  matérialisation de haut en bas sous une ligne de balayage, plateforme,
 *  silhouette, et bouclier de parade. Le dessin se fait autour des pieds,
 *  agrandi de `echelle`. En saut, la plateforme reste au sol et pâlit, le
 *  corps s'élève jambes repliées. */
export function dessinerCombattant(p: Pinceau, c: Pose, echelle = 1) {
  const { ctx } = p;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.scale(echelle, echelle);
  // Départ du pas de côté, dans le repère des pieds.
  const depuis = c.depuis === null ? null : (c.depuis - c.x) / echelle;
  const garde = GARDES[c.teinte];
  const appuis = depuis !== null ? garde.glisse : garde.pieds;
  const saut = c.saut ?? 0;
  const enVol = saut > 0.5;
  const course = c.foulee ?? null;
  const appuiSol = c.bras === 'deployer' ? (c.amplitudeBras ?? 1) : 0;
  const auSol = appuiSol ? interpolerPose(appuis, A_GENOU, appuiSol) : course !== null ? enCourse(course) : appuis;
  const jambes = c.repli === undefined ? (enVol ? EN_SAUT : auSol) : interpolerPose(auSol, EN_SAUT, c.repli);
  // La foulée fait monter et descendre le buste deux fois par cycle.
  const dy = ABAISSEMENT_APPUI * appuiSol + (c.souffle ?? 0) - (course !== null && !enVol ? Math.abs(Math.sin(course)) * 0.8 : 0);
  const cibleBras = c.bras === 'garde' ? garde.bras : POSES[c.bras];
  const bras = c.amplitudeBras === undefined ? cibleBras : interpolerPose(garde.bras, cibleBras, c.amplitudeBras);
  const corps = { face: c.face, teinte: c.teinte, bras, eclat: c.eclat ?? 1, appuiSol };

  // Images fantômes, de plus en plus nettes vers la position actuelle.
  if (depuis !== null) {
    for (const part of [0.35, 0.7]) {
      dessinerSilhouette(p, depuis * (1 - part), -saut, {
        ...corps,
        disque: null,
        jambes: enVol ? jambes : appuis,
        alpha: 0.15 + 0.15 * part,
      });
    }
  }

  const progression = c.apparition;
  if (progression < 1) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-24, -34, 48, 46 * progression);
    ctx.clip();
  }
  if (c.plateforme !== false) dessinerPlateforme(p, c.teinte, 1 - Math.min(1, saut / 30) * 0.65);
  dessinerSilhouette(p, 0, -saut, { ...corps, disque: c.disque, jambes, alpha: 1, dy });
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

  // Bouclier de parade : un arc qui s'allume devant le buste, en l'air aussi.
  if (c.bouclier > 0) {
    const centre = c.face > 0 ? 0 : Math.PI;
    ctx.lineCap = 'round';
    ctx.strokeStyle = p.couleurs[c.teinte];
    ctx.globalAlpha = 0.3 * c.bouclier;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(c.face * 9, -18 - saut + dy, 10, centre - 1.1, centre + 1.1);
    ctx.stroke();
    ctx.globalAlpha = c.bouclier;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

/** Silhouette qui se désagrège : chaque tranche horizontale glisse de son côté
 *  en s'effaçant. Agrandie de `echelle` autour des pieds. */
export function dessinerFantome(p: Pinceau, f: Fantome, echelle = 1) {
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
    dessinerSilhouette(p, 0, 0, {
      face: f.face,
      teinte: f.teinte,
      bras: GARDES[f.teinte].bras,
      disque: null,
      jambes: GARDES[f.teinte].pieds,
      alpha: (1 - avancement) ** 1.5,
    });
    ctx.restore();
  }
  ctx.restore();
}

/** Fantôme et voxels d'une désagrégation, à ajouter aux listes de la scène.
 *  `echelle` : celle à laquelle le combattant est dessiné ; `nombre` : les
 *  voxels qui s'en échappent. */
export function desagregation(
  c: { x: number; y: number; face: number; teinte: Couleur },
  echelle = 1,
  nombre = 10,
) {
  const fantome: Fantome = {
    x: c.x,
    y: c.y,
    face: c.face,
    teinte: c.teinte,
    age: 0,
    vitesses: Array.from({ length: TRANCHES }, () => entre(25, 90) * (Math.random() < 0.5 ? -1 : 1)),
  };
  const voxels: Voxel[] = Array.from({ length: nombre }, () => {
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
 *  son ruban ne s'y dessinent ; `puissance`, de 0 à 1, élargit le ruban et
 *  avive le halo d'un disque lancé après une charge. */
export function dessinerDisque(
  p: Pinceau,
  x: number,
  y: number,
  angle: number,
  teinte: Couleur,
  sillage: Point[],
  {
    echelle = 1,
    masque,
    puissance = 0,
  }: { echelle?: number; masque?: (x: number, y: number) => boolean; puissance?: number } = {},
) {
  const { ctx } = p;
  const neon = p.couleurs[teinte];
  const r = RAYON_DISQUE * echelle;
  dessinerSillage(ctx, sillage, { x, y }, r * (0.82 + 0.25 * puissance), angle, neon, vif(p, teinte), masque);
  if (masque?.(x, y)) return;
  ctx.strokeStyle = neon;
  ctx.lineCap = 'butt';
  // L'anneau découpe une tête nette au bout du sillage.
  ctx.globalAlpha = 1;
  ctx.fillStyle = p.couleurs['--void'];
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = neon;
  ctx.globalAlpha = 0.16 + 0.14 * puissance;
  ctx.beginPath();
  ctx.arc(x, y, (2 + 0.8 * puissance) * r, 0, Math.PI * 2);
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

/** Pesanteur des voxels quand la scène a un sol, en px CSS par seconde². */
const PESANTEUR = 520;

/** Fait vieillir les effets de dt secondes ; rend ceux qui sont encore en vie.
 *  Avec `sol` (la hauteur d'un sol, en px), les voxels ne flottent plus : ils
 *  retombent, rebondissent sur ce sol et s'y couchent en s'éteignant. */
export function vieillir(
  effets: { gerbes: Gerbe[]; anneaux: Anneau[]; voxels: Voxel[]; fantomes: Fantome[] },
  dt: number,
  sol?: number,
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
      if (sol === undefined) {
        v.x += v.vx * dt;
        v.y += v.vy * dt;
        v.vx *= 0.96;
        v.vy *= 0.96;
      } else {
        v.vy += PESANTEUR * dt;
        v.x += v.vx * dt;
        v.y += v.vy * dt;
        const demi = (v.taille ?? 3) / 2;
        if (v.y > sol - demi) {
          v.y = sol - demi;
          v.vy *= -0.35;
          v.vx *= 0.7;
        }
      }
      return v.age < (v.vie ?? VIE.voxel);
    }),
    fantomes: effets.fantomes.filter((f) => (f.age += dt) < VIE.tranches),
  };
}

/** Voxels, gerbes et anneaux, par-dessus le reste. */
export function dessinerEffets(p: Pinceau, effets: { gerbes: Gerbe[]; anneaux: Anneau[]; voxels: Voxel[] }) {
  const { ctx } = p;
  for (const v of effets.voxels) {
    const t = v.taille ?? 3;
    ctx.fillStyle = p.couleurs[v.teinte];
    ctx.globalAlpha = 1 - v.age / (v.vie ?? VIE.voxel);
    ctx.fillRect(v.x - t / 2, v.y - t / 2, t, t);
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
