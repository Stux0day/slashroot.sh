---
title: 'Publier une release sur GitHub'
description: "Mettre une version d'un projet en téléchargement sur GitHub : numéro de version, tag, texte de présentation, fichiers joints et publication, depuis le site ou en ligne de commande."
pubDate: 'Dec 18 2026'
---

Une **release** est une version publiée d'un projet sur GitHub. Elle réunit un numéro de version, un texte qui présente la version et des fichiers à télécharger, par exemple un programme déjà compilé. Les visiteurs récupèrent ainsi une version prête à l'emploi, sans cloner le dépôt ni compiler le code. Chaque release repose sur un **tag** : une étiquette posée sur un commit du dépôt, qui fige le code de cette version.

## Ce qu'il faut

- un dépôt GitHub sur lequel on a les droits d'écriture, avec le code de la version déjà poussé ;
- les fichiers à proposer au téléchargement, préparés à l'avance : un programme compilé, une archive `.zip` ou `.tar.gz`… Chaque fichier doit faire moins de 2 Go.

GitHub ajoute de lui-même à chaque release deux archives du code source, en `.zip` et en `.tar.gz` : inutile de les joindre.

## Choisir un numéro de version

Le numéro de version sert de nom au tag. L'usage le plus répandu, la gestion sémantique de version, écrit trois nombres après un `v` :

- `v1.0.1` : on augmente le dernier nombre pour une version qui ne fait que corriger des bugs ;
- `v1.1.0` : le deuxième, pour une version qui ajoute des fonctions sans rien casser ;
- `v2.0.0` : le premier, pour une version qui change le fonctionnement et peut casser ce qui marchait.

Un numéro plus court, comme `v1.0` puis `v1.1`, convient aussi à un petit projet. L'important est de garder la même forme d'une version à l'autre : GitHub s'appuie sur ces numéros pour savoir quelle release est la plus récente.

## Publier depuis le site de GitHub

L'interface de GitHub est en anglais : les boutons sont nommés tels qu'ils s'affichent.

1. Sur la page du dépôt, cliquer sur **Releases**, à droite de la liste des fichiers.
2. Cliquer sur **Draft a new release**, en haut de la page.
3. Ouvrir **Choose a tag**, taper le numéro de version, par exemple `v1.0`, puis cliquer sur **Create new tag**. Le tag ne sera créé qu'au moment de la publication.
4. Dans **Target**, choisir la branche à publier, en général `main` : le tag sera posé sur son dernier commit.
5. Remplir **Release title**, par exemple « Mon projet 1.0 ».
6. Dans **Describe this release**, présenter la version : ce qui change, comment l'installer. Le texte accepte le Markdown. Le bouton **Generate release notes** le préremplit avec les pull requests fusionnées depuis la release précédente et un lien vers la liste des changements.
7. Déposer les fichiers dans la zone située sous la description, ou cliquer dans cette zone pour les choisir, et attendre la fin de chaque envoi.
8. Si besoin, cocher **This is a pre-release** pour une version d'essai, que GitHub signale comme instable. **Set as latest release** désigne la release comme la plus récente ; sans cette case, GitHub la choisit d'après les numéros de version.
9. Cliquer sur **Publish release**, ou sur **Save draft** pour garder un brouillon et publier plus tard.

Un brouillon n'est visible que des personnes qui peuvent modifier le dépôt. Le plus sûr est donc d'enregistrer un brouillon, d'y joindre tous les fichiers, de relire la page, puis de publier : personne ne voit une release incomplète. C'est même indispensable si les releases du dépôt sont **immuables** (réglage *Immutable releases*) : une fois la release publiée, on ne peut plus ajouter, remplacer ni supprimer ses fichiers.

## Publier en ligne de commande

L'outil **GitHub CLI**, la commande `gh`, fait la même chose depuis un terminal. Il s'installe sous Windows avec `winget install --id GitHub.cli`, sous Debian ou Ubuntu avec `sudo apt install gh`. On le relie ensuite à son compte GitHub, une fois pour toutes :

```bash
gh auth login
```

Depuis le dossier du dépôt, une seule commande crée le tag et la release, et envoie les fichiers :

```bash
gh release create v1.0 mon-projet-1.0.zip mon-projet-1.0.tar.gz --title "Mon projet 1.0" --notes-file notes.md
```

- `v1.0` est le numéro de version. Si le tag n'existe pas encore, il est créé sur le dernier commit de la branche principale ; `--target` permet de viser une autre branche ;
- les noms de fichiers qui suivent sont joints à la release ;
- `--notes-file` lit le texte de présentation dans un fichier Markdown ; `--generate-notes` le fait rédiger par GitHub.

Avec `--draft` en plus, la release reste en brouillon. On la publie ensuite avec :

```bash
gh release edit v1.0 --draft=false
```

Un fichier oublié s'ajoute à une release existante :

```bash
gh release upload v1.0 mon-projet-1.0-linux.tar.gz
```

## Créer le tag avec Git

On peut aussi créer le tag soi-même, sur le commit de son choix, puis l'envoyer sur GitHub :

```bash
git tag -a v1.0 -m "Version 1.0"
git push origin v1.0
```

Le tag apparaît alors dans la liste **Choose a tag** du site, et `gh release create v1.0` l'utilise au lieu d'en créer un.

## Vérifier

- La page **Releases** du dépôt affiche la nouvelle version, avec le badge **Latest** (ou **Pre-release**), son texte, et sous **Assets** les fichiers joints et les deux archives du code source.
- En ligne de commande, `gh release view` résume la release et liste ses fichiers :

```bash
gh release view v1.0
```

- Le tag existe bien sur GitHub :

```bash
git ls-remote --tags origin
```

```text
3f2a9c1e5b7d4a8f0c6e2b1d9a7f5e3c1b0d8e6a	refs/tags/v1.0
```

- Un fichier téléchargé depuis la release est identique au fichier envoyé si les deux ont la même empreinte. Sous Linux :

```bash
sha256sum mon-projet-1.0.zip
```

Sous Windows, PowerShell donne la même empreinte avec `Get-FileHash mon-projet-1.0.zip`.

La release est en ligne : ses fichiers se téléchargent depuis la page Releases du dépôt, et chaque nouvelle version se publie de la même façon, avec un nouveau numéro.
