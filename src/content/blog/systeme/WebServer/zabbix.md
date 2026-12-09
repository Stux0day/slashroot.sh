---
title: 'Installer Zabbix sur Debian'
description: "Installer Zabbix 8.0 sur Debian 13 avec MariaDB et Apache : dépôt officiel, base de données, schéma initial, configuration du serveur, puis assistant web."
pubDate: 'Aug 14 2026'
updatedDate: 'Dec 09 2026'
---

Zabbix est une solution libre de supervision : il collecte des mesures sur les machines et les équipements du réseau (processeur, mémoire, disques, services…), les conserve, et alerte quand un seuil est franchi. Il se compose d'un serveur, d'une base de données, d'une interface web en PHP et d'agents installés sur les machines supervisées. Cet article installe Zabbix 8.0, une version à support long (LTS), sur Debian 13, avec MariaDB et Apache, en suivant la procédure officielle.

## Ajouter le dépôt de Zabbix

Debian fournit une version plus ancienne de Zabbix. Pour la 8.0, on installe le paquet qui déclare le dépôt officiel, puis on met à jour la liste des paquets :

```bash
wget https://repo.zabbix.com/zabbix/8.0/release/debian/pool/main/z/zabbix-release/zabbix-release_latest_8.0+debian13_all.deb
dpkg -i zabbix-release_latest_8.0+debian13_all.deb
apt update
```

## Installer les paquets

```bash
apt install zabbix-server-mysql zabbix-frontend-php zabbix-apache-conf zabbix-sql-scripts zabbix-agent2 mariadb-server
```

- `zabbix-server-mysql` : le serveur Zabbix, pour une base MySQL ou MariaDB ;
- `zabbix-frontend-php` et `zabbix-apache-conf` : l'interface web et sa configuration pour Apache, installé au passage ;
- `zabbix-sql-scripts` : le schéma de la base ;
- `zabbix-agent2` : l'agent, pour que le serveur se supervise lui-même ;
- `mariadb-server` : la base de données.

L'agent 2 accepte des greffons pour superviser d'autres bases de données. Facultatif, pour MongoDB, SQL Server et PostgreSQL :

```bash
apt install zabbix-agent2-plugin-mongodb zabbix-agent2-plugin-mssql zabbix-agent2-plugin-postgresql
```

## Créer la base de données

On ouvre la console de MariaDB ; sous Debian, root s'y connecte sans mot de passe depuis le compte root du système :

```bash
mariadb
```

On crée la base et son utilisateur, en remplaçant `mot_de_passe` par un mot de passe solide :

```sql
CREATE DATABASE zabbix CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;
CREATE USER 'zabbix'@'localhost' IDENTIFIED BY 'mot_de_passe';
GRANT ALL PRIVILEGES ON zabbix.* TO 'zabbix'@'localhost';
SET GLOBAL log_bin_trust_function_creators = 1;
EXIT;
```

- `utf8mb4_bin` : l'interclassement qu'exige Zabbix, sensible à la casse ;
- `log_bin_trust_function_creators` : le schéma crée des déclencheurs, ce que MariaDB refuse à un utilisateur ordinaire si cette option n'est pas activée. On la désactive après l'import.

## Importer le schéma

On charge le schéma initial dans la base, avec l'utilisateur `zabbix` ; la commande demande son mot de passe, puis travaille une à deux minutes sans rien afficher :

```bash
zcat /usr/share/zabbix/sql-scripts/mysql/server.sql.gz | mariadb --default-character-set=utf8mb4 -uzabbix -p zabbix
```

Puis on remet l'option à sa valeur par défaut :

```bash
mariadb -e "SET GLOBAL log_bin_trust_function_creators = 0;"
```

## Configurer le serveur

Le serveur Zabbix doit connaître le mot de passe de la base :

```bash
nano /etc/zabbix/zabbix_server.conf
```

On décommente la ligne `DBPassword`, et on y met le mot de passe de l'utilisateur `zabbix` :

```text
DBPassword=mot_de_passe
```

On redémarre le serveur, l'agent et Apache, et on les active au démarrage :

```bash
systemctl restart zabbix-server zabbix-agent2 apache2
systemctl enable zabbix-server zabbix-agent2 apache2
```

### L'interface en français

L'interface ne propose une langue que si la locale correspondante existe sur le serveur ; sinon, elle apparaît grisée. On génère `fr_FR.UTF-8` en la cochant dans la liste, puis on redémarre Apache :

```bash
dpkg-reconfigure locales
systemctl restart apache2
```

## Terminer l'installation dans le navigateur

On ouvre `http://adresse-du-serveur/zabbix`. L'assistant d'installation se déroule en six écrans :

1. **Bienvenue** : la langue par défaut de l'interface ;
2. **Vérification des prérequis** : chaque ligne doit être à `OK` ;
3. **Connexion à la base de données** : type `MySQL`, hôte `localhost`, base `zabbix`, utilisateur `zabbix` et son mot de passe ;
4. **Paramètres** : le nom du serveur, affiché dans l'interface, et le fuseau horaire, `Europe/Paris` ;
5. **Résumé** des choix ;
6. **Installer** : l'assistant enregistre la configuration de l'interface dans `/etc/zabbix/web/zabbix.conf.php`.

On se connecte ensuite avec le compte par défaut : `Admin`, mot de passe `zabbix`. On change ce mot de passe aussitôt, dans *Paramètres utilisateur* → *Profil*.

## Vérifier

Sur le tableau de bord, le widget *Informations système* doit indiquer que le serveur Zabbix est en cours d'exécution, avec la valeur **Oui**. L'hôte « Zabbix server », supervisé par l'agent local, remonte ses premières données dans *Surveillance* → *Dernières données*.

Zabbix est en place : il supervise déjà le serveur qui l'héberge, et chaque machine équipée d'un agent peut y être ajoutée comme nouvel hôte.
