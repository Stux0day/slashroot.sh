// Dessin de l'arène « tron » du hero (src/components/ArenaTron.astro) :
// combattants en combinaison noire parcourue de lignes de lumière, disques,
// éclats de désagrégation, étincelles. Rien de commun avec src/lib/duel.ts :
// autre squelette (membres articulés, genoux et coudes placés par cinématique
// inverse), autres lignes, autre lumière (additive de nuit).
//
// Repère d'un combattant : pieds au sol en (0, 0), y vers le bas, tourné vers
// +x. Debout, il mesure TAILLE unités. Le dessin se retourne pour regarder
// vers -x et s'agrandit d'une échelle (Dessin.face, Dessin.echelle).

export type Point = { x: number; y: number };
export type Rgb = [number, number, number];

/** Ce que le dessin lit sur le thème. La couleur de chaque combattant vient
 *  à part (Dessin.couleur). */
export interface Palette {
  /** --void : le fond de la page, et la matière des combinaisons. */
  fond: string;
  /** --text : le cœur blanc des lumières les plus vives, de nuit. */
  texte: string;
  /** Vrai en thème sombre : la lumière s'additionne. */
  nuit: boolean;
}

/** Ce que la simulation fixe à chaque image pour poser un combattant. Les
 *  mains sont repérées depuis leur épaule, les pieds depuis le sol. */
export interface Posture {
  /** Hauteur du bassin au-dessus du sol. */
  bassin: number;
  /** Inclinaison du buste, en radians : positive vers l'avant. */
  buste: number;
  piedAv: Point;
  piedAr: Point;
  /** Main avant : celle qui lance. */
  mainAv: Point;
  mainAr: Point;
}

/** Longueurs des os, en unités. */
const CUISSE = 10.5;
const JAMBE = 10;
const BRAS = 7.4;
const AVANT_BRAS = 7;
/** Du bassin à la base du cou, le long du dos. */
const DOS = 12.5;
const CASQUE = { rx: 3.3, ry: 4, cou: 1.5 };
/** Hauteur d'un combattant debout. */
export const TAILLE = 42;
/** Hauteur de la poitrine au-dessus du bassin : là où le disque touche. */
export const POITRINE = 8;

// ---------- Couleurs ----------

let nuancier: CanvasRenderingContext2D | null = null;

/** Composantes rouge, vert, bleu d'une couleur CSS, normalisée par le
 *  canevas. */
export function composantes(couleur: string): Rgb {
  nuancier ??= document.createElement('canvas').getContext('2d');
  if (!nuancier) return [0, 0, 0];
  nuancier.fillStyle = '#000';
  nuancier.fillStyle = couleur;
  const v = String(nuancier.fillStyle);
  if (v.startsWith('#')) return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)) as Rgb;
  const m = v.match(/[\d.]+/g) ?? [];
  return [Number(m[0] ?? 0), Number(m[1] ?? 0), Number(m[2] ?? 0)];
}

/** La même couleur, à l'opacité donnée. */
export const voile = ([r, g, b]: Rgb, alpha: number) => `rgba(${r}, ${g}, ${b}, ${alpha})`;

// ---------- Squelette ----------

/** Articulation d'un membre à deux os, de `a` vers `b` : le genou ou le
 *  coude. `pli` : 1 plie vers l'avant (+x), -1 vers l'arrière et le bas. */
