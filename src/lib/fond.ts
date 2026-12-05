// Moteur commun des fonds animés de l'accueil, sur téléphone (voir
// src/components/fonds/). Il porte tout ce qui ne dépend pas de l'animation :
//
// - un canevas qui couvre toute la hauteur de la page et défile avec elle.
//   Fixé à l'écran et recalé sur scrollY à chaque image, il tremblait au
//   défilement : sur téléphone, le défilement se fait hors du fil JavaScript,
//   qui a toujours une image de retard ;
// - les éléments du site, relevés comme obstacles en coordonnées de page ;
// - les couleurs du site, relues à chaque changement de palette ;
// - la boucle d'animation, qui n'efface que les zones dessinées à l'image
//   précédente ;
// - l'arrêt au bureau et quand le système demande moins d'animations.
//
// Une animation n'a plus qu'à s'initialiser, avancer, dessiner, et dire où
// elle a dessiné.

/** Rectangle en coordonnées de page : gauche, haut, droite, bas. */
export type Boite = { g: number; h: number; d: number; b: number };
export type Point = { x: number; y: number };
/** Variables CSS du site utilisables comme couleurs. --void est le fond de
 *  la page : de quoi dessiner une forme pleine qui se détache par son seul
 *  contour lumineux. */
export type Teinte = '--signal' | '--text' | '--void';

/** Doit rester identique au @media de src/components/Fond.astro. */
export const TELEPHONE = '(max-width: 640px)';

/** Le canevas posé par src/components/Fond.astro. */
export const canevasDuFond = () => document.querySelector<HTMLCanvasElement>('.fond');

/** Les éléments du site qui font obstacle se déclarent dans le balisage, par
 *  l'attribut data-fond :
 *    data-fond="bloc"   l'obstacle est la boîte de l'élément ;
 *    data-fond="texte"  l'obstacle est le texte lui-même — pour un bloc
 *                       pleine largeur dont la ligne entière ferait mur.
 *  Le moteur ne connaît ainsi aucun nom de classe : une page qui change de
 *  structure n'a qu'à déplacer ses attributs. */
const OBSTACLES = '[data-fond]';
/** Sections dont le bord inférieur porte un filet de séparation d'un bord à
 *  l'autre de l'écran : le hero et les blocs de l'accueil. */
const FILETS = '[data-fond-filet]';
/** Distance minimale aux bords de la page. */
const BORD = 4;
/** Plafond de pixels du canevas : il fait toute la hauteur de la page, et
 *  les navigateurs mobiles refusent les canevas trop grands (Safari sous
 *  ~16,7 millions de pixels). La densité baisse au besoin. */
const PIXELS_MAX = 12_000_000;

export interface Scene {
  ctx: CanvasRenderingContext2D;
  /** Largeur de la page, en px CSS. */
  largeur: number;
  /** Hauteur de la page, en px CSS. */
  hauteurPage: number;
  /** Hauteur de l'écran, en px CSS. */
  hauteur: number;
  /** Éléments du site, élargis de la marge demandée par l'animation. */
  obstacles: Boite[];
  /** Hauteur, dans la page, de chaque ligne de séparation entre sections,
   *  de haut en bas. */
  filets: number[];
  couleurs: Record<Teinte, string>;
  /** Vrai sur la page claire (thème béton) : le blanc y disparaîtrait. */
  clair: boolean;
  /** Partie de la page visible à l'écran, sous la barre collante. */
  ecran(): { haut: number; bas: number };
  /** Vrai si le carré de demi-côté `rayon` centré en (x, y) est dans la
   *  page et ne touche aucun obstacle. */
  libre(x: number, y: number, rayon?: number): boolean;
  /** L'obstacle qui contient le point, s'il y en a un. */
  obstacleEn(x: number, y: number): Boite | undefined;
}

export interface Animation {
  /** Appelée au premier démarrage, une fois la scène mesurée. */
  initialiser(scene: Scene): void;
  /** Avance de dt secondes, dessine, et rend les zones dessinées pour
   *  qu'elles soient effacées à l'image suivante. */
  image(scene: Scene, dt: number): Boite[];
}

/** Branche une animation sur un canevas. `marge` élargit les obstacles :
 *  c'est la distance à laquelle l'animation passe des éléments. Les lignes
 *  de séparation entre sections n'en font pas partie — elles se
 *  franchissent ; une animation qui doit les éviter lit `scene.filets`. */
