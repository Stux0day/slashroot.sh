// Contenu éditorial séparé de la présentation.
// C'est ici que tu modifies le site au quotidien, sans toucher au balisage.

export interface LigneConf {
  cle: string;
  valeur: string;
  lien?: string;
}

export interface Travail {
  titre: string;
  resume: string;
  tags: string[];
}

/** Nom du site : affiché dans la barre du haut, à droite du logo, et repris
 *  dans le titre des pages d'articles et le flux RSS (SITE_TITLE, voir
 *  src/consts.ts). C'est un nom de domaine : sa casse est conservée telle
 *  quelle. À reporter à la main dans public/site.webmanifest, qui ne peut pas
 *  l'importer. */
export const nomDuSite = 'slashroot.sh';

/** Dossiers de la barre supérieure.
 *  `id` = nom du répertoire dans src/content/blog/ (sans accent ni majuscule,
 *  il finit dans l'URL). `libelle` = ce qui s'affiche.
 *  L'ordre de cette liste est celui de la barre. Un dossier créé sur le disque
 *  mais absent d'ici reste publié et s'ajoute à la fin. */
export const dossiers: { id: string; libelle: string }[] = [
  { id: 'os', libelle: '_OS' },
  { id: 'systeme', libelle: '_SYSTÈMES' },
  { id: 'reseaux', libelle: '_RÉSEAUX' },
  { id: 'devs', libelle: '_DÉVS' },
  { id: 'divers', libelle: '_DIVERS' },
];

/** Fond animé de la page d'accueil, sur téléphone. Une seule valeur à
 *  changer pour passer de l'un à l'autre :
 *    'motos'    course de motos de lumière, façon Tron : elles parcourent la
 *               page, tirent un mur de lumière derrière elles et tournent à
 *               angle droit sur les éléments ;
 *    'aucun'    pas de course ni de traînée, le filet du hero reste fixe.
 *  Les animations vivent dans src/components/fonds/. */
export const fondAnime: 'motos' | 'aucun' = 'aucun';

/** Penseur de l'accueil, sur téléphone : le personnage ASCII qui remplace le
 *  journal et montre ses pensées. Une seule valeur à changer :
 *    'affiche'  l’Oncle Sam de « I WANT YOU » pointe le lecteur du doigt ;
 *               la pensée s’imprime dans son haut-de-forme étoilé ;
 *    'capuche'  un hacker à capuche ; la pensée, encodée en base64, fait
 *               l'ombre sous le bord de la capuche ;
 *    'barbu'    un vieux sysadmin à bonnet, lunettes rondes et grande barbe ;
 *               la pensée est tricotée dans le revers du bonnet ;
 *    'masque'   le hacker sans visage : sous la capuche, le code de la pensée
 *               tient lieu de visage et seuls deux yeux y luisent.
 *  Les dessins vivent dans src/components/PenseesMobile.astro. */
export const penseurMobile: 'affiche' | 'capuche' | 'barbu' | 'masque' = 'affiche';

/** Effet du grand titre de l'accueil ({"_system engineer"}). Une seule
 *  valeur à changer (voir le README, « Apparence de l'accueil ») :
 *    'ombre'     ombre pixel : chaque lettre est doublée d'une ombre franche,
 *                décalée d'un pixel de la police, sans aucun flou ;
 *    'balayage'  balayage CRT : des lignes sombres traversent les lettres,
 *                comme sur un vieil écran cathodique. */
export const effetTitre: 'ombre' | 'balayage' = 'ombre';

/** Disposition du hero de l'accueil, sur ordinateur. Une seule valeur à
 *  changer (voir le README, « Apparence de l'accueil ») :
 *    'base'        l'accroche et le journal à gauche ; à droite, le panorama
 *                  de Coney Island et la fiche systemctl avec le lien du CV ;
 *    'superposee'  le bouton du CV sous le titre ; à droite, deux fenêtres
 *                  superposées : systemctl devant, le journal derrière, décalé
 *                  vers la droite et le bas. */
export const dispositionHero: 'base' | 'superposee' = 'base';

