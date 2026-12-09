---
title: 'Installer Debian automatiquement avec preseed'
description: "Automatiser l'installation de Debian avec un fichier preseed : fichier de réponses, chargement au démarrage de l'installateur, ISO personnalisée avec son script de post-installation."
pubDate: 'Jul 29 2026'
updatedDate: 'Dec 09 2026'
---

L'installateur de Debian pose une trentaine de questions : langue, clavier, réseau, partitionnement, comptes… Un fichier **preseed** y répond à l'avance, et l'installation se déroule sans intervention. C'est l'équivalent du Kickstart de Red Hat. Cet article écrit ce fichier, puis le fournit à l'installateur de deux façons : en donnant son adresse au démarrage, ou en l'intégrant dans une image ISO personnalisée, qui s'installe alors toute seule.

> **Questions** : ce sont celles de l'installation manuelle, décrite pas à pas dans [Installer Debian](/blog/os/debian/debian-installation/). Les captures viennent de l'installateur de Debian 12 ; ses menus sont les mêmes en Debian 13.

## Écrire le fichier preseed

Chaque ligne répond à une question : le programme qui la pose (`d-i` pour l'installateur lui-même), le nom de la question, le type de réponse et la valeur. Les lignes qui commencent par `#` sont des commentaires. On crée le fichier `preseed.cfg` :

```text
d-i debian-installer/locale string fr_FR
d-i keyboard-configuration/xkb-keymap select fr(latin9)
d-i netcfg/choose_interface select auto
d-i netcfg/get_hostname string DEB-SRV
d-i netcfg/get_domain string overcomputing.net
d-i mirror/country string manual
d-i mirror/http/hostname string deb.debian.org
d-i mirror/http/directory string /debian
d-i mirror/http/proxy string
d-i mirror/suite string stable
d-i clock-setup/utc boolean true
d-i time/zone string Europe/Paris
d-i clock-setup/ntp boolean false
d-i partman-auto/method string regular
d-i partman-auto/choose_recipe select atomic
d-i partman-partitioning/confirm_write_new_label boolean true
d-i partman/choose_partition select finish
d-i partman/confirm boolean true
d-i partman/confirm_nooverwrite boolean true
d-i passwd/root-password password root
d-i passwd/root-password-again password root
d-i passwd/make-user boolean false
d-i apt-setup/non-free boolean true
d-i apt-setup/contrib boolean true
d-i apt-setup/cdrom/set-first boolean false
d-i apt-setup/cdrom/set-next boolean false
d-i apt-setup/cdrom/set-failed boolean false
popularity-contest popularity-contest/participate boolean false
tasksel tasksel/first multiselect standard
d-i pkgsel/include string openssh-server build-essential
d-i grub-installer/only_debian boolean true
d-i grub-installer/bootdev string /dev/sda
d-i finish-install/reboot_in_progress note
d-i debian-installer/exit/poweroff boolean true
d-i preseed/late_command string cp /cdrom/post_install.sh /target/root/; chmod +x /target/root/post_install.sh; in-target /bin/bash /root/post_install.sh
```

Les principaux choix :

- `locale` et `xkb-keymap` : système en français, clavier AZERTY ;
- `get_hostname` et `get_domain` : la machine s'appelle `DEB-SRV.overcomputing.net` ;
- `mirror/…` : le miroir `deb.debian.org`, qui redirige vers un serveur proche, et la version `stable` ;
- `partman-auto/…` : tout le disque, en partitions classiques (sans LVM), avec la recette `atomic` : une seule partition pour tout le système, plus la swap. Les quatre lignes suivantes valident le partitionnement sans rien demander ;
- `passwd/…` : le mot de passe de root, en clair, et aucun autre utilisateur ;
- `tasksel` et `pkgsel/include` : les utilitaires standard, le serveur SSH et les outils de compilation ;
- `grub-installer/…` : GRUB sur `/dev/sda` ;
- `exit/poweroff` : la machine s'éteint à la fin de l'installation au lieu de redémarrer, et `reboot_in_progress` saute le message de fin ;
- `late_command` : une commande lancée juste avant la fin. Elle copie le script `post_install.sh` de l'ISO vers le système installé, monté sur `/target`, puis l'exécute dans ce système (`in-target`).

Le mot de passe `root` ne convient qu'à une machine de test. Ailleurs, on donne plutôt son empreinte, calculée par `mkpasswd -m sha-512` (paquet `whois`), dans la ligne `d-i passwd/root-password-crypted password …`, à la place des deux lignes `root-password`.

## Méthode 1 : donner l'adresse du fichier au démarrage

Le fichier doit être accessible en HTTP depuis le réseau de la machine à installer. Le plus simple est de le servir depuis son poste, dans le dossier qui contient `preseed.cfg` :

```bash
python3 -m http.server 8000
```

La dernière ligne du fichier, `late_command`, suppose que le script se trouve sur l'ISO (méthode 2) : avec cette méthode, on la retire.

On démarre sur l'ISO officielle de Debian, et l'on ouvre **Advanced options** :

![Menu de démarrage de l'installateur Debian, Advanced options en surbrillance](./images/preseed-01.png)

Puis **Automated install** :

![Sous-menu Advanced options, Automated install en surbrillance](./images/preseed-02.png)

L'installateur configure le réseau par DHCP, puis demande l'adresse du fichier. On saisit, par exemple, `http://192.168.1.10:8000/preseed.cfg`, avec l'adresse IP de son poste :

![Écran « Download debconf preconfiguration file », qui demande l'adresse du fichier preseed](./images/preseed-03.png)

L'installation se déroule ensuite sans autre question.

## Méthode 2 : intégrer le fichier dans l'ISO

L'ISO personnalisée embarque le fichier preseed : elle s'installe sans qu'on ait rien à saisir, ni serveur HTTP à faire tourner.

### Extraire l'ISO

On installe les outils, on télécharge l'image netinst, puis on l'extrait dans le dossier `debian-ps` :

```bash
apt install wget cpio genisoimage 7zip
wget https://cdimage.debian.org/debian-cd/current/amd64/iso-cd/debian-13.8.0-amd64-netinst.iso
7zz x -odebian-ps debian-13.8.0-amd64-netinst.iso
cd debian-ps
```

Le numéro de version change à chaque mise à jour de Debian : le nom exact de l'image figure sur la page de [téléchargement](https://cdimage.debian.org/debian-cd/current/amd64/iso-cd/).

### Ajouter le fichier preseed et le script

On crée `preseed.cfg` à la racine du dossier extrait, avec le contenu vu plus haut :

```bash
nano preseed.cfg
```

Puis le script `post_install.sh`, que la ligne `late_command` copie et exécute à la fin de l'installation :

```bash
nano post_install.sh
```

Il rend une machine de développement utilisable dès son premier démarrage :

```bash
#!/bin/bash
export DEBIAN_FRONTEND=noninteractive
export NEEDRESTART_MODE=a

# Clé publique SSH autorisée pour root : remplacer par la sienne
CLE_SSH="ssh-ed25519 AAAA… utilisateur@poste"

# Désactiver la source « cdrom » dans APT
sed -i 's/^deb cdrom:/#deb cdrom:/' /etc/apt/sources.list

# Quelques paquets
apt-get update -y
apt-get install git vim wget curl net-tools -y

# Couper le bip du terminal et de vim
echo "set bell-style none" >> /etc/inputrc
echo "set belloff=all" >> /etc/vim/vimrc

# Autoriser la connexion SSH de root par mot de passe
echo "PermitRootLogin yes" >> /etc/ssh/sshd_config

# Afficher l'adresse IP sur l'écran de connexion
echo "Debian GNU/Linux 13 | My IP address : \4" > /etc/issue

# Un alias pour root
echo "alias ll='ls -l --color=auto'" >> /root/.bashrc

# Clé SSH de root
mkdir -p /root/.ssh
chmod 700 /root/.ssh
echo "$CLE_SSH" >> /root/.ssh/authorized_keys
chmod 600 /root/.ssh/authorized_keys

# Menu de GRUB réduit à une seconde
sed -i 's/^GRUB_TIMEOUT=.*/GRUB_TIMEOUT=1/' /etc/default/grub
update-grub
```

- `CLE_SSH` : sa propre clé publique, c'est-à-dire le contenu de `~/.ssh/id_ed25519.pub` sur son poste. Une clé copiée d'un tutoriel donnerait l'accès root à son auteur ;
- `\4` : dans `/etc/issue`, la console le remplace par l'adresse IPv4 de la machine ;
- `PermitRootLogin yes` : sans cette ligne, root peut déjà se connecter avec sa clé ; elle ajoute la connexion par mot de passe, à réserver à un laboratoire.

### Placer le fichier dans l'installateur

L'entrée **Install** du menu de démarrage, l'installateur en mode texte, charge `install.amd/initrd.gz`. Un fichier `preseed.cfg` placé à la racine de cet initrd est lu automatiquement. On décompresse l'initrd, on y ajoute le fichier, on le recompresse :

```bash
chmod +w -R install.amd/
gunzip install.amd/initrd.gz
echo preseed.cfg | cpio -H newc -o -A -F install.amd/initrd
gzip install.amd/initrd
chmod -w -R install.amd/
```

L'entrée **Graphical install** charge un autre initrd, `install.amd/gtk/initrd.gz`, laissé tel quel : elle reste une installation manuelle ordinaire.

### Régénérer les sommes de contrôle

L'ISO contient la liste des sommes MD5 de ses fichiers, `md5sum.txt`, que l'installateur peut vérifier. L'initrd a changé : on la régénère.

```bash
chmod +w md5sum.txt
find -follow -type f ! -name md5sum.txt -print0 | xargs -0 md5sum > md5sum.txt
chmod -w md5sum.txt
```

### Créer l'ISO

On reconstruit l'image, rendue démarrable par isolinux, dans le dossier parent :

```bash
genisoimage -r -J -b isolinux/isolinux.bin -c isolinux/boot.cat -no-emul-boot -boot-load-size 4 -boot-info-table -o ../debian-13-ps.iso .
```

Cette ISO démarre en **BIOS** seulement : isolinux ne sait pas démarrer en UEFI. Sur VMware, c'est le mode par défaut d'une nouvelle machine virtuelle.

## Installer avec l'ISO

On démarre une machine sur `debian-13-ps.iso` et l'on choisit **Install** : l'installation se déroule sans aucune question, exécute `post_install.sh`, puis éteint la machine. On retire l'ISO du lecteur avant de la rallumer, sans quoi elle redémarrerait sur l'installateur.

Au premier démarrage, l'écran de connexion affiche l'adresse IP de la machine, et root peut s'y connecter en SSH avec sa clé, par exemple :

```bash
ssh root@192.168.1.20
```

On dispose d'une ISO qui installe Debian sans intervention : **Install** pour une machine de développement prête à l'emploi, **Graphical install** pour une installation manuelle. C'est elle que démarrent les machines de l'article [Déployer des VM Proxmox avec Terraform](/blog/systeme/virtualisation/proxmox/deploiement-terraform/).
