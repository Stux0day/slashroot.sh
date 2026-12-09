---
title: 'Installer Red Hat Enterprise Linux'
description: "Installation de Red Hat Enterprise Linux 9 pas à pas, en serveur minimal : menu de démarrage, langue, mot de passe root, utilisateur, logiciels, disque, réseau, premier démarrage et enregistrement."
pubDate: 'Jul 29 2026'
updatedDate: 'Dec 09 2026'
---

Red Hat Enterprise Linux (RHEL) est la distribution d'entreprise de Red Hat. Ses paquets, au format `.rpm`, sont gérés par `dnf`. Son code est sous licences libres, mais les mises à jour passent par un abonnement ; l'abonnement individuel gratuit « Red Hat Developer Subscription for Individuals » couvre jusqu'à 16 machines. Cet article installe un serveur RHEL 9.1 minimal, sans interface graphique, depuis l'image ISO DVD, dans une machine virtuelle VMware.

## Démarrer l'installateur

On démarre la machine sur l'image ISO DVD de RHEL, téléchargée sur [developers.redhat.com](https://developers.redhat.com/products/rhel/download) avec un compte Red Hat gratuit, le même qui servira à enregistrer la machine. Le menu propose trois entrées :

- « Install Red Hat Enterprise Linux 9.1 » : lance l'installateur ;
- « Test this media & install Red Hat Enterprise Linux 9.1 » : vérifie d'abord le support, ce qui allonge le démarrage ;
- « Troubleshooting » : des options de dépannage.

On choisit la première :

