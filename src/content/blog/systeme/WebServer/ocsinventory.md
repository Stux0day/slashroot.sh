---
title: 'Installer OCS Inventory 3 sur Debian'
description: "Installer OCS Inventory 3.1 sur Debian 13 depuis le dépôt officiel : base PostgreSQL, serveur et console, réglages oubliés par la documentation, compte des agents, HTTPS, agents Linux et Windows, premier inventaire."
pubDate: 'Dec 10 2026'
---

OCS Inventory (*Open Computers and Software Inventory*) inventorie automatiquement un parc informatique : un agent installé sur chaque machine relève son matériel, ses logiciels et sa configuration réseau, puis les envoie à un serveur, qu'on consulte depuis une console web. Il sait aussi déployer des paquets et découvrir les équipements du réseau.

La version 3, sortie en octobre 2026, est une réécriture complète : le serveur est une API REST en Python (Django), la console une application web en Vue.js, et un même agent, écrit en Dart, tourne sous Linux, Windows et macOS. La branche 2.x (Perl, PHP et MariaDB, console `ocsreports`) passe en maintenance : elle recevra des correctifs de sécurité pendant cinq ans, et le serveur 3.x accepte encore ses agents.

Cet article installe OCS Inventory 3.1 sur Debian 13, depuis le dépôt officiel et avec une base PostgreSQL, le passe en HTTPS, puis installe l'agent sous Linux et sous Windows. Le serveur et l'agent Linux ont été vérifiés sur une machine virtuelle Debian 13, d'adresse `192.168.219.138`, jusqu'au premier inventaire et après redémarrage, puis en HTTPS ; la partie Windows suit la documentation officielle.

> **Trois réglages de plus que la documentation** : la clé de chiffrement, que l'installation ne génère pas, l'adresse de l'API, que la console ne devine pas, et l'attente du réseau, sans laquelle l'agent rate son inventaire au démarrage.

## Ce qu'il faut

- un serveur Debian 13. Le dépôt existe aussi pour Debian 12 et pour Ubuntu 22.04, 24.04 et 25.04 ;
- 2 processeurs, 4 Go de mémoire et 20 Go de disque au minimum, d'après la documentation ;
- une adresse IP fixe : c'est elle que contactent les agents ;
- un accès root, et un accès à Internet : l'installation télécharge les dépendances Python du serveur.

Le serveur répond sur deux ports : 80 pour la console (443 une fois en HTTPS), 8081 pour l'API, que contactent la console et les agents.

## Créer la base de données

OCS Inventory 3 range ses données dans PostgreSQL (version 17 ou plus) ou dans MySQL et MariaDB. On prend PostgreSQL, comme la documentation ; Debian 13 fournit la version 17, qui démarre dès son installation :

```bash
apt update
apt install postgresql
```

On ouvre la console de PostgreSQL avec son compte d'administration, `postgres` :

```bash
su - postgres -c psql
```

On crée l'utilisateur `ocsuser` et la base `ocsdb`, dont il est le propriétaire. On remplace `mot_de_passe` par un mot de passe solide :

```sql
CREATE USER ocsuser WITH PASSWORD 'mot_de_passe';
CREATE DATABASE ocsdb OWNER ocsuser;
```

Puis on quitte `psql` avec `\q`.

Depuis PostgreSQL 15, seul le propriétaire d'une base peut, par défaut, créer des tables dans son schéma `public` : faire d'`ocsuser` le propriétaire d'`ocsdb` lui donne tous les droits nécessaires, sans les `GRANT` de la documentation. La base est sur le serveur lui-même : Debian accepte déjà les connexions par mot de passe depuis `localhost`, il n'y a rien à ouvrir. Pour une base sur une autre machine, il faudrait régler `listen_addresses` dans `postgresql.conf` et ajouter une ligne à `pg_hba.conf`.

## Ajouter le dépôt d'OCS Inventory

