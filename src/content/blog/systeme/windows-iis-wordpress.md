---
title: 'Héberger WordPress sur IIS'
description: "Installation de WordPress sur Windows Server 2022 avec IIS : rôle IIS et CGI, MySQL et base de données, PHP en FastCGI, site IIS, droits d'écriture et premier accès."
pubDate: 'Aug 14 2026'
updatedDate: 'Dec 09 2026'
---

WordPress est écrit en PHP et range ses contenus dans une base de données MySQL. Sous Windows Server 2022, c'est IIS, le serveur web de Microsoft, qui le sert, en faisant exécuter ses pages par PHP en FastCGI. On installe ici toute la pile sur un même serveur : le rôle IIS, MySQL, PHP, puis WordPress.

> **Versions** : les captures montrent MySQL 8.0.41 et PHP 8.4.4, sur le serveur `WIN-VDQD8RDN3QM`, d'adresse `192.168.68.128`. On adapte les versions, les chemins qui les contiennent et l'adresse IP à sa propre installation.

## Installer le rôle IIS

Dans le *Gestionnaire de serveur*, qui s'ouvre à la connexion, on choisit *Gérer* → *Ajouter des rôles et des fonctionnalités*. Après la page d'accueil de l'assistant, on garde **Installation basée sur un rôle ou une fonctionnalité**.

