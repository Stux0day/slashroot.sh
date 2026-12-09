---
title: 'Générer un certificat auto-signé'
description: "Générer un certificat auto-signé sur Debian avec make-ssl-cert : paquet ssl-cert, certificat snakeoil, nom et date d'expiration, régénération, test avec Apache."
pubDate: 'Aug 14 2026'
updatedDate: 'Dec 09 2026'
ordre: '100'
---

Un certificat auto-signé permet de tester un service en HTTPS : il chiffre la connexion, mais aucune autorité de certification ne l'a signé. Sous Debian, le paquet `ssl-cert` en fournit un tout prêt, le certificat « snakeoil », ainsi que la commande `make-ssl-cert` pour le régénérer.

## Installer ssl-cert

`make-ssl-cert` vient du paquet `ssl-cert`, souvent déjà présent : Apache le recommande.

```bash
apt install ssl-cert
```

## Le certificat snakeoil

À son installation, le paquet génère déjà un certificat au nom de la machine :

- `/etc/ssl/certs/ssl-cert-snakeoil.pem` : le certificat ;
- `/etc/ssl/private/ssl-cert-snakeoil.key` : sa clé privée.

On lit le nom pour lequel il a été émis (`subject`) et sa date d'expiration (`notAfter`) :

```bash
openssl x509 -in /etc/ssl/certs/ssl-cert-snakeoil.pem -noout -subject -enddate
```

## Régénérer le certificat

Le certificat porte le nom qu'avait la machine quand il a été créé. Après un changement de nom, par exemple, on le régénère ; `--force-overwrite` remplace le certificat existant :

```bash
make-ssl-cert generate-default-snakeoil --force-overwrite
```

## Tester avec Apache

Sous Debian, le site HTTPS par défaut d'Apache, `/etc/apache2/sites-available/default-ssl.conf`, utilise déjà ce certificat. On active le module SSL et ce site, puis on recharge Apache :

```bash
a2enmod ssl
a2ensite default-ssl
systemctl reload apache2
```

En ouvrant le serveur en `https://`, le navigateur affiche un avertissement : aucune autorité n'a signé le certificat. La connexion est bien chiffrée, mais rien ne garantit au visiteur qu'il s'adresse au bon serveur.

Ce certificat est donc réservé aux tests. Pour un vrai site, on utilise un certificat Let's Encrypt, obtenu avec certbot : voir la partie « Avec Let's Encrypt » de l'article [WordPress sur Debian](/blog/systeme/webserver/wordpress-apache/).