/** Fond animé du hero de l'accueil, sur ordinateur et tablette (sur
 *  téléphone, c'est `fondAnime` qui joue). Une seule valeur à changer (voir
 *  le README, « Apparence de l'accueil ») :
 *    'disques'  duel au disque lumineux joué dans le hero lui-même : le filet
 *               qui le sépare de la stack devient le sol de l'arène, où se
 *               tiennent les deux combattants, et leurs disques ricochent sur
 *               le titre, le journal, la fenêtre et le bouton ;
 *    'aucun'    pas de duel : le hero reste immobile.
 *  Le duel existe aussi en encart sous la fenêtre (`panneauHero` ci-dessous) :
 *  pour revenir à l'encart, mettre ici 'aucun' et 'disques' là-bas. */
export const fondHero: 'disques' | 'aucun' = 'disques';

/** Panneau ajouté sous la fenêtre systemctl de l'accueil, sur ordinateur et
 *  tablette (sur téléphone, il est masqué). Une
 *  seule valeur à changer (voir le README, « Apparence de l'accueil ») :
 *    'disques'      duel au disque lumineux dans une arène, de part et
 *                   d'autre d'une ligne électrisée, avec le score ;
 *    'motos'        duel de motos de lumière dans une arène, avec le score ;
 *    'supervision'  moniteur façon btop : courbes cpu, réseau et disque,
 *                   jauge de mémoire, charge et uptime ;
 *    'horloge'      l'horloge de tmux clock-mode, à l'heure de
 *                   `identite.fuseau` ;
 *    'aucun'        pas de panneau.
 *  Il se combine avec le duel du hero (`fondHero`) : les disques rebondissent
 *  aussi sur le panneau. Les panneaux vivent dans src/components/panneaux/. */
export const panneauHero: 'disques' | 'motos' | 'supervision' | 'horloge' | 'aucun' = 'aucun';

/** Présentation de la section « expérience » de l'accueil. Mêmes données
 *  (`experiences` et `enParallele`, plus bas) dans tous les cas :
 *    'frise'         la toute première : une frise verticale, les cartes
 *                    d'employeur alternées à gauche et à droite, la période
 *                    en face (src/components/ExperienceFrise.astro) ;
 *    'git'           la carrière comme un `git log --graph` dans une fenêtre
 *                    de terminal, un commit par poste, repliée par défaut
 *                    (src/components/ExperienceGit.astro) ;
 *    'chronologie'   une barre de temps de la première expérience à
 *                    aujourd'hui, un segment par employeur à l'échelle de sa
 *                    durée, et le détail des postes en dessous
 *                    (src/components/ExperienceChronologie.astro) ;
 *    'tmux'          une fenêtre de terminal avec la barre d'état de tmux :
 *                    un onglet par employeur (0:magellan*, 1:worldline…),
 *                    le détail de l'onglet choisi au-dessus
 *                    (src/components/ExperienceTmux.astro) ;
 *    'metro'         un plan de ligne de métro : une station par employeur,
 *                    le terminus est l'employeur actuel, tronçons de stage
 *                    en pointillés (src/components/ExperienceMetro.astro) ;
 *    'badges'        un badge d'accès d'entreprise par employeur, tamponné
 *                    ACTIF ou EXPIRÉ ; grille sur ordinateur, carrousel
 *                    sous 1240 px (src/components/ExperienceBadges.astro) ;
 *    'departs'       un tableau des départs d'aéroport : un vol par poste,
 *                    EN VOL ou ARRIVÉ, horloge et lettres qui défilent à
 *                    l'arrivée à l'écran (src/components/ExperienceDeparts.astro). */
export const presentationExperience:
  | 'frise'
  | 'git'
  | 'chronologie'
  | 'tmux'
  | 'metro'
  | 'badges'
  | 'departs' = 'frise';

/** Bannière de la page d'accueil, en police pixel.
 *  `titre` est encadré d'accolades et de guillemets par la mise en page :
 *  n'écrire ici que le texte. Il s'affiche sur deux lignes, coupé à l'espace
 *  le plus proche du milieu ; sans espace, il tient sur une seule.
 *  `nom` est le mot de l'intro écrit en clair sur le reste, en gris : il doit
 *  y figurer tel quel, sinon rien n'est mis en avant. */
