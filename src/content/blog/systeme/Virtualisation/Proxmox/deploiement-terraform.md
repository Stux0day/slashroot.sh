---
title: 'Déployer des VM Proxmox avec Terraform'
description: "Créer des machines virtuelles sur Proxmox VE avec Terraform et le fournisseur bpg/proxmox : jeton d'API, configuration du fournisseur, description des VM, puis init, plan, apply et destroy."
pubDate: 'Jul 29 2026'
updatedDate: 'Dec 09 2026'
---

Terraform décrit une infrastructure dans des fichiers texte, en langage HCL, puis la crée, la modifie ou la détruit pour qu'elle corresponde à cette description. Avec le fournisseur `bpg/proxmox`, il pilote Proxmox VE par son API. Cet article crée deux machines virtuelles sur le nœud `pve1` ; elles démarrent sur l'ISO Debian automatisée de l'article [Installer Debian automatiquement avec preseed](/blog/os/debian/preseed/).

## Ce qu'il faut

- Terraform, sur son poste : il s'installe depuis le [site de HashiCorp](https://developer.hashicorp.com/terraform/install), et `terraform -version` doit répondre ;
- un nœud Proxmox VE, ici `pve1`, joignable en `192.168.0.35` (voir [Créer un cluster Proxmox](/blog/systeme/virtualisation/proxmox/proxmox-cluster/)), avec le stockage `local-lvm` et le pont réseau `vmbr0` créés à l'installation ;
- l'ISO `debian-13-ps.iso`, envoyée sur le stockage `local` du nœud : *local (pve1)* → *ISO Images* → **Upload**.

## Créer un jeton d'API

Terraform s'authentifie auprès de Proxmox avec un jeton d'API. Dans l'interface web : *Datacenter* → *Permissions* → *API Tokens* → **Add** :

- *User* : `root@pam` ;
- *Token ID* : `terraform` ;
- *Privilege Separation* : **décoché**, pour que le jeton ait les droits de root.

Proxmox affiche alors le secret du jeton, **une seule fois** : on le note. Le jeton complet s'écrit `root@pam!terraform=` suivi du secret. Un jeton aux droits de root convient à un laboratoire ; ailleurs, on crée un utilisateur dédié, avec un rôle limité à ce dont Terraform a besoin.

Pour ne pas l'écrire dans les fichiers, on le passe à Terraform par une variable d'environnement : Terraform lit toute variable `TF_VAR_nom` comme la valeur de la variable `nom`.

```bash
export TF_VAR_proxmox_api_token='root@pam!terraform=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx'
```

## Décrire l'infrastructure

On crée un dossier pour le projet :

```bash
mkdir proxmox-terraform
cd proxmox-terraform
```

### Le fournisseur

Le fichier `providers.tf` indique quel fournisseur utiliser, et comment joindre Proxmox :

```hcl
terraform {
  required_providers {
    proxmox = {
      source = "bpg/proxmox"
    }
  }
}

variable "proxmox_api_token" {
  type      = string
  sensitive = true
}

provider "proxmox" {
  endpoint  = "https://192.168.0.35:8006/"
  api_token = var.proxmox_api_token
  insecure  = true
}
```

- `source` : le fournisseur, téléchargé depuis le registre de Terraform ;
- `sensitive` : Terraform n'affiche jamais la valeur du jeton ;
- `insecure` : accepte le certificat auto-signé de Proxmox.

### Les machines virtuelles

Le fichier `main.tf` décrit les deux machines :

