---
title: 'Publier un site web avec Netlify'
description: "Mettre en ligne un site statique sur Netlify avec la nouvelle interface : premier dépôt, site privé par défaut, mises à jour par archive zip, en-têtes de sécurité, formulaires et nom de domaine."
pubDate: 'Dec 07 2026'
---

Netlify héberge gratuitement des sites **statiques** : des pages HTML, du CSS, du JavaScript et des images, sans base de données ni langage côté serveur. Il fournit le HTTPS, une adresse en `netlify.app`, des formulaires et des en-têtes HTTP configurables. Cet article suit la mise en ligne d'un site vitrine déposé à la main, sans dépôt Git, avec l'interface de Netlify telle qu'elle est fin 2026.

> **Nouvelle interface** : Netlify parle désormais d'« apps » et de « versions », et les réglages se trouvent sous **Manage**. Une bonne partie de la documentation, et la plupart des tutoriels, décrivent encore l'ancienne interface, avec ses pages « Deploys » et « Site configuration ».

## Ce qu'il faut

- un compte Netlify : l'offre gratuite donne 300 crédits par mois ;
- un dossier qui contient le site, avec un `index.html` à la racine. Avec un générateur (Astro, Hugo…), c'est le dossier produit par la compilation, souvent `dist/` ou `public/`.

```text
site/
├── index.html
├── 404.html
├── _headers
└── assets/
    ├── css/style.css
    ├── js/main.js
    └── img/
```

Avant de publier, on peut tester le site en local. Depuis le dossier du site :

```bash
python -m http.server 8000
```

Le site répond alors sur `http://localhost:8000`.

## Deux fichiers que Netlify lit tout seul

### La page 404

Un fichier `404.html` à la racine est servi automatiquement pour toute adresse introuvable. Comme il peut s'afficher sous n'importe quelle adresse (`/blog/page/inexistante`), ses liens vers le CSS et les images doivent être **absolus** (`/assets/css/style.css`) : un lien relatif chercherait le fichier sous `/blog/page/`.

### Les en-têtes HTTP

Le fichier `_headers`, sans extension, à la racine du site, ajoute des en-têtes HTTP aux réponses. Chaque bloc commence par un chemin, suivi des en-têtes, indentés :

```text
/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'

/assets/fonts/*
  Cache-Control: public, max-age=31536000, immutable
```

La politique de sécurité (`Content-Security-Policy`) bloque tout script écrit directement dans la page. Pour en autoriser un, on ajoute son **empreinte SHA-256** à `script-src`. Elle se calcule sur le contenu exact compris entre `<script>` et `</script>` :

```bash
printf '%s' 'document.documentElement.classList.add("js")' | openssl dgst -sha256 -binary | openssl base64
```

```text
qOhFsq0QMV2REqNwk5hGH5bZE9SkX6gt6yeyKdYPv+U=
```

La directive `script-src` du fichier `_headers` devient :

```text
script-src 'self' 'sha256-qOhFsq0QMV2REqNwk5hGH5bZE9SkX6gt6yeyKdYPv+U='
```

Un seul espace modifié dans le script change l'empreinte : le navigateur bloque alors le script, et le signale dans la console.

## Première mise en ligne