export const banniere = {
  intro: " HELLO FRIENDS, IT'S ME AGAIN, A ...",
  nom: 'FRIENDS',
  titre: '_system engineer',
};

export const identite = {
  nom: 'Théophile',
  /** Affiché en haut à gauche, à côté du logo (Topbar.astro). */
  nomComplet: 'Théophile Garin',
  service: 'flynnhub.system',
  role: 'Ingénieur système',
  depuis: '2019',
  ville: 'Lille, France',
  /** Fuseau horaire de la ville : l'heure du panneau « horloge ». */
  fuseau: 'Europe/Paris',
  statut: 'Ouvert aux opportunités',
  email: 'contact@ton-domaine.fr',
  github: 'https://github.com/Stux0day',
  // Conservée sous forme percent-encodée : le fragment de profil contient un
  // accent et un emoji, que LinkedIn encode déjà dans l'URL qu'il distribue.
  // La décoder ici ferait un lien qui fonctionne dans un navigateur mais pas
  // dans tous les clients qui liront le HTML.
  linkedin: 'https://www.linkedin.com/in/th%C3%A9ophile-garin-%F0%9F%90%A7-58564a138/',
} as const;

/** Un poste de la section « expérience » (src/components/Experience.astro). */
export interface Experience {
  /** Date de début, écrite telle qu'elle s'affiche. */
  debut: string;
  poste: string;
  contrat: 'CDI' | 'CDD' | 'Alternance' | 'Stage' | 'Freelance';
  entreprise: string;
  /** Précision facultative, affichée en petit sous l'entreprise. */
  note?: string;
}

/** Du plus récent au plus ancien : c'est l'ordre d'affichage, de haut en bas.
 *  Sur ordinateur, les postes alternent à gauche et à droite de la frise. */
export const experiences: Experience[] = [
  // Cession de l'activité MeTS de Worldline à Magellan Partners finalisée le
  // 1er juin 2026 (communiqué de Worldline du même jour).
  {
    debut: 'Juin 2026',
    poste: 'Ingénieur système et Cloud',
    contrat: 'CDI',
    entreprise: 'Magellan Partners',
    note: 'Rachat de l’activité MeTS de Worldline',
  },
  { debut: 'Septembre 2022', poste: 'Ingénieur système et Cloud', contrat: 'CDI', entreprise: 'Worldline' },
  { debut: 'Septembre 2020', poste: 'Ingénieur système', contrat: 'Alternance', entreprise: 'Worldline' },
  // Intitulés repris du CV. Nom complet de SIRS d'après le registre des
  // entreprises (Villeneuve-d'Ascq).
  {
    debut: 'Septembre 2019',
    poste: 'Administrateur système et réseaux',
    contrat: 'Alternance',
    entreprise: 'SIRS',
    note: 'Systèmes d’Information à Référence Spatiale',
  },
  {
    debut: 'Septembre 2018',
    poste: 'Technicien des outils scientifiques et techniques',
    contrat: 'Alternance',
    entreprise: 'ONERA',
    note: 'The French Aerospace Lab',
  },
  { debut: 'Septembre 2016', poste: 'Technicien système et de proximité', contrat: 'Alternance', entreprise: 'ONERA' },
  { debut: 'Janvier 2016', poste: 'Technicien informatique', contrat: 'Stage', entreprise: 'Temir Informatique' },
  { debut: 'Novembre 2015', poste: 'Technicien informatique', contrat: 'Stage', entreprise: 'Temir Informatique' },
  { debut: 'Janvier 2015', poste: 'Technicien informatique', contrat: 'Stage', entreprise: 'Communauté de communes' },
  { debut: 'Mars 2014', poste: 'Technicien informatique', contrat: 'Stage', entreprise: 'Communauté de communes' },
];

/** Une activité menée en parallèle des postes, toujours en cours. Elle ne
 *  s'insère pas dans la suite des employeurs : chaque présentation de la
 *  section « expérience » l'affiche à part, à côté du poste actuel. */
export interface ActiviteParallele {
  /** Date de début : « 2022 », ou mois et année comme dans `experiences`. */
  debut: string;
  role: string;
  organisme: string;
  contrat?: Experience['contrat'];
  /** Rythme de l'activité (« Ponctuellement ») : la frise l'affiche devant
   *  la période (« Ponctuellement depuis 2022 »). */
  rythme?: string;
  /** Précision facultative, affichée en petit. */
  note?: string;
}