```hcl
resource "proxmox_virtual_environment_vm" "debian_vm" {
  count       = 2
  name        = "debian-${count.index + 1}"
  description = "Managed by Terraform"
  tags        = ["terraform", "debian"]

  node_name = "pve1"
  vm_id     = 4321 + count.index

  agent {
    enabled = false
  }

  startup {
    order      = "3"
    up_delay   = "60"
    down_delay = "60"
  }

  disk {
    datastore_id = "local-lvm"
    interface    = "scsi0"
    file_format  = "raw"
  }

  initialization {
    ip_config {
      ipv4 {
        address = "dhcp"
      }
    }

    user_account {
      keys     = [trimspace(tls_private_key.debian_vm_key.public_key_openssh)]
      password = random_password.debian_vm_password.result
      username = "debian"
    }
  }

  network_device {
    bridge = "vmbr0"
  }

  cdrom {
    enabled = true
    file_id = "local:iso/debian-13-ps.iso"
  }

  operating_system {
    type = "l26"
  }

  tpm_state {
    version = "v2.0"
  }

  serial_device {}
}

resource "random_password" "debian_vm_password" {
  length           = 16
  override_special = "_%@"
  special          = true
}

resource "tls_private_key" "debian_vm_key" {
  algorithm = "RSA"
  rsa_bits  = 2048
}

output "debian_vm_password" {
  value     = random_password.debian_vm_password.result
  sensitive = true
}

output "debian_vm_private_key" {
  value     = tls_private_key.debian_vm_key.private_key_pem
  sensitive = true
}

output "debian_vm_public_key" {
  value = tls_private_key.debian_vm_key.public_key_openssh
}
```

- `count` : deux machines identiques, `debian-1` et `debian-2`, d'identifiants 4321 et 4322. `count.index` vaut 0 pour la première, 1 pour la seconde ;
- `agent` : l'agent QEMU, désactivé. Activé, Terraform attendrait qu'il réponde depuis la machine : on ne l'active qu'une fois le paquet `qemu-guest-agent` installé dans le système ;
- `startup` : au démarrage du nœud, les machines démarrent en troisième position, à 60 secondes d'intervalle ;
- `disk` : un disque vide sur `local-lvm`, de la taille par défaut (8 Go), que l'installateur de Debian partitionnera ;
- `initialization` : un disque cloud-init, qui donne aux systèmes « cloud » leur adresse (ici en DHCP), un utilisateur, un mot de passe et une clé SSH, générés par les ressources `random_password` et `tls_private_key`. Seuls les systèmes qui intègrent cloud-init le lisent, comme les images cloud de Debian ou d'Ubuntu ; un système installé depuis l'ISO preseed l'ignore, ses comptes venant du fichier preseed ;
- `network_device` : une carte réseau sur le pont `vmbr0` ;
- `cdrom` : l'ISO preseed, dans le lecteur ;
- `operating_system` : `l26`, un système Linux récent (noyau 2.6 ou plus) ;
- `tpm_state` et `serial_device` : une puce TPM 2.0 virtuelle et un port série ;
- `output` : les valeurs que Terraform affiche après la création ; celles marquées `sensitive` ne s'affichent qu'à la demande.

## Créer les machines

`terraform init` télécharge les fournisseurs : `bpg/proxmox`, déclaré dans `providers.tf`, et `random` et `tls`, que Terraform déduit des ressources utilisées.

```bash
terraform init
```

`terraform plan` compare la description à ce qui existe, et affiche ce qu'il va faire, sans rien toucher : les deux machines, le mot de passe et la clé.

```bash
terraform plan
```

```text
Plan: 4 to add, 0 to change, 0 to destroy.
```

`terraform apply` réaffiche ce plan, puis demande confirmation : on répond `yes`.

```bash
terraform apply
```

```text
Apply complete! Resources: 4 added, 0 changed, 0 destroyed.
```

Les valeurs sensibles se lisent à la demande, par exemple le mot de passe généré :

```bash
terraform output -raw debian_vm_password
```

## Vérifier

Les machines `debian-1` et `debian-2` apparaissent sous `pve1` dans l'interface de Proxmox, avec les étiquettes `terraform` et `debian`. Chacune démarre sur le menu de l'ISO : dans sa console, on choisit **Install**, et l'installation se déroule seule, jusqu'à l'arrêt de la machine.

Terraform garde la trace de ce qu'il a créé dans le fichier `terraform.tfstate`. Il peut donc tout supprimer d'une commande, après confirmation :

```bash
terraform destroy
```

```text
Plan: 0 to add, 0 to change, 4 to destroy.
```

Les machines sont décrites dans deux fichiers : en changer le nombre, la taille ou le réseau, c'est modifier `main.tf` et relancer `terraform apply`.