1. Se connecter sur [app.netlify.com](https://app.netlify.com).
2. Sur l'accueil, choisir **Drop files to deploy**, puis déposer le dossier du site.
3. Netlify publie le site à une adresse au nom tiré au hasard, du type `bright-otter-1a2b3c.netlify.app`.

Un dossier déjà compilé est publié tel quel. Si on dépose un projet qui a besoin d'une étape de compilation, Netlify détecte le framework et lance lui-même la compilation avant de publier.

## Le site est privé par défaut

Les équipes Netlify créées depuis le 28 juillet 2026 rendent chaque nouveau projet **privé**. Un badge « private » apparaît dans l'aperçu, et seuls les membres connectés de l'équipe voient le site. Un visiteur tombe sur une page Netlify qui lui indique qu'il n'a pas accès. Tant que le site reste privé, personne ne peut remplir ses formulaires, et les liens partagés n'affichent pas d'aperçu.

Pour le rendre public : **Manage > Your app > Who can see it**. Ce choix n'est proposé qu'après une première publication réussie. On vérifie ensuite en ouvrant le site dans une fenêtre de navigation privée.

Le réglage par défaut de l'équipe, pour les projets suivants, se trouve dans **Team settings > General > Visitor access > Default project visibility**.

## Publier une mise à jour

Une app a des **versions** : la version en ligne (*Live*), les versions en cours, pas encore publiées, et les anciennes versions publiées.

Le bouton **Drop new files**, au-dessus de l'aperçu, ouvre un sélecteur qui ne prend qu'**un seul fichier**. On lui donne donc une **archive zip** du site, que Netlify accepte comme un dossier.

Il faut zipper le **contenu** du dossier, pas le dossier lui-même : `index.html` doit se trouver au premier niveau de l'archive. Sous Windows : ouvrir le dossier, tout sélectionner (Ctrl+A), clic droit, **Compresser dans le fichier ZIP**. En ligne de commande, avec Python, depuis le dossier qui contient `site/` :

```bash
cd site && python -m zipfile -c ../site.zip .
```

Puis, sur Netlify :

1. **Drop new files**, et choisir `site.zip` ;
2. vérifier la nouvelle version dans l'aperçu ;
3. **Publish**, en haut à droite, pour la mettre en ligne.

> **Attention** : la zone « Make a new agent run by prompting or dropping files », à gauche, lance un agent d'IA hébergé par Netlify (Claude Code, Codex…), qui modifie le code du site et consomme des crédits. Pour publier ses propres fichiers, on passe par **Drop new files**.

Chaque mise en production consomme environ 15 crédits, sur les 300 mensuels de l'offre gratuite : mieux vaut regrouper ses modifications avant de publier.

## Nom et domaine

- **Manage > Your app > Name and address** : on remplace le nom tiré au hasard par un nom parlant, et l'adresse devient `nom-choisi.netlify.app`.
- Pour un vrai nom de domaine : **Domains**, depuis le tableau de bord, pour en acheter un, ou **Name and address** pour ajouter un domaine acheté ailleurs. Netlify propose alors soit de lui confier le domaine (Netlify DNS, en changeant les serveurs DNS chez le registraire), soit les enregistrements à créer chez le registraire.
- Le certificat HTTPS est créé et renouvelé automatiquement.

## Un formulaire sans serveur

Netlify Forms enregistre les envois des formulaires HTML d'un site statique, et peut les transférer par email.

### Le formulaire

```html
<form name="contact" method="POST" action="/merci.html" data-netlify="true" netlify-honeypot="bot-field">
  <input type="hidden" name="form-name" value="contact">
  <input type="hidden" name="subject" value="Nouveau message (%{submissionId})">
  <p hidden><label>Ne pas remplir : <input name="bot-field"></label></p>

  <label>Nom <input type="text" name="nom" required></label>
  <label>Email <input type="email" name="email" required></label>
  <label>Message <textarea name="message"></textarea></label>
  <button type="submit">Envoyer</button>
</form>
```

- `data-netlify="true"` : Netlify repère le formulaire au déploiement. L'attribut `name` lui donne son nom dans l'interface.
- `netlify-honeypot` désigne un champ caché que seuls les robots remplissent : leurs envois sont écartés.
- Un champ nommé `email` devient l'adresse de réponse (*Reply-To*) de la notification : « Répondre » écrit directement à l'expéditeur.
- Le champ caché `subject` fixe l'objet de l'email de notification ; `%{submissionId}` y ajoute le numéro de l'envoi.
- `action` désigne la page affichée après l'envoi, quand JavaScript est désactivé.

### Activer la détection

1. **Manage**, puis taper « Forms » dans la recherche des réglages, et choisir **Enable form detection**.
2. **Republier** le site : Netlify repère les formulaires au déploiement, la détection ne s'applique donc qu'à partir de la publication suivante.
3. **Submission notifications > Add notification > Email notification**, pour recevoir chaque envoi par email.

Une adresse de notification qui n'appartient pas à un membre de l'équipe Netlify reçoit d'abord un email de confirmation : tant que personne n'a cliqué sur **Confirm**, aucune notification ne part.

### Envoyer sans quitter la page

Le formulaire fonctionne sans JavaScript. Avec, on l'envoie en arrière-plan et on affiche un message à la place de la page de confirmation :

```js
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    const reponse = await fetch('/', { method: 'POST', body: new FormData(form) });
    if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
    // afficher « Message envoyé »
  } catch {
    // proposer une autre voie, par exemple un lien mailto: déjà rempli
  }
});
```

- Avec `FormData`, le corps part en `multipart/form-data`, ce qui permet aussi d'envoyer des fichiers. On ne fixe pas l'en-tête `Content-Type` à la main : le navigateur s'en charge.
- Un envoi est limité à 8 Mo, fichiers compris, et un téléversement à 30 secondes.
- En local, ou tant que la détection des formulaires n'est pas activée, la requête échoue : c'est le cas que traite le bloc `catch`.

## Avec Git ou en ligne de commande

Le dépôt à la main convient à un petit site qui change peu. Pour aller plus loin :

- **Netlify CLI** : depuis le dossier du projet, `npx netlify deploy` publie une version de test, et l'option `--prod` publie directement en production.

```bash
npx netlify deploy --prod --dir site
```

- **Git** : sur l'accueil, **Import from Git**. Netlify republie alors le site à chaque `git push`. Un fichier `netlify.toml` à la racine du dépôt lui indique quel dossier publier :

```toml
[build]
  publish = "site"
```

Le site est en ligne, en HTTPS, public, avec ses en-têtes de sécurité et son formulaire : il ne reste qu'à republier une archive à chaque modification.