export const enParallele: ActiviteParallele[] = [
  {
    debut: '2022',
    role: 'Intervenant IT',
    organisme: 'EPSI',
    contrat: 'CDD',
    rythme: 'Ponctuellement',
    note: 'En parallèle du poste d’ingénieur',
  },
];

/** Un diplôme de la section « formations » (src/pages/index.astro). */
export interface Formation {
  /** Années de formation, écrites telles qu'elles s'affichent. */
  annees: string;
  diplome: string;
  /** Intitulé complet ou spécialité, affiché en petit sous le diplôme. */
  detail?: string;
  /** Établissement et ville : la pastille. */
  etablissement: string;
}

/** Du plus récent au plus ancien, d'après le CV. */
export const formations: Formation[] = [
  // Bac + 5, préparé pendant l'alternance chez Worldline (septembre 2020 –
  // septembre 2022, voir experiences).
  {
    annees: '2020 – 2022',
    diplome: 'Expert en informatique et système d’information',
    detail: 'Bac + 5, en alternance chez Worldline',
    etablissement: 'EPSI, Lille',
  },
  { annees: '2019 – 2020', diplome: 'Bachelor SysOps', detail: 'Bac + 3, en alternance chez SIRS', etablissement: 'EPSI, Lille' },
  {
    annees: '2016 – 2019',
    diplome: 'BTS SIO, option SISR',
    detail: 'Bac + 2, en alternance à l’ONERA',
    etablissement: 'Notre-Dame de Grâce, Maubeuge',
  },
  {
    annees: '2013 – 2016',
    diplome: 'Bac Pro SEN',
    detail: 'Systèmes électroniques numériques',
    etablissement: 'Lycée Théophile Legrand, Louvroil',
  },
];

/** Une ligne de la section « stack » : un domaine, et les outils qu'on y
 *  emploie. Chaque outil est une entrée du tableau et non un fragment d'une
 *  chaîne séparée par des virgules — c'est ce qui permet à la page d'en
 *  dessiner une pastille par outil sans avoir à redécouper du texte, et ce qui
 *  évite qu'un nom contenant lui-même une virgule ne se scinde en deux. */
export interface LigneStack {
  domaine: string;
  outils: string[];
}

/** Cinq domaines, nommés dans le vocabulaire du métier — celui qu'un lecteur
 *  cherche et qu'un moteur indexe. On a essayé des verbes, des métaphores et
 *  des chemins Unix ; ils disaient plus, mais aucun ne se serait retrouvé dans
 *  une offre d'emploi.
 *
 *  DEUX RÈGLES pour les entrées :
 *
 *  1. Pas de numéro de version. « RHEL 9 » devient « RHEL » : une version
 *     périme la page toute seule, et personne ne recrute sur un chiffre.
 *     La version se dit en entretien, ou dans un article du blog.
 *
 *  2. Une entrée = quelque chose sur quoi on peut être interrogé. Cela
 *     exclut les sous-fonctions d'un produit — « modules & workspaces » ne
 *     veut rien dire sans Terraform juste à côté. Cela garde en revanche les
 *     compétences qui ne portent pas de nom de produit : PKI, TLS, CI/CD
 *     sont des sujets d'entretien à part entière.
 *
 *  L'ORDRE de cette liste est l'ordre d'affichage, de haut en bas. Il ne suit
 *  aucune logique technique : il va du domaine le plus large au plus étroit,
 *  donc du plus susceptible d'intéresser un lecteur au moins. Les réseaux
 *  ferment la marche, avec leurs deux entrées.
 *
 *  LE DÉSÉQUILIBRE EST CONNU : le premier domaine porte quatorze entrées sur
 *  vingt-cinq, les trois autres se partagent le reste. C'est le prix de la
 *  fusion infrastructure/exploitation, et c'est un vrai prix — une catégorie
 *  qui contient plus de la moitié du tout ne trie plus grand-chose. Si la
 *  première ligne finit par peser trop lourd à l'œil, c'est elle qu'il faut
 *  rouvrir en deux, pas les autres qu'il faut gonfler.
 *
 *  LISTE PRÉCÉDENTE, si tu veux redonner à l'exploitation sa propre ligne :
 *    { domaine: 'infrastructure', outils: ['Linux', 'RHEL', 'Debian', 'systemd', 'HAProxy', 'TLS', 'AWS', 'GCP', 'OVH'] },
 *    { domaine: 'réseaux & interconnexion', outils: ['Cisco', 'VPN'] },
 *    { domaine: 'sécurité & secrets', outils: ['OpenBao', 'Vault', 'PKI'] },
 *    { domaine: 'développement & automatisation', outils: ['Bash', 'Python', 'Go', 'Terraform', 'Git', 'CI/CD'] },
 *    { domaine: 'exploitation', outils: ['Zabbix', 'Telegraf', 'InfluxDB', 'JMX', 'ITIL'] },
 */
