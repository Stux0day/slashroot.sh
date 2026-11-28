## 🎨 Couleurs du site (thèmes)

Toutes les couleurs du site viennent d'un seul thème. Pour en changer, il suffit de modifier **une seule ligne** :
le `@import` en tête de [`src/styles/global.css`](src/styles/global.css).

```css
@import './themes/rouge.css';
```

Remplace `rouge` (le thème actif) par le nom d'un des thèmes du tableau ci-dessous. Le serveur de dev recharge la
page tout seul.

Seule exception : les deux combattants de l'arène « tron » gardent leurs couleurs quel que soit le thème, bleu pour
`flynn`, orange pour `daemon`. Elles se retouchent dans les variables `--duel-bleu` et `--duel-orange`, en tête de
`global.css`, en sombre et en clair.

Cette ligne doit rester la **première règle** du fichier : la norme CSS ignore un `@import` placé après d'autres
règles. Les composants utilisent les variables du thème. Seule exception : `src/pages/blog/index.astro` utilise encore
les variables `--accent`, `--black` et `--gray` du starter Astro. Aucun thème ne les définit, donc ces styles ne
s'appliquent pas.

### Thèmes disponibles (`src/styles/themes/`)

| Thème       | Fichier          | Teinte                         | Accent sombre | Accent clair |
| :---------- | :--------------- | :----------------------------- | :------------ | :----------- |
| `rouge`     | `rouge.css`      | rouge signal sur noir neutre   | `#ff3d3d`     | `#d42222`    |
| `magenta`   | `magenta.css`    | rose vif                       | `#f472b6`     | `#b02a72`    |
| `sepia`     | `sepia.css`      | brun désaturé, papier ancien   | `#c08a5e`     | `#8a5230`    |
| `amethyste` | `amethyste.css`  | violet                         | `#b47cf5`     | `#7b30c4`    |
| `ambre`     | `ambre.css`      | ambre de terminal              | `#f5a623`     | `#8f5c05`    |
| `indigo`    | `indigo.css`     | bleu-violet profond            | `#8b9cff`     | `#3d4fc4`    |
| `acide`     | `acide.css`      | vert-jaune                     | `#b6e83a`     | `#4e6b0d`    |
| `nord`      | `nord.css`       | bleu arctique                  | `#7fc3e3`     | `#1f6e96`    |
| `phosphore` | `phosphore.css`  | vert cathodique                | `#3ddc84`     | `#0d723d`    |
| `tron`      | `tron.css`       | cyan électrique sur noir       | `#00e5ff`     | `#0b6b7e`    |
| `lagune`    | `lagune.css`     | turquoise                      | `#2dd4bf`     | `#0c7063`    |
| `graphite`  | `graphite.css`   | aucune couleur, contraste seul | `#ffffff`     | `#000000`    |

Chaque thème définit une variante **sombre** (`:root` et `:root[data-theme='sombre']`) et une variante **claire**
(`:root[data-theme='clair']`). La bascule jour/nuit de la barre du haut marche donc avec tous les thèmes.

### Retoucher une couleur ou créer un thème

Un thème renseigne ces variables, dans ses deux variantes :

| Variable   | Rôle                                                 |
| :--------- | :--------------------------------------------------- |
| `--void`   | fond de page (la surface la plus sombre en mode nuit) |
| `--panel`  | fond des panneaux et des cartes                      |
| `--rule`   | filets et bordures                                   |
| `--text`   | texte principal                                      |
| `--dim`    | texte secondaire                                     |
| `--signal` | couleur d'accent (liens, titres, boutons)            |
| `--live`   | état « OK » (vert terminal)                          |
| `--voile`  | voile semi-transparent de la barre du haut (`rgba`)  |

- **Pour ajuster une couleur**, modifie la valeur dans le fichier du thème actif.
- **Pour créer un thème**, copie un fichier de `src/styles/themes/`, renomme-le et change ses valeurs, puis pointe
  le `@import` de `global.css` dessus. Les thèmes existants respectent le contraste WCAG AA (4.5:1) : vérifie
  `--signal` et `--dim` sur `--void` et sur `--panel`, dans les deux variantes.

## 🖥️ Apparence de l'accueil

Six réglages, chacun **une seule valeur** à changer dans [`src/data/site.ts`](src/data/site.ts). Le serveur de
dev recharge la page tout seul.

