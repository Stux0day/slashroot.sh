---
title: 'Installer Arch Linux'
description: "Installation d'Arch Linux pas à pas, en BIOS : partitionnement, système de base, configuration, GRUB et premier démarrage."
pubDate: 'Jul 29 2026'
updatedDate: 'Dec 06 2026'
---

Arch Linux est une distribution GNU/Linux légère et flexible, conçue selon le principe KISS (*Keep It Simple, Stupid*). Elle suit un modèle de mise à jour continue (*rolling release*) : on dispose en permanence des dernières versions des logiciels, sans jamais réinstaller le système. Les paquets sont gérés par **pacman**, et la communauté entretient l'**AUR** (*Arch User Repository*), un vaste dépôt de paquets maintenus par les utilisateurs.

Arch ne fournit pas d'installateur graphique : on construit le système soi-même, commande par commande. C'est ce qui le rend formateur, et c'est ce que déroule cet article.

Toutes les commandes ont été vérifiées sur une installation réelle, dans une machine virtuelle VMware démarrée en **BIOS**, avec l'image d'installation du 1er décembre 2026 et un disque de 20 Go.

![Menu de démarrage de l'image d'installation Arch Linux, en BIOS](./images/archlinux-installation-facile-01.png)

## Préparer l'environnement d'installation

Au démarrage de l'image, choisir **Arch Linux install medium (x86_64, BIOS)**. On arrive sur une console connectée en root.

### Clavier en français

La console est en QWERTY. On charge la disposition française, pour la session en cours seulement :

```bash
loadkeys fr
```

### Mode de démarrage

Cet article installe un système en **BIOS** (table de partitions MBR, GRUB pour BIOS). On le vérifie : si le dossier suivant n'existe pas, la machine a démarré en BIOS.

```bash
ls /sys/firmware/efi
```

```text
ls: cannot access '/sys/firmware/efi': No such file or directory
```

Si le dossier existe, la machine a démarré en UEFI : il faudra une partition EFI et une autre installation de GRUB, ce que cet article ne couvre pas.

### Réseau et heure

En machine virtuelle ou en filaire, le réseau est configuré automatiquement. On vérifie l'accès à Internet :

```bash
ping -c 3 archlinux.org
```

L'heure est synchronisée toute seule par NTP. On peut le contrôler : la ligne `System clock synchronized` doit valoir `yes`.

```bash
timedatectl
```

### Continuer en SSH (facultatif)

Taper les commandes depuis son propre poste est plus confortable, et permet le copier-coller. Le serveur SSH tourne déjà sur l'image d'installation, et la connexion en root y est autorisée : il suffit de donner un mot de passe à root.

```bash
passwd root
```

On récupère ensuite l'adresse IP de la machine :

```bash
ip -br a
```

```text
lo               UNKNOWN        127.0.0.1/8 ::1/128
ens33            UP             192.168.219.131/24 fe80::20c:29ff:fea5:530a/64
```

Puis, depuis son poste (Windows Terminal, ou tout autre client SSH) :

```bash
ssh root@192.168.219.131
```

Tout ce qui précède ne vit qu'en mémoire : rien n'est encore écrit sur le disque.

## Partitionner le disque

On repère d'abord le disque cible, ici `/dev/sda` :

```bash
fdisk -l
```

Le découpage retenu, sur un disque de 20 Go :

| Partition   | Taille          | Type       | Usage    |
| ----------- | --------------- | ---------- | -------- |
| `/dev/sda1` | 12 Go           | Linux (83) | `/`      |
| `/dev/sda2` | le reste − 2 Go | Linux (83) | `/home`  |
| `/dev/sda3` | 2 Go            | swap (82)  | mémoire d'échange |

On lance `fdisk` sur le disque :

```bash
fdisk /dev/sda
```

Puis on répond à ses questions. `o` crée une table de partitions MBR vide ; `n` ajoute une partition ; une réponse vide (Entrée) accepte la valeur proposée.

```text
Command (m for help): o
Created a new DOS (MBR) disklabel with disk identifier 0xd927ca53.

Command (m for help): n
Select (default p): p
Partition number (1-4, default 1): 1
First sector (2048-41943039, default 2048):
Last sector, +/-sectors or +/-size{K,M,G,T,P} (2048-41943039, default 41943039): +12G

Command (m for help): n
Select (default p): p
Partition number (2-4, default 2): 2
First sector (25167872-41943039, default 25167872):
Last sector, +/-sectors or +/-size{K,M,G,T,P} (25167872-41943039, default 41943039): -2G

Command (m for help): n
Select (default p): p
Partition number (3,4, default 3): 3
First sector (37748736-41943039, default 37748736):
Last sector, +/-sectors or +/-size{K,M,G,T,P} (37748736-41943039, default 41943039):
```

`+12G` donne 12 Go à la première partition ; `-2G` arrête la deuxième à 2 Go de la fin du disque, que la troisième occupe entièrement.

La troisième partition doit être marquée comme swap (code `82`) :

```text
Command (m for help): t
Partition number (1-3, default 3): 3
Hex code or alias (type L to list all): 82
Changed type of partition 'Linux' to 'Linux swap / Solaris'.
```

On affiche le résultat avec `p`, avant d'écrire la table sur le disque avec `w` :

```text
Command (m for help): p
Disklabel type: dos

Device     Boot    Start      End  Sectors Size Id Type
/dev/sda1           2048 25167871 25165824  12G 83 Linux
/dev/sda2       25167872 37748735 12580864   6G 83 Linux
/dev/sda3       37748736 41943039  4194304   2G 82 Linux swap / Solaris

Command (m for help): w
The partition table has been altered.
```

