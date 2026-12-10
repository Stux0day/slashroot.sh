---
title: 'Installer Zabbix sur Debian'
description: "Installer Zabbix 8.0 sur Debian 13 avec MariaDB et Apache : dépôt officiel, base de données, schéma initial, configuration du serveur, assistant web, puis passage en HTTPS."
pubDate: 'Aug 14 2026'
updatedDate: 'Dec 10 2026'
---

Zabbix est une solution libre de supervision : il collecte des mesures sur les machines et les équipements du réseau (processeur, mémoire, disques, services…), les conserve, et alerte quand un seuil est franchi. Il se compose d'un serveur, d'une base de données, d'une interface web en PHP et d'agents installés sur les machines supervisées. Cet article installe Zabbix 8.0, une version à support long (LTS), sur Debian 13, avec MariaDB et Apache, en suivant la procédure officielle, puis sert son interface en HTTPS.

L'installation a été vérifiée sur une machine virtuelle Debian 13, d'adresse `192.168.219.138`.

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
- `zabbix-frontend-php` et `zabbix-apache-conf` : l'interface web et sa configuration pour Apache, installé au passage avec son module PHP ;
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

On charge le schéma initial dans la base, avec l'utilisateur `zabbix`. La commande demande son mot de passe, puis travaille sans rien afficher, une dizaine de secondes sur la machine de test :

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

On ouvre `http://192.168.219.138/zabbix`. L'assistant d'installation se déroule en six écrans :

1. **Bienvenue** : la langue par défaut de l'interface, **Français (fr_FR)** ;
2. **Vérification des prérequis** : chaque ligne doit être à `OK`. Les réglages de PHP qu'exige Zabbix, comme la mémoire ou la durée d'exécution, viennent de sa configuration pour Apache : il n'y a rien à changer ;
3. **Configurer la connexion à la base de données** : le type `MySQL`, l'hôte `localhost`, la base `zabbix` et l'utilisateur `zabbix` sont déjà remplis ; il reste le mot de passe ;
4. **Paramètres** : le nom du serveur, affiché dans l'interface, et le fuseau horaire par défaut, `Europe/Paris` au lieu de l'UTC proposé. On laisse décochée **Crypter les connexions depuis l'interface Web** : l'interface et le serveur sont sur la même machine ;
5. **Résumé pré-installation** des choix ;
6. **Installer** : l'assistant enregistre la configuration de l'interface dans `/etc/zabbix/web/zabbix.conf.php`.

![Vérification des prérequis par l'assistant de Zabbix 8.0 : toutes les lignes à OK](./images/zabbix-01.png)

On se connecte ensuite avec le compte par défaut : `Admin`, mot de passe `zabbix`. On change ce mot de passe aussitôt : *Paramètres utilisateur* → *Profil* → **Changer le mot de passe**. Zabbix demande l'ancien mot de passe, et refuse un nouveau qui contient l'identifiant ou le nom de l'utilisateur (`Admin`, `Zabbix`, `Administrator`). Après **Actualiser**, il prévient que le changement ferme toutes les sessions de l'utilisateur : on se reconnecte avec le nouveau mot de passe.

## Passer en HTTPS

En HTTP, les mots de passe des utilisateurs circulent en clair sur le réseau. On sert donc l'interface en HTTPS.

Le certificat dépend de l'adresse du serveur :

- un nom de domaine public, joignable depuis Internet sur le port 80 : un certificat Let's Encrypt, gratuit et reconnu par les navigateurs, obtenu avec certbot (voir la partie « Avec Let's Encrypt » de l'article [WordPress sur Debian](/blog/systeme/webserver/wordpress-apache/)) ;
- un serveur interne, comme ici : un certificat signé par l'autorité de certification de l'entreprise s'il y en a une, sinon un certificat auto-signé.

On crée le certificat auto-signé, puis on active le module SSL d'Apache :

```bash
openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout /etc/ssl/private/zabbix.key -out /etc/ssl/certs/zabbix.crt -subj "/CN=192.168.219.138" -addext "subjectAltName=IP:192.168.219.138"
a2enmod ssl
```

- `-nodes` : une clé privée non chiffrée, pour qu'Apache démarre sans demander de phrase de passe. OpenSSL la crée lisible par root seul ;
- `-days 365` : valable un an ;
- `subjectAltName` : l'adresse par laquelle on joint le serveur. C'est ce champ que vérifient les navigateurs, et non le nom (`CN`). Pour un nom DNS, on écrit `DNS:zabbix.exemple.lan`.

L'interface est publiée sous `/zabbix` par `/etc/apache2/conf-enabled/zabbix.conf`, pour tous les hôtes virtuels d'Apache. On crée un site qui porte le certificat et renvoie le HTTP vers le HTTPS :

```bash
nano /etc/apache2/sites-available/zabbix-ssl.conf
```

On y met :

```apache
<VirtualHost *:80>
    ServerName 192.168.219.138
    Redirect permanent / https://192.168.219.138/
</VirtualHost>

<VirtualHost *:443>
    ServerName 192.168.219.138
    DocumentRoot /var/www/html

    SSLEngine on
    SSLCertificateFile /etc/ssl/certs/zabbix.crt
    SSLCertificateKeyFile /etc/ssl/private/zabbix.key

    RedirectMatch ^/$ /zabbix/
</VirtualHost>
```

- le port 80 renvoie chaque adresse vers la même en HTTPS : `http://192.168.219.138/zabbix/` vers `https://192.168.219.138/zabbix/` ;
- `RedirectMatch` envoie la racine du site vers l'interface, au lieu de la page par défaut d'Apache.

On remplace le site par défaut par celui-ci, puis on redémarre Apache :

```bash
a2dissite 000-default
a2ensite zabbix-ssl
systemctl restart apache2
```

Côté Zabbix, il n'y a rien à changer : en HTTPS, il marque de lui-même son cookie de session, `zbx_session`, comme `secure`, pour qu'il ne parte jamais en clair.

À la première visite, le navigateur avertit qu'aucune autorité connue n'a signé le certificat : on l'accepte (*Paramètres avancés* → *Continuer vers le site*). Pour ne plus voir cet avertissement, on importe le certificat dans les autorités de certification racines de confiance des postes d'administration.

Les agents ne sont pas concernés : ils échangent avec le serveur sur les ports 10050 et 10051, dans un protocole propre à Zabbix, qu'on chiffre à part, hôte par hôte, avec une clé partagée (PSK) ou un certificat.

## Vérifier

Une requête en HTTP reçoit une redirection permanente vers l'adresse HTTPS :

```bash
wget -S --max-redirect=0 -O /dev/null http://192.168.219.138/zabbix/ 2>&1 | grep -E 'HTTP/|Location'
```

```text
  HTTP/1.1 301 Moved Permanently
  Location: https://192.168.219.138/zabbix/
```

Sur le tableau de bord, à l'adresse `https://192.168.219.138/zabbix/`, le widget *Information système* doit indiquer que le serveur Zabbix est en cours d'exécution, avec la valeur **Oui**. L'hôte « Zabbix server », supervisé par l'agent local, est disponible, et remonte ses premières données dans *Surveillance* → *Dernières données*.

![Tableau de bord de Zabbix : le serveur Zabbix est en cours d'exécution, un hôte disponible](./images/zabbix-02.png)

Zabbix est en place et servi en HTTPS : il supervise déjà le serveur qui l'héberge, et chaque machine équipée d'un agent peut y être ajoutée comme nouvel hôte.
