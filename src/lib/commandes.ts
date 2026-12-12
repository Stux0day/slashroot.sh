// Relevé des commandes d'un article, pour le rappel affiché sous la fiche
// unit (src/layouts/BlogPost.astro).
//
// On lit les blocs de code du Markdown brut. Beaucoup n'ont pas de langage
// (```), et un bloc peut aussi contenir un fichier de configuration ou une
// sortie d'écran : chaque ligne doit donc ressembler à une commande pour être
// retenue. Règles, dans l'ordre :
//   - blocs markdown, html, apache, xml, yaml, json… : ignorés (du contenu,
//     pas des commandes), de même qu'un script qui commence par « #! » ;
//   - blocs sql : chaque instruction est retenue telle quelle ;
//   - autres blocs (bash, sh, sans langage…) : une ligne est une commande si
//     elle commence, une fois l'invite retirée (« $ », « root@hote ~ # »),
//     par un nom de programme en minuscules (« apt », « systemctl »,
//     « glpi-agent », « VBoxManage.exe ») ou par une cmdlet PowerShell
//     (« Disable-WindowsOptionalFeature »), suivi d'un espace ou de rien ;
//     les commentaires (#), les lignes indentées, les balises (<…>), les
//     réponses à une invite (« Hex code (type L…): 82 »), les affectations de
//     configuration (« %wheel ALL=… », « ServerTokens Prod ») sont écartés ;
//   - une ligne finie par « \ » se poursuit sur la suivante.
// Les doublons sont retirés, l'ordre d'apparition conservé.
//
// Dans un article réseau, les blocs sont rangés par appareil
// (<Sur appareil="R1">, src/components/reseau/Sur.astro) : leurs commandes
// gardent cet appareil et ne sont pas dédoublonnées. D'un routeur à l'autre,
// « configure terminal » revient sans être la même commande, et la suite
// d'un appareil doit rester complète, dans l'ordre où on la tape.
//
// Un bloc pour « chaque routeur » (<Sur rappel="routeurs">) n'a pas
// d'appareil à lui : ses commandes portent la marque `routeurs`, et le rappel
// les range dans la liste de chaque routeur (src/layouts/BlogPost.astro).
//
// Les blocs de la solution d'un exercice (<Replie solution>,
// src/components/Replie.astro) ne sont pas relevés : le rappel, ouvert à côté
// de l'énoncé, la dévoilerait. Ils comptent tout de même dans le rang des
// blocs, qui doit suivre l'ordre des blocs de la page.

import { estVariante, type Variante } from './variantes';

export interface Commande {
  texte: string;
  /** 'shell' ou 'sql' : la pastille affichée à côté. */
  langage: 'shell' | 'sql';
  /** Variante (BIOS, UEFI, OpenRC, systemd, schéma), si la commande ne
   *  figure que dans un passage <Mode pour="…"> d'un article MDX. Absent :
   *  commune. */
  mode?: Variante;
  /** Appareil qui reçoit la commande, si elle figure dans un bloc
   *  <Sur appareil="…">. */
  appareil?: string;
  /** Commande d'un bloc pour chaque routeur (<Sur rappel="routeurs">) : le
   *  rappel la range dans la liste de chaque routeur. */
  routeurs?: boolean;
  /** Rang, dans l'article, du bloc de code où figure la commande (la
   *  première fois) : 0 pour le premier bloc, tous langages confondus. Le
   *  rappel y ramène. */
  bloc?: number;
}

const IGNORES = new Set(['markdown', 'md', 'html', 'xml', 'apache', 'nginx', 'yaml', 'yml', 'json', 'toml', 'ini', 'conf', 'text', 'txt', 'diff', 'css', 'js', 'ts', 'javascript', 'typescript', 'astro', 'mdx']);
const SQL = new Set(['sql', 'mysql', 'psql', 'mariadb']);
const SHELL = new Set(['bash', 'sh', 'shell', 'zsh', 'console']);

// Mots qui ouvrent des lignes de configuration, pas des commandes.
const MOTS_CONFIG = new Set(['server', 'location', 'listen', 'deb', 'deb-src', 'include', 'options', 'auto', 'iface', 'address', 'netmask', 'gateway', 'nameserver', 'search', 'domain', 'hostname', 'allow', 'deny', 'order', 'proxy_pass', 'root', 'index', 'return', 'if', 'then', 'else', 'fi', 'do', 'done', 'for', 'while', 'case', 'esac', 'function', 'export']);