## Formater et monter

On crée les systèmes de fichiers ext4 et l'espace d'échange :

```bash
mkfs.ext4 /dev/sda1
mkfs.ext4 /dev/sda2
mkswap /dev/sda3
```

Puis on monte la racine sur `/mnt`, `/home` à l'intérieur (`--mkdir` crée le dossier au passage), et on active le swap :

```bash
mount /dev/sda1 /mnt
mount --mkdir /dev/sda2 /mnt/home
swapon /dev/sda3
```

## Installer le système de base

`pacstrap` installe les paquets dans `/mnt`. L'option `-K` crée un trousseau de clés pacman propre au nouveau système.

```bash
pacstrap -K /mnt base linux linux-firmware grub networkmanager openssh sudo vim
```

- `base`, `linux`, `linux-firmware` : le minimum, avec le noyau et les micrologiciels ;
- `grub` : le chargeur de démarrage, sans lequel `grub-install` n'existe pas ;
- `networkmanager` : le réseau du système installé ;
- `openssh` : le serveur SSH ;
- `sudo` et `vim` : l'administration et l'édition de fichiers.

## Générer le fstab

Le fichier `/etc/fstab` dit au système quoi monter au démarrage. `genfstab` le génère d'après ce qui est monté, avec les UUID des partitions (`-U`) :

```bash
genfstab -U /mnt >> /mnt/etc/fstab
cat /mnt/etc/fstab
```

On doit y retrouver `/`, `/home` et la swap.

## Configurer le système

On entre dans le nouveau système :

```bash
arch-chroot /mnt
```

### Fuseau horaire

```bash
ln -sf /usr/share/zoneinfo/Europe/Paris /etc/localtime
hwclock --systohc
```

### Langue

Dans `/etc/locale.gen`, on décommente `fr_FR.UTF-8 UTF-8` (et `en_US.UTF-8 UTF-8`, utile pour certains logiciels) en retirant le `#` en début de ligne :

```bash
vim /etc/locale.gen
```

On génère les locales, puis on choisit la langue du système, dans **`/etc/locale.conf`**. Attention à ne pas écrire dans `/etc/locale.gen` : on écraserait la liste qu'on vient de modifier.

```bash
locale-gen
echo "LANG=fr_FR.UTF-8" > /etc/locale.conf
```

### Clavier, durablement

`loadkeys` ne valait que pour l'image d'installation. Pour garder le clavier français au démarrage :

```bash
echo "KEYMAP=fr" > /etc/vconsole.conf
```

### Nom de la machine

```bash
echo archserver > /etc/hostname
```

`/etc/hosts` contient déjà les lignes `localhost` : on y ajoute seulement celle de la machine.

```bash
echo "127.0.1.1   archserver.localdomain archserver" >> /etc/hosts
```

### Mot de passe root

Celui défini plus tôt ne valait que pour l'image d'installation. Le nouveau système a besoin du sien :

```bash
passwd
```

### Utilisateur et sudo

On crée un utilisateur, membre du groupe `wheel` qui recevra les droits sudo, et on lui donne un mot de passe :

```bash
useradd -m -G wheel -s /bin/bash flynn
passwd flynn
```

`visudo` édite `/etc/sudoers` en vérifiant sa syntaxe avant d'enregistrer, pour ne pas se couper l'accès au système. Il cherche l'éditeur `vi`, qui n'est pas installé : on lui indique `vim`.

```bash
EDITOR=vim visudo
```

On y décommente la ligne suivante, qui donne les droits sudo à tout le groupe `wheel` :

```text
%wheel ALL=(ALL:ALL) ALL
```

### Chargeur de démarrage

On installe GRUB pour le BIOS (`i386-pc`) sur le **disque**, et non sur une partition, puis on génère sa configuration :

```bash
grub-install --target=i386-pc /dev/sda
grub-mkconfig -o /boot/grub/grub.cfg
```

`grub-install` doit répondre `Installation finished. No error reported.`, et `grub-mkconfig` doit trouver le noyau (`Found linux image: /boot/vmlinuz-linux`).

### Services au démarrage

On active le réseau et le serveur SSH. Un seul gestionnaire réseau suffit : NetworkManager s'occupe aussi du DHCP, inutile d'y ajouter `dhcpcd`.

```bash
systemctl enable NetworkManager sshd
```

Il ne sert à rien de lancer ces services avec `systemctl start` dans le chroot : ils ne démarreront vraiment qu'au premier démarrage du système.

## Redémarrer

On quitte le chroot, on démonte tout, puis on redémarre. En machine virtuelle, penser à retirer l'image ISO du lecteur.

```bash
exit
umount -R /mnt
reboot
```

## Premier démarrage

GRUB démarre Arch Linux, et l'on se connecte avec l'utilisateur créé. En SSH, la connexion directe en root par mot de passe est refusée par défaut sur le système installé : on se connecte avec l'utilisateur, puis on passe par `sudo`.

```bash
ssh flynn@192.168.219.131
```

Quelques vérifications : le réseau doit être `connected`, et la langue et le clavier doivent être en français.

```bash
nmcli general
localectl status
```

Enfin, on met le système à jour :

```bash
sudo pacman -Syu
```

L'installation est terminée : on dispose d'un Arch Linux minimal, en réseau, accessible en SSH, sur lequel installer ce dont on a besoin.
