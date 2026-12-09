---
title: 'Installer Proxmox VE'
description: "Installation de Proxmox VE 8.1 pas à pas : image ISO, disque cible, pays et clavier, mot de passe root, réseau, récapitulatif et premier accès à l'interface web."
pubDate: 'Jul 29 2026'
updatedDate: 'Dec 09 2026'
---

Proxmox VE (*Virtual Environment*) est une plateforme de virtualisation libre, basée sur Debian. Elle fait tourner des machines virtuelles KVM et des conteneurs LXC, et s'administre depuis une interface web. On installe ici Proxmox VE 8.1 avec l'installateur graphique, dans une machine virtuelle VMware.

## Avant l'installation

On télécharge l'image ISO de Proxmox VE sur [proxmox.com/downloads](https://www.proxmox.com/downloads), puis on démarre la machine dessus : depuis une clé USB pour un serveur physique, depuis le lecteur virtuel pour une VM.

Les machines virtuelles de Proxmox reposent sur KVM, qui a besoin des instructions de virtualisation du processeur, Intel VT-x ou AMD-V. Pour installer Proxmox dans une machine virtuelle VMware, celle-ci doit donc en disposer à son tour : c'est la virtualisation imbriquée, sans laquelle Proxmox s'installe mais ne peut démarrer aucune machine virtuelle. On l'active dans les réglages de la VM : *VM* → *Settings* → onglet *Hardware* → *Processors* → **Virtualize Intel VT-x/EPT or AMD-V/RVI**. Si VMware refuse alors de démarrer la VM, voir [Intel VT-x/EPT is not supported](/blog/systeme/virtualisation/proxmox/intel-vt-x-ept/).

## L'installateur graphique

### Menu de démarrage et licence

Le menu de l'image propose une installation graphique, une installation en mode texte (*Terminal UI*) et des options avancées. On choisit **Install Proxmox VE (Graphical)**.

![Menu de démarrage de l'image Proxmox VE 8.1, entrée « Install Proxmox VE (Graphical) » sélectionnée](./images/proxmox-simple-installation-01.png)

On accepte la licence (EULA) avec **I agree**.

![Contrat de licence de Proxmox VE, bouton « I agree »](./images/proxmox-simple-installation-02.png)

### Disque cible

L'installateur partitionne lui-même le disque choisi dans *Target Harddisk*, ici `/dev/sda`, un disque virtuel VMware de 80 Go. Tout ce qu'il contient est effacé. Le bouton **Options** permet de choisir le système de fichiers : on garde `ext4`.

![Choix du disque cible : /dev/sda, disque virtuel VMware de 80 Go](./images/proxmox-simple-installation-03.png)

### Pays, fuseau horaire et clavier

On choisit le pays `France`, le fuseau horaire `Europe/Paris` et le clavier `French`. Le pays sert à choisir un miroir proche pour les téléchargements et les mises à jour.

![Pays France, fuseau horaire Europe/Paris et clavier French](./images/proxmox-simple-installation-04.png)

### Mot de passe root et adresse e-mail

Le mot de passe est celui du compte `root`, avec lequel on se connecte ensuite à l'interface web. L'installateur conseille au moins 8 caractères, mêlant lettres, chiffres et symboles. L'adresse e-mail, ici `pve@overcomputing.net`, reçoit les alertes du serveur : sauvegardes en échec, événements de haute disponibilité…

![Mot de passe root et adresse e-mail des alertes, pve@overcomputing.net](./images/proxmox-simple-installation-05.png)

### Réseau

L'installateur propose une configuration, à vérifier. L'adresse IP sera fixe : c'est par elle qu'on accède ensuite à l'interface web. Le nom d'hôte se donne complet, domaine compris ; la machine s'appellera `pve`.

| Champ                  | Valeur                  |
| ---------------------- | ----------------------- |
| *Management Interface* | `ens33`                 |
| *Hostname (FQDN)*      | `pve.overcomputing.net` |
| *IP Address (CIDR)*    | `192.168.0.30` / `24`   |
| *Gateway*              | `192.168.0.1`           |
| *DNS Server*           | `1.1.1.1`               |

![Configuration réseau : interface ens33, nom pve.overcomputing.net, adresse 192.168.0.30/24, passerelle 192.168.0.1, DNS 1.1.1.1](./images/proxmox-simple-installation-06.png)

### Récapitulatif

Le récapitulatif reprend tous les choix. La case « Automatically reboot after successful installation », cochée, redémarre la machine dès l'installation terminée. On lance l'installation avec **Install**.

![Récapitulatif avant installation : ext4 sur /dev/sda, France, Europe/Paris, clavier fr, nom pve, adresse 192.168.0.30/24](./images/proxmox-simple-installation-07.png)

## Premier accès

Après le redémarrage, la console affiche l'adresse de l'interface web : `https://192.168.0.30:8006`. On l'ouvre dans un navigateur, depuis un poste du même réseau.

Le navigateur affiche un avertissement de sécurité : le certificat de Proxmox est auto-signé, créé à l'installation. On accepte de continuer.

On se connecte avec :

- *User name* : `root` ;
- *Password* : le mot de passe choisi pendant l'installation ;
- *Realm* : « Linux PAM standard authentication ».

Le champ *Language* permet de passer l'interface en français.

Une fenêtre « No valid subscription » s'affiche ensuite à chaque connexion. Elle signale seulement l'absence d'abonnement payant : Proxmox fonctionne sans. On la ferme avec **OK**.

L'installation est terminée : on dispose d'un serveur Proxmox VE administrable depuis son interface web, prêt à accueillir des machines virtuelles et des conteneurs, ou à rejoindre un [cluster](/blog/systeme/virtualisation/proxmox/proxmox-cluster/).