![Menu de démarrage de l'image RHEL 9.1, « Install Red Hat Enterprise Linux 9.1 » en surbrillance](./images/redhat-installation-facile-01.png)

## Choisir la langue

L'installateur graphique démarre au bout de quelques instants et demande la langue de l'installation, qui sera aussi celle du système : **Français**, puis **Français (France)**, et **Continuer**.

![Choix de la langue de l'installation, Français (France) sélectionné](./images/redhat-installation-facile-02.png)

## Résumé de l'installation

On arrive sur le **résumé de l'installation**, l'écran central de l'installateur : chaque réglage s'y ouvre d'un clic, et l'on y revient avec **Fait**, en haut à gauche. Les réglages marqués d'un triangle orange sont à compléter ; tant qu'il en reste, le bouton « Commencer l'installation » est grisé. Rien n'est écrit sur le disque avant ce clic. La langue, le clavier et le fuseau horaire (`Europe/Paris`) sont déjà réglés.

![Résumé de l'installation, mot de passe root, utilisateur et destination à compléter](./images/redhat-installation-facile-03.png)

## Mot de passe root

Sur le résumé, on ouvre *Mot de passe administrateur*, et on saisit deux fois le mot de passe de root. Celui de la capture, `root`, n'est acceptable que pour une machine de test isolée, d'autant qu'on ouvre ensuite root à SSH.

La case « Permettre les connexions SSH avec mot de passe » autorise root à se connecter en SSH avec ce mot de passe, ce que RHEL refuse par défaut. On la coche, puis on clique sur **Fait**. Le mot de passe est ici jugé « Trop court » : il faut alors cliquer deux fois sur **Fait** pour le valider.

![Mot de passe root saisi, connexions SSH avec mot de passe autorisées](./images/redhat-installation-facile-04.png)

## Créer un utilisateur

De retour sur le résumé, on ouvre *Création Utilisateur* :

![Résumé de l'installation, mot de passe root défini, Création Utilisateur en surbrillance](./images/redhat-installation-facile-05.png)

On renseigne « Nom et prénom » et « Nom d'utilisateur », ici `flynn` tous les deux, et on garde cochée « Exiger un mot de passe pour utiliser ce compte ». La case « Faire de cet utilisateur un administrateur » l'ajouterait au groupe `wheel`, qui a les droits `sudo` : elle reste décochée, root ayant son propre mot de passe. On saisit le mot de passe deux fois, puis **Fait**, deux fois aussi s'il est jugé trop court.

![Création de l'utilisateur flynn, sans droits d'administrateur](./images/redhat-installation-facile-06.png)

## Choisir les logiciels

On ouvre ensuite *Sélection Logiciel*, qui prévoit par défaut un « Serveur avec GUI », avec interface graphique :

![Résumé de l'installation, Sélection Logiciel en surbrillance](./images/redhat-installation-facile-07.png)

Pour un serveur sans interface graphique, on choisit l'environnement de base « Installation minimale », et on y ajoute deux ensembles :

- « Agents invités » : les agents utiles quand la machine tourne sous un hyperviseur, ici VMware ;
- « Standard » : les outils d'une installation standard de RHEL.

![Sélection de logiciels : Installation minimale, avec Agents invités et Standard](./images/redhat-installation-facile-08.png)

## Choisir le disque

Reste *Installation Destination*, encore marquée d'un triangle orange :

![Résumé de l'installation, Installation Destination en surbrillance](./images/redhat-installation-facile-09.png)

Le seul disque de la machine, `nvme0n1`, un disque NVMe virtuel VMware de 50 Go, est déjà sélectionné. Avec la configuration du stockage « Automatique », l'installateur partitionne lui-même le disque. On valide avec **Fait**.

![Cible de l'installation : disque nvme0n1 de 50 Go sélectionné, stockage automatique](./images/redhat-installation-facile-10.png)

## Réseau et nom d'hôte

Ici, *Réseau & nom d'hôte* indique « L'interface filaire (ens160) est connectée » : l'installateur a obtenu une adresse par DHCP, il n'y a rien à régler. Si l'interface apparaît « Non connecté », on l'active : *Réseau & nom d'hôte* → interrupteur sur **Activé**. Faute de quoi la machine démarre sans réseau, et il faut activer la connexion après l'installation (voir *Premier démarrage*).

Le même écran permet de nommer la machine, dans le champ « Nom d'hôte » ; sinon, elle s'appelle `localhost`.

## Lancer l'installation

Les réglages obligatoires sont faits : « Commencer l'installation » devient actif. On clique dessus :

![Résumé de l'installation complet, bouton « Commencer l'installation » actif](./images/redhat-installation-facile-11.png)

L'installateur partitionne le disque, puis installe les paquets depuis l'ISO, 609 sur la capture :

![Progression de l'installation des paquets](./images/redhat-installation-facile-12.png)

Une fois « Terminé ! » affiché, on clique sur **Redémarrer le système**. En machine virtuelle, penser à retirer l'image ISO du lecteur.

![Installation terminée, bouton « Redémarrer le système »](./images/redhat-installation-facile-13.png)

## Premier démarrage

La machine démarre sur l'invite de connexion de la console. Sans nom d'hôte défini, elle s'appelle `localhost` :

![Invite de connexion de RHEL 9.1 sur la console, machine localhost](./images/redhat-installation-facile-14.png)

On se connecte en `root`, puisque `flynn` n'a pas été fait administrateur, et on relève l'adresse IP de la machine :

```bash
ip -br a
```

Si la carte réseau n'a pas d'adresse, sa connexion n'a pas été activée à l'installation. On repère le nom de l'interface (`ens160` sur les captures), on rend sa connexion automatique au démarrage, puis on l'active :

```bash
nmcli device status
nmcli connection modify ens160 connection.autoconnect yes
nmcli connection up ens160
```

Grâce à la case cochée pour root à l'installation, on peut aussi se connecter en root par SSH depuis son poste, avec cette adresse, par exemple :

```bash
ssh root@192.168.1.30
```

### Enregistrer la machine

Sans abonnement, `dnf` n'a accès à aucun dépôt. L'enregistrement auprès de Red Hat est facultatif, mais c'est lui qui donne accès aux mises à jour. `subscription-manager` demande les identifiants du compte Red Hat :

```bash
subscription-manager register
```

On peut aussi enregistrer la machine pendant l'installation, depuis *Connectez-vous à Red Hat* sur le résumé. Une fois la machine enregistrée, on met le système à jour :

```bash
dnf update
```

Sans abonnement, on peut tout de même installer les paquets de l'ISO DVD : voir [Créer des dépôts locaux depuis l'ISO DVD](/blog/os/redhat/redhat-repos-locaux/).

L'installation est terminée : on dispose d'un Red Hat Enterprise Linux minimal, en réseau, accessible en SSH, qui reçoit ses mises à jour une fois enregistré auprès de Red Hat.
