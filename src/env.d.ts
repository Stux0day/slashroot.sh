// Données partagées pendant le rendu d'une page (Astro.locals).
declare namespace App {
  interface Locals {
    /** Encarts du rail de gauche : déposés par src/components/Encart.astro
     *  pendant le rendu de l'article, lus par src/layouts/BlogPost.astro. */
    encarts?: {
      titre: string;
      html: string;
      /** Variante du passage d'où vient l'encart, s'il lui est propre. */
      pour?: import('./lib/variantes').Variante;
      /** Ordre dans le texte. */
      rang: number;
    }[];
    /** Compteur des encarts, pour leur rang. */
    rangEncarts?: number;
  }
}
