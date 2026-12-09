---
title: "Créer des dépôts locaux RHEL depuis l'ISO DVD"
description: "Installer des paquets sur Red Hat Enterprise Linux sans abonnement : copier les dépôts BaseOS et AppStream de l'ISO DVD, les déclarer à dnf et vérifier."
pubDate: 'Jul 29 2026'
updatedDate: 'Dec 09 2026'
---

Sans abonnement, Red Hat Enterprise Linux n'a accès à aucun dépôt en ligne : `dnf install` ne trouve rien. L'image ISO **DVD** (`rhel-9.x-x86_64-dvd.iso`, et non l'image « boot ») contient pourtant les deux dépôts de sa version, **BaseOS** et **AppStream**, avec leurs métadonnées. On les copie sur le disque de la machine, puis on les déclare à `dnf`. L'article suit RHEL 9 ; la méthode vaut à partir de RHEL 8, dont l'ISO a la même structure.

> **Pas de mises à jour** : ces dépôts figent les paquets à la version de l'ISO, sans correctif de sécurité. C'est une solution de laboratoire ; pour un vrai serveur, l'abonnement gratuit « Red Hat Developer Subscription for Individuals » donne accès aux dépôts en ligne, pour 16 machines au plus.

## Monter l'ISO

On insère l'ISO DVD dans le lecteur de la machine virtuelle, puis on la monte sur `/mnt` :

```bash
mount /dev/sr0 /mnt
```

Un lecteur de CD est en lecture seule : `mount` le signale (`WARNING: source write-protected, mounted read-only`), c'est normal. On vérifie que l'on a bien l'ISO DVD : sa racine contient, entre autres, les dossiers `BaseOS` et `AppStream`.

```bash
ls /mnt
```

## Copier les dépôts

On copie `BaseOS` et `AppStream` dans un dossier `/RPMS`, puis on démonte l'ISO : la machine n'en aura plus besoin. Il faut une dizaine de Go de libre.

```bash
mkdir /RPMS
cp -r /mnt/BaseOS /mnt/AppStream /RPMS/
umount /mnt
```

Chaque dossier contient les paquets (`Packages/`) et les métadonnées du dépôt (`repodata/`) : il n'y a rien à reconstruire.

## Déclarer les dépôts

`dnf` lit les dépôts dans les fichiers `.repo` de `/etc/yum.repos.d/`. On en crée un :

```bash
nano /etc/yum.repos.d/rhel-dvd.repo
```

On y déclare les deux dépôts :

```ini
[dvd-BaseOS]
name=RHEL 9 - BaseOS (DVD)
baseurl=file:///RPMS/BaseOS
enabled=1
gpgcheck=1
gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-redhat-release

[dvd-AppStream]
name=RHEL 9 - AppStream (DVD)
baseurl=file:///RPMS/AppStream
enabled=1
gpgcheck=1
gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-redhat-release
```

- `baseurl` : l'emplacement du dépôt, ici un dossier local (`file://`) ;
- `gpgcheck` et `gpgkey` : `dnf` vérifie la signature de chaque paquet avec la clé de Red Hat, déjà présente sur le système.

Sans copie, on peut aussi faire pointer `baseurl` vers l'ISO montée (`file:///mnt/BaseOS`) ; elle doit alors rester dans le lecteur et être remontée à chaque démarrage.

## Vérifier et installer

On vide le cache de `dnf`, puis on liste les dépôts actifs :

```bash
dnf clean all
dnf repolist
```

```text
repo id                      repo name
dvd-AppStream                RHEL 9 - AppStream (DVD)
dvd-BaseOS                   RHEL 9 - BaseOS (DVD)
```

`dnf` affiche aussi `This system is not registered with an entitlement server` : le message vient du module d'abonnement de Red Hat, et n'empêche pas d'utiliser les dépôts locaux.

On peut maintenant installer des paquets, par exemple :

```bash
dnf install vim-enhanced
```

Les dépôts sont en place : `dnf` installe tous les paquets de BaseOS et AppStream dans la version de l'ISO, sans abonnement ni accès à Internet.
