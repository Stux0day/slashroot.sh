---
title: 'Créer un cluster Proxmox'
description: "Réunir deux serveurs Proxmox VE en cluster : prérequis, création du cluster sur le premier nœud, ajout du second depuis l'interface web ou avec pvecm, vérification du quorum."
pubDate: 'Jul 29 2026'
updatedDate: 'Dec 09 2026'
---

Un cluster Proxmox réunit plusieurs serveurs Proxmox VE, les **nœuds**, sous une même interface web : depuis n'importe lequel d'entre eux, on gère les machines virtuelles et les conteneurs de tout le cluster, et on peut les déplacer d'un nœud à l'autre. On crée ici le cluster `DCOverComputing` sur `pve1`, puis on y ajoute `pve2`, deux nœuds en Proxmox VE 8.1.4.

## Prérequis

- au moins deux nœuds Proxmox VE installés (voir [Installer Proxmox VE](/blog/systeme/virtualisation/proxmox/proxmox-installation/)) ;
- des noms d'hôte différents ;
- la même version majeure de Proxmox VE sur tous les nœuds ;
- des adresses IP fixes, joignables d'un nœud à l'autre ;
- l'heure synchronisée.

Chaque nœud doit avoir son nom d'hôte et son adresse IP définitifs : on ne peut plus les changer une fois le cluster créé.

Le nœud qui rejoint le cluster ne doit contenir aucune machine virtuelle ni aucun conteneur : sa configuration, dans `/etc/pve`, est remplacée par celle du cluster.

| Nœud   | Adresse IP     | Rôle               |
| ------ | -------------- | ------------------ |
| `pve1` | `192.168.0.35` | crée le cluster    |
| `pve2` | `192.168.0.37` | rejoint le cluster |

## Créer le cluster

Sur `pve1`, on ouvre *Datacenter* → *Cluster*. Le nœud est encore seul (« Standalone node - no cluster defined ») : on clique sur **Create Cluster**.

![Panneau Cluster de pve1 : « Standalone node - no cluster defined », bouton « Create Cluster »](./images/proxmox-cluster-installation-01.png)

On nomme le cluster, ici `DCOverComputing`. *Cluster Network* désigne le réseau par lequel les nœuds communiquent : le lien 0 (*Link 0*) passe par l'adresse de `pve1`, `192.168.0.35`. D'autres liens, ajoutés avec **Add**, servent de secours ; le numéro le plus bas est prioritaire. On valide avec **Create**.

![Fenêtre « Create Cluster » : nom DCOverComputing, lien 0 sur 192.168.0.35](./images/proxmox-cluster-installation-02.png)

### Copier les informations de jonction

Une fois le cluster créé, **Join Information** affiche ce dont un autre nœud a besoin pour le rejoindre : l'adresse de `pve1`, l'empreinte (*Fingerprint*) de son certificat, qui permet de vérifier qu'on s'adresse bien à lui, et un bloc *Join Information* qui regroupe le tout. On le copie avec **Copy Information**.

![Fenêtre « Cluster Join Information » : adresse 192.168.0.35, empreinte et informations de jonction à copier](./images/proxmox-cluster-installation-03.png)

## Ajouter pve2 au cluster

Sur `pve2`, dont l'interface est ici en français : *Centre de données* → *Grappe de serveurs* → **Rejoindre la grappe de serveurs**.

![Panneau « Grappe de serveurs » de pve2, nœud autonome, bouton « Rejoindre la grappe de serveurs »](./images/proxmox-cluster-installation-04.png)

Dans la fenêtre « Jonction à la grappe de serveurs », on colle les informations copiées dans le champ *Information*. Avec la jonction assistée (case cochée), *Adresse du pair* (`192.168.0.35`) et *Empreinte* se remplissent seuls : l'empreinte doit être celle affichée par `pve1` (`8B:A9:6D:…:87:94`). On saisit le mot de passe root de `pve1` dans *Mot de passe*. Le lien 0 prend l'adresse de `pve2`, `192.168.0.37`. On clique sur **Rejoindre 'DCOverComputing'**.

![Fenêtre « Jonction à la grappe de serveurs » sur pve2 : pair 192.168.0.35, empreinte, lien 0 sur 192.168.0.37](./images/proxmox-cluster-installation-05.png)

## En ligne de commande

Les mêmes étapes se font avec `pvecm`, en root sur chaque nœud : en SSH, ou depuis le *Shell* du nœud dans l'interface web. Sur `pve1`, on crée le cluster :

```bash
pvecm create DCOverComputing
```

Sur `pve2`, on le rejoint en donnant l'adresse de `pve1` :

```bash
pvecm add 192.168.0.35
```

`pvecm add` demande le mot de passe root de `pve1`, puis de confirmer l'empreinte de son certificat : on la compare à celle qu'affiche *Join Information* sur `pve1`.

## Vérifier le cluster

L'interface de `pve1` affiche maintenant les deux nœuds sous *Datacenter (DCOverComputing)*, chacun avec une voix (*Votes*) et son adresse sur le lien 0.

![Cluster DCOverComputing vu depuis pve1 : pve1 en 192.168.0.35 et pve2 en 192.168.0.37, une voix chacun](./images/proxmox-cluster-installation-06.png)

En ligne de commande, sur l'un ou l'autre nœud, la ligne `Quorate:` de `pvecm status` doit valoir `Yes`, et `pvecm nodes` doit lister `pve1` et `pve2` :

```bash
pvecm status
pvecm nodes
```

> **Quorum** : un nœud ne peut démarrer une machine ou modifier la configuration que s'il voit plus de la moitié des voix du cluster. Avec deux nœuds, si l'un s'arrête, l'autre n'a plus qu'une voix sur deux : il perd le quorum. Un vrai cluster compte donc trois nœuds, ou deux nœuds plus un **QDevice**, un arbitre installé sur une machine extérieure au cluster, qui apporte la troisième voix.

Le cluster est en place : `pve1` et `pve2` se gèrent depuis une seule interface, et d'autres nœuds peuvent le rejoindre de la même façon.
