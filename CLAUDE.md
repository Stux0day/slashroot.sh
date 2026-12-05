## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

Sous Windows PowerShell, `npm run dev -- --host` échoue (le `--` est avalé par npm.ps1) : utiliser
`npx astro dev --host` pour exposer le site sur le réseau local (accès depuis un téléphone).

Un `astro build` peut échouer sur `EBUSY: resource busy or locked` (fichier de `dist/` verrouillé par l'antivirus) :
supprimer `dist/` (sortie générée, ignorée par Git) et relancer le build.

## Pages et polices

- Toute page doit commencer par `<!doctype html>` : sans lui, le navigateur passe en mode de compatibilité
  (« quirks ») et applique d'anciennes règles de mise en page.
- Polices servies par l'API de polices d'Astro (`astro.config.mjs`) : IBM Plex Sans, Sans Condensed et Mono,
  VT323, Rubik Glitch. Les variables `--font-*` n'existent que si le `<head>` de la page contient les composants
  `<Font>` correspondants : passer par `BaseHead.astro` (ou les recopier, comme `index.astro`), sinon `--sans`,
  `--mono` et `--display` (dans `global.css`) tombent sur la police par défaut du navigateur.
- Les dates s'affichent en français (`FormattedDate.astro`, `fr-FR`).

## Couleurs

- Deux thèmes dans `src/styles/global.css` : « nuit » (`:root`, par défaut, rouge sur noir) et « béton »
  (`:root[data-theme='beton']`, page gris clair). En béton, les éléments-terminaux listés dans `:is(.topbar, .unit,
  .bruit, .pied, .fiche-mobile__statut, .arene)` redéfinissent les variables de nuit et restent sombres, tous dans un
  même gris `#1d2025` (fond et panneaux confondus, `--dim` éclairci). L'ancien thème
  clair crème a été supprimé à la demande : ne pas le réintroduire.
- Canevas : l'arène lit ses couleurs sur son propre élément (donc nuit, même en béton), mais ses textes prennent
  l'encre de la page ; le fond animé du téléphone (`fond.ts`, `scene.clair`) remplace son blanc par le néon sur page
  claire.
- Le bouton de la barre du haut (`Topbar.astro`, `#bascule-palette`) bascule entre les deux et mémorise le choix
  (`localStorage` clé `palette`) ; `ThemeScript.astro` le réapplique avant l'affichage. Le système (prefers-color-scheme)
  n'est jamais lu : nuit reste le défaut.
- Variables : `--void`, `--panel`, `--rule`, `--text`, `--dim`, `--signal` (accent), `--live`, `--voile`. Chaque palette
  les définit toutes, avec un contraste WCAG AA (4.5:1) sur `--void` et sur `--panel`. Les canevas relisent les
  couleurs quand `data-theme` change (MutationObserver).
- Dans les composants, utiliser ces variables, jamais une couleur en dur.
- Le tableau des valeurs est dans le README, section « Couleurs du site » : le garder à jour avec `global.css`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
