---
title: 'Héberger Send, une alternative à WeTransfer'
description: "Héberger Send, le partage de fichiers chiffrés issu de Firefox Send : installation avec Node.js, service systemd, puis proxy inverse Apache en HTTPS."
pubDate: 'Jul 29 2026'
updatedDate: 'Dec 09 2026'
---

Send partage des fichiers par un lien qui expire après un nombre de téléchargements ou une durée choisis. Les fichiers sont chiffrés dans le navigateur avant l'envoi : le serveur ne voit jamais leur contenu, et la clé ne figure que dans le lien, après le `#`, que le navigateur n'envoie pas au serveur. C'est la suite de Firefox Send, le service de Mozilla arrêté en 2020, maintenue par Tim Visée. Cet article l'installe sur Debian avec Node.js, le fait tourner en service, puis le publie en HTTPS derrière Apache, à l'adresse `send.overcomputing.net`.

## Installer Send

On installe Git, Node.js et npm, puis on crée un utilisateur dédié, `send`, qui fera tourner l'application :

```bash
apt install git nodejs npm
adduser send
```

On passe sur ce compte, on récupère le code, on installe ses dépendances et on compile l'interface :

```bash
su - send
git clone https://gitlab.com/timvisee/send.git
cd send
npm install
npm run build
```

Send est développé pour une version de Node.js plus récente que celle de Debian 13 (20.19) : `npm` le signale par des avertissements `EBADENGINE`, sans bloquer l'installation. Si la compilation échoue, on installe une version plus récente de Node.js, depuis [nodejs.org](https://nodejs.org/).

On lance Send pour le tester :

```bash
npm run prod
```

Il répond sur le port 1443, en HTTP, à l'adresse IP du serveur :

![Page d'accueil de Send, servie en HTTP sur le port 1443](./images/send.png)

Le chiffrement passe par l'API Web Crypto des navigateurs, qui n'est disponible qu'en HTTPS (ou sur `localhost`) : pour envoyer des fichiers, il faut le proxy de la dernière partie. On arrête Send avec `Ctrl+C`, puis on revient au compte root :

```bash
exit
```

## Lancer Send en service

Lancé dans un terminal, Send s'arrête avec lui. Un service systemd le démarre avec la machine et le relance s'il s'arrête :

```bash
nano /etc/systemd/system/send.service
```

On y met :

```ini
[Unit]
Description=Send, partage de fichiers chiffrés
After=network.target

[Service]
User=send
WorkingDirectory=/home/send/send
Environment=BASE_URL=https://send.overcomputing.net
Environment=IP_ADDRESS=127.0.0.1
ExecStart=/usr/bin/npm run prod
Restart=always

[Install]
WantedBy=multi-user.target
```

- `BASE_URL` : l'adresse publique de Send, dont il se sert pour écrire les liens de partage. Sans elle, les liens pointeraient vers `https://send.example.com`, sa valeur par défaut ;
- `IP_ADDRESS` : Send n'écoute plus que sur la machine elle-même ; c'est Apache qui le publiera ;
- `Restart=always` : systemd le relance s'il s'arrête.

On recharge la liste des services, puis on active et démarre celui-ci ; il doit être `active (running)` :

```bash
systemctl daemon-reload
systemctl enable --now send.service
systemctl status send.service
```

> **Stockage** : sans serveur Redis, Send garde la liste des fichiers en mémoire, et les fichiers eux-mêmes dans un dossier temporaire tiré au hasard à chaque démarrage. Un redémarrage du service rend donc les liens déjà partagés inutilisables. Pour un usage durable, on lui adjoint Redis et un dossier fixe (variables `REDIS_HOST` et `FILE_DIR`, décrites dans la [documentation](https://github.com/timvisee/send/blob/master/docs/docker.md)).

## Publier Send en HTTPS

Apache reçoit les connexions HTTPS et les transmet à Send, sur le port 1443 de la machine : c'est un **proxy inverse**. Le nom `send.overcomputing.net` doit pointer vers le serveur : un enregistrement DNS, ou à défaut une ligne dans le fichier `hosts` du poste.

### Apache et ses modules

On installe Apache et l'on active les modules nécessaires :

```bash
apt install apache2
a2enmod ssl proxy proxy_http proxy_wstunnel rewrite headers
```

- `ssl` : le HTTPS ;
- `proxy` et `proxy_http` : la transmission des requêtes à Send ;
- `proxy_wstunnel` et `rewrite` : la transmission des WebSockets, par lesquels passent les envois de fichiers ;
- `headers` : l'en-tête qui indique à Send que la connexion d'origine était en HTTPS.

### Le certificat

On génère un certificat auto-signé, valable un an, avec sa clé, que seul root peut lire :

```bash
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout /etc/ssl/private/send.key \
  -out /etc/ssl/certs/send.crt \
  -subj "/CN=send.overcomputing.net"
chmod 600 /etc/ssl/private/send.key
```

Le navigateur l'acceptera après un avertissement, puisqu'aucune autorité ne l'a signé. Pour un site public, on obtient plutôt un certificat Let's Encrypt avec certbot, comme dans l'article [WordPress sur Debian](/blog/systeme/webserver/wordpress-apache/).

### L'hôte virtuel

On désactive le site par défaut d'Apache, puis on crée celui de Send :

```bash
a2dissite 000-default.conf
nano /etc/apache2/sites-available/send.conf
```

On y met :

```apache
<VirtualHost *:80>
    ServerName send.overcomputing.net
    Redirect permanent / https://send.overcomputing.net/
</VirtualHost>

<VirtualHost *:443>
    ServerName send.overcomputing.net
    ServerSignature Off

    SSLEngine on
    SSLCertificateFile /etc/ssl/certs/send.crt
    SSLCertificateKeyFile /etc/ssl/private/send.key

    ProxyPreserveHost On
    RequestHeader set X-Forwarded-Proto https

    RewriteEngine On
    RewriteCond %{HTTP:Upgrade} =websocket [NC]
    RewriteRule /(.*) ws://127.0.0.1:1443/$1 [P,L]

    ProxyPass / http://127.0.0.1:1443/
    ProxyPassReverse / http://127.0.0.1:1443/

    ErrorLog ${APACHE_LOG_DIR}/send-error.log
    CustomLog ${APACHE_LOG_DIR}/send-access.log combined
</VirtualHost>
```

- le premier bloc renvoie toute visite en HTTP vers l'adresse HTTPS ;
- `RewriteRule … [P]` : les connexions WebSocket partent vers Send en `ws://` ;
- `ProxyPass` et `ProxyPassReverse` : tout le reste est transmis à Send, et ses réponses réécrites à l'adresse publique ;
- `ErrorLog` et `CustomLog` : les journaux, dans `/var/log/apache2/`. Le chemin `/var/log/httpd/`, qu'on trouve dans les exemples pour Red Hat, n'existe pas sous Debian, et Apache refuserait de démarrer.

On active le site, on vérifie la configuration (`Syntax OK`), puis on redémarre Apache pour charger les nouveaux modules :

```bash
a2ensite send.conf
apache2ctl configtest
systemctl restart apache2
```

## Vérifier

On ouvre `https://send.overcomputing.net`, on accepte l'avertissement du certificat, puis on envoie un fichier. Le lien de partage commence par `https://send.overcomputing.net/download/` : c'est `BASE_URL` qui le construit. Ouvert dans une fenêtre de navigation privée, il télécharge et déchiffre le fichier.

Send est en ligne : un service de partage de fichiers chiffrés, hébergé chez soi, joignable en HTTPS, dont les liens expirent tout seuls.
