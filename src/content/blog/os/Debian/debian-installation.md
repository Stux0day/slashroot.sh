---
title: 'Installer Debian'
description: "Installation d'un serveur Debian 13 pas à pas, avec l'installateur graphique : support d'installation, langue et clavier, comptes, partitionnement, miroir, logiciels, GRUB et premier démarrage."
pubDate: 'Jul 29 2026'
updatedDate: 'Dec 09 2026'
---

Debian est une distribution communautaire, qui sert de base à de nombreuses autres, dont Ubuntu. Ses paquets, au format `.deb`, sont gérés par `apt`. Debian 13 « Trixie » est la version stable ; « Forky », la future Debian 14, est la version de test, et « Sid » la version instable, en développement continu. Cet article installe un serveur Debian 13 sans interface graphique, depuis l'image « netinst » et avec l'installateur graphique.

> **Captures** : celles de l'installateur ont été faites avec l'image 13.1, dans une machine virtuelle VMware ; les étapes sont les mêmes en 13.8. Les deux dernières, le menu de GRUB et l'invite de connexion, viennent d'une autre installation, sous Debian 12 et en UEFI.

## Préparer le support d'installation

L'image « netinst » ne contient que l'installateur et le système de base, en moins de 800 Mo : le reste est téléchargé depuis les dépôts pendant l'installation, et les paquets arrivent directement dans leur dernière version.

La version actuelle est Debian 13.8, publiée le 21 novembre 2026 ; son image s'appelle `debian-13.8.0-amd64-netinst.iso`. On la télécharge sur [debian.org/download](https://www.debian.org/download), ou dans le dossier [cdimage.debian.org](https://cdimage.debian.org/debian-cd/current/amd64/iso-cd/), avec le fichier `SHA256SUMS`, qui contient les empreintes des images. Le nom de l'image change à chaque version mineure : on l'adapte dans les commandes qui suivent.

### Vérifier l'image

Une image corrompue peut faire échouer l'installation en plein milieu, souvent après le partitionnement. Dans le dossier qui contient l'image et `SHA256SUMS`, on compare son empreinte à celle publiée par Debian ; `--ignore-missing` passe les autres images listées dans le fichier, qu'on n'a pas téléchargées :

```bash
sha256sum -c SHA256SUMS --ignore-missing
```

La commande doit répondre :

```text
debian-13.8.0-amd64-netinst.iso: OK
```

Sur un système en français, `OK` devient `Réussi`.

### Écrire l'image sur une clé USB

`dd` écrase sans confirmation le périphérique qu'on lui indique : une erreur de nom efface un autre disque. Le nom de la clé ne se devine pas : on lance `lsblk` avant de la brancher, puis après. Le disque qui apparaît dans la seconde liste est la clé.

```bash
lsblk
```

On écrit l'image sur la clé, en remplaçant `/dev/sdX` par son nom. On vise le disque entier (`/dev/sdb`), pas une partition (`/dev/sdb1`) ; `conv=fsync` attend que tout soit écrit sur la clé avant de rendre la main :

```bash
sudo dd if=debian-13.8.0-amd64-netinst.iso of=/dev/sdX bs=4M status=progress conv=fsync
```

En machine virtuelle, pas besoin de clé : on monte directement l'image ISO dans le lecteur virtuel.

## Démarrer l'installateur

On démarre la machine sur la clé ou sur l'ISO. Le titre du menu indique le mode de démarrage, ici « BIOS mode ». Les deux premières entrées lancent l'installation : « Graphical install », l'installateur graphique, utilisable à la souris, et « Install », le même en mode texte. On choisit « Graphical install » : seule l'interface de l'installateur change, pas le système installé.