![Assistant d'ajout de rôles, installation basée sur un rôle ou une fonctionnalité](./images/windows-iis-wordpress-01.png)

Le serveur de destination est le seul du pool : `WIN-VDQD8RDN3QM`, en `192.168.68.128`.

![Choix du serveur de destination WIN-VDQD8RDN3QM](./images/windows-iis-wordpress-02.png)

Dans les rôles, on coche **Serveur Web (IIS)**. L'assistant propose d'ajouter la console de gestion IIS, qui va avec : *Ajouter des fonctionnalités*.

![Rôle Serveur Web (IIS) coché, ajout de la console de gestion IIS](./images/windows-iis-wordpress-03.png)

Les pages *Fonctionnalités* et *Rôle Web Server (IIS)* ne demandent rien.

![Page des fonctionnalités, sans changement](./images/windows-iis-wordpress-04.png)

![Présentation du rôle Serveur Web (IIS)](./images/windows-iis-wordpress-05.png)

Dans *Services de rôle*, on déroule *Développement d'applications* et on coche **CGI**. Ce service installe aussi le module FastCGI, par lequel IIS fera exécuter PHP. On termine avec *Suivant*, puis *Installer*.

![Service de rôle CGI coché sous Développement d'applications](./images/windows-iis-wordpress-06.png)

## Installer MySQL

MySQL stocke les contenus de WordPress : articles, pages, comptes et réglages. On télécharge *MySQL Installer*, l'installateur de la version Community, sur [dev.mysql.com/downloads/installer](https://dev.mysql.com/downloads/installer/).

> **MySQL 8.0** : c'est la dernière série fournie avec MySQL Installer, et elle ne reçoit plus de correctifs depuis avril 2026. Les versions suivantes, comme MySQL 8.4 LTS, s'installent avec leur propre paquet MSI et se configurent avec *MySQL Configurator*.

### Installer les produits

On choisit le type d'installation **Full**, qui installe, en plus du serveur, MySQL Workbench, MySQL Shell, MySQL Router, la documentation et des exemples. **Server only** suffirait à WordPress, et éviterait les écrans de MySQL Router et des exemples.

![MySQL Installer, type d'installation Full](./images/windows-iis-wordpress-07.png)

*Execute* installe les produits listés, ici en version 8.0.41. Une fois tous marqués *Complete*, *Next* passe à leur configuration, produit par produit.

![Produits MySQL 8.0.41 prêts à être installés](./images/windows-iis-wordpress-08.png)

![Produits MySQL installés](./images/windows-iis-wordpress-09.png)

![Produits MySQL à configurer](./images/windows-iis-wordpress-10.png)

### Configurer le serveur

*Type and Networking* : on garde le type **Development Computer**, qui réserve peu de mémoire à MySQL, et TCP/IP sur le port `3306`. La case *Open Windows Firewall ports for network access* ouvre ce port dans le pare-feu ; elle ne sert que si d'autres machines doivent joindre la base.

![Type de configuration Development Computer, TCP/IP sur le port 3306](./images/windows-iis-wordpress-11.png)

*Authentication Method* : on garde le chiffrement fort des mots de passe, recommandé. L'extension `mysqli` de PHP le prend en charge.

![Authentification par chiffrement fort des mots de passe](./images/windows-iis-wordpress-12.png)

*Accounts and Roles* : on choisit le mot de passe de `root`, l'administrateur de MySQL. Il resservira deux fois : pour les exemples, puis pour créer la base de WordPress. Inutile d'ajouter un utilisateur ici : celui de WordPress se crée plus loin, en SQL, avec des droits sur sa seule base.

![Mot de passe du compte root de MySQL](./images/windows-iis-wordpress-13.png)

*Windows Service* et *Server File Permissions* : on garde les réglages proposés. MySQL tourne comme un service Windows, `MySQL80`, lancé au démarrage du système, et seuls ce service et les administrateurs accèdent à son dossier de données.

![Service Windows MySQL80, lancé au démarrage du système](./images/windows-iis-wordpress-14.png)

![Droits sur le dossier des données de MySQL](./images/windows-iis-wordpress-15.png)

*Execute* applique la configuration. Chaque étape doit être cochée en vert ; *Finish* revient à la liste des produits.

![Étapes de configuration de MySQL Server, avant exécution](./images/windows-iis-wordpress-16.png)

![Configuration de MySQL Server terminée](./images/windows-iis-wordpress-17.png)

### MySQL Router et exemples

Avec **Full**, l'installateur passe ensuite à MySQL Router, qui répartit les connexions entre plusieurs serveurs MySQL (InnoDB Cluster) : inutile ici. On laisse sa case décochée, puis *Finish*.

![MySQL Server configuré, MySQL Router à configurer](./images/windows-iis-wordpress-18.png)

![Configuration de MySQL Router, sans InnoDB Cluster](./images/windows-iis-wordpress-19.png)

Pour les bases d'exemple, il demande le mot de passe de `root` : *Check* doit répondre « Connection succeeded ». *Next*, puis *Execute*, installent les exemples, ce qui termine l'installation.

![MySQL Router sans configuration nécessaire, exemples à configurer](./images/windows-iis-wordpress-20.png)

![Connexion réussie au serveur MySQL avec le compte root](./images/windows-iis-wordpress-21.png)

![Configuration des exemples, avant exécution](./images/windows-iis-wordpress-22.png)

## Créer la base de données

On ouvre *MySQL 8.0 Command Line Client*, dans le menu Démarrer. Il demande le mot de passe de `root`, puis affiche l'invite `mysql>`.

![MySQL 8.0 Command Line Client connecté en root](./images/windows-iis-wordpress-23.png)

On crée la base `wordpress`, puis l'utilisateur `user`, qui n'a de droits que sur elle. On remplace `mot_de_passe` par un mot de passe solide :

```sql
CREATE DATABASE wordpress;
CREATE USER 'user'@'localhost' IDENTIFIED BY 'mot_de_passe';
GRANT ALL PRIVILEGES ON wordpress.* TO 'user'@'localhost';
```

Chaque commande doit répondre `Query OK`.

`'user'@'localhost'` n'accepte que les connexions venues du serveur lui-même : c'est le cas de WordPress, servi par IIS sur la même machine. `'user'@'%'` ouvrirait le compte à toutes les adresses, alors que l'installateur a ouvert le port `3306` dans le pare-feu. Inutile d'ajouter `FLUSH PRIVILEGES` : `CREATE USER` et `GRANT` s'appliquent immédiatement.

## Installer PHP

IIS ne sait pas exécuter PHP lui-même : il confie les pages `.php` à `php-cgi.exe`, par FastCGI.

### Télécharger PHP

Sur [windows.php.net/download](https://windows.php.net/download/), on prend PHP 8.4, en version **x64 Non Thread Safe** (NTS), au format **Zip**. PHP recommande les versions NTS pour IIS en FastCGI ; les versions *Thread Safe* sont faites pour les serveurs qui chargent PHP comme module, comme Apache. PHP a besoin du « Visual C++ Redistributable » x64 de Microsoft, à installer d'abord s'il ne l'est pas déjà.

On extrait l'archive à la racine du disque, dans `C:\php-8.4.4`.

![Dossier php-8.4.4 à la racine du disque C:](./images/windows-iis-wordpress-24.png)

Pour lancer `php` depuis n'importe quelle invite de commande, on ajoute ce dossier au `Path` du système. On ouvre les propriétés système (`sysdm.cpl`, depuis *Exécuter*), onglet *Paramètres système avancés* → *Variables d'environnement…*. Dans *Variables système*, on sélectionne `Path`, *Modifier…*, puis *Nouveau* : `C:\php-8.4.4`.

![Ajout du dossier de PHP à la variable système Path](./images/windows-iis-wordpress-25.png)

### Configurer PHP

PHP lit ses réglages dans `php.ini`, qu'on crée à partir du modèle de production. Dans une nouvelle fenêtre PowerShell, ouverte après la modification du `Path` :

```powershell
Copy-Item C:\php-8.4.4\php.ini-production C:\php-8.4.4\php.ini
notepad C:\php-8.4.4\php.ini
```

On retire le `;` en tête des lignes suivantes, déjà présentes dans le fichier, en donnant à `extension_dir` le chemin complet du dossier des extensions :

```ini
extension_dir = "C:\php-8.4.4\ext"
extension=curl
extension=mbstring
extension=mysqli
extension=openssl
```

- `mysqli` : la connexion à MySQL, indispensable à WordPress ;
- `curl` et `openssl` : les connexions HTTPS de WordPress, pour ses mises à jour et l'installation d'extensions et de thèmes ;
- `mbstring` : le traitement du texte en UTF-8.

On vérifie que `php -v` affiche la version de PHP, et que `php -m` liste `curl`, `mbstring`, `mysqli` et `openssl` parmi les modules chargés :

```powershell
php -v
php -m
```

Si `php` refuse de démarrer en signalant une DLL manquante, c'est que le Visual C++ Redistributable n'est pas installé. Un avertissement `Unable to load dynamic library` signale plutôt une erreur dans `extension_dir`.

### Document par défaut

Quand on demande un dossier, `http://192.168.68.128/` par exemple, IIS renvoie le premier fichier présent de sa liste de documents par défaut. `index.php`, la page d'entrée de WordPress, n'y figure pas. Dans le Gestionnaire des services Internet (IIS), qu'ouvre la commande `inetmgr`, on sélectionne le serveur dans la colonne *Connexions*, puis *Document par défaut* → *Ajouter…* : `index.php`.

Réglé sur le serveur, ce document vaut pour tous les sites. La capture le montre sur le site `wordpress`, créé plus loin : le résultat est le même pour ce site.

![Ajout d'index.php aux documents par défaut](./images/windows-iis-wordpress-26.png)

## Installer WordPress

### Télécharger WordPress

On télécharge WordPress en français sur [fr.wordpress.org/download](https://fr.wordpress.org/download/), puis on extrait le dossier `wordpress` de l'archive dans `C:\inetpub\wwwroot`, créé par IIS.

![Dossier wordpress extrait dans le dossier wwwroot d'IIS](./images/windows-iis-wordpress-27.png)

### Relier WordPress à la base

WordPress lit les paramètres de sa base dans `wp-config.php`, qu'on crée à partir du modèle fourni :

```powershell
Copy-Item C:\inetpub\wwwroot\wordpress\wp-config-sample.php C:\inetpub\wwwroot\wordpress\wp-config.php
notepad C:\inetpub\wwwroot\wordpress\wp-config.php
```

On y renseigne la base et l'utilisateur créés plus haut :

```php
define( 'DB_NAME', 'wordpress' );
define( 'DB_USER', 'user' );
define( 'DB_PASSWORD', 'mot_de_passe' );
define( 'DB_HOST', 'localhost' );
```

La capture, prise dans Visual Studio Code, met dans `DB_HOST` l'adresse du serveur, `192.168.68.128`, et dans `DB_PASSWORD` l'ancien mot de passe `root`. Avec le compte `'user'@'localhost'`, il faut `localhost` : une connexion à `192.168.68.128` arriverait de cette adresse, et MySQL refuserait le compte.

![Paramètres de la base de données dans wp-config.php](./images/windows-iis-wordpress-28.png)

Plus bas, on remplace les clés de sécurité (`AUTH_KEY`, `SECURE_AUTH_KEY`…) par celles que génère [api.wordpress.org/secret-key/1.1/salt](https://api.wordpress.org/secret-key/1.1/salt/), comme l'indique le commentaire du fichier.

## Configurer IIS

### Associer PHP à IIS

Dans le Gestionnaire des services Internet (IIS), on sélectionne le serveur, puis *Mappages de gestionnaires* → *Ajouter un mappage de modules…* :

- chemin des requêtes : `*.php` ;
- module : `FastCgiModule` ;
- exécutable : `C:\php-8.4.4\php-cgi.exe` ;
- nom : `PHP`.

Dans *Restrictions des demandes…*, on n'appelle le gestionnaire que si la requête correspond à un **Fichier** : IIS ne confie alors à PHP que des fichiers `.php` qui existent. À la validation, IIS propose de créer l'application FastCGI qui va avec : on accepte. Elle apparaît dans *Paramètres FastCGI*, au niveau du serveur.

![Application FastCGI php-cgi.exe dans les paramètres FastCGI du serveur](./images/windows-iis-wordpress-29.png)

La capture y montre aussi `php.exe`, qui ne sert à rien : seul `php-cgi.exe` parle FastCGI. Dans *Mappages de gestionnaires*, le mappage `PHP` envoie désormais les fichiers `*.php` au module `FastCgiModule`.

![Mappage de gestionnaire PHP : fichiers .php vers FastCgiModule](./images/windows-iis-wordpress-30.png)

### Créer le site

WordPress a son propre site dans IIS. Dans la colonne *Connexions*, clic droit sur *Sites* → *Ajouter un site Web…* :

- nom du site : `wordpress` ;
- chemin physique : `C:\inetpub\wwwroot\wordpress` ;
- liaison : `http`, adresse IP `192.168.68.128`, port `80`.

Le *Default Web Site* répond déjà sur le port 80 de toutes les adresses (`*`) : en liant le site `wordpress` à l'adresse du serveur, on lui donne les requêtes qui arrivent sur cette adresse. *Liaisons…*, dans le volet *Actions*, montre ici une seconde liaison, avec le nom d'hôte `wordpress.overcomputing.com` : elle permet de joindre le site par un nom de domaine, une fois ce nom déclaré dans le DNS.

![Liaisons du site wordpress : adresse 192.168.68.128 et nom d'hôte, port 80](./images/windows-iis-wordpress-31.png)

### Droits d'écriture

WordPress écrit dans son dossier : images envoyées, extensions, thèmes et mises à jour. IIS a créé avec le site un pool d'applications du même nom ; PHP s'exécute sous son identité, qu'IIS rattache au groupe `IIS_IUSRS`. C'est donc ce groupe qui doit pouvoir modifier le dossier. Dans les propriétés de `C:\inetpub\wwwroot\wordpress`, onglet *Sécurité* → *Modifier…*, on sélectionne `IIS_IUSRS` et on coche **Modification** dans la colonne *Autoriser*.

Les captures donnent ces droits d'abord à `IUSR`, le compte sous lequel IIS sert les visiteurs anonymes, puis à `IIS_IUSRS`, en cochant *Contrôle total*. C'est plus que nécessaire : *Contrôle total* permet aussi de changer les autorisations du dossier, et `IUSR` n'a pas besoin d'y écrire.

![Autorisations du compte IUSR sur le dossier wordpress](./images/windows-iis-wordpress-32.png)

![Autorisations du groupe IIS_IUSRS sur le dossier wordpress](./images/windows-iis-wordpress-33.png)

## Premier accès

Depuis un navigateur, on ouvre l'adresse du site, `http://192.168.68.128/`. WordPress retient l'adresse utilisée à l'installation comme adresse du site : on passe donc par celle que l'on gardera. On évite par exemple `http://localhost/wordpress/` : le dossier est aussi visible depuis le *Default Web Site*, et WordPress retiendrait cette adresse.

`wp-config.php` étant déjà rempli, WordPress ne redemande pas les paramètres de la base : il passe directement au titre du site et au compte administrateur (identifiant, mot de passe, adresse e-mail). *Installer WordPress* crée ses tables dans la base `wordpress`. Si une erreur de connexion à la base s'affiche à la place, on revérifie les quatre valeurs de `wp-config.php`.

On se connecte ensuite à l'administration, sur `http://192.168.68.128/wp-admin/`. *Outils* → *Santé du site* signale les modules PHP recommandés qui manquent encore. Pour en activer d'autres, on les décommente dans `php.ini`, puis on redémarre IIS, pour que PHP relise ses réglages :

```powershell
iisreset
```

L'installation est terminée : on dispose d'un WordPress servi par IIS, avec PHP en FastCGI et sa base MySQL sur le même serveur, prêt à recevoir ses contenus. Pour des permaliens sans `index.php` dans l'adresse des articles, il faudra encore ajouter à IIS le module URL Rewrite, qui s'installe à part.
