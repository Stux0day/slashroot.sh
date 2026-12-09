---
title: 'Installer des applications IPA sur iOS'
description: "Installer sur iPhone des applications absentes de l'App Store avec AltStore, depuis Windows : iTunes et iCloud, AltServer, AltStore sur l'iPhone, mode développeur, installation d'une application IPA."
pubDate: 'Jul 29 2026'
updatedDate: 'Dec 09 2026'
---

Une application iOS se distribue sous la forme d'un fichier `.ipa`. AltStore permet d'installer sur un iPhone des applications absentes de l'App Store, à partir de ces fichiers, en les signant avec un identifiant Apple. On le met en place depuis un PC sous Windows, avec AltServer, sa partie pour l'ordinateur.

> **Limite de 7 jours** : avec un identifiant Apple gratuit, les applications sont signées pour 7 jours. AltServer les renouvelle quand l'iPhone est branché à l'ordinateur, ou sur le même réseau Wi-Fi si la synchronisation Wi-Fi est activée dans iTunes. Trois applications au plus peuvent être installées ainsi en même temps, AltStore compris. Un compte développeur Apple payant lève la limite des 7 jours.

## Ce qu'il faut

- un PC sous Windows ;
- un iPhone et son câble ;
- un identifiant Apple.

## Installer iTunes et iCloud

AltServer s'appuie sur iTunes et sur iCloud pour communiquer avec l'iPhone et y installer AltStore. Il lui faut les versions du site d'Apple, **pas celles du Microsoft Store** :

- [iTunes pour Windows (64 bits)](https://apple.com/itunes/download/win64/) ;
- [iCloud pour Windows](https://updates.cdn-apple.com/2020/windows/001-39935-20200911-1A70AA56-F448-11EA-8CC0-99D41950005E/iCloudSetup.exe) : un lien direct vers l'installateur, difficile à trouver sur le site d'Apple.

## Installer AltServer

On télécharge [l'installateur d'AltServer pour Windows](https://cdn.altstore.io/file/altstore/altinstaller.zip), on extrait l'archive, puis on lance l'installateur qu'elle contient.

On démarre ensuite AltServer. Une icône en losange apparaît dans la zone de notification, en bas à droite de l'écran ; elle peut se cacher derrière la flèche qui affiche les icônes masquées. AltServer tourne en arrière-plan, et renouvelle les applications dès que l'iPhone est branché.

## Installer AltStore sur l'iPhone

L'iPhone doit être branché à l'ordinateur, et reconnu par celui-ci. Un clic sur l'icône d'AltServer ouvre son menu : *Install AltStore* → le nom de l'iPhone. AltServer demande alors l'identifiant Apple et son mot de passe, qui servent à signer AltStore.

## Autoriser AltStore sur l'iPhone

Avant de s'ouvrir, AltStore doit être autorisé sur l'iPhone. On active d'abord le mode développeur : *Réglages* → *Confidentialité et sécurité* → *Mode développeur*. L'iPhone redémarre.

On fait ensuite confiance au profil de l'identifiant Apple : *Réglages* → *Général* → *VPN et gestion de l'appareil* → l'adresse de l'identifiant Apple → *Faire confiance*.

AltStore s'ouvre désormais sur l'iPhone.

## Installer une application IPA

Le site [appdb](https://appdb.to) recense des applications à installer de cette façon. Depuis l'iPhone, on y choisit **Link your device**, puis on saisit une adresse email, au choix. Le site fait télécharger un profil de configuration, qu'on autorise, puis qu'on installe : *Réglages* → *Profil téléchargé* → *Installer*.

On télécharge ensuite sur appdb le fichier `.ipa` de l'application voulue, puis on l'ouvre avec AltStore, qui l'installe.

L'application s'installe comme celles de l'App Store, signée pour 7 jours : il suffit de brancher l'iPhone à l'ordinateur avant l'échéance pour qu'AltServer la renouvelle.
