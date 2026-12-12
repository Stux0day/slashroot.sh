// Données partagées pendant le rendu d'une page (Astro.locals).
declare namespace App {
  interface Locals {
    /** Encarts du rail de gauche : déposés par src/components/Encart.astro
     *  pendant le rendu de l'article, lus par src/layouts/BlogPost.astro. */
    encarts?: { titre: string; html: string }[];
  }
}
