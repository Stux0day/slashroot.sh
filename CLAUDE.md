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

## Publication

- Serveur web : Debian 13 et Apache, à `192.168.1.253` sur le réseau local. Connexion en `root` par SSH, avec la clé
  déjà chargée sur le poste, sans mot de passe : `ssh root@192.168.1.253` (de même pour `scp`).
- Il sert le site en HTTP sur le réseau local (`http://192.168.1.253`) et en HTTPS sous `https://sudo.servebeer.com`
  (certificat Let's Encrypt), depuis le même dossier (`/etc/apache2/sites-enabled/slashroot.conf`).
- Une version par commit : `/var/www/slashroot.sh/releases/<empreinte complète du commit>/`, le contenu de `dist/`.
  Le lien `/var/www/slashroot.sh/current`, racine d'Apache, désigne la version en ligne. Les anciennes versions
  restent : revenir en arrière, c'est remettre `current` sur l'une d'elles. `/srv/slashroot.sh`, sur le serveur, est un
  ancien clone (novembre 2026) : il ne sert pas à la publication.
- Le serveur n'a pas Node : on construit sur le poste, à partir du commit, jamais de la copie de travail.
  `src/pages/zz-test-poses.astro`, page d'essai non suivie par Git, partirait sinon en ligne et dans le plan du site.

Publier le dernier commit, une fois poussé (`git push origin main`), sous PowerShell, depuis la racine du dépôt :

```powershell
$sha = git rev-parse HEAD
$tmp = "$env:TEMP\slashroot-$($sha.Substring(0, 7))"
git worktree add --detach $tmp $sha
New-Item -ItemType Junction -Path "$tmp\node_modules" -Target "$PWD\node_modules" | Out-Null
Push-Location $tmp; npx astro build; Pop-Location
tar.exe -czf "$tmp.tgz" -C "$tmp\dist" .
scp "$tmp.tgz" "root@192.168.1.253:/tmp/release-$sha.tgz"
ssh root@192.168.1.253 "set -e; cd /var/www/slashroot.sh; R=releases/$sha; test ! -e `$R; mkdir `$R; tar --no-same-owner -xzf /tmp/release-$sha.tgz -C `$R; chmod -R u=rwX,go=rX `$R; ln -sfn `$R current.new; mv -T current.new current; rm /tmp/release-$sha.tgz; readlink current"
cmd /c rmdir "$tmp\node_modules"
git worktree remove $tmp
Remove-Item "$tmp.tgz"
```

- Arbre de travail détaché : le build ne voit que les fichiers du commit. La jonction `node_modules` évite un
  `npm ci` ; la retirer (`cmd /c rmdir`) avant `git worktree remove`, qui risquerait sinon de vider, à travers elle,
  le `node_modules` du dépôt.
- Archive écrite dans un fichier puis envoyée par `scp` : PowerShell 5.1 abîme les données binaires passées d'un
  programme à l'autre par un tube (`tar | ssh`).
- Dans la commande `ssh`, `$sha` est remplacé par PowerShell, `` `$R `` passe tel quel au shell du serveur.
  `test ! -e` arrête tout si la version existe déjà (commit republié) : basculer alors seulement le lien.
- Le lien bascule d'un coup (`ln -sfn` sur un lien neuf, puis `mv -T`) : aucune requête ne tombe entre deux versions.
- Git écrit sa progression sur la sortie d'erreur : PowerShell 5.1 l'affiche en rouge (`NativeCommandError`), sans
  que la commande ait échoué.
- Vérifier : `curl.exe -s http://192.168.1.253/<page>/` ; comparer la liste des fichiers à celle de la version
  précédente (sur le serveur, `find . -type f | grep -v '^./_astro/' | sort` dans chacune) : seules les ressources
  de `_astro/`, nommées d'après leur contenu, changent d'une version à l'autre, sauf page ajoutée ou retirée.
- Revenir à une version : `ssh root@192.168.1.253 "cd /var/www/slashroot.sh && ln -sfn releases/<commit> current.new && mv -T current.new current"`.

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
    pour agrandir ; le tableau d'adressage reste, replié, dans `<Replie titre="Tableau d'adressage">`. Dans le
    rail de gauche, dans « # filtres », sous les sélecteurs et sans titre à eux, des interrupteurs
    (`src/components/reseau/AffichageTopologie.astro`, posés par `BlogPost.astro` dès qu'un `<Topologie>` figure
    dans l'article) : un par élément des schémas, une ligne chacun (interfaces, adresses, réseaux, passerelles).
    Retenu après essais, à la demande : ni cases à cocher, ni barre au-dessus des schémas, ni titre « # affichage ».
    Tous les schémas de l'article suivent le choix, affiché à la première visite, retenu article par article. Les
    appareils, leurs noms et les liens restent. `Topologie.astro` marque chaque texte de sa classe ; seul ce qui a la forme d'une adresse IPv4 compte
    comme adresse ou réseau (« câble console », « sans adresse » restent) ;
  - chaque bloc de commandes dans `<Sur appareil="R1">` (`src/components/reseau/Sur.astro`) : en-tête au nom de
    l'appareil, bouton qui copie le bloc ; le rappel des commandes les range alors par appareil, sans dédoublonner.
    Un bloc commun à tous les routeurs (`<Sur appareil="chaque routeur" rappel="routeurs">`) n'a pas de groupe dans le
    rappel : ses commandes terminent la liste de chaque routeur (pas des PC), l'enregistrement (`copy …`) en dernier,
    après les vérifications. Dans le rappel, tous les appareils sont repliés à l'arrivée (demandé : on ouvre celui
    qu'on configure) ; chaque commande a son bouton de copie ; une liste n'en a pas ;
  - plusieurs maquettes : chacune dans `<Mode pour="schema1">` (un schéma à la fois, sans choix « tous », retiré à la
    demande ; choix retenu article par article), `<FiltreMode aller="schema2" />` en fin de schéma. Ce qui précède le
    premier schéma va dans un passage du schéma 1 : les autres schémas commencent directement sous le titre (ou sous
    la théorie). Le routage statique n'en a plus : son matériel est un encart du rail de gauche (ci-dessous) ;
  - théorie : dans `<Mode pour="theorie">`, avant le premier schéma. Au routage statique, elle s'ouvre,
    sous son titre, sur un seul paragraphe : l'introduction de l'article, déplacée là, et « Ce qu'il sait sans qu'on
    le lui dise », fondus ensemble à la demande. Son filtre est un interrupteur
    (affichée ou masquée, sans choix « tout »), indépendant du schéma choisi, retenu article par article, affichée à
    la première visite. Avec `railDroit: 'theorie'` dans le frontmatter (routage statique seulement), elle quitte
    le texte au-delà de 1600 px pour le rail de droite, à la place du sommaire, dans un cadre qui défile seul ; son
    filtre y disparaît et elle reste affichée. En deçà, ou sans JavaScript, elle reste dans le texte, avec son
    filtre. C'est un script de `BlogPost.astro` qui la déplace, d'un côté ou de l'autre selon la largeur ;
  - filtres : l'article n'en place pas. Le rail de gauche (`src/layouts/BlogPost.astro`) pose ceux de la théorie et
    des schémas (axes `rail` de `src/lib/variantes.ts`), dans sa section « # filtres », sous la fiche unit et les
    encarts, au-dessus du rappel des commandes, dès qu'un passage `<Mode>` de l'axe figure dans l'article. Sur téléphone, le rail passe
    au-dessus de l'article, filtres compris. Les articles d'installation (BIOS / UEFI, OpenRC / systemd) gardent
    leurs sélecteurs dans le texte ;
  - fiche : `fiche: false` dans le frontmatter retire la fiche unit et son titre « # article » du rail de gauche,
    qui commence alors aux encarts ou aux filtres (routage statique seulement). Les deux champs sont déclarés dans
    `src/content.config.ts` ;
  - encarts : `<Encart titre="matériel">` (`src/components/Encart.astro`) met un court passage de l'article en tête
    du rail de gauche, sous « # matériel », au lieu du texte. Les encarts d'un même titre se rangent sous ce seul
    titre, dans l'ordre du texte ; avec `pour="schema1"`, l'encart suit le filtre comme son passage. Au routage
    statique : le matériel, en citation (`>`, qui garde son filet rouge à gauche), puis, sous le même titre
    « # matériel » (demandé : pas de titre « # fichiers »), les fichiers Packet Tracer (ci-dessous), avant les filtres. Sur téléphone, ils passent au-dessus de l'article avec le rail. Sans script :
    `BlogPost.astro` rend le texte d'avance (`Astro.slots.render`), et l'encart lui remet son contenu par
    `Astro.locals` (typé dans `src/env.d.ts`), propre à chaque page, avec un rang pris avant toute attente (Astro rend
    les composants voisins en parallèle) ;
  - exercice (schéma 4 du routage statique) : indices dans des `<Replie>`, solution dans
    `<Replie titre="Afficher la solution" solution>`, dont le rappel des commandes ne relève pas les blocs ;
  - fichiers Packet Tracer : dans `public/labs/`, proposés par `<Lab fichiers={[…]} />`
    (`src/components/reseau/Lab.astro`), qui lit leur taille à la compilation (un fichier absent fait échouer le
    build). Enregistrés avec Packet Tracer 9.0.1. Copiés aussi, avec un README bilingue, dans le dépôt GitHub
    `Stux0day/Packet-Tracer-labs`, sous des noms anglais, numérotés dans l'ordre du cours (demandé) :
    `static-routing/01-two-routers.pka` (le `routage-schema1-depart.pka` du site), `02-three-routers-in-a-line.pka`,
    `03-two-sites-backup-link-internet.pka`, `04-four-router-ring-exercise.pka` (l'exercice), et
    `basic-router-configuration/basic-router-configuration.pka` ; les y mettre à jour avec le site. Ce dépôt a en plus,
    à la demande, des corrigés que le site n'a pas, à côté de chaque activité : `…-solution.pkt` (maquette de départ de
    l'activité, solution de l'article, note signée qui renvoie à la page de solution ; pour « Configurer un routeur »,
    le corrigé du site) et `…-solution.md` (commandes à taper, routeur par routeur, tirées des blocs `<Sur>` de
    l'article) ; les tenir à jour avec les activités et l'article.
    - Activités (`.pka`) : au routage statique, une par schéma, sans corrigé (retiré à la demande : les commandes
      sont dans l'article) ; pour « Configurer un routeur », `configurer-routeur-depart.pka`, et un corrigé `.pkt`
      dont une note signée, sur le schéma, rappelle les mots de passe des exemples. Chacune se suffit à elle-même
      (demandé) : une page de consignes, en français puis en anglais, avec le tableau d'adressage, assez précises
      pour atteindre 100 % sans le site (formes de route attendues, distance 200…), signée « GARIN Théophile », le
      cours en lecture facultative ; un indice par élément évalué, « français | anglais » ; des messages de fin dans
      les deux langues, séparés par `<br>`. Au routage statique seulement (demandé), tout se fait en ligne de
      commande : l'onglet *Config* des appareils est verrouillé (*Use Config Tab* et *Router/Switch Config Tab*,
      sous *Topology* → *Global*), le *CLI* des routeurs et le *Desktop* des PC restent ouverts, et les consignes le
      disent.
    - Évalué par *Check Results* : schémas 1 à 3 (`routage-schemaN-depart.pka`), les lignes `hostname`, les
      adresses d'interface et les routes, des pings entre les PC (et vers le FAI au schéma 3) ; schéma 4, l'exercice
      (`routage-schema4-exercice.pka`, interfaces déjà configurées), les routes à solution unique et six pings ;
      « Configurer un routeur », seize éléments (lignes de la configuration en cours, taille de la clé RSA sous
      *Security* → *Modulus Bits*, `hostname R1` dans la configuration de démarrage, pour l'enregistrement) et un
      ping de PC1 vers R1, mais ni mots de passe (empreintes salées), ni bannière, ni description (texte libre).
      Vérifiées à 100 % avec la solution de l'article, et, pour les schémas 1 et 4 et « Configurer un routeur », en
      dessous avec une solution incomplète.
    - Une activité se règle dans l'assistant (*Extensions* → *Activity Wizard*) et s'enregistre par son bouton
      *Save* : enregistrée par script, elle perd ses tests de connectivité et son arbre d'évaluation ; enregistrée
      depuis la vue de l'élève (à la fermeture de Packet Tracer, par exemple), elle garde le travail de l'élève : ne
      publier que le fichier sorti de l'assistant, et vérifier, une fois rouvert, que le réseau de l'élève est bien
      la maquette de départ. Les consignes n'ont pas de setter dans l'API : on les colle, en HTML brut
      (*Instructions*, clic dans le texte, Ctrl+A, Ctrl+V), et un collage manqué ne se voit qu'à la relecture du
      fichier (`getInstructionSource`). Dans l'arbre, une ligne de configuration est repérée par son texte (donc
      dans n'importe quel ordre), une ligne d'interface ou de ligne de terminal par son en-tête et son texte
      (« interface GigabitEthernet0/0 ip address 192.168.1.1 255.255.255.0 », « line vty 0 4 transport input
      ssh ») ; les tests de connectivité n'y apparaissent qu'à la réouverture de l'activité dans l'assistant, après
      un premier *Save*. Verrous : `getLockingTree().setLock(élément, 'Global', '', true)`, avant d'ouvrir
      l'assistant, puis son *Save* ; un élément s'y nomme par son libellé anglais, sauf *Use Router/Switch Config
      Tab*, nommé `Router/Switch Config Tab`. Les relire par `LockingTree.isLocked` : `AppWindow.isInterfaceLocked`
      affiche, comme l'interface, la fenêtre « Interface Locked », qui bloque le script jusqu'à un clic.
    - Au routage statique, chaque `<Lab>` est dans un `<Encart titre="matériel" pour="schema1">`, dans le passage
      de son schéma : le rail montre, sous « # matériel », après son texte, ceux du schéma choisi (le titre de
      l'encart y remplace celui du bloc).
    - Le dépôt a aussi des sujets sans article ni fichier sur le site (demandé) : VLAN, OSPF, DHCP, NAT, ACL, RIP,
      EIGRP, HSRP, EtherChannel, STP, sécurité des ports, GRE, IPv6…, un dossier anglais et une section bilingue du
      README chacun, avec les mêmes exigences (consignes, indices, *Check Results*, corrigés). Ils sont fabriqués et
      publiés par les outils de `C:\Users\flynn\.claude\packet-tracer\` (voir son `README.md`) et ne touchent pas au
      site.
    - **Plus aucun nouveau TP Packet Tracer sur le site** (décision du 2026-12-19, jusqu'à nouvel ordre) : ni
      fichier dans `public/labs/`, ni article, ni `<Lab>` pour les sujets propres au dépôt ou de nouveaux sujets ;
      ils restent sur GitHub seulement. Seuls les TP déjà publiés (routage statique, configuration d'un routeur) sont
      tenus à jour sur le site et dans le dépôt.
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