On télécharge la clé qui signe les paquets d'OCS Inventory, puis on déclare le dépôt :

```bash
wget -qO /etc/apt/keyrings/ocsinventory.gpg https://deb-v3.ocsinventory-ng.org/repo-signing-key.gpg
echo "deb [signed-by=/etc/apt/keyrings/ocsinventory.gpg] https://deb-v3.ocsinventory-ng.org/ trixie main" > /etc/apt/sources.list.d/ocsinventory.list
apt update
```

- la clé est publiée au format binaire : `wget` suffit, sans passer par `gpg`, qui n'est pas installé sur une Debian minimale ;
- `signed-by` réserve la clé à ce seul dépôt. La documentation la place dans `/etc/apt/trusted.gpg.d/`, où elle vaudrait pour tous les dépôts ;
- `trixie` désigne Debian 13 ; pour Debian 12, on écrit `bookworm`.

`apt update` doit lister le dépôt : `https://deb-v3.ocsinventory-ng.org trixie InRelease`.

## Installer le serveur

```bash
apt install ocsinventory-server
```

`ocsinventory-server` réunit deux paquets :

- `ocsinventory-backend` : l'API, une application Django exécutée par uWSGI, derrière nginx sur le port 8081 ;
- `ocsinventory-frontend` : la console, des fichiers statiques servis par nginx sur le port 80.

Avec leurs dépendances, près de 90 paquets arrivent, dont nginx, uWSGI et `build-essential` : le backend crée un environnement Python dans `/usr/lib/ocsinventory-backend/venv`, et y installe Django et ses dépendances avec `pip`. L'installation prend moins d'une minute, et se termine par :

```text
= Please run the script '/usr/share/ocsinventory-backend/tools/configure-ocsinventory-backend.sh' to configure the application. =
= Then start automation tasks with: systemctl start ocsinventory-backend-automation.timer                                       =
```

## Configurer le serveur

### Relier le backend à la base

Le script de configuration demande le moteur et les paramètres de la base :

```bash
/usr/share/ocsinventory-backend/tools/configure-ocsinventory-backend.sh
```

```text
Removing default Nginx configuration...
Default Nginx configuration removed.
Select the database engine:

[1] PostgreSQL
[2] MySQL | MariaDB

Choose the database engine [1|2]: 1
Database engine configured for PostgreSQL.
Attempting to install the PostgreSQL Python library.
…
Successfully installed psycopg2-binary-2.9.13
Enter the database server host: localhost
Enter the database server port: 5432
Enter the database name: ocsdb
Enter the database username: ocsuser
Enter the database user password: mot_de_passe
Configuration completed!
Running database migrations now...
Database migrations applied successfully!
Restarting uWSGI and Nginx services...
uWSGI service restarted successfully.
Nginx service restarted successfully.
```

Le script retire le site par défaut de nginx, qui répondrait sinon sur le port 80 à la place de la console. Il installe le pilote PostgreSQL, écrit les paramètres de connexion dans `/usr/share/ocsinventory-backend/.env`, crée les tables, ainsi que le compte `admin` et les groupes de permissions, puis redémarre uWSGI et nginx. Le mot de passe s'affiche en clair pendant la saisie. Le journal de la création des tables est dans `/tmp/ocsinventory-backend-configuration.log`.

### Générer la clé de chiffrement

Le backend chiffre les secrets qu'il enregistre en base, comme le mot de passe de connexion à l'annuaire LDAP ou le secret d'une authentification unique OIDC, avec la clé `FIELD_ENCRYPTION_KEY` du fichier `.env`. La documentation la dit générée à l'installation, mais en version 3.1.0, `.env` garde une valeur d'exemple. La commande de vérification le signale :

```bash
cd /usr/share/ocsinventory-backend
runuser -u www-data -- /usr/lib/ocsinventory-backend/venv/bin/python manage.py encryption_key
```

