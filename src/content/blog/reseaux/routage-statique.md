---
title: 'Configurer le routage statique sur des routeurs Cisco'
description: "Configuration de routes statiques sur des routeurs Cisco, dans Packet Tracer : adressage des interfaces, routes dans les deux sens, maquettes à deux puis trois routeurs, vérification et enregistrement."
pubDate: 'Aug 14 2026'
updatedDate: 'Dec 09 2026'
---

Un routeur ne connaît que les réseaux auxquels il est directement connecté. Pour qu'il en joigne d'autres, on lui déclare des **routes statiques** : sur chaque routeur, et dans les deux sens, sinon les paquets arrivent à destination mais la réponse ne revient pas. La maquette se monte dans Cisco Packet Tracer (voir [Télécharger Cisco Packet Tracer](/blog/reseaux/packet-tracer/)), d'abord avec deux routeurs, puis avec trois.

> **Routeurs 2911** : on utilise des Cisco **2911**, qui ont trois ports GigabitEthernet (`Gi0/0` à `Gi0/2`). La maquette à trois routeurs en a besoin pour R1, relié à la fois à R0, à R2 et à un PC ; le 1941 n'en a que deux.

## Deux routeurs

R0 et R1 sont reliés par le réseau `192.168.30.0/24`. Chacun a derrière lui un PC, sur son propre réseau.

![Schéma de la maquette à deux routeurs : PC0 derrière R0, PC1 derrière R1, routeurs reliés en 192.168.30.0/24](./images/routage-statique-01.png)

L'adressage, dans l'ordre du schéma, de gauche à droite :

| Équipement | Interface | Adresse IP     | Masque          | Passerelle     |
| ---------- | --------- | -------------- | --------------- | -------------- |
| PC0        | `Fa0`     | `192.168.10.2` | `255.255.255.0` | `192.168.10.1` |
| R0         | `Gi0/0`   | `192.168.10.1` | `255.255.255.0` | —              |
| R0         | `Gi0/1`   | `192.168.30.1` | `255.255.255.0` | —              |
| R1         | `Gi0/1`   | `192.168.30.2` | `255.255.255.0` | —              |
| R1         | `Gi0/0`   | `192.168.20.1` | `255.255.255.0` | —              |
| PC1        | `Fa0`     | `192.168.20.2` | `255.255.255.0` | `192.168.20.1` |

La passerelle d'un PC est l'adresse du routeur sur son réseau : c'est à lui que le PC confie tout ce qui sort de ce réseau. Sur chaque PC, on saisit l'adresse, le masque et la passerelle dans *Desktop* → *IP Configuration*.

### Configurer les interfaces

Un clic sur un routeur, puis l'onglet *CLI*, ouvre sa ligne de commande. Au premier démarrage, IOS propose un assistant de configuration (« Would you like to enter the initial configuration dialog? ») : on répond `no`.

L'invite indique le mode dans lequel on se trouve :

- `Router>` : le mode utilisateur, à l'arrivée ;
- `Router#` : le mode privilégié, après `enable`, pour afficher et enregistrer la configuration ;
- `Router(config)#` : le mode de configuration, après `configure terminal` ;
- `Router(config-if)#` : la configuration d'une interface, après `interface`.

`exit` remonte d'un niveau. Les commandes sont données ici en entier ; IOS accepte aussi leurs abréviations, plus courantes à l'usage : `en` pour `enable`, `conf t` pour `configure terminal`, `int gi0/0` pour `interface GigabitEthernet0/0`, `no sh` pour `no shutdown`.

Les interfaces d'un routeur Cisco sont éteintes par défaut : `no shutdown` les allume. Sur R0 :

```
enable
configure terminal
interface GigabitEthernet0/0
ip address 192.168.10.1 255.255.255.0
no shutdown
exit
interface GigabitEthernet0/1
ip address 192.168.30.1 255.255.255.0
no shutdown
exit
```

Sur R1 :

```
enable
configure terminal
interface GigabitEthernet0/1
ip address 192.168.30.2 255.255.255.0
no shutdown
exit
interface GigabitEthernet0/0
ip address 192.168.20.1 255.255.255.0
no shutdown
exit
```

Les deux routeurs restent en mode de configuration, où se déclarent aussi les routes.

### Déclarer les routes statiques

Une route statique s'écrit `ip route`, suivi du réseau à joindre, de son masque et du **prochain saut** : l'adresse du routeur voisin à qui confier les paquets.

Depuis R0, pour joindre `192.168.20.0/24`, on passe par `192.168.30.2`, l'adresse de R1. Sur R0 :

```
ip route 192.168.20.0 255.255.255.0 192.168.30.2
```

Depuis R1, pour joindre `192.168.10.0/24`, on passe par `192.168.30.1`, l'adresse de R0. Sur R1 :

```
ip route 192.168.10.0 255.255.255.0 192.168.30.1
```

Sans cette seconde route, un ping de PC0 atteindrait bien PC1, mais R1 ne saurait pas où renvoyer la réponse.

### Vérifier

`show ip route` affiche la table de routage, en mode privilégié : on quitte d'abord le mode de configuration. Sur R0 :

