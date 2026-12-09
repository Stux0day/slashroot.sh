---
title: 'Installer Apache et masquer sa version'
description: "Installer Apache sur Debian 13 et masquer sa version : installation, en-tête Server et signature des pages d'erreur, réglages ServerTokens et ServerSignature, vérification avec curl."
pubDate: 'Aug 14 2026'
updatedDate: 'Dec 09 2026'
---

Apache est un serveur web libre, fourni sous Debian par le paquet `apache2`. Par défaut, il annonce sa version et le système dans chacune de ses réponses : une indication précieuse pour qui cherche une faille connue de cette version. On l'installe ici sur Debian 13, puis on masque ces informations.

## Installer Apache

On installe Apache, ainsi que `curl` pour les vérifications :

```bash
apt install apache2 curl
```

Le service démarre aussitôt. On vérifie qu'il tourne (`active (running)`) :

```bash
systemctl status apache2
```

## Ce qu'Apache dévoile

`curl -I` affiche les en-têtes de la réponse :

```bash
curl -I http://localhost
```

Apache répond, et son en-tête `Server` donne sa version et le système :

```text
HTTP/1.1 200 OK
…
Server: Apache/2.4.71 (Debian)
```

Il les répète en bas de ses pages d'erreur, par exemple pour une page inexistante :

```bash
curl http://localhost/page-inexistante
```

```text
<address>Apache/2.4.71 (Debian) Server at localhost Port 80</address>
```

## Masquer la version

Ces deux comportements se règlent dans `/etc/apache2/conf-available/security.conf`, activé par un lien dans `/etc/apache2/conf-enabled/`. Debian y met `ServerTokens OS` et `ServerSignature On`.

```bash
nano /etc/apache2/conf-available/security.conf
```

On remplace ces deux lignes actives, sans `#`, par :

```apache
ServerTokens Prod
ServerSignature Off
```

- `ServerTokens Prod` : l'en-tête `Server` ne donne plus que le nom du logiciel ;
- `ServerSignature Off` : les pages d'erreur ne portent plus de signature.

On vérifie la syntaxe de la configuration, qui doit afficher `Syntax OK`, puis on recharge Apache :

```bash
apache2ctl configtest
systemctl reload apache2
```

## Vérifier

L'en-tête `Server` ne donne plus de version :

```bash
curl -I http://localhost
```

```text
HTTP/1.1 200 OK
…
Server: Apache
```

La page inexistante n'a plus de ligne de signature en bas :

```bash
curl http://localhost/page-inexistante
```

Le mot « Apache » reste : `ServerTokens Prod` ne peut pas le retirer. Il faudrait pour cela un module supplémentaire, mod_security, hors du sujet ici.

Apache est installé et ne dévoile plus ni sa version ni le système : il ne reste qu'à y déposer un site.