export const stack: LigneStack[] = [
  // « infrastructure » couvre à la fois les machines et le cloud : c'est le
  // seul mot qui dispense de trancher entre un serveur qu'on installe et une
  // instance qu'on provisionne, distinction qui n'intéresse plus grand monde.
  // « exploitation » lui est adjoint parce que tenir un parc et le surveiller
  // sont le même métier — Zabbix et Telegraf s'installent et se maintiennent
  // comme le reste. (InfluxDB, JMX et ITIL retirés à ta demande ; ITIL reste
  // dans les certifs.)
  // HAProxy et TLS sont ici plutôt qu'avec les réseaux — un démon qu'on
  // installe et supervise, des certificats qu'on émet et qu'on renouvelle :
  // du travail de système. Le blog dit déjà la même chose, son article sur
  // les certificats étant rangé dans le dossier « systeme ».
  {
    domaine: 'infrastructure & exploitation',
    outils: [
      'Linux',
      'RHEL',
      'Debian',
      'systemd',
      'HAProxy',
      'TLS',
      'AWS',
      'GCP',
      'OVH',
      'Zabbix',
      'Telegraf',
    ],
  },
  // Un seul domaine et non deux : séparer « développement » d'« automatisation »
  // obligerait à trancher où va Bash, qui est les deux à la fois.
  {
    domaine: 'développement & automatisation',
    outils: ['Bash', 'Python', 'Go', 'Terraform', 'Ansible', 'Git', 'CI/CD'],
  },
  // Les hyperviseurs sur lesquels tournent les machines de l'infrastructure,
  // et Vagrant pour monter des environnements de VM reproductibles.
  // vRA : VMware vRealize Automation (aujourd'hui Aria Automation).
  { domaine: 'virtualisation', outils: ['Proxmox', 'VMware ESXi', 'vRA', 'Vagrant', 'IaaS'] },
  // Repris du CV : le versant Windows du métier et l'inventaire du parc.
  {
    domaine: 'Windows & gestion de parc',
    outils: ['Windows Server', 'Active Directory', 'WSUS', 'GLPI', 'OCS Inventory'],
  },
  // « secrets » n'est pas un synonyme de sécurité, c'est ce que ces trois
  // outils font précisément : un coffre, son fork, et l'autorité qui signe.
  // C'est aussi le mot que tu emploies déjà dans tes travaux, dont le premier
  // s'intitule « Gestion de secrets en haute disponibilité » — un lecteur qui
  // descend la page retrouve le même terme deux fois.
  { domaine: 'sécurité & secrets', outils: ['OpenBao', 'Vault', 'PKI'] },
  // « interconnexion » couvre les deux entrées d'un seul mot : ce que Cisco
  // relie à l'intérieur d'un site, ce qu'un VPN relie entre plusieurs. Le
  // domaine reste à deux outils, et c'est assumé — il dit une compétence que
  // les autres ne recouvrent pas, la fondre ailleurs la ferait disparaître.
  // OSPF et HSRP repris du CV, avec le routage et la redondance de passerelle.
  {
    domaine: 'réseaux & interconnexion',
    outils: ['Cisco', 'OpenVPN', 'vLAN', 'STP', 'RIP', 'OSPF', 'HSRP'],
  },
];