const articulation = (a: Point, b: Point, l1: number, l2: number, pli: number): Point => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.min(Math.max(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
  const ouverture = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  const angle = Math.atan2(dy, dx) - pli * ouverture;
  return { x: a.x + Math.cos(angle) * l1, y: a.y + Math.sin(angle) * l1 };
};

export interface Squelette {
  hanche: Point;
  tete: Point;
  epauleAv: Point;
  epauleAr: Point;
  hancheAv: Point;
  hancheAr: Point;
  genouAv: Point;
  genouAr: Point;
  piedAv: Point;
  piedAr: Point;
  coudeAv: Point;
  coudeAr: Point;
  mainAv: Point;
  mainAr: Point;
  /** Vecteurs unitaires du buste : le long du dos, vers le haut, et vers
   *  l'avant. */
  dos: Point;
  avant: Point;
}

/** Les articulations d'une posture, dans le repère du combattant. */
export function squelette(p: Posture): Squelette {
  const hanche = { x: 0, y: -p.bassin };
  const dos = { x: Math.sin(p.buste), y: -Math.cos(p.buste) };
  const avant = { x: Math.cos(p.buste), y: Math.sin(p.buste) };
  // Un point du buste : u le long du dos, v vers l'avant.
  const buste = (u: number, v: number) => ({
    x: hanche.x + dos.x * u + avant.x * v,
    y: hanche.y + dos.y * u + avant.y * v,
  });
  const epauleAv = buste(DOS - 1.2, 1.1);
  const epauleAr = buste(DOS - 1.2, -1.1);
  const hancheAv = { x: hanche.x + 0.9, y: hanche.y };
  const hancheAr = { x: hanche.x - 0.9, y: hanche.y };
  const mainAv = { x: epauleAv.x + p.mainAv.x, y: epauleAv.y + p.mainAv.y };
  const mainAr = { x: epauleAr.x + p.mainAr.x, y: epauleAr.y + p.mainAr.y };
  return {
    hanche,
    tete: buste(DOS + CASQUE.cou + CASQUE.ry, 0.3),
    epauleAv,
    epauleAr,
    hancheAv,
    hancheAr,
    genouAv: articulation(hancheAv, p.piedAv, CUISSE, JAMBE, 1),
    genouAr: articulation(hancheAr, p.piedAr, CUISSE, JAMBE, 1),
    piedAv: p.piedAv,
    piedAr: p.piedAr,
    coudeAv: articulation(epauleAv, mainAv, BRAS, AVANT_BRAS, -1),
    coudeAr: articulation(epauleAr, mainAr, BRAS, AVANT_BRAS, -1),
    mainAv,
    mainAr,
    dos,
    avant,
  };
}

// ---------- Combattant ----------

/** Un combattant à dessiner, pieds en (x, y) dans le canevas. */
export interface Dessin {
  x: number;
  y: number;
  /** 1 tourné vers la droite, -1 vers la gauche. */
  face: number;
  echelle: number;
  couleur: string;
  posture: Posture;
  disque: 'dos' | 'main' | null;
  /** Bouclier de parade, de 0 à 1. */
  bouclier: number;
  alpha: number;
}

const chemin = (...pts: Point[]) => {
  const c = new Path2D();
  c.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
  return c;
};

const entre = (a: Point, b: Point, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** Combinaison noire et lignes de lumière : bandes le long des membres,
 *  ceinture, contour de poitrine, cœur lumineux, visière, et le disque dans
 *  le dos ou en main. Les pièces se posent de l'arrière vers l'avant : la
 *  matière de chacune masque les lumières de celles qu'elle recouvre. */
export function dessinerCombattant(ctx: CanvasRenderingContext2D, pal: Palette, d: Dessin) {
  const s = squelette(d.posture);
  const nuit = pal.nuit;
  const point = (u: number, v: number) => ({
    x: s.hanche.x + s.dos.x * u + s.avant.x * v,
    y: s.hanche.y + s.dos.y * u + s.avant.y * v,
  });
  const casque = (a: number, b: number) => ({
    x: s.tete.x + s.avant.x * a + s.dos.x * b,
    y: s.tete.y + s.avant.y * a + s.dos.y * b,
  });

  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale(d.face * d.echelle, d.echelle);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  /** La matière : un liseré pâle de la couleur du combattant, puis la
   *  combinaison, de la couleur du fond. `largeur` 0 : forme pleine. */
  const matiere = (c: Path2D, largeur: number) => {
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = d.alpha * (nuit ? 0.32 : 0.7);
    ctx.strokeStyle = d.couleur;
    ctx.lineWidth = largeur + 0.9;
    ctx.stroke(c);
    ctx.globalAlpha = d.alpha;
    if (largeur === 0) {
      ctx.fillStyle = pal.fond;
      ctx.fill(c);
    } else {
      ctx.strokeStyle = pal.fond;
      ctx.lineWidth = largeur;
      ctx.stroke(c);
    }
  };
  /** Une ligne de lumière, d'intensité `force`. De nuit, un halo s'y ajoute
   *  et, si `vive`, un cœur presque blanc. */
  const lumiere = (c: Path2D, largeur = 0.75, vive = false, force = 1) => {
    if (nuit) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = d.alpha * force * 0.3;
      ctx.strokeStyle = d.couleur;
      ctx.lineWidth = largeur * 3.2;
      ctx.stroke(c);
    }
    ctx.globalAlpha = d.alpha * force;
    ctx.strokeStyle = d.couleur;
    ctx.lineWidth = largeur;
    ctx.stroke(c);
    if (vive && nuit) {
      ctx.strokeStyle = pal.texte;
      ctx.lineWidth = largeur * 0.45;
      ctx.stroke(c);
    }
    ctx.globalCompositeOperation = 'source-over';
  };
  /** Bande de lumière le long d'une jambe, sur son flanc avant, raccourcie
   *  aux deux bouts. */
  const bande = (pts: Point[], ecart: number) => {
    const normales = pts.slice(1).map((b, i) => {
      const a = pts[i];
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const n = { x: -(b.y - a.y) / l, y: (b.x - a.x) / l };
      return n.x < 0 ? { x: -n.x, y: -n.y } : n;
    });
    const decale = pts.map((p, i) => {
      const n1 = normales[Math.max(0, i - 1)];
      const n2 = normales[Math.min(normales.length - 1, i)];
      return { x: p.x + ((n1.x + n2.x) / 2) * ecart, y: p.y + ((n1.y + n2.y) / 2) * ecart };
    });
    decale[0] = entre(decale[0], decale[1], 0.18);
    const n = decale.length - 1;
    decale[n] = entre(decale[n], decale[n - 1], 0.12);
    return chemin(...decale);
  };
  /** Bande de lumière au milieu d'un bras, raccourcie aux deux bouts. */
  const milieu = (pts: Point[]) => chemin(entre(pts[0], pts[1], 0.25), pts[1], entre(pts[2], pts[1], 0.2));
  /** Disque porté : matière, anneau de lumière, moyeu. */
  const disquePorte = (centre: Point, rayon: number, vif: boolean) => {
    const anneau = new Path2D();
    anneau.arc(centre.x, centre.y, rayon, 0, Math.PI * 2);
    ctx.globalAlpha = d.alpha;
    ctx.fillStyle = pal.fond;
    ctx.fill(anneau);
    lumiere(anneau, vif ? 1 : 0.8, vif);
    const moyeu = new Path2D();
    moyeu.arc(centre.x, centre.y, rayon * 0.5, 0, Math.PI * 2);
    lumiere(moyeu, 0.5);
  };

  const orteil = (p: Point) => ({ x: p.x + 1.8, y: p.y });
  const brasAr = [s.epauleAr, s.coudeAr, s.mainAr];
  const jambeAr = [s.hancheAr, s.genouAr, s.piedAr];
  const jambeAv = [s.hancheAv, s.genouAv, s.piedAv];
  const brasAv = [s.epauleAv, s.coudeAv, s.mainAv];
  /** Un membre, os par os, chacun plus fin que le précédent : la jonction
   *  marque l'articulation. */
  const membre = (pts: Point[], largeurs: number[]) => {
    for (let i = 0; i < pts.length - 1; i++) matiere(chemin(pts[i], pts[i + 1]), largeurs[i]);
  };
  const BRAS_L = [2.7, 2.2];
  const JAMBE_L = [3.6, 2.9, 2.1];

  // 1. Bras et jambe arrière, puis le disque dans le dos.
  membre(brasAr, BRAS_L);
  lumiere(milieu(brasAr), 0.6);
  membre([...jambeAr, orteil(s.piedAr)], JAMBE_L);
  lumiere(bande(jambeAr, 1), 0.7);
  if (d.disque === 'dos') disquePorte(point(9.5, -4.2), 3.4, false);

  // 2. Le buste : contour de poitrine, ligne de dos, col, ceinture, et le
  //    cœur lumineux.
  const buste = chemin(
    point(0.2, -2.6),
    point(0.2, 2.7),
    point(6.5, 3.7),
    point(11.2, 3.6),
    point(12.9, 1.6),
    point(12.9, -2.6),
    point(7, -3.5),
  );
  buste.closePath();
  matiere(buste, 0);
  lumiere(chemin(point(11.3, 2.9), point(7, 3.1), point(3.4, 2.4)), 0.7);
  lumiere(chemin(point(11.6, -2.1), point(4.2, -2.5)), 0.55);
  lumiere(chemin(point(12.2, -1.9), point(12.2, 2.7)), 0.55);
  lumiere(chemin(point(1.4, -2.4), point(1.4, 2.6)), 0.75);
  const coeur = new Path2D();
  const c = point(8.6, 0.8);
  coeur.arc(c.x, c.y, 1.25, 0, Math.PI * 2);
  lumiere(coeur, 0.6, true);

  // 3. Le casque : visière vive, arête du crâne.
  matiere(chemin(point(12.3, 0.2), point(13.9, 0.5)), 1.8);
  const tete = new Path2D();
  tete.ellipse(s.tete.x, s.tete.y, CASQUE.rx, CASQUE.ry, Math.atan2(s.avant.y, s.avant.x), 0, Math.PI * 2);
  matiere(tete, 0);
  lumiere(chemin(casque(0.5, 0.3), casque(3, 0.5)), 1.1, true);
  lumiere(chemin(casque(-2.3, 2.4), casque(-0.5, 3.4), casque(1.5, 3.1)), 0.5);

  // 4. Jambe avant, épaulette, bras avant, puis le disque en main.
  membre([...jambeAv, orteil(s.piedAv)], JAMBE_L);
  lumiere(bande(jambeAv, 1), 0.7);
  const epaulette = new Path2D();
  epaulette.ellipse(s.epauleAv.x, s.epauleAv.y - 0.3, 2.4, 1.7, Math.atan2(s.avant.y, s.avant.x), 0, Math.PI * 2);
  matiere(epaulette, 0);
  lumiere(epaulette, 0.5);
  membre(brasAv, BRAS_L);
  lumiere(milieu(brasAv), 0.6);
  if (d.disque === 'main') disquePorte(s.mainAv, 3.8, true);

  // 5. Le bouclier de parade : un arc qui s'allume devant le buste.
  if (d.bouclier > 0) {
    const centre = point(9, 5);
    const direction = Math.atan2(s.avant.y, s.avant.x);
    const arc = new Path2D();
    arc.arc(centre.x, centre.y, 8, direction - 1.1, direction + 1.1);
    lumiere(arc, 1.2, true, d.bouclier);
  }
  ctx.restore();
}

// ---------- Disque en vol ----------

/** Le disque en vol : un ruban de lumière derrière lui, puis le disque —
 *  anneau, matière, anneau intérieur, trois encoches vives qui tournent.
 *  `cache` : vrai pour un point derrière le contenu de la page, où rien ne
 *  se dessine. */
export function dessinerDisque(
  ctx: CanvasRenderingContext2D,
  pal: Palette,
  x: number,
  y: number,
  rayon: number,
  angle: number,
  couleur: string,
  sillage: Point[],
  cache: (x: number, y: number) => boolean = () => false,
) {
  const n = sillage.length;
  ctx.save();
  ctx.lineCap = 'butt';
  ctx.strokeStyle = couleur;
  if (pal.nuit) ctx.globalCompositeOperation = 'lighter';
  for (let i = 1; i < n; i++) {
    const a = sillage[i - 1];
    const b = sillage[i];
    if (cache(a.x, a.y) || cache(b.x, b.y)) continue;
    const t = i / n;
    ctx.globalAlpha = t ** 1.6 * 0.7;
    ctx.lineWidth = rayon * (0.25 + 0.95 * t);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  if (!cache(x, y)) {
    if (pal.nuit) {
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = couleur;
      ctx.beginPath();
      ctx.arc(x, y, rayon * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.fond;
    ctx.beginPath();
    ctx.arc(x, y, rayon, 0, Math.PI * 2);
    ctx.fill();
    if (pal.nuit) ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = rayon * 0.26;
    ctx.stroke();
    ctx.lineWidth = rayon * 0.14;
    ctx.beginPath();
    ctx.arc(x, y, rayon * 0.52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = pal.nuit ? pal.texte : couleur;
    ctx.lineWidth = rayon * 0.3;
    for (let k = 0; k < 3; k++) {
      const a = angle + (k * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(x, y, rayon * 0.86, a, a + 0.55);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---------- Éclats et étincelles ----------

/** Éclat d'une désagrégation : un carré de lumière qui s'envole. */
export type Eclat = { x: number; y: number; vx: number; vy: number; age: number; vie: number; rgb: Rgb };
/** Étincelle : un trait projeté, qui s'éteint vite. */
export type Etincelle = { x: number; y: number; vx: number; vy: number; age: number; vie: number; couleur: string };

/** Pas, en px, entre deux éclats prélevés sur le dessin du combattant. */
const PAS_ECLATS = 2;

/** Le combattant se désagrège : on le dessine à part, on prélève ses pixels
 *  lumineux un sur PAS_ECLATS, et chacun devient un éclat chassé loin du point
 *  d'impact. La matière de la combinaison, couleur du fond, disparaît. */
export function eclats(pal: Palette, d: Dessin, impact: Point): Eclat[] {
  const cote = Math.ceil(TAILLE * d.echelle * 1.6);
  const toile = document.createElement('canvas');
  toile.width = cote;
  toile.height = cote;
  const c = toile.getContext('2d', { willReadFrequently: true });
  if (!c) return [];
  const ox = cote / 2;
  const oy = cote - 6;
  dessinerCombattant(c, pal, { ...d, x: ox, y: oy, alpha: 1, disque: null, bouclier: 0 });
  const pixels = c.getImageData(0, 0, cote, cote).data;
  const fond = composantes(pal.fond);
  const sortie: Eclat[] = [];
  for (let y = 0; y < cote; y += PAS_ECLATS) {
    for (let x = 0; x < cote; x += PAS_ECLATS) {
      const i = (y * cote + x) * 4;
      if (pixels[i + 3] < 90) continue;
      const rgb: Rgb = [pixels[i], pixels[i + 1], pixels[i + 2]];
      if (Math.abs(rgb[0] - fond[0]) + Math.abs(rgb[1] - fond[1]) + Math.abs(rgb[2] - fond[2]) < 90) continue;
      const wx = d.x + x - ox;
      const wy = d.y + y - oy;
      const dx = wx - impact.x;
      const dy = wy - impact.y;
      const l = Math.hypot(dx, dy) || 1;
      const v = 50 + Math.random() * 190;
      sortie.push({
        x: wx,
        y: wy,
        vx: (dx / l) * v + (Math.random() - 0.5) * 50,
        vy: (dy / l) * v - 70 - Math.random() * 70,
        age: 0,
        vie: 0.7 + Math.random() * 0.7,
        rgb,
      });
    }
  }
  return sortie;
}

/** Fait vieillir éclats et étincelles ; rend ceux qui vivent encore. Les
 *  éclats retombent, les étincelles filent droit en ralentissant. */
export function vieillir<T extends { x: number; y: number; vx: number; vy: number; age: number; vie: number }>(
  liste: T[],
  dt: number,
  gravite: number,
): T[] {
  return liste.filter((e) => {
    e.age += dt;
    e.vy += gravite * dt;
    e.vx *= 1 - 1.6 * dt;
    e.vy *= 1 - 1.6 * dt;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    return e.age < e.vie;
  });
}

export function dessinerEclats(ctx: CanvasRenderingContext2D, pal: Palette, liste: Eclat[]) {
  ctx.save();
  if (pal.nuit) ctx.globalCompositeOperation = 'lighter';
  for (const e of liste) {
    const t = e.age / e.vie;
    ctx.fillStyle = voile(e.rgb, (1 - t) ** 1.3);
    const cote = 2.4 * (1 - t * 0.5);
    ctx.fillRect(e.x - cote / 2, e.y - cote / 2, cote, cote);
  }
  ctx.restore();
}

export function dessinerEtincelles(ctx: CanvasRenderingContext2D, pal: Palette, liste: Etincelle[]) {
  ctx.save();
  if (pal.nuit) ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.4;
  for (const e of liste) {
    ctx.globalAlpha = 1 - e.age / e.vie;
    ctx.strokeStyle = e.couleur;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.x - e.vx * 0.035, e.y - e.vy * 0.035);
    ctx.stroke();
  }
  ctx.restore();
}

/** Gerbe d'étincelles en tous sens. */
export function gerbe(x: number, y: number, couleur: string, nombre: number): Etincelle[] {
  return Array.from({ length: nombre }, () => {
    const angle = Math.random() * Math.PI * 2;
    const v = 90 + Math.random() * 200;
    return { x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, age: 0, vie: 0.25 + Math.random() * 0.25, couleur };
  });
}