```text
CommandError: FIELD_ENCRYPTION_KEY is not a valid Fernet key: the stored secrets can neither be read nor rotated. Restore the previous key, or generate a new one and set the secrets again.
```

`runuser` exécute `manage.py`, l'outil d'administration de Django, sous l'utilisateur du backend, `www-data`, avec le Python de son environnement. On génère une clé, puis on l'écrit dans `.env` :

```bash
KEY=$(runuser -u www-data -- /usr/lib/ocsinventory-backend/venv/bin/python manage.py encryption_key --generate)
sed -i "s|^FIELD_ENCRYPTION_KEY=.*|FIELD_ENCRYPTION_KEY='$KEY'|" /usr/share/ocsinventory-backend/.env
```

On garde une copie de cette clé en lieu sûr : sans elle, les secrets chiffrés seraient perdus.

### Indiquer l'adresse de la console

`FRONTEND_REDIRECT`, dans le même fichier, vaut `http://localhost:3000`, une adresse de développement. Le backend y renvoie le navigateur après une connexion par authentification unique (CAS, OIDC) et à la déconnexion. On y met l'adresse de la console, sans barre oblique finale :

```bash
sed -i "s|^FRONTEND_REDIRECT=.*|FRONTEND_REDIRECT='http://192.168.219.138'|" /usr/share/ocsinventory-backend/.env
```

### Protéger le fichier .env

`.env` contient le mot de passe de la base, la clé secrète de Django et la clé de chiffrement, mais le paquet l'installe lisible par tous (`644`). On le réserve à son propriétaire, `www-data`, et à son groupe :

```bash
chmod 640 /usr/share/ocsinventory-backend/.env
```

### Appliquer les réglages

On redémarre uWSGI, pour qu'il relise `.env`, et on démarre les tâches automatiques, que le paquet a activées sans les lancer. Elles s'exécutent chaque minute et déclenchent les actions planifiées dans la console (*Configurations* → *Actions automatisées*).

```bash
systemctl restart uwsgi
systemctl start ocsinventory-backend-automation.timer
```

La clé de chiffrement est maintenant valide. L'empreinte (*fingerprint*) diffère d'une installation à l'autre :

```bash
runuser -u www-data -- /usr/lib/ocsinventory-backend/venv/bin/python manage.py encryption_key
```

```text
fingerprint c6d2945747a12007
0 secret(s) readable, 0 unreadable
```

L'API répond, et refuse les requêtes sans authentification : c'est attendu.

```bash
wget -S -O /dev/null http://localhost:8081/ 2>&1 | grep HTTP/
```

```text
  HTTP/1.1 401 Unauthorized
```

### Indiquer l'adresse de l'API à la console

La console est une application qui s'exécute dans le navigateur du visiteur. Elle lit l'adresse de l'API dans `/usr/share/ocsinventory-frontend/config/config.json`, qui vaut par défaut `http://127.0.0.1/` : le navigateur cherche alors l'API sur le poste du visiteur, et la console n'affiche qu'une erreur.

![Console d'OCS Inventory qui ne joint pas l'API : « Oups, un problème est survenu »](./images/ocsinventory-01.png)

On y met l'adresse de l'API, sur le port 8081 :

```bash
nano /usr/share/ocsinventory-frontend/config/config.json
```

```json
{
  "BACKEND_API_ROUTE": "http://192.168.219.138:8081/"
}
```

La barre oblique finale est nécessaire : la console y colle directement les chemins de l'API. Le fichier est statique : il n'y a rien à redémarrer, et le paquet le conserve lors des mises à jour.

## Se connecter à la console

Depuis un navigateur, on ouvre `http://192.168.219.138/`. On se connecte avec le compte créé par le script de configuration : `admin`, mot de passe `admin`.

