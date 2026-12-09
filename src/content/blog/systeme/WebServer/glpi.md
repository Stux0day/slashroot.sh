---
title: 'Installer GLPI sur Debian'
description: "Installer GLPI 11 sur Debian 13 avec Apache, PHP-FPM et MariaDB : base de données, hôte virtuel, installation dans le navigateur, puis inventaire des postes avec GLPI Agent."
pubDate: 'Aug 14 2026'
updatedDate: 'Dec 09 2026'
---

GLPI est un logiciel libre de gestion de parc informatique et d'assistance : inventaire du matériel et des logiciels, tickets, contrats, prêts… Cet article l'installe sur Debian 13, servi par Apache, avec PHP 8.4 exécuté par PHP-FPM et une base MariaDB, puis met en place l'inventaire automatique des postes avec GLPI Agent. Le serveur a pour adresse `172.16.48.134`, et GLPI y répond sous `/glpi`.

## Installer les paquets

On installe le serveur web, la base de données, PHP-FPM et les extensions PHP dont GLPI a besoin :

```bash
apt install apache2 mariadb-server php-fpm php-mysql php-mbstring php-curl php-gd php-xml php-intl php-ldap php-apcu php-zip php-bz2 php-bcmath
```

- `php-fpm` : PHP tourne dans son propre service, `php8.4-fpm`, auquel Apache transmet les pages PHP ;
- `php-mysql`, `php-mbstring`, `php-curl`, `php-gd`, `php-xml`, `php-intl` : les extensions obligatoires ;
- `php-ldap`, `php-apcu`, `php-zip`, `php-bz2`, `php-bcmath` : l'annuaire LDAP, un cache en mémoire et les archives, que GLPI recommande.

## Créer la base de données

On ouvre la console de MariaDB. Sous Debian, root s'y connecte sans mot de passe depuis le compte root du système :

```bash
mariadb
```

On crée la base `glpi` et l'utilisateur `glpi`, qui n'a de droits que sur elle et ne se connecte que depuis la machine elle-même (`localhost`). On remplace `mot_de_passe` par un mot de passe solide.

```sql
CREATE DATABASE glpi;
CREATE USER 'glpi'@'localhost' IDENTIFIED BY 'mot_de_passe';
GRANT ALL PRIVILEGES ON glpi.* TO 'glpi'@'localhost';
GRANT SELECT ON mysql.time_zone_name TO 'glpi'@'localhost';
EXIT;
```

La dernière autorisation permet à GLPI de lire les fuseaux horaires, pour afficher les dates à l'heure de chaque utilisateur. Il faut encore les charger dans MariaDB ; quelques avertissements sur des fichiers ignorés sont normaux :

```bash
mariadb-tzinfo-to-sql /usr/share/zoneinfo | mariadb mysql
```

## Télécharger GLPI

Cet article installe GLPI 11.0.14, la dernière version de la branche 11 à l'heure où il est écrit. La branche 12 est sortie depuis ; toutes les versions sont sur la [page des versions](https://github.com/glpi-project/glpi/releases).

On télécharge l'archive, on l'extrait dans `/var/www/html`, puis on en donne la propriété à `www-data`, l'utilisateur d'Apache et de PHP-FPM, qui doit pouvoir écrire dans les dossiers de GLPI :

```bash
cd /tmp
wget https://github.com/glpi-project/glpi/releases/download/11.0.14/glpi-11.0.14.tgz
tar -xzf glpi-11.0.14.tgz -C /var/www/html/
chown -R www-data:www-data /var/www/html/glpi
```

## Configurer Apache

Depuis la version 10, seul le dossier `public/` de GLPI doit être exposé, et toutes les requêtes passent par son `index.php`. On crée l'hôte virtuel :

```bash
nano /etc/apache2/sites-available/glpi.conf
```

On y met :

```apache
<VirtualHost *:80>
    ServerName glpi
    ServerAlias 172.16.48.134
    DocumentRoot /var/www/html

    Alias /glpi /var/www/html/glpi/public

    <Directory /var/www/html/glpi/public>
        Options -Indexes +FollowSymLinks
        Require all granted
        RewriteEngine On
        RewriteBase /glpi/
        RewriteCond %{REQUEST_FILENAME} !-f
        RewriteCond %{REQUEST_FILENAME} !-d
        RewriteRule ^ index.php [QSA,L]
    </Directory>

    <FilesMatch \.php$>
        SetHandler "proxy:unix:/run/php/php8.4-fpm.sock|fcgi://localhost"
    </FilesMatch>

    ErrorLog ${APACHE_LOG_DIR}/glpi_error.log
    CustomLog ${APACHE_LOG_DIR}/glpi_access.log combined
</VirtualHost>
```

