---
title: 'Corriger « Intel VT-x/EPT is not supported » sous VMware'
description: "Corriger l'erreur de VMware Workstation qui empêche la virtualisation imbriquée : vérification de VT-x, désactivation d'Hyper-V et de l'hyperviseur de Windows, cas de VirtualBox, contrôle dans la VM."
pubDate: 'Jul 29 2026'
updatedDate: 'Dec 09 2026'
---

Pour faire tourner un hyperviseur comme Proxmox dans une machine virtuelle VMware Workstation, la VM doit disposer à son tour des instructions de virtualisation du processeur, Intel VT-x ou AMD-V : c'est la virtualisation imbriquée. Sous Windows, VMware ne peut pas la fournir tant que l'hyperviseur de Windows tourne. On le désactive ici, puis on voit l'équivalent du réglage pour VirtualBox.

> **Windows en anglais** : les captures viennent d'un Windows 11 en anglais ; le texte donne aussi les noms français des menus et des fonctionnalités.

## L'erreur

On active la virtualisation imbriquée dans les réglages de la VM : *VM* → *Settings* → onglet *Hardware* → *Processors* → **Virtualize Intel VT-x/EPT or AMD-V/RVI**. Au démarrage de la VM, VMware affiche :

```text
Virtualized Intel VT-x/EPT is not supported on this platform.
Continue without virtualized Intel VT-x/EPT?
```

**No** annule le démarrage. **Yes** mène à une seconde erreur, et la VM ne démarre pas :

```text
Module 'HV' power on failed.
```

## Vérifier la virtualisation matérielle

La virtualisation imbriquée suppose d'abord que celle du processeur soit activée sur l'hôte. Dans le Gestionnaire des tâches (Ctrl+Maj+Échap), *Performances* → *Processeur*, la ligne « Virtualisation » doit valoir « Activé » (« Enabled » en anglais). Sinon, on l'active dans le BIOS/UEFI de la machine ; le nom de l'option varie selon la carte mère (Intel Virtualization Technology, VT-x, SVM…).

![Gestionnaire des tâches, Performance → CPU : processeur Intel Core i9-9900K, ligne Virtualisation à « Enabled »](./images/intel-notsupported-01.png)

## La cause : l'hyperviseur de Windows

Quand l'hyperviseur de Windows est actif, VMware s'exécute par-dessus lui et ne peut plus transmettre VT-x à ses VM. Plusieurs fonctions de Windows l'activent :

- Hyper-V ;
- la Plateforme de machine virtuelle (*Virtual Machine Platform*), utilisée par WSL 2 ;
- la Plateforme de l'hyperviseur Windows (*Windows Hypervisor Platform*) ;
- le Bac à sable Windows (*Windows Sandbox*) ;
- l'Intégrité de la mémoire, une protection du noyau qui s'appuie sur l'hyperviseur.

On les désactive toutes. En contrepartie, WSL 2 et Docker Desktop ne fonctionnent plus tant qu'elles restent désactivées.

## Désactiver les fonctionnalités de Windows

On ouvre « Activer ou désactiver des fonctionnalités Windows » (« Turn Windows features on or off ») depuis la recherche du menu Démarrer, et on décoche **Hyper-V**, **Virtual Machine Platform**, **Windows Hypervisor Platform** et **Windows Sandbox**. Sur la capture, *Virtual Machine Platform* est encore coché : il faut le décocher aussi.

![Fenêtre « Turn Windows features on or off » : Hyper-V, Windows Hypervisor Platform et Windows Sandbox décochés, Virtual Machine Platform encore coché](./images/intel-notsupported-02.png)

On valide avec **OK**. Windows propose de redémarrer : on refuse pour l'instant, le temps de passer les commandes qui suivent.

L'Intégrité de la mémoire se désactive à part : *Sécurité Windows* → *Sécurité de l'appareil* → *Isolation du noyau*.

## Empêcher l'hyperviseur de démarrer

Dans un PowerShell ouvert en administrateur, `bcdedit` empêche l'hyperviseur de démarrer avec Windows, et `Disable-WindowsOptionalFeature` désactive Hyper-V avec tous ses composants :

```powershell
bcdedit /set hypervisorlaunchtype off
Disable-WindowsOptionalFeature -Online -FeatureName Microsoft-Hyper-V-All
```

`bcdedit` doit répondre `The operation completed successfully.` La seconde commande propose de redémarrer : on répond `Y`.

![PowerShell en administrateur : bcdedit réussi, puis Disable-WindowsOptionalFeature qui propose de redémarrer](./images/intel-notsupported-03.png)

Après le redémarrage, la VM démarre avec l'option **Virtualize Intel VT-x/EPT or AMD-V/RVI** cochée.

Pour revenir en arrière plus tard, et retrouver WSL 2 ou Docker Desktop, on recoche les fonctionnalités voulues et on rétablit le lancement de l'hyperviseur, avant de redémarrer :

```powershell
bcdedit /set hypervisorlaunchtype auto
```

## Avec VirtualBox

Sous VirtualBox, la virtualisation imbriquée s'active avec `VBoxManage.exe`, la VM éteinte. L'outil se trouve dans le dossier d'installation de VirtualBox, et `Proxmox` est le nom de la VM :

```powershell
cd "C:\Program Files\Oracle\VirtualBox"
.\VBoxManage.exe modifyvm "Proxmox" --nested-hw-virt on
```

## Vérifier dans la VM

Dans la VM Proxmox, ou dans toute VM Linux, le processeur annonce désormais les instructions de virtualisation : `vmx` chez Intel, `svm` chez AMD. Le nombre de lignes de `/proc/cpuinfo` qui les mentionnent doit être supérieur à 0 :

```bash
grep -cE 'vmx|svm' /proc/cpuinfo
```

La virtualisation imbriquée fonctionne : on peut [installer Proxmox VE](/blog/systeme/virtualisation/proxmox/proxmox-installation/) dans la VM et y faire tourner ses propres machines virtuelles.