| Réglage           | Valeurs                                            | Par défaut | Ce que ça change                                |
| :---------------- | :------------------------------------------------- | :--------- | :---------------------------------------------- |
| `effetTitre`      | `'ombre'`, `'balayage'`                            | `'ombre'`  | l'effet du grand titre `{"_system engineer"}`   |
| `dispositionHero` | `'base'`, `'superposee'`                           | `'base'`   | la disposition du haut de page, sur ordinateur  |
| `fondHero`        | `'tron'`, `'disques'`, `'aucun'`                   | `'tron'`   | le duel joué dans le haut de page, sur ordinateur et tablette |
| `styleArene`      | `'classique'`, `'neon'`, `'pixel'`                 | `'neon'`   | le style du duel `'disques'`                    |
| `panneauHero`     | `'disques'`, `'motos'`, `'supervision'`, `'horloge'`, `'aucun'` | `'aucun'` | l'encart sous la fenêtre `systemctl` |
| `fondAnime`       | `'motos'`, `'aucun'`                               | `'motos'`  | le fond animé de l'accueil, sur téléphone       |

### Passer le titre en balayage CRT

Dans `src/data/site.ts`, remplace `'ombre'` par `'balayage'` :

```ts
export const effetTitre: 'ombre' | 'balayage' = 'balayage';
```

- `'ombre'` (ombre pixel) : chaque lettre est doublée d'une ombre franche, décalée d'un pixel, sans aucun flou.
- `'balayage'` (balayage CRT) : des lignes sombres traversent les lettres, comme sur un vieil écran cathodique.

Pour revenir à l'ombre pixel, remets `'ombre'`.

### Passer le haut de page en fenêtres superposées

Dans `src/data/site.ts`, remplace `'base'` par `'superposee'` (sans accent) :

```ts
export const dispositionHero: 'base' | 'superposee' = 'superposee';
```

- `'base'` : à gauche, l'intro, le titre et le journal qui défile ; à droite, la fenêtre `systemctl` et le bouton
  « Télécharger le CV » sous elle.
- `'superposee'` : à gauche, l'intro, le titre et le bouton du CV ; à droite, deux fenêtres l'une sur l'autre,
  `systemctl` devant et le journal derrière, décalé vers la droite et le bas.

Sous 1100 px de large (tablette, téléphone), tout s'empile. En `'base'`, le bouton du CV passe alors au-dessus de la
fenêtre, pour rester visible sans défiler.

Pour revenir à la disposition de base, remets `'base'`. Les styles correspondants sont dans
`src/pages/index.astro` : classes `banniere__titre--ombre` et `--balayage`, `hero--base` et `hero--superposee`.

### Le duel dans le haut de page

Un duel au disque lumineux se joue dans le haut de page lui-même, sur ordinateur et tablette. Deux arènes au choix,
dans `src/data/site.ts` :

```ts
export const fondHero: 'tron' | 'disques' | 'aucun' = 'disques';
```

- `'tron'` (par défaut) : une arène repensée de zéro (`src/components/ArenaTron.astro`, dessin dans
  `src/lib/tron.ts`).
  - Le sol est une grille en perspective qui s'étend sous le contenu jusqu'à un horizon lumineux. Son bord avant est
    le filet qui sépare le haut de page de la stack, avec le score au milieu, dans un bandeau.
  - `flynn`, à la couleur d'accent du thème, et `daemon`, à la couleur opposée (l'orange face au cyan du thème
    `tron`), portent des combinaisons noires parcourues de lumière et se reflètent dans le sol.
  - Ils courent d'un point à l'autre, arment, lancent, sautent par-dessus un disque bas ou parent un disque haut. Les
    disques ricochent sur le titre, le journal, la fenêtre `systemctl` et le bouton du CV, s'entrechoquent, puis
    reviennent à leur lanceur.
  - Touché, on se désagrège en éclats de lumière, l'horizon s'allume à la couleur du vainqueur, puis le vaincu se
    reconstruit depuis le sol dans une colonne de lumière.
  - Le haut de page gagne 2rem de hauteur, pour un sol assez profond.
- `'disques'` : le premier duel, celui de la version 1.0. Le filet devient le sol, les combattants s'y tiennent, dans
  le style choisi par `styleArene` (voir plus bas).
- `'aucun'` : pas de duel.

Les deux duels se jouent derrière le contenu : le texte reste lisible et le bouton cliquable. Ils disparaissent sur
téléphone, où le fond animé (`fondAnime`) joue déjà. Si le système demande moins d'animations, il reste une image
fixe.

Pour retrouver le duel en encart sous la fenêtre : `fondHero` à `'aucun'` et `panneauHero` à `'disques'` (voir
ci-dessous). Les réglages se combinent aussi : sous un duel du haut de page, un encart `'supervision'` ou `'horloge'`
fait obstacle aux disques comme le reste du contenu.

