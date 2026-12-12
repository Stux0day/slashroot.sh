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

## Articles

- Format de référence : `os/ArchLinux/archlinux-installation.mdx`, `os/Gentoo/gentoo-installation.mdx` et
  `devs/publier-un-site-avec-netlify.md` (dans `src/content/blog/`). Tous les articles suivent ce format.
- Frontmatter : titre à l'infinitif (« Installer Debian »), description en une phrase (« ce que fait l'article :
  étapes clés »), `pubDate` d'origine, `updatedDate` à chaque révision de fond.
- Corps : introduction sans titre, sections `##` et `###`, ton impersonnel (« on »), une dernière section de
  vérification, puis une phrase de conclusion. Pas d'émoji.
- Blocs : `bash` pour les commandes (sans invite ni commentaire), `text` pour les sorties et les fichiers sans
  langage adapté. Le rappel des commandes (`src/lib/commandes.ts`) relève les blocs `bash` et sans langage, mais
  pas un script qui commence par `#!` ; les blocs de commandes Cisco IOS restent sans langage pour y figurer.
- Ponctuation : espaces ordinaires avant `:` `;` `?` `!` `»` et après `«`. `src/lib/typographie.ts` les rend insécables
  à la compilation (plugin rehype du moteur `unified`, déclaré dans `astro.config.mjs`), sans toucher au code ni aux
  identifiants des titres. Un composant qui affiche un texte d'article hors du Markdown (titre, `<Replie titre>`,
  légende d'un schéma) passe par `espacesInsecables()`. Après une modification d'un plugin Markdown, compiler avec
  `npx astro build --force` : le cache des collections ne voit pas ce changement.
- Articles réseau (`.mdx`, exemples : `reseaux/routage-statique.mdx`, `reseaux/configuration-de-base-routeur.mdx`) :
  - schémas : `src/components/reseau/Topologie.astro` (SVG aux couleurs et polices du site, coordonnées données
    par l'article), avec toutes les adresses dessus (« Gi0/1\n10.0.12.1 », passerelle sous chaque PC) et un bouton
    pour agrandir ; le tableau d'adressage reste, replié, dans `<Replie titre="Tableau d'adressage">` ;
  - chaque bloc de commandes dans `<Sur appareil="R1">` (`src/components/reseau/Sur.astro`) : en-tête au nom de
    l'appareil, bouton qui copie le bloc ; le rappel des commandes les range alors par appareil, sans dédoublonner.
    Un bloc commun à tous les routeurs (`<Sur appareil="chaque routeur" rappel="routeurs">`) n'a pas de groupe dans le
    rappel : ses commandes terminent la liste de chaque routeur (pas des PC), l'enregistrement (`copy …`) en dernier,
    après les vérifications. Dans le rappel, chaque commande a son bouton de copie ; une liste n'en a pas ;
  - plusieurs maquettes : chacune dans `<Mode pour="schema1">` (un schéma à la fois, choix retenu article par
    article), `<FiltreMode aller="schema2" />` en fin de schéma ; l'introduction va dans un passage du schéma 1 : les
    autres schémas commencent directement sous le titre (ou sous la théorie) ;
  - théorie : dans `<Mode pour="theorie">`, entre l'introduction et le premier schéma. Son filtre est un interrupteur
    (affichée ou masquée, sans choix « tout »), indépendant du schéma choisi, retenu article par article, affichée à
    la première visite ;
  - filtres : l'article n'en place pas. Le rail de gauche (`src/layouts/BlogPost.astro`) pose ceux de la théorie et
    des schémas (axes `rail` de `src/lib/variantes.ts`), dans sa section « # filtres », entre la fiche unit et le
    rappel des commandes, dès qu'un passage `<Mode>` de l'axe figure dans l'article ; la fiche s'y allège (ni
    dossier, ni source, ni statistiques). Sur téléphone, le rail passe au-dessus de l'article, filtres compris. Les
    articles d'installation (BIOS / UEFI, OpenRC / systemd) gardent leurs sélecteurs dans le texte ;
  - exercice (schéma 4 du routage statique) : indices dans des `<Replie>`, solution dans
    `<Replie titre="Afficher la solution" solution>`, dont le rappel des commandes ne relève pas les blocs ;
  - fichiers Packet Tracer : dans `public/labs/`, proposés par `<Lab fichiers={[…]} />`
    (`src/components/reseau/Lab.astro`), qui lit leur taille à la compilation (un fichier absent fait échouer le
    build). Par maquette, un départ et un corrigé (`.pkt`) ; pour l'exercice, une activité (`.pka`) dont
    *Check Results* lance des pings et contrôle des lignes `ip route` de la configuration (repérées par leur texte,
    donc dans n'importe quel ordre). Enregistrés avec Packet Tracer 9.0.1. Une activité se règle dans l'assistant
    (*Extensions* → *Activity Wizard*) et s'enregistre par son bouton *Save* : enregistrée par script, elle perd ses
    tests de connectivité et son arbre d'évaluation.
- Noms de fichiers en minuscules, sans espace ni accent. Renommer ou supprimer un article publié : ajouter une
  redirection de l'ancienne adresse dans `astro.config.mjs`.

## Couleurs

- Une seule palette, sombre : rouge signal sur noir neutre. Plus de mode clair, de bascule jour/nuit ni de palettes
  interchangeables (supprimés à la demande : ne pas les réintroduire).
- Les variables sont définies une seule fois, dans le premier bloc `:root` de `src/styles/global.css` : `--void`,
  `--panel`, `--rule`, `--text`, `--dim`, `--signal` (accent), `--live`, `--voile`. Contraste WCAG AA (4.5:1).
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
