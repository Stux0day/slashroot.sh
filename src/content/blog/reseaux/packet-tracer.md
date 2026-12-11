---
title: 'Télécharger Cisco Packet Tracer'
description: "Télécharger et installer Cisco Packet Tracer, le simulateur de réseau gratuit de Cisco : compte Networking Academy, versions pour Windows, macOS et Linux, installation sous Debian ou Ubuntu, premier lancement, pilotage depuis un assistant IA par un serveur MCP."
pubDate: 'Jul 15 2022'
updatedDate: 'Dec 11 2026'
---

Packet Tracer est le simulateur de réseau gratuit de Cisco : on y relie des routeurs, des commutateurs et des PC simulés, et l'on configure routeurs et commutateurs en ligne de commande IOS. Il permet de monter des maquettes de réseau sans matériel. On le télécharge sur le site de la Cisco Networking Academy, pour Windows, macOS ou Linux. Une dernière partie, facultative, le relie à un assistant IA, qui peut alors monter ou vérifier une maquette.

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

## Piloter Packet Tracer depuis un assistant IA

Cette étape est facultative. Un assistant de programmation comme Claude Code ou OpenCode peut piloter Packet Tracer par un serveur MCP (*Model Context Protocol*), le protocole qui lui donne accès à des outils extérieurs. Le projet libre [cisco-pt-mcp](https://github.com/muhammadbalawal/cisco-pt-mcp), qui n'est pas un produit Cisco, en fournit un : l'assistant y ajoute et câble des appareils, envoie des commandes IOS à un routeur et en lit la réponse, lance un `ping` depuis un PC. De quoi monter une maquette à partir d'une description, ou vérifier celle d'un tutoriel.

Le projet compte deux pièces : un serveur, que lance l'assistant, et une extension, chargée dans Packet Tracer. Elles communiquent sur la machine elle-même, par le port `7531` de l'adresse `127.0.0.1`, que rien d'extérieur ne peut joindre. Le projet a été testé sous Packet Tracer 8 ; son pont fonctionne aussi sous la version 9.0.1.

### Installer uv

Le serveur est un programme Python, que l'outil `uv` télécharge et lance avec ses dépendances. Sous Windows :

```powershell
winget install --id astral-sh.uv -e
```

Sous macOS et Linux, son installation est décrite dans [la documentation de uv](https://docs.astral.sh/uv/getting-started/installation/). Un assistant déjà ouvert ne trouve la commande `uvx` qu'une fois relancé.

### Déclarer le serveur

On déclare le serveur à l'assistant, depuis le dossier où l'on travaille sur ses maquettes. Avec Claude Code :

```bash
claude mcp add cisco-pt-mcp -- uvx cisco-pt-mcp@0.1.8
```

Avec OpenCode, dans le fichier `opencode.json` de ce dossier :

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "packet-tracer": {
        "type": "local",
        "command": ["uvx", "cisco-pt-mcp@0.1.8"],
        "protocol": "legacy"
      }
    }
  }
}
```

La syntaxe pour Cursor, VS Code ou Codex figure dans le README du projet. Trois précautions :

- `@0.1.8` fixe la version. Sans elle, `uvx` lancerait la dernière publiée, sans qu'on l'ait choisie ; on la change délibérément, après avoir lu les notes de version.
- Un seul serveur peut tenir le port `7531`. Déclaré pour tous les projets, il démarrerait avec chaque fenêtre de l'assistant, et seul le premier exemplaire joindrait Packet Tracer : d'où une déclaration dans le seul dossier des maquettes. Claude Code, sans option `--scope`, s'en tient au dossier courant.
- Avec OpenCode, `"protocol": "legacy"` donne d'emblée la version du protocole que parle le serveur : OpenCode n'a pas à lancer un exemplaire de plus pour la sonder, qui occuperait le port un instant.

### Ajouter l'extension à Packet Tracer

L'extension est le fichier [`cisco-pt-mcp.pts`](https://github.com/muhammadbalawal/cisco-pt-mcp/raw/v0.1.8/extension/cisco-pt-mcp.pts), de la même version que le serveur. On le range dans un dossier où il restera, puis, dans Packet Tracer :

1. menu *Extensions* → *Scripting* → *Configure PT Script Modules…* ;
2. *Add*, puis le fichier `cisco-pt-mcp.pts` ;
3. on ferme Packet Tracer, puis on le relance : l'extension n'est chargée qu'au démarrage.

Le fichier `.pts` est empaqueté, donc illisible ; sa source est publiée à côté, dans le dossier `extension/source` du projet.

### Ouvrir le pont

Le menu *Extensions* → *Packet Tracer MCP* ouvre la fenêtre du pont. Son indicateur passe à `connected` dès que l'assistant a lancé le serveur. Le pont vit dans cette fenêtre : on la laisse ouverte. Elle ne s'ouvre pas d'elle-même : on la rouvre à chaque lancement de Packet Tracer. Tant que le serveur est arrêté, elle retente la connexion toutes les quelques secondes, et se connecte d'elle-même à son démarrage.

## Vérifier

Packet Tracer s'ouvre, une fois la connexion au compte acceptée, sur un espace de travail vide.

Pour le pilotage par un assistant, la fenêtre *Packet Tracer MCP* affiche `connected`. On demande alors à l'assistant de lister les appareils de la maquette : sur un espace vide, il n'en trouve aucun. En cas d'échec :

- l'assistant répond « Packet Tracer plugin did not connect » : la fenêtre du pont est fermée, ou Packet Tracer n'a pas été relancé après l'ajout de l'extension ;
- le serveur est en échec dans l'assistant (`/mcp` dans Claude Code, `opencode mcp list` dans OpenCode) : un autre exemplaire tient sans doute déjà le port `7531`, lancé par une autre fenêtre ou un autre projet.

Packet Tracer est prêt : il ne reste qu'à monter une première maquette, par exemple la [configuration de base d'un routeur](/blog/reseaux/configuration-de-base-routeur/), puis le [routage statique](/blog/reseaux/routage-statique/).