- `ServerAlias` : l'hôte virtuel répond aussi quand on appelle le serveur par son adresse IP ;
- `Alias` : l'adresse `/glpi` sert le dossier `public/`, et rien d'autre de GLPI ;
- `RewriteRule` : toute adresse qui ne correspond pas à un fichier existant est confiée à `index.php` ;
- `FilesMatch` : les fichiers `.php` sont transmis à PHP-FPM, par son socket.

On active les modules nécessaires et le site, puis on redémarre Apache :

```bash
a2enmod proxy_fcgi setenvif rewrite
a2ensite glpi.conf
systemctl restart apache2
```

`php8.4-fpm` n'est pas un module d'Apache, mais une configuration (`a2enconf`) : elle est inutile ici, l'hôte virtuel désignant lui-même le socket de PHP-FPM.

Enfin, GLPI recommande que le cookie de session ne soit pas lisible par JavaScript. On active l'option dans la configuration de PHP-FPM, puis on redémarre le service :

```bash
sed -i 's/^session.cookie_httponly =.*/session.cookie_httponly = On/' /etc/php/8.4/fpm/php.ini
systemctl restart php8.4-fpm
```

## Terminer l'installation dans le navigateur

On ouvre `http://172.16.48.134/glpi`. L'assistant d'installation de GLPI démarre :

1. on choisit la langue, **Français**, puis on accepte la licence ;
2. **Installer** : GLPI vérifie la configuration du serveur. Chaque point doit être validé ; un avertissement sur un élément recommandé n'empêche pas de continuer ;
3. connexion à la base : serveur SQL `localhost`, utilisateur `glpi` et son mot de passe ;
4. on choisit la base `glpi`, que GLPI initialise en créant ses tables ;
5. l'assistant se termine en donnant les comptes par défaut.

| Identifiant | Mot de passe | Profil                        |
| ----------- | ------------ | ----------------------------- |
| `glpi`      | `glpi`       | super-administrateur          |
| `tech`      | `tech`       | technicien                    |
| `normal`    | `normal`     | utilisateur normal            |
| `post-only` | `postonly`   | dépôt de tickets uniquement   |

À la première connexion, GLPI signale que ces mots de passe sont ceux par défaut : on les change, ou l'on désactive les comptes inutiles. On supprime aussi le script d'installation, qui ne doit plus pouvoir être appelé :

```bash
rm /var/www/html/glpi/install/install.php
```

## Inventorier les postes

### Activer l'inventaire

L'inventaire est désactivé par défaut. Dans GLPI : *Administration* → *Inventaire*, on coche **Activer l'inventaire**, puis on enregistre.

### Installer l'agent

Sur chaque poste Linux à inventorier, on télécharge l'installateur de GLPI Agent (1.21, la dernière version à l'heure où l'article est écrit, sur la [page des versions](https://github.com/glpi-project/glpi-agent/releases)), puis on le lance :

```bash
cd /tmp
wget https://github.com/glpi-project/glpi-agent/releases/download/1.21/glpi-agent-1.21-linux-installer.pl
perl glpi-agent-1.21-linux-installer.pl
```

L'installateur demande l'adresse du serveur GLPI ; on laisse vides les questions suivantes :

```text
Provide an url to configure GLPI server:
> http://172.16.48.134/glpi/
```

Sous Windows, l'installateur `GLPI-Agent-1.21-x64.msi`, sur la même page, demande la même adresse.

### Lancer un premier inventaire

L'agent tourne ensuite en service et envoie un inventaire à intervalles réguliers. Pour en envoyer un tout de suite :

```bash
glpi-agent
```

Le poste apparaît dans *Parc* → *Ordinateurs*, avec son matériel et ses logiciels.

GLPI est en place : l'interface répond sous `/glpi`, et chaque poste équipé de l'agent remonte son inventaire tout seul.
