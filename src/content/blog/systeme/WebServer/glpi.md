---
title: 'Installer GLPI sur Debian'
description: "Installer GLPI 12 sur Debian 13 avec Apache, PHP-FPM et MariaDB : base de données, hôte virtuel, assistant d'installation, comptes par défaut, actions automatiques, puis inventaire des postes avec GLPI Agent."
pubDate: 'Aug 14 2026'
updatedDate: 'Dec 10 2026'
---

GLPI est un logiciel libre de gestion de parc informatique et d'assistance : inventaire du matériel et des logiciels, tickets, contrats, prêts… Cet article installe GLPI 12 sur Debian 13, servi par Apache, avec PHP 8.4 exécuté par PHP-FPM et une base MariaDB, puis met en place l'inventaire automatique des postes avec GLPI Agent.

L'installation a été vérifiée sur une machine virtuelle Debian 13, d'adresse `192.168.219.138`, jusqu'au premier inventaire et après redémarrage ; GLPI y répond à la racine du site. La partie Windows de l'agent suit la documentation officielle.

## Installer les paquets

On installe le serveur web, la base de données, PHP-FPM et les extensions PHP dont GLPI a besoin :

```bash
apt install apache2 mariadb-server php-fpm php-mysql php-mbstring php-curl php-gd php-xml php-intl php-bcmath php-ldap php-zip php-bz2
```

- `php-fpm` : PHP tourne dans son propre service, `php8.4-fpm`, auquel Apache transmet les pages PHP ;
- `php-mysql`, `php-mbstring`, `php-curl`, `php-gd`, `php-xml`, `php-intl`, `php-bcmath` : les extensions obligatoires ;
- `php-ldap`, `php-zip`, `php-bz2` : l'authentification par un annuaire LDAP et les formats de paquets du marketplace des plugins, que GLPI recommande.

Les autres extensions qu'il demande, comme `openssl`, `zlib`, `exif` ou OPcache, sont déjà intégrées au PHP de Debian.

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

La dernière autorisation permet à GLPI de lire la liste des fuseaux horaires, pour afficher les dates à l'heure locale. Il faut encore charger ces fuseaux dans MariaDB, depuis ceux du système :

```bash
mariadb-tzinfo-to-sql /usr/share/zoneinfo | mariadb mysql
```

## Télécharger GLPI

