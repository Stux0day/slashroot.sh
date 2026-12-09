---
title: 'Afficher des animations dans le terminal'
description: "Quelques commandes telnet et curl inutiles, donc indispensables : carte du monde, perroquet qui danse, animations en ASCII."
pubDate: 'Aug 14 2026'
updatedDate: 'Dec 09 2026'
---

Certains serveurs répondent à `telnet` ou à `curl` par autre chose qu'une page web : une carte du monde qu'on parcourt au clavier, un perroquet qui danse, des animations en ASCII. Ces commandes ne servent à rien : elles sont donc indispensables.

## Ce qu'il faut

Sous Debian ou Ubuntu, on installe le client telnet, ainsi que curl s'il manque :

```bash
sudo apt install telnet curl
```

Sous Windows, le client telnet est une fonctionnalité à activer, dans un terminal ouvert en administrateur :

```powershell
dism /online /Enable-Feature /FeatureName:TelnetClient
```

curl est déjà présent sous Windows 10 et 11. Dans Windows PowerShell, toutefois, `curl` est un alias de `Invoke-WebRequest` : on y tape `curl.exe` à la place, par exemple `curl.exe parrot.live`.

## La carte du monde

mapscii.me affiche dans le terminal une carte du monde, tirée d'OpenStreetMap :

```bash
telnet mapscii.me
```

Les flèches déplacent la carte, `a` et `z` zooment et dézooment, `q` quitte.

## Le perroquet

parrot.live fait danser un perroquet, jusqu'à ce qu'on l'arrête avec Ctrl+C :

```bash
curl parrot.live
```

## Les animations d'ascii.live

ascii.live en propose d'autres, sur le même principe ; le nom de chacune dit ce qu'elle montre. Ctrl+C arrête l'animation en cours.

Forrest Gump, qui court :

```bash
curl ascii.live/forrest
```

Le perroquet, encore :

```bash
curl ascii.live/parrot
```

« Can you hear me », à découvrir :

```bash
curl ascii.live/can-you-hear-me
```

Un nœud torique en rotation :

```bash
curl ascii.live/torus-knot
```

Ces commandes ont tout de même une utilité cachée : si le perroquet danse, la machine a bien accès à Internet.
