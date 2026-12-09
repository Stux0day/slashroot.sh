---
title: 'Installer WordPress sur Debian'
description: "Installer WordPress sur Debian 13 avec Apache, PHP et MariaDB, terminer l'installation dans le navigateur, puis passer en HTTPS avec un certificat auto-signé ou Let's Encrypt."
pubDate: 'Jan 28 2025'
updatedDate: 'Dec 09 2026'
---

WordPress est le gestionnaire de contenu (CMS) le plus répandu : un site écrit en PHP, qui range ses pages, articles et réglages dans une base MySQL ou MariaDB, et s'enrichit de thèmes et d'extensions. Cet article l'installe sur Debian 13, avec Apache, PHP 8.4 et MariaDB, puis le passe en HTTPS : avec un certificat auto-signé pour un réseau interne, ou un certificat Let's Encrypt pour un site public. Le serveur a pour adresse `192.168.1.10`.

## Installer les paquets

On installe Apache, MariaDB, PHP et les extensions qu'utilise WordPress :

```bash
apt install apache2 mariadb-server libapache2-mod-php php-mysql php-curl php-gd php-intl php-mbstring php-xml php-zip php-imagick unzip
```

- `libapache2-mod-php` : PHP, exécuté par Apache lui-même ;
- `php-mysql` : la connexion à MariaDB ;
- `php-curl`, `php-gd`, `php-intl`, `php-mbstring`, `php-xml`, `php-zip`, `php-imagick` : les extensions que WordPress recommande, pour ses téléchargements, ses images, ses traductions et les archives de ses extensions ;
- `unzip` : pour extraire l'archive de WordPress.

Sous Debian, Apache et MariaDB démarrent dès leur installation, et sont déjà activés au démarrage de la machine (`enabled`) :

```bash
systemctl is-enabled apache2 mariadb
```

Depuis un navigateur, `http://192.168.1.10` affiche la page par défaut d'Apache ; `ip -br a` donne l'adresse du serveur.

## Créer la base de données

On ouvre la console de MariaDB ; sous Debian, root s'y connecte sans mot de passe depuis le compte root du système :

```bash
mariadb
```

On crée la base `wordpress` et l'utilisateur `wordpress`, qui n'a de droits que sur elle et ne se connecte que depuis la machine elle-même. On remplace `mot_de_passe` par un mot de passe solide.

```sql
CREATE DATABASE wordpress;
CREATE USER 'wordpress'@'localhost' IDENTIFIED BY 'mot_de_passe';
GRANT ALL PRIVILEGES ON wordpress.* TO 'wordpress'@'localhost';
EXIT;
```

## Télécharger WordPress

On télécharge la dernière version, on l'extrait dans `/var/www`, ce qui crée le dossier `/var/www/wordpress`, puis on en donne la propriété à `www-data`, l'utilisateur d'Apache : WordPress doit pouvoir y écrire sa configuration, ses mises à jour et les fichiers envoyés.

```bash
cd /tmp
wget https://wordpress.org/latest.zip
unzip latest.zip -d /var/www/
chown -R www-data:www-data /var/www/wordpress
```

## Configurer Apache

On crée l'hôte virtuel du site :

```bash
nano /etc/apache2/sites-available/wordpress.conf
```

On y met :

```apache
<VirtualHost *:80>
    ServerName overcomputing.net
    DocumentRoot /var/www/wordpress

    <Directory /var/www/wordpress>
        AllowOverride All
    </Directory>

    ErrorLog ${APACHE_LOG_DIR}/wordpress-error.log
    CustomLog ${APACHE_LOG_DIR}/wordpress-access.log combined
</VirtualHost>
```

- `ServerName` : le nom du site, dont certbot aura besoin plus loin ;
- `DocumentRoot` : le dossier de WordPress ;
- `AllowOverride All` : autorise le fichier `.htaccess` de WordPress, qui réécrit les adresses des pages (les « permaliens »), avec le module `rewrite`.

On active le module `rewrite`, on remplace le site par défaut d'Apache par celui-ci, puis on redémarre Apache. Le dossier `/var/www/html`, qui contenait la page par défaut, ne sert plus.

```bash
a2enmod rewrite
a2dissite 000-default.conf
a2ensite wordpress.conf
systemctl restart apache2
rm -rf /var/www/html
```

## Terminer l'installation dans le navigateur

On ouvre `http://192.168.1.10`. L'assistant de WordPress démarre :