On installe GLPI 12.0.3, la dernière version à l'heure où l'article est écrit. La branche 11 reçoit encore des correctifs, mais une nouvelle installation se fait en 12. Toutes les versions sont sur la [page des versions](https://github.com/glpi-project/glpi/releases) : on prend l'archive `glpi-12.0.3.tgz`, et non les archives « Source code ».

On l'extrait dans `/var/www`, ce qui crée le dossier `/var/www/glpi` :

```bash
cd /tmp
wget https://github.com/glpi-project/glpi/releases/download/12.0.3/glpi-12.0.3.tgz
tar -xzf glpi-12.0.3.tgz -C /var/www/
chown -R www-data:www-data /var/www/glpi/files /var/www/glpi/config /var/www/glpi/marketplace
```

Le code reste la propriété de root. Seuls les dossiers où GLPI écrit appartiennent à `www-data`, l'utilisateur d'Apache et de PHP-FPM :

- `config` : la connexion à la base et les clés de chiffrement ;
- `files` : les documents, les journaux, les sessions et les caches ;
- `marketplace` : les plugins installés depuis l'interface.

## Configurer Apache

Seul le dossier `public/` de GLPI doit être accessible depuis le web : on en fait la racine du site. On crée l'hôte virtuel :

```bash
nano /etc/apache2/sites-available/glpi.conf
```

On y met, d'après l'exemple de la documentation de GLPI :

```apache
<VirtualHost *:80>
    ServerName 192.168.219.138
    DocumentRoot /var/www/glpi/public

    <Directory /var/www/glpi/public>
        Require all granted

        RewriteEngine On

        RewriteCond %{HTTP:Authorization} ^(.+)$
        RewriteRule .* - [E=HTTP_AUTHORIZATION:%{HTTP:Authorization}]

        RewriteCond %{REQUEST_FILENAME} !-f
        RewriteRule ^(.*)$ index.php [QSA,L]
    </Directory>

    ErrorLog ${APACHE_LOG_DIR}/glpi_error.log
    CustomLog ${APACHE_LOG_DIR}/glpi_access.log combined
</VirtualHost>
```

- `DocumentRoot` : seul `public/` est exposé. Le code, `config` et `files` restent hors d'atteinte : une requête vers `/config/config_db.php` répond 404 ;
- la première règle transmet à PHP l'en-tête `Authorization`, que certaines configurations d'Apache filtrent : l'API et l'authentification des agents en ont besoin ;
- la seconde confie à `index.php`, le routeur de GLPI, toute adresse qui ne correspond pas à un fichier existant.

Le paquet PHP-FPM indique lui-même comment le relier à Apache : les modules `proxy_fcgi` et `setenvif`, puis la configuration `php8.4-fpm`. On active aussi `rewrite`, on remplace le site par défaut par celui de GLPI, puis on redémarre Apache :

```bash
a2enmod rewrite proxy_fcgi setenvif
a2enconf php8.4-fpm
a2dissite 000-default
a2ensite glpi
systemctl restart apache2
```

### Protéger le cookie de session

GLPI vérifie, pendant l'installation, que le cookie de session est protégé : illisible par JavaScript (`httponly`), et pas envoyé par les requêtes venues d'autres sites (`samesite`). Les deux options sont vides dans la configuration de PHP-FPM :

```bash
sed -i -e 's/^session.cookie_httponly =.*/session.cookie_httponly = On/' -e 's/^session.cookie_samesite =.*/session.cookie_samesite = Lax/' /etc/php/8.4/fpm/php.ini
systemctl restart php8.4-fpm
```

Une fois GLPI servi uniquement en HTTPS, on ajoutera `session.cookie_secure = On`.

## Installer GLPI dans le navigateur

On ouvre `http://192.168.219.138/`. GLPI signale que sa base de données n'est pas installée : **Aller à la page d'installation**. On choisit la langue, **Français**, on valide la licence avec **Continuer**, puis **Installer**.

**Étape 0** : GLPI vérifie l'environnement. Chaque point doit être validé, y compris les deux contrôles de sécurité, sur la version de PHP et sur les sessions :

![Vérification de l'environnement par l'assistant de GLPI : tous les points validés, dont la configuration de sécurité des sessions](./images/glpi-01.png)

**Étape 1** : la connexion à la base, avec le serveur SQL `localhost`, l'utilisateur `glpi` et son mot de passe :

![Configuration de la connexion à la base de données : serveur localhost, utilisateur glpi](./images/glpi-02.png)

**Étape 2** : on choisit la base existante, `glpi`. **Étape 3** : GLPI crée ses tables, en une dizaine de secondes.

**Étape 4** : la case Envoyer « statistiques d'usage », cochée par défaut, transmet des statistiques anonymes au projet GLPI ; on la décoche si l'on ne veut rien envoyer. **Étape 5** présente les services commerciaux de l'éditeur, puis **Étape 6** termine l'installation, avec les comptes par défaut :

![Fin de l'installation de GLPI : comptes par défaut glpi, tech, normal et post-only](./images/glpi-03.png)

Une fois GLPI installé, son assistant n'est plus accessible : `install/install.php` renvoie vers la page de connexion. Il n'y a plus besoin de le supprimer, comme sur les anciennes versions.

## Sécuriser les comptes par défaut

GLPI crée quatre comptes, dont les mots de passe sont connus de tous :

| Identifiant | Mot de passe | Profil                      |
| ----------- | ------------ | --------------------------- |
| `glpi`      | `glpi`       | super-administrateur        |
| `tech`      | `tech`       | technicien                  |
| `normal`    | `normal`     | utilisateur normal          |
| `post-only` | `postonly`   | dépôt de tickets uniquement |

À la première connexion, avec `glpi` / `glpi`, le tableau de bord les signale. Il affiche aussi des données de démonstration, qu'on retire avec **Désactiver les données de démonstration** :

![Tableau de bord de GLPI : avertissement sur les mots de passe par défaut et données de démonstration](./images/glpi-04.png)

La console de GLPI règle les comptes sans passer par l'interface. On donne un nouveau mot de passe au compte `glpi`, saisi deux fois, et on désactive les trois autres :

```bash
cd /var/www/glpi
runuser -u www-data -- php bin/console user:reset_password glpi
runuser -u www-data -- php bin/console user:disable tech
runuser -u www-data -- php bin/console user:disable normal
runuser -u www-data -- php bin/console user:disable post-only
```

```text
Entrer le mot de passe
Confirmer le mot de passe
Mot de passe modifié avec succès.
```

`runuser` lance la console sous l'utilisateur d'Apache, pour que les fichiers qu'elle crée lui appartiennent. À la connexion suivante, l'ancien mot de passe est refusé, et l'avertissement a disparu.

## Régler le fuseau horaire

Tant qu'on ne lui en donne pas, GLPI affiche les dates en UTC, une heure plus tôt qu'en France en hiver. Les fuseaux étant chargés dans MariaDB, on lui donne celui de Paris, toujours depuis `/var/www/glpi` :

```bash
runuser -u www-data -- php bin/console config:set timezone Europe/Paris
```

## Exécuter les actions automatiques

GLPI a des actions automatiques : envoi des notifications par e-mail, nettoyages, alertes… Par défaut, la plupart sont déclenchées par la navigation des utilisateurs (mode « GLPI ») : sans visite, elles attendent. On les confie à une tâche planifiée du système, qui lance `front/cron.php` chaque minute :

```bash
echo '* * * * * www-data /usr/bin/php /var/www/glpi/front/cron.php' > /etc/cron.d/glpi
```

Cette tâche n'exécute que les actions en mode « CLI », une vingtaine sur 51. Pour y passer les autres, *Configuration* → *Actions automatiques* : on affiche toutes les actions sur une page (menu « lignes / pages », en bas de la liste), on les sélectionne avec la case d'en-tête, puis **Actions** → **Modifier** → *Mode d'exécution* → **CLI** → **Envoyer**.

![Modification en masse des actions automatiques : champ Mode d'exécution réglé sur CLI](./images/glpi-05.png)

L'avertissement « Les actions automatiques peuvent ne pas s'exécuter comme prévu », en tête de la liste, disparaît alors.

## Inventorier les postes

### Activer l'inventaire

*Administration* → *Inventaire*. GLPI 12 range cette page parmi ses « zones sensibles » : il redemande le mot de passe avant de l'ouvrir. On active **Inventaire activé**, puis on choisit comment les agents s'authentifient, un réglage obligatoire :

- **OAuth - Identifiants du Client** : les agents reçoivent l'identifiant et le secret d'un client OAuth, créé dans *Configuration* → *Clients OAuth*, avec l'autorisation « Client credentials » et la portée `inventory` ;
- **Authentification basique** : un identifiant et un mot de passe communs à tous les agents ;
- **Aucun** : n'importe quelle machine peut envoyer des inventaires, ce que GLPI déconseille.

On prend l'authentification basique, que l'installateur Linux de l'agent sait configurer : identifiant `agent`, un mot de passe solide, puis **Sauvegarder**.

![Configuration de l'inventaire : inventaire activé, authentification basique avec l'identifiant agent](./images/glpi-06.png)

La même page règle ce que l'agent remonte, et la fréquence des inventaires : 24 heures par défaut.

### Installer l'agent sous Linux

Sur chaque poste Linux, on télécharge l'installateur de GLPI Agent, 1.21 à l'heure où l'article est écrit (voir la [page des versions](https://github.com/glpi-project/glpi-agent/releases)), puis on le lance avec l'adresse de GLPI et le compte des agents :

```bash
cd /tmp
wget https://github.com/glpi-project/glpi-agent/releases/download/1.21/glpi-agent-1.21-linux-installer.pl
perl glpi-agent-1.21-linux-installer.pl --server=http://192.168.219.138/ --user=agent --password=mot_de_passe --runnow
```

L'installateur ajoute les paquets de l'agent, écrit sa configuration, active son service et, avec `--runnow`, lance un premier inventaire :

```text
Installing glpi-agent v1.21...
Applying configuration...
Enabling glpi-agent service...
Asking service to run inventory now as requested...
```

L'adresse est celle de GLPI. S'il est servi dans un sous-dossier, on l'ajoute : `http://serveur/glpi/`.

La configuration est écrite dans `/etc/glpi-agent/conf.d/00-install.cfg`, avec le mot de passe en clair, dans un fichier lisible par tous. Le service tourne en root : on réserve le fichier à root.

```bash
chmod 600 /etc/glpi-agent/conf.d/00-install.cfg
```

L'agent renvoie ensuite un inventaire à intervalles réguliers, réglés par la fréquence d'inventaire de GLPI. Pour en envoyer un tout de suite :

```bash
glpi-agent --force
```

```text
[info] sending contact request to server0
[info] running task Inventory
[info] New inventory from debian-2026-12-10-20-03-39 for server0
```

### Installer l'agent sous Windows

Sous Windows, l'installateur `GLPI-Agent-1.21-x64.msi`, sur la même page des versions, demande les mêmes informations. Pour l'installer sans assistant, la documentation de l'agent déconseille PowerShell : on passe par une invite de commandes ouverte en administrateur.

```bat
msiexec /i GLPI-Agent-1.21-x64.msi /quiet SERVER=http://192.168.219.138/ USER=agent PASSWORD=mot_de_passe RUNNOW=1
```

## Vérifier

Le poste apparaît dans *Parc* → *Ordinateurs*, avec son fabricant, son numéro de série, son système et la date de sa dernière modification :

![Liste des ordinateurs de GLPI : la machine debian, sous Debian GNU/Linux 13](./images/glpi-07.png)

Sa fiche regroupe ce que l'agent a relevé : système d'exploitation, composants, volumes, logiciels, ports réseau…

![Fiche de l'ordinateur debian : 56 composants, 661 logiciels, 2 ports réseau](./images/glpi-08.png)

> **HTTPS** : en HTTP, le mot de passe des agents et celui des utilisateurs circulent en clair sur le réseau. En production, on sert GLPI en HTTPS, par exemple avec un certificat Let's Encrypt, comme dans l'article [WordPress sur Debian](/blog/systeme/webserver/wordpress-apache/), puis on active `session.cookie_secure`.

GLPI est en place : l'interface répond à la racine du serveur, ses actions automatiques tournent chaque minute, et chaque poste équipé de l'agent remonte son inventaire tout seul.
