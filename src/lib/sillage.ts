import type { Point } from './duel';
import { avecOpacite } from './fond';

/** Abscisse curviligne, en pixels CSS depuis le lancer. */
export type PointSillage = Point & { distance: number };
const PAS = 5;

/** Un point tous les PAS pixels, quelle que soit la cadence de l'écran, et
 *  un point au contact exact si le disque change de direction entre deux images. */
export function noterSillage(trace: PointSillage[], point: Point, longueur: number, contact = false) {
  const precedent = trace[trace.length - 1];
  if (!precedent) {
    trace.push({ x: point.x, y: point.y, distance: 0 });
    return;
  }
  const dx = point.x - precedent.x;
  const dy = point.y - precedent.y;
  const segment = Math.hypot(dx, dy);
  for (let s = PAS; s <= segment; s += PAS) {
    trace.push({ x: precedent.x + dx * s / segment, y: precedent.y + dy * s / segment, distance: precedent.distance + s });
  }
  const distance = precedent.distance + segment;
  if (contact && distance - trace[trace.length - 1].distance > 0.01) {
    trace.push({ x: point.x, y: point.y, distance });
  }
  let debut = 0;
  while (debut + 1 < trace.length && trace[debut + 1].distance <= distance - longueur) debut++;
  if (debut) trace.splice(0, debut);
}

/** Un ruban effilé, bordé d'un filet de néon et parcouru d'un filament lié
 *  à la rotation du disque. Chaque pan garde son dégradé dans le sens du vol,
 *  même si un ricochet fait revenir le disque vers sa propre traînée. */
export function dessinerSillage(
  ctx: CanvasRenderingContext2D,
  trace: Point[],
  tete: Point,
  rayon: number,
  angle: number,
  neon: string,
  vif: string,
  masque?: (x: number, y: number) => boolean,
) {
  if (!trace.length) return;
  const chemin: PointSillage[] = [{ x: trace[0].x, y: trace[0].y, distance: 0 }];
  let longueur = 0;
  for (let i = 1; i <= trace.length; i++) {
    const point = i === trace.length ? tete : trace[i];
    const precedent = chemin[chemin.length - 1];
    const pas = Math.hypot(point.x - precedent.x, point.y - precedent.y);
    if (pas < 0.01) continue;
    longueur += pas;
    chemin.push({ x: point.x, y: point.y, distance: longueur });
  }
  if (longueur < 1) return;

  const dessinerPan = (debut: number, fin: number) => {
    if (fin <= debut) return;
    const a = chemin[debut];
    const b = chemin[fin];
    const fondu = (couleur: string) => {
      const gradient = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      gradient.addColorStop(0, avecOpacite(couleur, a.distance / longueur));
      gradient.addColorStop(1, avecOpacite(couleur, b.distance / longueur));
      return gradient;
    };
    const sections = chemin.slice(debut, fin + 1).map((point, i) => {
      const avant = chemin[Math.max(debut, debut + i - 1)];
      const apres = chemin[Math.min(fin, debut + i + 1)];
      const dx = apres.x - avant.x;
      const dy = apres.y - avant.y;
      const demi = rayon * (point.distance / longueur) ** 0.72;
      const facteur = demi / (Math.hypot(dx, dy) || 1);
      const pli = 0.38 * Math.sin(angle - (longueur - point.distance) / (rayon * 2.4));
      return { x: point.x, y: point.y, nx: -dy * facteur, ny: dx * facteur, pli };
    });
    const bande = (gauche: number, droite: number, alpha: number, filament = false) => {
      ctx.beginPath();
      for (const s of sections) {
        const bord = gauche + (filament ? s.pli : 0);
        ctx.lineTo(s.x + s.nx * bord, s.y + s.ny * bord);
      }
      for (let i = sections.length - 1; i >= 0; i--) {
        const s = sections[i];
        const bord = droite + (filament ? s.pli : 0);
        ctx.lineTo(s.x + s.nx * bord, s.y + s.ny * bord);
      }
      ctx.closePath();
      ctx.globalAlpha = alpha;
      ctx.fill();
    };
    ctx.fillStyle = fondu(neon);
    bande(-1.45, 1.45, 0.12);
    bande(-0.88, 0.88, 0.44);
    bande(-0.91, -0.67, 0.96);
    ctx.fillStyle = fondu(vif);
    bande(-0.11, 0.11, 0.95, true);
  };

  ctx.save();
  let debut = 0;
  for (let i = 0; i < chemin.length; i++) {
    const b = chemin[i];
    if (masque?.(b.x, b.y)) {
      dessinerPan(debut, i - 1);
      debut = i + 1;
    } else if (i > debut && i + 1 < chemin.length) {
      const a = chemin[i - 1];
      const c = chemin[i + 1];
      const produit = (b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y);
      if (produit < 0.5 * (b.distance - a.distance) * (c.distance - b.distance)) {
        dessinerPan(debut, i);
        debut = i;
      }
    }
  }
  dessinerPan(debut, chemin.length - 1);
  ctx.restore();
}
