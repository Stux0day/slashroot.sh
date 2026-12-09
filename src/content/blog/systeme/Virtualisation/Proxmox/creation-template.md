---
title: 'Créer un template de VM sur Proxmox'
description: "Transformer une machine virtuelle Proxmox en template et la cloner : préparation de la VM, conversion en template, clone lié ou complet, vérification du clone."
pubDate: 'Jul 29 2026'
updatedDate: 'Dec 09 2026'
---

Un template est une machine virtuelle figée : il ne démarre plus et sert de modèle. On le clone pour obtenir, sans refaire l'installation, autant de machines identiques qu'on veut ; un clone lié se crée en quelques secondes. On transforme ici en template la VM `101 (DebianBase)` du nœud `pve1`, sous Proxmox VE 8.1.4, puis on en tire une nouvelle machine, `apache`.

## Préparer la VM

Tout ce qui est installé et configuré dans la VM se retrouvera dans chaque clone. Sur une VM Linux, on vide en plus l'identifiant de machine, `/etc/machine-id`, qui doit être unique : chaque clone en génère alors un nouveau à son premier démarrage. Puis on éteint la VM, sans la redémarrer avant la conversion : elle se recréerait un identifiant. Dans la VM, en root :

```bash
truncate -s 0 /etc/machine-id
poweroff
```

## Convertir en template

Dans l'arborescence, on fait un clic droit sur la VM éteinte, puis **Convert to template**.

![Clic droit sur la VM 101 (DebianBase), éteinte : entrée « Convert to template »](./images/proxmox-template-creation-01.png)

On confirme avec **Yes**.

![Confirmation « VM 101 - Convert to template »](./images/proxmox-template-creation-02.png)

## Cloner le template

Le template ne peut plus être démarré, puisque cela modifierait son disque : son icône change, et son menu ne propose plus que **Migrate** et **Clone**. On choisit **Clone**.

![Menu du template 101 (DebianBase), réduit à « Migrate » et « Clone »](./images/proxmox-template-creation-03.png)

La fenêtre « Clone VM Template 101 » demande le nœud cible (*Target node*, `pve1`), le numéro de la nouvelle VM (*VM ID*, `102`), son nom (*Name*, `apache`) et le mode de clonage (*Mode*) :

- **Linked Clone** (clone lié) : le clone partage le disque du template et n'enregistre que ses différences. Il se crée en quelques secondes et prend peu de place, mais dépend du template, qu'on ne peut plus supprimer tant que le clone existe ;
- **Full Clone** (clone complet) : le clone reçoit une copie de tout le disque. C'est plus long, mais il devient indépendant du template.

Proxmox ne fait de clone lié qu'à partir d'un template : c'est l'intérêt de la conversion. Le clone lié reste sur le stockage du template (*Target Storage* : « Same as source »). On valide avec **Clone**.

![Fenêtre « Clone VM Template 101 » : nœud pve1, VM 102 nommée apache, mode « Linked Clone »](./images/proxmox-template-creation-04.png)

## En ligne de commande

Sur `pve1`, `qm template` convertit la VM, et `qm clone` crée un clone, lié par défaut quand on part d'un template :

```bash
qm template 101
qm clone 101 102 --name apache
```

L'option `--full` donne un clone complet.

## Vérifier le clone

La VM `102 (apache)` apparaît sous `pve1`. On la démarre avec **Start**. Une fois connecté, on vérifie qu'elle a généré son propre identifiant de machine, différent de celui des autres clones :

```bash
cat /etc/machine-id
```

Le template est prêt : chaque nouvelle machine en sort déjà installée, en quelques secondes pour un clone lié.
