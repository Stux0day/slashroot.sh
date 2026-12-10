---
title: 'Télécharger Cisco Packet Tracer'
description: "Télécharger et installer Cisco Packet Tracer, le simulateur de réseau gratuit de Cisco : compte Networking Academy, versions pour Windows, macOS et Linux, installation sous Debian ou Ubuntu, premier lancement."
pubDate: 'Jul 15 2022'
updatedDate: 'Dec 09 2026'
---

Packet Tracer est le simulateur de réseau gratuit de Cisco : on y relie des routeurs, des commutateurs et des PC simulés, et l'on configure routeurs et commutateurs en ligne de commande IOS. Il permet de monter des maquettes de réseau sans matériel. On le télécharge sur le site de la Cisco Networking Academy, pour Windows, macOS ou Linux.

## Télécharger

Packet Tracer se télécharge gratuitement, avec un compte Cisco Networking Academy, sur la page [Lab downloads](https://www.netacad.com/resources/lab-downloads?courseLang=fr-FR). Elle propose trois versions :

- Windows, en 64 bits ;
- macOS ;
- Linux : un paquet `.deb`, pour Ubuntu.

## Installer

Sous Windows et sous macOS, on lance le fichier téléchargé. Sous Debian ou Ubuntu, on installe le paquet avec `apt`, depuis le dossier du téléchargement :

```bash
sudo apt install ./CiscoPacketTracer_*.deb
```

Le `./` indique à `apt` un fichier local, et non un paquet des dépôts.

## Premier lancement

Au premier lancement, Packet Tracer demande de se connecter : on utilise le même compte Cisco Networking Academy.

Packet Tracer est prêt : il ne reste qu'à monter une première maquette, par exemple la [configuration de base d'un routeur](/blog/reseaux/configuration-de-base-routeur/), puis le [routage statique](/blog/reseaux/routage-statique/).