![Menu de démarrage de l'installateur Debian 13 en BIOS, « Graphical install » en surbrillance](./images/debian-installation-facile-01.png)

## Langue, pays et clavier

On choisit la langue de l'installation, ici « French ». Ce sera aussi la langue par défaut du système installé :

![Choix de la langue de l'installation, French sélectionné](./images/debian-installation-facile-02.png)

Le pays fixe le fuseau horaire et les paramètres régionaux du système (la « locale ») ; la liste proposée dépend de la langue. On choisit « France » :

![Choix du pays, France sélectionnée](./images/debian-installation-facile-03.png)

Puis la disposition du clavier : « Français », pour un clavier AZERTY.

![Choix de la disposition du clavier, Français sélectionné](./images/debian-installation-facile-04.png)

## Nom de la machine et domaine

L'installateur configure le réseau tout seul, par DHCP, puis demande le nom de la machine, qui l'identifie sur le réseau : ici `server`. En entreprise, ce nom suit souvent une convention (service, site, numéro de machine…).

![Nom de la machine, server](./images/debian-installation-facile-05.png)

Le domaine complète ce nom : avec le domaine `exemple.lan`, la machine s'appellerait `server.exemple.lan`. Sur un réseau domestique, on le laisse vide ; en entreprise, le serveur DHCP le fournit souvent, et l'installateur le propose alors.

![Nom de domaine, laissé vide](./images/debian-installation-facile-06.png)

## Créer les comptes

### Mot de passe root

Root est le compte d'administration du système. Selon qu'on lui donne un mot de passe ou non, la machine ne s'administre pas de la même façon :

- **avec un mot de passe** : root est actif et `sudo` n'est pas installé, on administre en devenant root avec `su -` ;
- **sans mot de passe** (champ vide) : root est désactivé, et l'utilisateur créé à l'étape suivante reçoit les droits `sudo` (il est ajouté au groupe `sudo`).

Ici, root reçoit un mot de passe. Hors machine de test, il doit être robuste :

![Mot de passe du superutilisateur root, saisi deux fois](./images/debian-installation-facile-07.png)

### Utilisateur

On crée ensuite un utilisateur pour l'usage courant. L'installateur demande d'abord son nom complet, repris par exemple comme nom d'expéditeur des courriels ; ici `flynn` :

![Nom complet du nouvel utilisateur, flynn](./images/debian-installation-facile-08.png)

Puis son identifiant, qui sert à se connecter. L'installateur le propose d'après le nom complet ; il doit commencer par une lettre minuscule, suivie de chiffres et de lettres minuscules. On garde `flynn` :

![Identifiant du compte utilisateur, flynn](./images/debian-installation-facile-09.png)

Enfin son mot de passe, saisi deux fois :

![Mot de passe du nouvel utilisateur, saisi deux fois](./images/debian-installation-facile-10.png)

## Partitionner le disque

L'installateur propose quatre méthodes de partitionnement :

- « Assisté - utiliser un disque entier » : tout le disque pour Debian, en partitions classiques ;
- « Assisté - utiliser tout un disque avec LVM » : la même chose avec LVM, le gestionnaire de volumes logiques, qui permet d'agrandir ou d'ajouter des volumes après l'installation ;
- « Assisté - utiliser tout un disque avec LVM chiffré » : LVM sur un disque chiffré, dont la phrase de passe est demandée à chaque démarrage ;
- « Manuel » : on crée soi-même les partitions, leur taille et leurs points de montage.

On choisit la première, « Assisté - utiliser un disque entier » :

![Choix de la méthode de partitionnement, « Assisté - utiliser un disque entier » en surbrillance](./images/debian-installation-facile-11.png)

Puis le disque à partitionner : la machine n'en a qu'un, `sda`, un disque virtuel VMware de 53,7 Go. Ses données seront effacées, mais seulement après une dernière confirmation :

![Choix du disque à partitionner, sda de 53,7 Go](./images/debian-installation-facile-12.png)

Vient le schéma de partitionnement. On garde « Tout dans une seule partition (recommandé pour les débutants) ». Les autres schémas placent certains dossiers (`/home`, `/var`, `/tmp`, `/srv`) sur leurs propres partitions, pour qu'un dossier qui se remplit ne sature pas tout le système ; le dernier est prévu pour les disques de moins de 10 Go.

![Choix du schéma de partitionnement, « Tout dans une seule partition » en surbrillance](./images/debian-installation-facile-13.png)

L'installateur affiche les partitions prévues. En BIOS, le disque reçoit une table MBR, d'où une partition primaire et une partition logique :

| Partition   | Taille  | Type             | Usage             |
| ----------- | ------- | ---------------- | ----------------- |
| `/dev/sda1` | 50,9 Go | primaire, `ext4` | `/`               |
| `/dev/sda5` | 2,8 Go  | logique, swap    | mémoire d'échange |

En UEFI, l'installateur ajoute une partition EFI. On choisit « Terminer le partitionnement et appliquer les changements » :

![Table des partitions prévue, « Terminer le partitionnement et appliquer les changements » en surbrillance](./images/debian-installation-facile-14.png)

La dernière confirmation récapitule les partitions à formater. Rien n'est écrit sur le disque avant d'avoir répondu **Oui** :

![Confirmation de l'écriture des partitions sur le disque, Oui sélectionné](./images/debian-installation-facile-15.png)

## Configurer le gestionnaire de paquets

L'installateur installe le système de base, puis configure `apt`. Il a reconnu l'image d'installation, ici la 13.1.0 des captures, et propose d'analyser d'autres supports. La question sert aux jeux de plusieurs CD ou DVD : avec l'image netinst, tout le reste vient du réseau. On répond **Non** :

![Analyse d'autres supports d'installation, Non sélectionné](./images/debian-installation-facile-16.png)

On choisit ensuite le pays du miroir, le serveur d'où viendront les paquets ; ici « France » :

![Choix du pays du miroir de l'archive Debian, France sélectionnée](./images/debian-installation-facile-17.png)

Puis le miroir. On garde `deb.debian.org`, proposé en tête : ce n'est pas un serveur unique, il redirige vers un serveur proche de la machine.

![Choix du miroir de l'archive Debian, deb.debian.org en surbrillance](./images/debian-installation-facile-18.png)

Le mandataire HTTP (*proxy*) ne sert que si le réseau impose de passer par lui pour accéder à Internet. Sur un réseau domestique, on laisse le champ vide :

![Mandataire HTTP, champ laissé vide](./images/debian-installation-facile-19.png)

## Enquête de popularité

Debian propose de participer à son enquête de popularité des paquets (`popularity-contest`) : chaque semaine, un script envoie anonymement la liste des paquets les plus utilisés sur la machine, ce qui guide le choix des paquets placés sur le premier CD de la distribution. On garde **Non**, la réponse proposée ; on pourra changer d'avis avec `dpkg-reconfigure popularity-contest`.

![Participation à l'enquête de popularité des paquets, Non sélectionné](./images/debian-installation-facile-20.png)

## Choisir les logiciels

Seul le système de base est installé : on choisit maintenant les ensembles de logiciels à ajouter. Pour un serveur, aucun environnement de bureau : sans interface graphique, la machine est plus légère et a moins de mises à jour à suivre. On coche seulement :

- « serveur SSH » : pour administrer la machine à distance ;
- « utilitaires usuels du système » : les outils courants de la ligne de commande.

![Sélection des logiciels : serveur SSH et utilitaires usuels du système cochés, aucun environnement de bureau](./images/debian-installation-facile-21.png)

## Installer GRUB

Une fois les logiciels installés, l'installateur passe à GRUB, le chargeur de démarrage : c'est lui qui lance Debian à l'allumage de la machine. Il propose de l'installer sur le disque principal ; on répond **Oui** :

![Installation de GRUB sur le disque principal, Oui sélectionné](./images/debian-installation-facile-22.png)

Puis on choisit ce disque, `/dev/sda`, le seul de la machine. En BIOS, GRUB s'installe dans son secteur d'amorçage :

![Choix du périphérique où installer GRUB, /dev/sda en surbrillance](./images/debian-installation-facile-23.png)

En UEFI, l'installateur ne pose pas ces deux questions : GRUB s'installe dans la partition EFI.

## Terminer l'installation

L'installation est terminée. On retire le support d'installation (la clé, ou l'ISO du lecteur virtuel), sans quoi la machine risque de redémarrer sur l'installateur, puis on clique sur **Continuer** pour redémarrer :

![Fin de l'installation, invitation à retirer le support avant de redémarrer](./images/debian-installation-facile-24.png)

## Premier démarrage

GRUB affiche son menu, puis lance « Debian GNU/Linux » au bout de quelques secondes :

![Menu de GRUB, entrée « Debian GNU/Linux » sélectionnée](./images/debian-installation-facile-25.png)

Le système démarre sur l'invite de connexion de la console, qui reprend le nom de la machine : `server login:` pour celle de cet article.

![Invite de connexion de Debian sur la console](./images/debian-installation-facile-26.png)

On s'y connecte avec l'utilisateur `flynn`, puis on relève l'adresse IP de la machine :

```bash
ip -br a
```

L'adresse figure sur la ligne de la carte réseau (et non sur celle de `lo`), devant le masque, par exemple `/24`. Depuis son poste, on se connecte ensuite en SSH avec l'utilisateur créé, ici à l'adresse `192.168.1.20` : la connexion directe en root par mot de passe est refusée par défaut en SSH.

```bash
ssh flynn@192.168.1.20
```

Root ayant un mot de passe, `sudo` n'est pas installé : on devient root avec `su -`, qui demande le mot de passe de root, puis on met le système à jour :

```bash
su -
apt update && apt full-upgrade
```

L'installation est terminée : on dispose d'un serveur Debian 13 sans interface graphique, à jour, accessible en SSH, sur lequel installer ce dont on a besoin. Pour enchaîner les installations sans répondre à chaque question, l'article [Installer Debian automatiquement avec preseed](/blog/os/debian/preseed/) regroupe ces réponses dans un fichier.
