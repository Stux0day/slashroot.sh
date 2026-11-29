import { dessinerPilote, dessinerPlateforme, vif, type Couleur, type Pinceau } from './duel';
import { transparent } from './fond';

/** Encombrement du carénage de profil, de part et d'autre du pilote. */
export const DEMI_MOTO = 28;
const RAYON_ROUE = 8;

export type Pilote = 'flynn' | 'daemon';
export type HoraireMoto = { depart: number; arret: number; fin: number };

/** Les pilotes alternent la priorité à chaque manche, mais gardent chacun
 *  leur conduite : longue courbe pour flynn, ligne droite et freinage pour daemon. */
export function horaireMoto(nom: Pilote, manche: number): HoraireMoto {
  const flynn = nom === 'flynn';
  const depart = flynn === (manche % 2 === 1) ? 0 : 0.64;
  const arret = depart + (flynn ? 1.76 : 1.32);
  return { depart, arret, fin: arret + (flynn ? 0.4 : 0.53) };
}

type PositionMoto = { x: number; y: number; echelle: number; angle: number };
const borner = (u: number) => Math.max(0, Math.min(1, u));
const lisser = (u: number) => u * u * (3 - 2 * u);

/** Une roue sans moyeu. Le repère sur la jante tourne avec la distance
 *  parcourue : il ralentit avec la moto et s'immobilise au freinage. */
function dessinerRoue(ctx: CanvasRenderingContext2D, x: number, neon: string, fond: string, angle: number) {
  const y = -RAYON_ROUE;
  ctx.fillStyle = fond;
  ctx.strokeStyle = neon;
  ctx.beginPath();
  ctx.arc(x, y, RAYON_ROUE, 0, 2 * Math.PI);
  ctx.fill();
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 5.8, 0, 2 * Math.PI);
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 1.7;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 3.6, angle, angle + 1.7);
  ctx.lineWidth = 0.9;
  ctx.stroke();
}

/** Le mur reste sur la trajectoire réellement empruntée. Chaque section
 *  part de l'arrière du carénage, à son échelle et à son inclinaison locales. */
function dessinerMur(
  p: Pinceau,
  neon: string,
  face: number,
  position: (s: number) => PositionMoto,
  debut: number,
  fin: number,
  descente: number,
) {
  if (fin <= debut) return;
  const sections = Array.from({ length: 16 }, (_, i) => {
    const { x, y, echelle, angle } = position(debut + ((fin - debut) * i) / 15);
    // Rotation autour du moyeu avant (18, -8), comme le châssis.
    const dx = -24 * (1 - 0.94 * descente) - 18;
    const dy = -5 * descente;
    const centre = y + echelle * (-8 + dx * Math.sin(angle) + dy * Math.cos(angle));
    const demi = 6 * echelle * (1 - descente);
    return {
      x: x + face * echelle * (18 + dx * Math.cos(angle) - dy * Math.sin(angle)),
      haut: centre - demi,
      bas: centre + demi,
    };
  });
  const { ctx } = p;
  const premier = sections[0];
  const dernier = sections[sections.length - 1];
  const degrade = ctx.createLinearGradient(premier.x, premier.haut, dernier.x, dernier.haut);
  degrade.addColorStop(0, transparent(neon));
  degrade.addColorStop(1, neon);
  ctx.save();
  ctx.strokeStyle = degrade;
  ctx.fillStyle = degrade;
  ctx.beginPath();
  ctx.moveTo(premier.x, premier.haut);
  for (const s of sections) ctx.lineTo(s.x, s.haut);
  ctx.lineWidth = position(fin).echelle;
  ctx.globalAlpha = 0.9 * (1 - descente);
  ctx.stroke();
  for (let i = sections.length - 1; i >= 0; i--) ctx.lineTo(sections[i].x, sections[i].bas);
  ctx.closePath();
  ctx.globalAlpha = (p.jour ? 0.19 : 0.34) * (1 - descente);
  ctx.fill();
  ctx.restore();
}