![Page de connexion de la console d'OCS Inventory, en français](./images/ocsinventory-02.png)

On change aussitôt ce mot de passe : icône en forme d'engrenage, en haut à droite → *Mon compte* → *Mot de passe* → **Sauvegarder**. À la connexion suivante, l'ancien mot de passe est refusé.

## Créer le compte des agents

En version 3, l'agent s'authentifie auprès de l'API avec un compte de la console. Son mot de passe est écrit dans la configuration de chaque machine inventoriée : ce compte ne doit avoir que les droits nécessaires. Le script de configuration a créé deux groupes prévus pour cela :

- `AgentInventory` : envoyer les inventaires (lire la configuration et les modèles d'inventaire, créer et mettre à jour les actifs, écrire les journaux) ;
- `AgentDeployment` : récupérer les actions de déploiement et en remonter les résultats.

*Gestion des utilisateurs* → *Utilisateurs* → **Ajouter un nouvel utilisateur**. On renseigne l'identifiant `agent`, un mot de passe, puis l'email, le prénom et le nom, obligatoires. On coche les groupes `AgentInventory` et `AgentDeployment`, et on laisse décochée la case **Utilisateur privilégié**, qui donne un accès sans restriction.

![Formulaire d'ajout d'utilisateur : compte agent, groupes AgentInventory et AgentDeployment cochés](./images/ocsinventory-03.png)

## Passer en HTTPS

En HTTP, les mots de passe de la console et celui du compte `agent` circulent en clair sur le réseau, comme les inventaires. OCS Inventory ne chiffre rien lui-même : nginx s'en charge, devant la console et devant l'API. On passe donc le serveur en HTTPS avant d'installer les agents.

Le certificat dépend de l'adresse du serveur :

- un nom de domaine public, joignable depuis Internet sur le port 80 : un certificat Let's Encrypt, gratuit et reconnu par les navigateurs comme par les agents, obtenu avec certbot (voir la partie « Avec Let's Encrypt » de l'article [WordPress sur Debian](/blog/systeme/webserver/wordpress-apache/), avec le module `python3-certbot-nginx`). On indique alors ses fichiers à la place de ceux créés ci-dessous ;
- un serveur interne, comme ici : un certificat signé par l'autorité de certification de l'entreprise s'il y en a une, sinon un certificat auto-signé.

### Créer un certificat auto-signé

```bash
openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout /etc/ssl/private/ocsinventory.key -out /etc/ssl/certs/ocsinventory.crt -subj "/CN=192.168.219.138" -addext "subjectAltName=IP:192.168.219.138"
```

- `-nodes` : une clé privée non chiffrée, pour que nginx démarre sans demander de phrase de passe. OpenSSL la crée lisible par root seul ;
- `-days 365` : valable un an ;
- `subjectAltName` : l'adresse par laquelle on joint le serveur. C'est ce champ que vérifient les navigateurs et les agents, et non le nom (`CN`). Pour un nom DNS, on écrit `DNS:ocs.exemple.lan`.

Le certificat, `/etc/ssl/certs/ocsinventory.crt`, n'a rien de secret : on le copiera sur les machines à inventorier. Seule la clé doit rester sur le serveur.

### Configurer nginx

Pour la console, le port 80 ne fera plus que rediriger vers HTTPS, et le site passe sur le port 443, avec le certificat. On ouvre son fichier :

```bash
nano /etc/nginx/sites-available/ocsinventory-frontend
```

Et on remplace son contenu par :

```nginx
server {
    listen 80;
    server_name _;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    server_name _;

    ssl_certificate /etc/ssl/certs/ocsinventory.crt;
    ssl_certificate_key /etc/ssl/private/ocsinventory.key;

    root /usr/share/ocsinventory-frontend;
    index index.html;

    access_log /var/log/ocsinventory-frontend/access.log;
    error_log /var/log/ocsinventory-frontend/error.log;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

L'API garde son port, 8081, mais n'y accepte plus que HTTPS :

```bash
nano /etc/nginx/sites-available/ocsinventory-backend
```

On y remplace la ligne `listen 8081;` par :

```nginx
    listen 8081 ssl;
    ssl_certificate /etc/ssl/certs/ocsinventory.crt;
    ssl_certificate_key /etc/ssl/private/ocsinventory.key;
```

La documentation place l'API sur le port 443, elle aussi, sous un nom de domaine distinct de celui de la console. Avec une seule adresse, garder le port 8081 est plus simple.

On vérifie la configuration, puis on recharge nginx :

```bash
nginx -t
systemctl reload nginx
```

Ces deux fichiers appartiennent aux paquets d'OCS Inventory : si une mise à jour les modifie, apt demande s'il faut garder la version installée. On la garde, avec la réponse par défaut, `N`.

### Passer les adresses en HTTPS

La console doit appeler l'API en `https://`. Dans `/usr/share/ocsinventory-frontend/config/config.json`, on écrit :

```json
{
  "BACKEND_API_ROUTE": "https://192.168.219.138:8081/"
}
```

Le backend, lui, renvoie le navigateur vers la console : on passe `FRONTEND_REDIRECT` en `https://`, puis on redémarre uWSGI :

```bash
sed -i "s|^FRONTEND_REDIRECT=.*|FRONTEND_REDIRECT='https://192.168.219.138'|" /usr/share/ocsinventory-backend/.env
systemctl restart uwsgi
```

L'API répond en HTTPS, en se présentant avec le certificat :

```bash
wget -S --ca-certificate=/etc/ssl/certs/ocsinventory.crt -O /dev/null https://192.168.219.138:8081/ 2>&1 | grep HTTP/
```

```text
  HTTP/1.1 401 Unauthorized
```

### Accepter le certificat dans le navigateur

À l'ouverture de `https://192.168.219.138/`, le navigateur avertit qu'aucune autorité connue n'a signé le certificat : on l'accepte (*Paramètres avancés* → *Continuer vers le site*). Edge et Chrome étendent cette exception à l'API, que la console appelle en arrière-plan sur le port 8081 ; Firefox, qui retient les exceptions port par port, la demande aussi pour l'API : on ouvre une fois `https://192.168.219.138:8081/` pour l'accepter, sinon la console ne joint pas l'API. Pour ne plus voir d'avertissement, on importe le certificat dans les autorités de certification racines de confiance des postes d'administration.

## Installer l'agent sous Linux

### Installer et configurer l'agent

Sur chaque machine Linux à inventorier, Debian ou Ubuntu en 64 bits, on copie d'abord le certificat du serveur au même endroit, par exemple avec `scp` et un compte du serveur :

```bash
scp utilisateur@192.168.219.138:/etc/ssl/certs/ocsinventory.crt /etc/ssl/certs/
```

On ajoute ensuite le dépôt d'OCS Inventory avec les trois commandes de la partie « Ajouter le dépôt », en adaptant le nom de la version (`trixie`, `bookworm`, `noble`…), puis on installe l'agent :

```bash
apt install ocsinventory-agent
```

Dans un terminal, le paquet lance un assistant. On lui donne l'adresse de l'API, le compte `agent` et le chemin du certificat, et on valide les autres questions avec Entrée :

```text
Enter server URL: https://192.168.219.138:8081
Enter username: agent
Enter password: mot_de_passe
Enter the data path. Please note: the directory must be dedicated to the OCS agent (leave empty if default, default is: /var/lib/ocsinventory-data):
Enter the log level (leave empty if default, default is: 3 = Info):
Do you want to enable logging to a file? ([y]/n)
Enter the log file path (leave empty if default, default is: /var/log/ocsinventory-agent/ocsinventory-agent.log):
Enter the certificate path (leave empty if none): /etc/ssl/certs/ocsinventory.crt
2026-12-10 20:47:37 Certificate file exists: /etc/ssl/certs/ocsinventory.crt
Should the agent be registered as a systemd service? ([y]/n)
Do you want the agent to run immediately after installation? ([y]/n)
```

- l'adresse est celle de l'API, en `https://` et sur le port 8081, et non celle de la console ;
- le mot de passe s'affiche en clair pendant la saisie ;
- l'assistant vérifie que le certificat est lisible ; l'agent s'y fiera pour joindre l'API. Avec un certificat Let's Encrypt, que le système reconnaît déjà, on laisse la réponse vide ;
- les réponses vides gardent les valeurs par défaut : données dans `/var/lib/ocsinventory-data`, journal dans `/var/log/ocsinventory-agent/`, un service systemd et un premier inventaire tout de suite.

L'assistant ne demande pas le mode : l'agent envoie ses inventaires au serveur, selon le modèle d'inventaire de son système (mode `1`). Il se termine par :

```text
2026-12-10 20:47:53 Running the agent now...
2026-12-10 20:48:06 Agent executed successfully.
2026-12-10 20:48:06 Installing systemd service...
…
2026-12-10 20:48:07 Service ocsinventory-agent started successfully.
```

L'agent envoie ensuite un inventaire au démarrage de son service, puis à la fréquence réglée sur le serveur : *Configurations* → *Configuration générale*, onglet *Agent*, 4 heures par défaut.

![Configuration générale, onglet Agent : fréquence d'inventaire de 4 heures](./images/ocsinventory-07.png)

Pour un déploiement en masse, sans assistant, on installe le paquet en mode non interactif, puis `ocsinventory-cli` écrit la configuration et envoie un premier inventaire. Le service, lui, est à activer :

```bash
DEBIAN_FRONTEND=noninteractive apt install -y ocsinventory-agent
ocsinventory-cli --overwrite_config true --url https://192.168.219.138:8081 --username agent --password mot_de_passe --mode 1 --certificate /etc/ssl/certs/ocsinventory.crt
systemctl enable --now ocsinventory-agent.service
```

`ocsinventory-cli` rend `0` même quand l'envoi échoue : c'est le journal de l'agent qui renseigne (voir « Vérifier le premier inventaire »). Sans le bon certificat, il affiche `CERTIFICATE_VERIFY_FAILED: self signed certificate`, puis `API is not available!`.

La documentation préfère une autre méthode : ajouter le certificat aux autorités de confiance du système, en le copiant dans `/usr/local/share/ca-certificates/` puis en lançant `update-ca-certificates`. L'agent l'accepte alors sans chemin de certificat, comme les autres programmes de la machine.

### Protéger la configuration

`/etc/ocsinventory-agent/config.json` contient le mot de passe du compte `agent` en clair, et il est lisible par tous. Le service tourne en root : on réserve le fichier à root.

```bash
chmod 600 /etc/ocsinventory-agent/config.json
```

### Attendre le réseau au démarrage

Le service de l'agent démarre après `network.target`, qui n'attend pas que la carte réseau ait reçu son adresse. Sur une Debian dont le réseau est configuré par `ifupdown` en DHCP, comme celle-ci, l'inventaire du démarrage échoue alors : le journal de l'agent affiche `Network is unreachable`, puis `API is not available!`, et l'agent ne réessaie qu'au bout de la fréquence d'inventaire, 4 heures par défaut.

On fait démarrer l'agent après `network-online.target`, la cible atteinte quand le réseau est configuré :

```bash
systemctl edit ocsinventory-agent
```

On ajoute, entre les deux lignes de commentaire indiquées par l'éditeur :

```ini
[Unit]
Wants=network-online.target
After=network-online.target
```

Encore faut-il que cette cible attende vraiment le réseau. Avec `ifupdown`, c'est le rôle du service `ifupdown-wait-online`, désactivé par défaut. Sa méthode par défaut se contente en plus de vérifier que l'interface est montée, sans attendre l'adresse distribuée par DHCP. On lui fait attendre une route par défaut, puis on l'active :

```bash
sed -i 's/^#\?WAIT_ONLINE_METHOD=.*/WAIT_ONLINE_METHOD=route/' /etc/default/networking
systemctl enable ifupdown-wait-online.service
```

Au redémarrage suivant, le démarrage attend la route quelques secondes, et le premier inventaire passe. Avec NetworkManager, sur un poste de travail, le service `NetworkManager-wait-online` remplit déjà ce rôle : la première étape suffit.

## Installer l'agent sous Windows

L'agent Windows se télécharge sur la [page des versions de l'agent](https://github.com/OCSInventory-NG/OCSInventory-Agent-Rework/releases), pour Windows 10 et 11 en 64 bits, sous deux formes : `OCSInventory-Agent-Setup-Windows-3.1.0.exe`, un assistant d'installation, et `OCSInventory-Agent-Setup-Windows-3.1.0.msi`, pour les outils de déploiement.

Avec un certificat auto-signé, la documentation recommande de l'ajouter aux autorités de certification racines de confiance de Windows : l'agent s'y fie alors sans autre réglage, et Edge comme Chrome cessent d'avertir sur ce poste. On copie le certificat sur la machine, puis, dans une invite de commandes ouverte en administrateur :

```bat
certutil -addstore Root ocsinventory.crt
```

L'assistant, en français, demande les mêmes informations que sous Linux : l'adresse de l'API, `https://192.168.219.138:8081`, le compte `agent` et son mot de passe, un certificat (inutile une fois celui-ci dans le magasin de Windows), le mode et le niveau de journalisation (on garde les valeurs par défaut), puis propose d'installer l'agent en service Windows.

Sans assistant, dans la même invite de commandes :

```bat
OCSInventory-Agent-Setup-Windows-3.1.0.exe /VERYSILENT /SUPPRESSMSGBOXES /NORESTART /URL=https://192.168.219.138:8081 /USERNAME=agent /PASSWORD=mot_de_passe /MODE=1 /SERVICE=1 /NOW=1
```

Ou, avec le paquet MSI :

```bat
msiexec /i OCSInventory-Agent-Setup-Windows-3.1.0.msi /qn OCS_URL=https://192.168.219.138:8081 OCS_USERNAME=agent OCS_PASSWORD=mot_de_passe
```

Les deux acceptent aussi le chemin d'un certificat, `/CERTIFICATE=` ou `OCS_CERTIFICATE=`, écrit avec des barres obliques (`C:/…`), comme tout chemin de la configuration. L'agent relit ce fichier à chaque exécution : il doit rester en place.

La configuration est écrite dans `C:\ProgramData\OCSInventory-Agent\config.json`. On vérifie le service dans PowerShell :

```powershell
Get-Service 'OCSInventory Agent'
```

## Vérifier le premier inventaire

Dans la console, *Inventaire* → *Actifs* liste la machine, avec son système, ses adresses IP et MAC, son numéro de série et la date de son dernier inventaire :

![Liste des actifs : la machine debian, Debian GNU/Linux 13, 192.168.219.138](./images/ocsinventory-04.png)

Sa fiche détaille le matériel, le réseau et les logiciels, avec la version de l'agent, 3.1.0, et le modèle d'inventaire appliqué, « Linux (Debian based) » :

![Fiche de l'actif debian : agent 3.1.0, modèle Linux (Debian based)](./images/ocsinventory-05.png)

Le tableau de bord compte les machines par système :

![Tableau de bord : un actif au total, sous Linux, contacté aujourd'hui](./images/ocsinventory-06.png)

Sur la machine, le journal de l'agent se termine par `Template inventory updated successfully`, puis `Agent process completed successfully` :

```bash
tail /var/log/ocsinventory-agent/ocsinventory-agent.log
```

Cette dernière ligne s'affiche même quand l'envoi échoue : c'est `API is not available!` qui signale un serveur injoignable ou un certificat refusé.

OCS Inventory 3 est en place : la console répond en HTTPS sur le port 443, l'API sur le port 8081, et chaque machine équipée de l'agent y envoie son inventaire toutes les 4 heures.