Les réglages fins (taille, rythme des lancers, sauts, parades…) sont en tête du script de `ArenaTron.astro` pour
l'arène `'tron'`, de `ArenaHero.astro` pour l'arène `'disques'`. Le dessin de cette dernière est partagé avec
l'encart : `src/lib/duel.ts`.

### Changer le style du duel `'disques'`

Pour l'arène `'disques'` seulement (`fondHero = 'disques'`). Dans `src/data/site.ts`, remplace `'neon'` par
`'classique'` ou `'pixel'` :

```ts
export const styleArene: 'classique' | 'neon' | 'pixel' = 'classique';
```

- `'classique'` : les silhouettes à liserés de néon de la version 1.0.
- `'neon'` (par défaut) : des combinaisons sombres cernées de néon, en garde, aux gestes fluides : les bras passent
  d'une pose à l'autre, le buste se penche au lancer, la garde respire. Leur lumière éclaire le sol et la grille se
  teinte de la couleur d'accent. À chaque point, le sol s'illumine à la couleur du vainqueur et son score grossit un
  instant.
- `'pixel'` : la même scène en gros pixels de 3 px, tramée comme sur une vieille console, avec le score dans la
  police pixel du titre.

### Changer l'encart sous la fenêtre systemctl

Dans `src/data/site.ts`, remplace `'aucun'` par `'disques'`, `'motos'`, `'supervision'` ou `'horloge'` :

```ts
export const panneauHero: 'disques' | 'motos' | 'supervision' | 'horloge' | 'aucun' = 'supervision';
```

- `'disques'` : un duel au disque lumineux dans une arène quadrillée, de part et d'autre d'une ligne électrisée,
  `daemon` en haut contre `flynn` en bas. Le disque rebondit sur les bords de l'arène et revient à son lanceur ; le
  touché pare ou se désagrège, et le lanceur marque le point.
- `'motos'` : un duel de motos de lumière dans une arène quadrillée, `flynn` contre `daemon`, avec le score et les
  manches.
- `'supervision'` : un moniteur façon `btop`, avec des courbes cpu, réseau et disque, une jauge de mémoire, la charge
  et l'uptime. Les valeurs sont décoratives, pas mesurées.
- `'horloge'` : l'horloge de `tmux clock-mode` à l'heure de Lille (`identite.fuseau`), avec la date et la barre d'état
  de tmux.
- `'aucun'` (par défaut) : pas d'encart, le duel se joue dans le haut de page (voir plus haut).

L'encart s'affiche sur ordinateur et sur tablette, et disparaît sur téléphone, où le fond animé suffit. Chaque encart
est un composant de `src/components/panneaux/`. Seul celui qui est choisi est chargé dans la page.

## 🖼️ Favicon

Le dessin est dans [`public/favicon.svg`](public/favicon.svg) : une invite de terminal `>_`, chevron rouge et curseur
clair sur le fond sombre du site. Les autres formats en sont générés :

| Fichier                       | Taille        | Utilisé par                                   |
| :---------------------------- | :------------ | :-------------------------------------------- |
| `public/favicon.svg`          | vectoriel     | onglets des navigateurs récents               |
| `public/favicon.ico`          | 16, 32, 48 px | anciens navigateurs, favoris, Windows         |
| `public/apple-touch-icon.png` | 180 px        | écran d'accueil iPhone et iPad                |
| `public/icon-192.png`, `icon-512.png` | 192, 512 px | écran d'accueil Android (`site.webmanifest`) |

Après une modification du SVG, régénère les autres formats :

```sh
node scripts/favicons.mjs
```

Puis incrémente `VERSION_FAVICON` dans [`src/consts.ts`](src/consts.ts). Ce numéro est ajouté à l'adresse des
icônes (`/favicon.svg?v=2`) : les navigateurs, Firefox surtout, gardent un favicon en cache sans le redemander, et
seule une nouvelle adresse leur fait prendre le nouveau.

Les couleurs du favicon sont fixes (un favicon ne lit pas les variables CSS) : si tu changes de thème, change-les
dans le SVG puis relance le script.

Le logo de la barre du haut, à gauche de `slashroot.sh`, est ce même dessin : `Topbar.astro` lit
`public/favicon.svg` au build et l'écrit dans la page. Il fait un tour complet à l'arrivée sur la page et un quart
de tour au survol.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

Check out [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).

## Credit

This theme is based off of the lovely [Bear Blog](https://github.com/HermanMartinus/bearblog/).