/** Liens affichés dans le pied de page. `cle` sert aussi de clé de logo côté
 *  Footer.astro : n'y mettre que 'github' ou 'linkedin' tant qu'aucune autre
 *  icône n'y est déclarée. `identite.email` reste défini plus haut mais n'est
 *  plus affiché nulle part — il est là si tu veux le remettre un jour. */
export const contact: LigneConf[] = [
  { cle: 'github', valeur: identite.github, lien: identite.github },
  { cle: 'linkedin', valeur: identite.linkedin, lien: identite.linkedin },
];

export const travaux: Travail[] = [
  {
    titre: 'Gestion de secrets en haute disponibilité',
    resume:
      "Conception d'une architecture OpenBao multi-tiers : front HAProxy, cluster Raft à trois nœuds, cluster Transit dédié pour l'auto-unseal, tier de journalisation séparé. Déploiement sur RHEL 9.",
    tags: ['OpenBao', 'HAProxy', 'Raft', 'RHEL 9'],
  },
  {
    titre: "Industrialisation d'une infrastructure GCP",
    resume:
      "Reprise d'un socle Terraform multi-environnements : résolution de dérives d'état, migration de version de provider, harmonisation des contraintes de modules entre workspaces.",
    tags: ['Terraform', 'GCP', 'CI/CD'],
  },
  {
    titre: 'Preuve de concept sur OVHcloud',
    resume:
      "Reproduction sur OVHcloud d'une plateforme déjà en service, pour valider qu'elle peut être redéployée à l'identique chez un autre fournisseur ; adaptation de l'outillage existant à ce nouvel environnement.",
    tags: ['OVHcloud', 'POC', 'Reproductibilité'],
  },
  {
    titre: 'Plateforme Wazuh pour le SOC',
    resume:
      "Déploiement d'une plateforme Wazuh pour l'équipe SOC, afin d'y rattacher l'ensemble des périmètres souverains SecNumCloud.",
    tags: ['Wazuh', 'SIEM', 'SOC', 'SecNumCloud'],
  },
];

export interface Certif {
  /** Intitulé exact tel qu'il figure sur l'attestation. */
  intitule: string;
  /** Organisme qui la délivre : Red Hat, HashiCorp, LPI… */
  organisme: string;
  /** Année d'obtention. Chaîne et non nombre : certaines sont datées
   *  « 2024 – 2027 » quand elles expirent. */
  annee: string;
  /** Lien de vérification, si l'organisme en fournit un. Facultatif. */
  lien?: string;
}

/** Certifications affichées sur la page d'accueil, dans l'ordre de cette
 *  liste. Tant qu'elle est vide, la section n'apparaît pas et le lien
 *  « certifs » quitte la barre du haut : mieux vaut pas de bloc qu'un bloc
 *  vide.
 *
 *  ┌──────────────────────────────────────────────────────────────────┐
 *  │ Les trois entrées ci-dessous sont des GABARITS, pas des données.  │
 *  │ Elles sont là pour que la section soit visible pendant que tu     │
 *  │ construis le site. Remplace-les par tes vraies certifications, ou │
 *  │ supprime celles qui restent avant de publier : afficher un titre  │
 *  │ que l'on ne détient pas se retourne vite contre son auteur.       │
 *  └──────────────────────────────────────────────────────────────────┘
 *
 *  `lien` est facultatif — avec, l'intitulé devient cliquable ; sans, il
 *  s'affiche en texte simple.
 */
export const certifs: Certif[] = [
  { intitule: 'Operations & Supply Chain, Retail & Customer Experience', organisme: 'LVMH', annee: '2026' },
  { intitule: 'Professionnel Cloud Architect', organisme: 'GCP', annee: '2025' },
  { intitule: 'Associate Cloud Engineer', organisme: 'GCP', annee: '2025' },
  { intitule: 'Solution Architect Professionnel', organisme: 'AWS', annee: '2024' },
  { intitule: 'Solution Architect Associate', organisme: 'AWS', annee: '2023' },
  { intitule: 'Certified Cloud Practitioner', organisme: 'AWS', annee: '2023' },
  { intitule: 'ITIL® Foundation v4', organisme: 'PeopleCert', annee: '2023' },
];
