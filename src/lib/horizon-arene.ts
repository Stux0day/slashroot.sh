/** Décor fixe de la piste : les tribunes et le relais partent des bords,
 *  le portique se trouve dans l'axe du quadrillage. */
export function dessinerHorizon(
  ctx: CanvasRenderingContext2D,
  couleurs: Record<string, string>,
  largeur: number,
  horizon: number,
  hauteur: number,
) {
  const e = Math.min(hauteur / 60, largeur / 920);
  const details = hauteur > 24;
  const dessinerVolume = (contour: string) => {
    const forme = new Path2D(contour);
    ctx.fill(forme);
    ctx.stroke(forme);
  };
  ctx.save();
  ctx.translate(0, horizon);
  ctx.fillStyle = couleurs['--rule'];
  ctx.globalAlpha = 0.58;
  ctx.fillRect(0, 0, largeur, 1);
  ctx.globalAlpha = 1;
  ctx.fillStyle = couleurs['--panel'];
  ctx.strokeStyle = couleurs['--rule'];

  // La régie vitrée surplombe la deuxième volée des gradins.
  ctx.save();
  ctx.scale(e, e);
  ctx.lineWidth = 1 / e;
  dessinerVolume('M94 -32 V-45 L104 -54 H151 L169 -43 V-36 L159 -32 H150 V-23 H142 V-32 Z');
  ctx.fillStyle = couleurs['--dim'];
  ctx.globalAlpha = 0.36;
  ctx.fill(new Path2D('M99 -42 L108 -50 H123 L120 -42 Z M127 -50 H148 L160 -42 H124 Z'));
  ctx.globalAlpha = 1;

  // Au pied des gradins : deux baies pour les motos, dont une à rideau.
  ctx.fillStyle = couleurs['--panel'];
  dessinerVolume('M246 0 V-12 L257 -23 H309 L319 -18 H334 L344 -8 V0 Z');
  ctx.fillStyle = couleurs['--void'];
  dessinerVolume('M260 0 V-9 L267 -15 H288 V0 Z M296 0 V-13 H316 L323 -7 V0 Z');
  if (details) ctx.stroke(new Path2D('M297 -9 H317 M297 -5 H321'));

  ctx.fillStyle = couleurs['--panel'];
  dessinerVolume('M-2 0 V-46 H71 L81 -36 H144 L153 -26 H209 L223 -13 H258 L270 0 Z');
  ctx.stroke(new Path2D('M-2 -33 H64 L76 -23 H136 L146 -14 H199 L209 -5 H241'));
  if (details) {
    ctx.stroke(new Path2D('M17 -32 V0 M86 -23 V0 M157 -13 V0'));
    ctx.fillStyle = couleurs['--dim'];
    ctx.globalAlpha = 0.55;
    ctx.fillRect(41, -46, 20, 1.3 / e);
  }
  ctx.restore();

  // Les bâtiments latéraux occupent jusqu'à 344 unités chacun. Sur une
  // petite tablette, le portique et ses tours tiennent dans l'intervalle.
  const placeCentrale = largeur - 2 * 350 * e;
  const eCentre = Math.min(e, placeCentrale / 360);
  const detailsCentre = eCentre > 0.4;
  ctx.save();
  ctx.translate(largeur / 2, 0);
  ctx.scale(eCentre, eCentre);
  ctx.lineWidth = 1 / eCentre;

  // De chaque côté, une conduite relie le contrefort à une tour de refroidissement.
  for (const cote of [-1, 1]) {
    ctx.save();
    ctx.scale(cote, 1);
    dessinerVolume('M61 -12 V-17 H86 L96 -11 H150 V-6 H93 L83 -12 Z');
    dessinerVolume('M33 0 V-27 H52 L72 -7 H86 V0 Z');
    ctx.translate(150, 0);
    dessinerVolume('M-22 0 V-4 H-19 Q-11 -19 -14 -30 H-17 V-34 Q0 -39 17 -34 V-30 H14 Q11 -19 19 -4 H22 V0 Z');
    if (detailsCentre) {
      ctx.stroke(new Path2D('M-16 -30 Q0 -26 16 -30 M-14 -21 Q0 -17 14 -21 M-16 -11 Q0 -7 16 -11'));
    }
    ctx.restore();
  }

  // L'arche est ouverte sur la piste ; son perron avance sur la grille.
  dessinerVolume('M-38 0 V-16 A38 38 0 0 1 38 -16 V0 H26 V-16 A26 26 0 0 0 -26 -16 V0 Z');
  dessinerVolume('M-23 -4 H23 L44 4 H-44 Z');
  if (detailsCentre) {
    ctx.stroke(new Path2D('M-33 0 H33 M-27 -43 L-18 -34 M27 -43 L18 -34 M-38 -16 H-26 M26 -16 H38'));
    ctx.strokeStyle = couleurs['--signal'];
    ctx.globalAlpha = 0.48;
    ctx.stroke(new Path2D('M-23 -38 A32 32 0 0 1 -5 -48 M5 -48 A32 32 0 0 1 23 -38'));
  }
  ctx.restore();

  // À droite, la parabole et son support reposent sur le local du relais.
  ctx.translate(largeur, 0);
  ctx.scale(e, e);
  ctx.lineWidth = 1 / e;
  dessinerVolume('M-323 -10 L-315 -33 H-309 L-300 -10 Z');
  dessinerVolume('M-341 0 V-7 L-332 -14 H-303 L-294 -8 H-266 L-260 -5 H-245 V0 Z');
  dessinerVolume('M-342 -37 Q-319 -39 -292 -55 Q-295 -36 -305 -30 Q-322 -22 -342 -37 Z');
  ctx.stroke(new Path2D('M-339 -37 L-330 -56 L-308 -44'));
  if (details) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = couleurs['--dim'];
    ctx.stroke(new Path2D('M-338 -37 Q-319 -40 -301 -50'));
    ctx.fillStyle = couleurs['--signal'];
    ctx.fillRect(-332, -57, 4, 2);
    ctx.restore();
  }

  // La passerelle et ses deux pylônes passent devant le local.
  dessinerVolume('M-243 -20 L-102 -32 L-102 -26 L-243 -15 Z');
  dessinerVolume(
    'M-252 0 V-24 L-245 -32 H-232 L-228 -26 V0 Z M-114 0 V-47 L-105 -56 H-83 L-78 -48 V0 Z',
  );
  if (details) {
    ctx.stroke(new Path2D('M-244 0 V-24 L-238 -31 M-103 0 V-44 L-94 -53'));
    ctx.fillStyle = couleurs['--signal'];
    ctx.globalAlpha = 0.48;
    ctx.fillRect(-101, -55, 11, 1.4 / e);
  }
  ctx.restore();
}