1. on choisit la langue, **Français** ;
2. **C'est parti !** : WordPress demande les informations de la base ;
3. nom de la base de données `wordpress`, identifiant `wordpress`, son mot de passe, adresse de la base de données `localhost`, préfixe des tables `wp_` ;
4. **Lancer l'installation** : WordPress écrit lui-même son fichier `wp-config.php` ;
5. le titre du site, l'identifiant et le mot de passe de l'administrateur, son adresse e-mail, puis **Installer WordPress**.

L'administration du site se trouve ensuite sous `/wp-admin`.

## Passer en HTTPS

Deux façons d'obtenir un certificat : auto-signé, pour un site interne, ou Let's Encrypt, gratuit et reconnu par les navigateurs, pour un site public.

### Avec un certificat auto-signé

Un certificat auto-signé chiffre les échanges, mais aucune autorité ne l'a signé : le navigateur affiche un avertissement, qu'on accepte une fois (*Paramètres avancés* → *Continuer vers le site*). Pour un réseau interne, seul le chiffrement compte.

On active le module SSL d'Apache, puis on génère le certificat et sa clé, valables un an :

```bash
a2enmod ssl
openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout /etc/ssl/private/overcomputing.net.key -out /etc/ssl/certs/overcomputing.net.crt
```

`openssl` pose une série de questions. La plus importante est `Common Name` : le nom complet par lequel on appellera le site.

```text
Country Name (2 letter code) [AU]:FR
State or Province Name (full name) [Some-State]:France
Locality Name (eg, city) []:Lille
Organization Name (eg, company) [Internet Widgits Pty Ltd]:Over Computing
Organizational Unit Name (eg, section) []:DSI
Common Name (e.g. server FQDN or YOUR name) []:overcomputing.net
Email Address []:flynn@overcomputing.net
```

On crée l'hôte virtuel HTTPS :

```bash
nano /etc/apache2/sites-available/wordpress-ssl.conf
```

On y met :

```apache
<VirtualHost *:443>
    ServerName overcomputing.net
    DocumentRoot /var/www/wordpress

    <Directory /var/www/wordpress>
        AllowOverride All
    </Directory>

    SSLEngine on
    SSLCertificateFile /etc/ssl/certs/overcomputing.net.crt
    SSLCertificateKeyFile /etc/ssl/private/overcomputing.net.key

    ErrorLog ${APACHE_LOG_DIR}/wordpress-error.log
    CustomLog ${APACHE_LOG_DIR}/wordpress-access.log combined
</VirtualHost>
```

Puis on l'active et on redémarre Apache :

```bash
a2ensite wordpress-ssl.conf
systemctl restart apache2
```

### Avec Let's Encrypt

Let's Encrypt vérifie que l'on contrôle le domaine : le nom (`overcomputing.net`) doit pointer vers le serveur, et le port 80 doit être joignable depuis Internet. On installe certbot et son module pour Apache, puis on le lance :

```bash
apt install certbot python3-certbot-apache
certbot --apache
```

certbot demande une adresse e-mail, l'acceptation des conditions d'utilisation et le domaine, qu'il trouve dans le `ServerName` de l'hôte virtuel. Il obtient le certificat, l'installe dans un nouvel hôte virtuel HTTPS, et programme son renouvellement automatique. On vérifie que le renouvellement fonctionne :

```bash
certbot renew --dry-run
```

### Mettre WordPress à l'adresse HTTPS

WordPress a retenu l'adresse utilisée pendant l'installation, en `http://`. Dans *Réglages* → *Général*, on passe **Adresse web de WordPress (URL)** et **Adresse web du site (URL)** en `https://`, puis on enregistre.

## Rediriger HTTP vers HTTPS

Il reste à envoyer vers le HTTPS les visiteurs qui arrivent en HTTP. Si certbot a déjà ajouté une redirection à l'hôte virtuel, c'est fait. Sinon, on ajoute ces trois lignes dans le bloc `<VirtualHost *:80>` de `/etc/apache2/sites-available/wordpress.conf` :

```apache
RewriteEngine On
RewriteCond %{HTTPS} !on
RewriteRule (.*) https://%{HTTP_HOST}%{REQUEST_URI} [R=301,L]
```

Le module `rewrite` est déjà actif ; on recharge la configuration :

```bash
systemctl reload apache2
```

Une requête en HTTP doit maintenant recevoir une redirection permanente (`301 Moved Permanently`), avec l'adresse HTTPS dans l'en-tête `Location` :

```bash
curl -I http://192.168.1.10
```

WordPress est installé, servi en HTTPS, et les visiteurs qui arrivent en HTTP sont redirigés : il ne reste qu'à choisir un thème et à écrire.
