// Espaces insécables de la typographie française, posées à la compilation.
//
// En français, les ponctuations doubles (: ; ? !) et le guillemet fermant
// sont précédés d'une espace, et le guillemet ouvrant en est suivi. Une
// espace ordinaire laisse le navigateur couper la ligne à cet endroit : le
// deux-points se retrouve seul en début de ligne. On la remplace par une
// espace insécable (U+00A0), de même largeur : l'aspect ne change pas, seule
// la coupure disparaît.
//
// Les articles gardent des espaces ordinaires, plus simples à taper et à
// relire. Le plugin rehype ci-dessous les convertit dans le texte des
// articles Markdown et MDX (déclaré dans astro.config.mjs), sans toucher au
// code (pre, code, kbd, samp). Les composants qui affichent un texte d'article
// hors du Markdown (titre de l'article, titre d'un passage replié, légende
// d'un schéma) passent par espacesInsecables().

const INSECABLE = ' ';

/** Rend insécables les espaces qui précèdent : ; ? ! et », et celles qui
 *  suivent «. N'en ajoute jamais là où il n'y en a pas : « dialog? », en
 *  anglais, reste tel quel. */
export const espacesInsecables = (texte: string): string =>
  texte.replace(/[ \t\r\n]+(?=[:;?!»])/g, INSECABLE).replace(/«[ \t\r\n]+/g, '«' + INSECABLE);

/** Éléments dont le texte n'est pas de la prose : du code, ou ce qui n'est
 *  pas affiché comme du texte courant. */
const IGNORES = new Set(['code', 'pre', 'kbd', 'samp', 'script', 'style', 'textarea', 'svg', 'math']);

interface Noeud {
  type: string;
  tagName?: string;
  value?: unknown;
  properties?: Record<string, unknown>;
  children?: Noeud[];
}

/** Plugin rehype : applique espacesInsecables() à chaque nœud de texte. Les
 *  composants MDX (<Replie>, <Sur>…) sont parcourus aussi, leurs blocs de code
 *  exceptés ; leurs attributs (titre="…") ne sont pas du texte et restent tels
 *  quels. À déclarer après rehypeHeadingIds : les identifiants des titres
 *  (#schéma-1--deux-routeurs) se calculent sur le texte d'origine, et ne
 *  changent donc pas.
 *
 *  Il rend aussi typographiques les apostrophes du texte de remplacement des
 *  images (alt) : le moteur unified les laisse droites, alors que satteri,
 *  le moteur d'Astro 7 par défaut, les transformait comme celles du texte. */
export function rehypeEspacesInsecables() {
  const parcourir = (noeud: Noeud): void => {
    if (noeud.type === 'text') {
      if (typeof noeud.value === 'string') noeud.value = espacesInsecables(noeud.value);
      return;
    }
    if (noeud.type === 'element' && noeud.tagName && IGNORES.has(noeud.tagName)) return;
    if (noeud.type === 'element' && noeud.tagName === 'img' && typeof noeud.properties?.alt === 'string') {
      noeud.properties.alt = noeud.properties.alt.replace(/'/g, '’');
    }
    noeud.children?.forEach(parcourir);
  };
  return (arbre: Noeud) => parcourir(arbre);
}