/** Retire une invite de commande en tête de ligne. */
function sansInvite(ligne: string): string {
  return ligne
    .replace(/^\s*[\w.-]+@[\w.-]+(?::?\s*[~/][^\s#$]*)?\s*[#$]\s+/, '') // root@archiso ~ #  / user@host:~$
    // $ cmd  /  PS C:\> cmd. « # » seul n'est pas pris pour l'invite root :
    // c'est bien plus souvent un commentaire (« # /etc/apache2/… »).
    .replace(/^\s*(?:PS [^>]*>|[$>])\s+/, '');
}

function estCommandeShell(ligne: string): boolean {
  if (!ligne.trim()) return false;
  if (/^\s/.test(ligne)) return false; // indentée : contenu de fichier
  const l = ligne.trim();
  if (l.startsWith('#') || l.startsWith('//') || l.startsWith('<') || l.startsWith('%')) return false;
  if (/^[{}\[\]]/.test(l) || /[{]\s*$/.test(l)) return false;
  // Variables d'environnement en tête (« EDITOR=vim visudo ») : c'est le
  // mot qui suit qui doit être un programme.
  const mots = l.split(/\s+/);
  while (mots.length > 1 && /^[A-Z_][A-Z0-9_]*=\S*$/.test(mots[0])) mots.shift();
  const premier = mots[0];
  // Un nom de programme : minuscules, chiffres, . _ + -, éventuellement un
  // script local (./script.sh, .\VBoxManage.exe), un exécutable rangé dans un dossier de
  // binaires (/usr/bin/x) ou un .exe (VBoxManage.exe). Pas n'importe quel
  // chemin : « /dev/sda1 2048 … » est une ligne de sortie de fdisk.
  // Une cmdlet PowerShell (Verbe-Nom : « Disable-WindowsOptionalFeature »)
  // compte aussi.
  const programme = /^(?:\.{1,2}[\/\\][\w.\/\\+-]+|\/(?:usr|opt|bin|sbin)\/[\w./+-]+|[a-z0-9][a-z0-9._+-]*|[A-Za-z][\w.-]*\.exe|[A-Z][a-z]+-[A-Z][A-Za-z]+)$/.test(premier);
  if (!programme) return false;
  if (premier.endsWith(':') || /^\d+$/.test(premier)) return false;
  if (MOTS_CONFIG.has(premier)) return false;
  // « clé = valeur » ou « clé=valeur » seul : une affectation de config.
  if (/^[\w.-]+\s*=/.test(l) && !/\s/.test(l.replace(/\s*=\s*/, '='))) return false;
  // Ligne de fichier preseed Debian : « d-i netcfg/get_hostname string … ».
  if (/^\S+\s+\S+\/\S+\s+(?:string|select|multiselect|boolean|password|note|text|seen)\b/.test(l)) return false;
  return true;
}

/** Instruction SQL écrite dans un bloc sans langage (« CREATE DATABASE …; »). */
const estSql = (ligne: string) =>
  /^\s*(?:CREATE|GRANT|REVOKE|FLUSH|DROP|ALTER|USE|EXIT|QUIT|SET|SHOW|SELECT|INSERT|UPDATE|DELETE)\b.*;\s*$/i.test(ligne) &&
  /^\s*[A-Z]/.test(ligne);

export function releverCommandes(markdown: string): Commande[] {
  const lignes = markdown.split(/\r?\n/);
  const trouvees: Commande[] = [];
  // Pour chaque commande : les modes où elle apparaît ('commun' hors de
  // tout passage <Mode>).
  const modes = new Map<string, Set<string>>();
  let modeCourant: Variante | undefined;
  let appareilCourant: string | undefined;
  let dansSolution = false;
  let pourRouteurs = false;
  let rangBloc = -1;
  const ajouter = (texte: string, langage: Commande['langage']) => {
    const t = texte.trim();
    if (!t || dansSolution) return;
    if (appareilCourant) {
      trouvees.push({
        texte: t,
        langage,
        mode: modeCourant,
        appareil: appareilCourant,
        bloc: rangBloc,
        ...(pourRouteurs ? { routeurs: true } : {}),
      });
      return;
    }
    const vus = modes.get(t);
    if (vus) {
      vus.add(modeCourant ?? 'commun');
      return;
    }
    modes.set(t, new Set([modeCourant ?? 'commun']));
    trouvees.push({ texte: t, langage, bloc: rangBloc });
  };

  let i = 0;
  while (i < lignes.length) {
    const ouverture = lignes[i].match(/^\s*(`{3,}|~{3,})\s*([\w+-]*)/);
    if (!ouverture) {
      const balise = lignes[i].match(/^\s*<Mode\s+pour="(\w+)"\s*>/);
      const sur = lignes[i].match(/^\s*<Sur\s+appareil="([^"]+)"([^>]*)>/);
      if (balise && estVariante(balise[1])) modeCourant = balise[1];
      else if (/^\s*<\/Mode>/.test(lignes[i])) modeCourant = undefined;
      else if (sur) {
        appareilCourant = sur[1];
        pourRouteurs = /\brappel="routeurs"/.test(sur[2]);
      } else if (/^\s*<\/Sur>/.test(lignes[i])) {
        appareilCourant = undefined;
        pourRouteurs = false;
      }
      // L'attribut solution, hors des guillemets : un titre peut contenir
      // le mot (« Afficher la solution »).
      else if (/^\s*<Replie\b/.test(lignes[i])) dansSolution = /\bsolution\b/.test(lignes[i].replace(/"[^"]*"/g, '""'));
      else if (/^\s*<\/Replie>/.test(lignes[i])) dansSolution = false;
      i++;
      continue;
    }
    rangBloc++;
    const cloture = ouverture[1];
    const langage = ouverture[2].toLowerCase();
    const contenu: string[] = [];
    i++;
    while (i < lignes.length && !new RegExp(`^\\s*${cloture[0]}{${cloture.length},}\\s*$`).test(lignes[i])) {
      contenu.push(lignes[i]);
      i++;
    }
    i++; // la clôture

    if (IGNORES.has(langage)) continue;
    // Un bloc qui commence par « #! » est le contenu d'un script à écrire
    // dans un fichier, pas des commandes à taper.
    if (/^\s*#!/.test(contenu.find((l) => l.trim()) ?? '')) continue;

    if (SQL.has(langage)) {
      // Une instruction peut tenir sur plusieurs lignes : on regroupe
      // jusqu'au « ; ».
      let courante = '';
      for (const l of contenu) {
        if (!l.trim() || /^\s*--/.test(l)) continue;
        courante += (courante ? ' ' : '') + l.trim();
        if (/;\s*$/.test(l)) {
          ajouter(courante, 'sql');
          courante = '';
        }
      }
      if (courante) ajouter(courante, 'sql');
      continue;
    }

    // Shell (ou sans langage) : lignes de continuation « \ » recollées.
    for (let j = 0; j < contenu.length; j++) {
      let ligne = sansInvite(contenu[j]);
      if (appareilCourant) {
        // Bloc d'un appareil : chaque ligne est une commande à taper, même
        // celles qu'ailleurs on prendrait pour une ligne de fichier de
        // configuration (« hostname R1 »). Seuls les commentaires IOS (« ! »)
        // sont écartés.
        if (ligne.trim() && !/^\s*!/.test(ligne)) ajouter(ligne.replace(/\s+/g, ' '), 'shell');
        continue;
      }
      if (estSql(ligne)) {
        ajouter(ligne.replace(/\s+/g, ' '), 'sql');
        continue;
      }
      // Dans un bloc marqué bash/sh, une variable shell en majuscules
      // (« URL=https://… », « FICHIER=$(…) ») prépare les commandes
      // suivantes : on la garde, sinon celles-ci ne marchent pas seules.
      const variable = SHELL.has(langage) && /^[A-Z_][A-Z0-9_]*=\S/.test(ligne);
      if (!variable && !estCommandeShell(ligne)) continue;
      while (/\\\s*$/.test(ligne) && j + 1 < contenu.length) {
        j++;
        ligne = ligne.replace(/\\\s*$/, '') + ' ' + contenu[j].trim();
      }
      ajouter(ligne.replace(/\s+/g, ' '), 'shell');
    }
  }
  // Une commande propre à un seul mode en porte la marque ; présente dans
  // les deux, ou hors de tout passage, elle reste commune. Celles d'un
  // appareil ont déjà la leur, occurrence par occurrence.
  for (const c of trouvees) {
    if (c.appareil) continue;
    const vus = modes.get(c.texte)!;
    if (vus.size === 1 && !vus.has('commun')) c.mode = [...vus][0] as Variante;
  }
  return trouvees;
}