/** Dessine uniquement pendant le créneau de ce pilote, entre départ et fin. */
export function dessinerEntreeMoto(
  p: Pinceau,
  c: { nom: Pilote; x: number; teinte: Couleur; horaire: HoraireMoto },
  temps: number,
  piste: { largeur: number; sol: number; echelle: number; libre: number },
) {
  const { ctx } = p;
  const { largeur, sol, echelle, libre } = piste;
  const { depart, arret, fin } = c.horaire;
  const flynn = c.nom === 'flynn';
  const face = flynn ? 1 : -1;
  const origine = (flynn ? 0 : largeur) - face * (DEMI_MOTO + 2) * echelle;
  const distance = Math.abs(c.x - origine);
  const u = borner((temps - depart) / (arret - depart));
  const descente = lisser(borner((temps - arret) / (fin - arret)));
  const profondeur = Math.max(0, Math.min(102, distance * 0.28, libre * 0.58, libre - 21 * echelle - 4));
  // Daemon garde sa vitesse jusqu'au freinage ; flynn décélère sur toute la courbe.
  const frein = 0.62;
  const ligneDroite = u < frein ? (2 * u) / (1 + frein) : 1 - (1 - u) ** 2 / (1 - frein ** 2);
  const avance = flynn ? 1 - (1 - u) ** 1.48 : ligneDroite;
  const position = (s: number): PositionMoto => {
    const x = origine + (c.x - origine) * s;
    if (!flynn) {
      const levee = Math.sin(Math.PI * borner((s - 0.64) / 0.36));
      return { x, y: sol, echelle, angle: 0.33 * levee ** 2 };
    }
    const virage = borner((s - 0.1) / 0.76);
    const loin = 1 - lisser(virage);
    const pente = (profondeur * 6 * virage * (1 - virage)) / (0.76 * distance);
    return { x, y: sol - profondeur * loin, echelle: echelle * (1 - 0.39 * loin), angle: Math.atan(pente) };
  };
  const moto = position(avance);
  const neon = p.couleurs[c.teinte];
  const fond = p.couleurs['--void'];
  const longueurMur = (flynn ? 104 : 130) * moto.echelle * (1 - descente);
  dessinerMur(p, neon, face, position, Math.max(0, avance - longueurMur / distance), avance, descente);

  ctx.save();
  ctx.translate(moto.x, moto.y);
  ctx.scale(face * moto.echelle, moto.echelle);
  if (descente > 0) dessinerPlateforme(p, c.teinte, descente);
  ctx.translate(18, -RAYON_ROUE);
  ctx.rotate(moto.angle);
  ctx.translate(-18, RAYON_ROUE);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.save();
  ctx.translate(0, -13 * descente);
  ctx.scale(1 - 0.94 * descente, 1 - descente);

  const faisceau = ctx.createLinearGradient(24, 0, 52, 0);
  faisceau.addColorStop(0, neon);
  faisceau.addColorStop(1, transparent(neon));
  ctx.fillStyle = faisceau;
  ctx.globalAlpha = 0.2;
  ctx.beginPath();
  ctx.moveTo(23, -15);
  ctx.lineTo(52, -14);
  ctx.lineTo(52, -6);
  ctx.lineTo(23, -13);
  ctx.fill();
  ctx.globalAlpha = 1;

  const rotation = (avance * distance) / (echelle * RAYON_ROUE);
  for (const x of [-18, 18]) dessinerRoue(ctx, x, neon, fond, rotation);

  // Deux passages de roue enveloppants, reliés par le sabot très bas ;
  // l'ouverture au-dessus du sabot laisse lire la jambe pliée du pilote.
  ctx.beginPath();
  ctx.moveTo(-27, -10);
  ctx.bezierCurveTo(-26, -19, -19, -21, -12, -17.5);
  ctx.lineTo(-6, -14.5);
  ctx.lineTo(2, -14.5);
  ctx.lineTo(9, -18);
  ctx.bezierCurveTo(17, -22, 25, -18, 27, -10);
  ctx.lineTo(23.5, -11);
  ctx.quadraticCurveTo(16, -18, 11, -10);
  ctx.lineTo(6, -5);
  ctx.lineTo(-6, -5);
  ctx.lineTo(-12.5, -11);
  ctx.quadraticCurveTo(-18, -17, -24, -10);
  ctx.closePath();
  ctx.strokeStyle = neon;
  ctx.lineWidth = 3.6;
  ctx.globalAlpha = 0.22;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = fond;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-11, -12);
  ctx.lineTo(-5, -7.5);
  ctx.lineTo(4.5, -7.5);
  ctx.lineTo(10, -13);
  ctx.stroke();
  ctx.strokeStyle = vif(p, c.teinte);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(20.5, -17);
  ctx.lineTo(24, -14.5);
  ctx.stroke();
  ctx.restore();

  const impulsion = Math.min(flynn ? 2.5 : 8, Math.max(0, libre / echelle - 32));
  dessinerPilote(p, c.teinte, descente, impulsion);
  ctx.restore();
}
