---
title: 'Installer un serveur FTP avec ProFTPD'
description: "Installer un serveur FTP sur Debian 13 avec ProFTPD : paquet proftpd-core, vérification du service, comptes utilisateurs, dossier personnel comme racine, connexion avec FileZilla."
pubDate: 'Jul 29 2026'
updatedDate: 'Dec 09 2026'
---

ProFTPD est un serveur **FTP** : il permet d'envoyer des fichiers sur un serveur et d'en récupérer, à distance, sur le port 21. Dans sa configuration par défaut, chaque utilisateur du système peut s'y connecter avec son mot de passe. On l'installe ici sur Debian 13, puis on s'y connecte en FTP avec FileZilla. Le SFTP, lui, passe par SSH (port 22) et n'a pas besoin de ProFTPD.

> **FTP en clair** : le FTP fait circuler identifiants et fichiers en clair. Sur un réseau qui n'est pas de confiance, on préfère le SFTP, avec OpenSSH, déjà présent, ou on active le chiffrement FTPS de ProFTPD (module `mod_tls`, fichier `/etc/proftpd/tls.conf`).

## Installer ProFTPD

Sous Debian 13, il n'existe plus de paquet `proftpd` ni `proftpd-basic` : le serveur se trouve dans `proftpd-core`.

```bash
apt install proftpd-core
```

Le service démarre dès l'installation. On vérifie qu'il tourne (`active (running)`), puis qu'il écoute sur le port 21 : la seconde commande doit afficher une ligne `LISTEN`.

```bash
systemctl status proftpd
ss -tlnp | grep :21
```

## Créer un utilisateur

Tout utilisateur du système peut se connecter, avec son mot de passe. On en crée un ; `adduser` demande son mot de passe :

```bash
adduser flynn
```

## Enfermer chaque utilisateur dans son dossier

Sans autre réglage, un utilisateur connecté peut parcourir toute l'arborescence du serveur, dans la limite de ses droits. La directive `DefaultRoot` le cantonne à son dossier personnel (`~`), qui devient pour lui la racine. Elle figure déjà, en commentaire, dans le fichier de configuration :

```bash
nano /etc/proftpd/proftpd.conf
```

On y décommente la ligne suivante, en retirant le `#` en début de ligne :

```text
DefaultRoot ~
```

Puis on redémarre ProFTPD pour appliquer le changement :

```bash
systemctl restart proftpd
```

## Se connecter avec FileZilla

Dans FileZilla, on se connecte en FTP avec :

- hôte : l'adresse IP du serveur ;
- identifiant et mot de passe : ceux de l'utilisateur créé ;
- port : `21`.

Le dossier distant s'ouvre sur `/` : c'est le dossier personnel de l'utilisateur, dont il ne peut pas sortir.

Le serveur FTP est en place : chaque utilisateur du système y dépose et y récupère ses fichiers, sans sortir de son dossier personnel.