```
exit
show ip route
```

Les réseaux directement connectés y sont marqués `C` ; la route statique apparaît marquée `S` :

```text
S     192.168.20.0/24 [1/0] via 192.168.30.2
```

Depuis PC0, dans *Desktop* → *Command Prompt*, on joint PC1 :

```bash
ping 192.168.20.2
```

La première réponse peut manquer (« Request timed out. »), le temps que chaque équipement découvre l'adresse MAC de son voisin ; les suivantes arrivent.

## Trois routeurs

On ajoute un troisième routeur, R2, relié au troisième port de R1 par le réseau `192.168.40.0/24`. Derrière lui, PC2 est sur `192.168.50.0/24`.

![Schéma de la maquette à trois routeurs : R0, R1 et R2 en ligne, reliés en 192.168.30.0/24 et 192.168.40.0/24, avec PC0, PC1 et PC2 derrière chacun d'eux](./images/routage-statique-02.png)

| Équipement | Interface | Adresse IP     | Masque          | Passerelle     |
| ---------- | --------- | -------------- | --------------- | -------------- |
| PC0        | `Fa0`     | `192.168.10.2` | `255.255.255.0` | `192.168.10.1` |
| R0         | `Gi0/0`   | `192.168.10.1` | `255.255.255.0` | —              |
| R0         | `Gi0/1`   | `192.168.30.1` | `255.255.255.0` | —              |
| R1         | `Gi0/1`   | `192.168.30.2` | `255.255.255.0` | —              |
| R1         | `Gi0/0`   | `192.168.20.1` | `255.255.255.0` | —              |
| R1         | `Gi0/2`   | `192.168.40.1` | `255.255.255.0` | —              |
| PC1        | `Fa0`     | `192.168.20.2` | `255.255.255.0` | `192.168.20.1` |
| R2         | `Gi0/1`   | `192.168.40.2` | `255.255.255.0` | —              |
| R2         | `Gi0/0`   | `192.168.50.1` | `255.255.255.0` | —              |
| PC2        | `Fa0`     | `192.168.50.2` | `255.255.255.0` | `192.168.50.1` |

PC2 se configure comme les deux autres, dans *Desktop* → *IP Configuration*.

### Configurer les nouvelles interfaces

R1, resté en mode de configuration, reçoit l'adresse de son troisième port. Sur R1 :

```
interface GigabitEthernet0/2
ip address 192.168.40.1 255.255.255.0
no shutdown
exit
```

R2 est neuf : on le configure comme R0 et R1 au départ. Sur R2 :

```
enable
configure terminal
interface GigabitEthernet0/1
ip address 192.168.40.2 255.255.255.0
no shutdown
exit
interface GigabitEthernet0/0
ip address 192.168.50.1 255.255.255.0
no shutdown
exit
```

### Compléter les routes

Chaque routeur doit connaître tous les réseaux auxquels il n'est pas directement relié. Les listes ci-dessous sont complètes : elles reprennent les routes de la première maquette, déjà en place ; les retaper ne change rien.

R0 n'est relié qu'à `192.168.10.0/24` et `192.168.30.0/24` : il joint les trois autres réseaux par R1 (`192.168.30.2`). On l'avait laissé en mode privilégié : il repasse d'abord en mode de configuration. Sur R0 :

```
configure terminal
ip route 192.168.20.0 255.255.255.0 192.168.30.2
ip route 192.168.40.0 255.255.255.0 192.168.30.2
ip route 192.168.50.0 255.255.255.0 192.168.30.2
```

R1 est relié à trois réseaux. Il joint `192.168.10.0/24` par R0 (`192.168.30.1`) et `192.168.50.0/24` par R2 (`192.168.40.2`). Sur R1 :

```
ip route 192.168.10.0 255.255.255.0 192.168.30.1
ip route 192.168.50.0 255.255.255.0 192.168.40.2
```

R2 n'a qu'un voisin, R1 (`192.168.40.1`), par lequel il joint les trois autres réseaux. Sur R2 :

```
ip route 192.168.10.0 255.255.255.0 192.168.40.1
ip route 192.168.20.0 255.255.255.0 192.168.40.1
ip route 192.168.30.0 255.255.255.0 192.168.40.1
```

### Vérifier et enregistrer

Depuis PC0, un ping vers PC2 traverse les trois routeurs, à l'aller comme au retour :

```bash
ping 192.168.50.2
```

La configuration ne vit pour l'instant qu'en mémoire (`running-config`) : elle serait perdue au redémarrage du routeur. Sur chaque routeur, on quitte le mode de configuration, puis on l'enregistre comme configuration de démarrage (`startup-config`) :

```
exit
copy running-config startup-config
```

IOS demande le nom du fichier de destination (« Destination filename [startup-config]? ») : Entrée valide la valeur proposée.

Les trois PC se joignent : chaque routeur connaît, par une route statique, chaque réseau auquel il n'est pas relié. Un réseau de plus demanderait une route de plus sur tous les routeurs qui n'y sont pas reliés : c'est la limite du routage statique.