export function lancerFond(canvas: HTMLCanvasElement, animation: Animation, marge: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const telephone = window.matchMedia(TELEPHONE);
  const mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)');
  const topbar = document.querySelector<HTMLElement>('.topbar');
  const plage = document.createRange();

  let dpr = 1;
  let sales: Boite[] = [];
  let image = 0;
  let precedent = 0;
  let initialisee = false;

  const scene: Scene = {
    ctx,
    largeur: 0,
    hauteurPage: 0,
    hauteur: 0,
    obstacles: [],
    filets: [],
    couleurs: { '--signal': '', '--text': '', '--void': '' },
    clair: false,
    ecran: () => ({
      haut: window.scrollY + (topbar?.offsetHeight ?? 0),
      bas: window.scrollY + scene.hauteur,
    }),
    libre: (x, y, rayon = 0) =>
      x - rayon >= BORD &&
      x + rayon <= scene.largeur - BORD &&
      y - rayon >= BORD &&
      y + rayon <= scene.hauteurPage - BORD &&
      !scene.obstacles.some(
        (o) => x + rayon > o.g && x - rayon < o.d && y + rayon > o.h && y - rayon < o.b,
      ),
    obstacleEn: (x, y) => scene.obstacles.find((o) => x > o.g && x < o.d && y > o.h && y < o.b),
  };

  const lireCouleurs = () => {
    const style = getComputedStyle(document.documentElement);
    for (const nom of Object.keys(scene.couleurs) as Teinte[]) {
      scene.couleurs[nom] = style.getPropertyValue(nom).trim();
    }
    scene.clair = getComputedStyle(document.documentElement).colorScheme.includes('light');
  };
  // Bascule nuit / béton (Topbar.astro) : nouvelles couleurs dès l'image suivante.
  new MutationObserver(lireCouleurs).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /** Dimensionne le canevas sur la page. Ne réalloue que si la taille
   *  change vraiment : la barre d'adresse qui apparaît ou disparaît au
   *  défilement change innerHeight, pas la page. */
  const dimensionnerCanevas = () => {
    const voulu = Math.min(
      window.devicePixelRatio || 1,
      2,
      Math.sqrt(PIXELS_MAX / Math.max(1, scene.largeur * scene.hauteurPage)),
    );
    const l = Math.round(scene.largeur * voulu);
    const h = Math.round(scene.hauteurPage * voulu);
    if (canvas.width === l && canvas.height === h) return;
    dpr = voulu;
    canvas.width = l;
    canvas.height = h;
    canvas.style.height = `${scene.hauteurPage}px`;
    sales = [];
  };

  /** Relève la taille de la page et la position des obstacles. */
  const mesurer = () => {
    const defilement = window.scrollY;
    scene.largeur = document.documentElement.clientWidth;
    scene.hauteur = window.innerHeight;
    // La boîte du body, et non scrollHeight : le canevas, positionné en
    // absolu, compterait dans scrollHeight et ne pourrait plus rétrécir.
    scene.hauteurPage = Math.ceil(document.body.getBoundingClientRect().bottom + defilement);
    dimensionnerCanevas();

    scene.obstacles = [];
    document.querySelectorAll<HTMLElement>(OBSTACLES).forEach((el) => {
      let r: DOMRect;
      if (el.dataset.fond === 'texte') {
        plage.selectNodeContents(el);
        r = plage.getBoundingClientRect();
      } else {
        r = el.getBoundingClientRect();
      }
      // Élément masqué sur téléphone : il ne fait pas obstacle.
      if (r.width === 0 || r.height === 0) return;
      scene.obstacles.push({
        g: r.left - marge,
        h: r.top + defilement - marge,
        d: r.right + marge,
        b: r.bottom + defilement + marge,
      });
    });

    scene.filets = [...document.querySelectorAll(FILETS)]
      .map((el) => el.getBoundingClientRect())
      // Un élément masqué n'a pas de boîte : il ne porte aucune ligne.
      .filter((r) => r.width > 0 && r.height > 0)
      .map((r) => r.bottom + defilement)
      .sort((a, b) => a - b);
  };

  const boucle = (instant: number) => {
    // Plafonné : après un onglet en arrière-plan, rien ne saute d'un bout à
    // l'autre de la page.
    const dt = Math.min((instant - precedent) / 1000, 0.05);
    precedent = instant;

    // Fond transparent : la page garde sa couleur de fond. Le canevas a la
    // taille de la page, on dessine donc directement en coordonnées de page.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const z of sales) ctx.clearRect(z.g, z.h, z.d - z.g, z.b - z.h);
    sales = animation.image(scene, dt);
    ctx.globalAlpha = 1;

    image = requestAnimationFrame(boucle);
  };

  const arreter = () => {
    cancelAnimationFrame(image);
    image = 0;
    sales = [];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const demarrer = () => {
    if (!telephone.matches || mouvementReduit.matches) {
      arreter();
      return;
    }
    if (image) return;
    lireCouleurs();
    mesurer();
    if (!initialisee) {
      animation.initialiser(scene);
      initialisee = true;
    }
    precedent = performance.now();
    image = requestAnimationFrame(boucle);
  };

  // Les obstacles bougent quand la mise en page change : polices chargées,
  // flux qui passe à la ligne, rotation de l'écran.
  new ResizeObserver(() => {
    if (image) mesurer();
  }).observe(document.body);
  window.addEventListener('resize', () => {
    if (image) mesurer();
  });
  telephone.addEventListener('change', demarrer);
  mouvementReduit.addEventListener('change', demarrer);
  demarrer();
}

/** Conserve la teinte (#rrggbb) jusqu'au bout d'un dégradé. */
export function avecOpacite(couleur: string, alpha: number) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(couleur);
  if (!m) return 'rgba(0, 0, 0, 0)';
  return `rgba(${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}, ${alpha})`;
}

export const transparent = (couleur: string) => avecOpacite(couleur, 0);

/** Étincelle de contact : un anneau qui s'élargit et s'éteint. `p` va de 0
 *  à 1 sur la vie de l'étincelle. Rend la zone touchée. */
export function etincelle(ctx: CanvasRenderingContext2D, x: number, y: number, p: number): Boite {
  ctx.globalAlpha = (1 - p) * 0.8;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, 2 + 16 * p, 0, Math.PI * 2);
  ctx.stroke();
  return { g: x - 20, h: y - 20, d: x + 20, b: y + 20 };
}
