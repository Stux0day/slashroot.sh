// Variantes qu'un article MDX peut distinguer avec <Mode pour="."> et filtrer
// avec <FiltreMode axe="." /> : des axes indépendants, chacun avec ses
// variantes. Sur les axes à deux variantes, la seconde s'affiche en vert
// (seconde: true), la première en rouge.

interface ConfigAxe {
  nom: string;
  variantes: readonly string[];
  // Clé de localStorage et attribut posé sur <html> (data-filtre-…).
  cle: string;
  attribut: string;
  /** Libellé du choix qui affiche toutes les variantes ; null pour un axe
   *  qui n'a pas ce choix : un interrupteur (afficher / masquer), ou les
   *  schémas d'un article réseau, un à la fois. */
  tout: string | null;
  /** Version courte de `tout`, pour le sélecteur du rail. */
  toutCourt: string | null;
  /** Choix à la première visite : une variante, ou 'tout'. */
  defaut: string;
  /** Choix retenu article par article plutôt que pour tout le site : le
   *  schéma 2 d'un article n'a rien à voir avec celui d'un autre. */
  parArticle: boolean;
  /** Passages <Mode> encadrés et marqués d'une pastille. Sans cadre, le
   *  passage n'est qu'un bloc que le filtre affiche ou masque : pour des
   *  parties entières d'article, qui ont déjà leur titre. */
  encadre: boolean;
  /** Sélecteur posé par la mise en page, dans la section « # filtres » du
   *  rail de gauche, dès que l'article a un passage de l'axe : l'article
   *  n'en place pas. Sinon, l'article place le sien dans le texte, et le rail
   *  le reprend au-dessus du rappel quand des commandes en dépendent. */
  rail: boolean;
}

export const AXES = {
  demarrage: {
    nom: 'Mode de démarrage',
    variantes: ['bios', 'uefi'],
    // Clé et attribut gardés tels quels pour ne pas perdre les choix déjà
    // mémorisés.
    cle: 'filtre-mode',
    attribut: 'filtreMode',
    tout: 'BIOS + UEFI',
    toutCourt: 'BIOS + UEFI',
    defaut: 'tout',
    parArticle: false,
    encadre: true,
    rail: false,
  },
  init: {
    nom: "Système d'initialisation",
    variantes: ['openrc', 'systemd'],
    cle: 'filtre-init',
    attribut: 'filtreInit',
    tout: 'OpenRC + systemd',
    toutCourt: 'OpenRC + systemd',
    defaut: 'tout',
    parArticle: false,
    encadre: true,
    rail: false,
  },
  // Interrupteur : les passages <Mode pour="theorie"> s'affichent ou se
  // masquent, quel que soit le schéma choisi. « pratique » n'a pas de passage :
  // c'est l'état où la théorie est masquée.
  theorie: {
    nom: 'Théorie',
    variantes: ['theorie', 'pratique'],
    cle: 'filtre-theorie',
    attribut: 'filtreTheorie',
    tout: null,
    toutCourt: null,
    // À la première visite, la théorie précède le schéma ; une fois acquise,
    // on la masque.
    defaut: 'theorie',
    parArticle: true,
    encadre: false,
    rail: true,
  },
  schema: {
    nom: 'Schéma',
    variantes: ['schema1', 'schema2', 'schema3', 'schema4'],
    cle: 'filtre-schema',
    attribut: 'filtreSchema',
    // Un schéma à la fois, sans choix « tous » (retiré à la demande) :
    // l'article entier, avec toutes ses maquettes, décourage avant la
    // première commande.
    tout: null,
    toutCourt: null,
    defaut: 'schema1',
    parArticle: true,
    encadre: false,
    rail: true,
  },
} as const satisfies Record<string, ConfigAxe>;

export type Axe = keyof typeof AXES;
export type Variante = (typeof AXES)[Axe]['variantes'][number];

export const VARIANTES: Record<Variante, { axe: Axe; libelle: string; court: string; seconde: boolean }> = {
  bios: { axe: 'demarrage', libelle: 'BIOS', court: 'BIOS', seconde: false },
  uefi: { axe: 'demarrage', libelle: 'UEFI', court: 'UEFI', seconde: true },
  openrc: { axe: 'init', libelle: 'OpenRC', court: 'OpenRC', seconde: false },
  systemd: { axe: 'init', libelle: 'systemd', court: 'systemd', seconde: true },
  theorie: { axe: 'theorie', libelle: 'affichée', court: 'affichée', seconde: false },
  pratique: { axe: 'theorie', libelle: 'masquée', court: 'masquée', seconde: false },
  schema1: { axe: 'schema', libelle: 'Schéma 1', court: '1', seconde: false },
  schema2: { axe: 'schema', libelle: 'Schéma 2', court: '2', seconde: false },
  schema3: { axe: 'schema', libelle: 'Schéma 3', court: '3', seconde: false },
  schema4: { axe: 'schema', libelle: 'Schéma 4', court: '4', seconde: false },
};

export const estVariante = (v: string): v is Variante => v in VARIANTES;

/** Axes des passages <Mode pour="…"> d'un article (Markdown brut), dans
 *  l'ordre de AXES. */
export const axesDe = (markdown: string): Axe[] => {
  const vus = new Set<Axe>();
  for (const [, pour] of markdown.matchAll(/<Mode\s+pour="(\w+)"/g)) {
    if (estVariante(pour)) vus.add(VARIANTES[pour].axe);
  }
  return (Object.keys(AXES) as Axe[]).filter((axe) => vus.has(axe));
};

/** Règles qui masquent, pour chaque choix d'un axe, les passages des autres
 *  variantes du même axe. Générées : un axe à trois variantes en demande six. */
export const reglesDeMasquage = (): string =>
  (Object.keys(AXES) as Axe[])
    .flatMap((axe) => {
      const { attribut, variantes } = AXES[axe];
      const nomAttribut = 'data-' + attribut.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
      return variantes.flatMap((choix) =>
        variantes
          .filter((autre) => autre !== choix)
          .map((autre) => `html[${nomAttribut}='${choix}'] [data-mode='${autre}']`),
      );
    })
    .join(',\n') + ' {\n  display: none !important;\n}';
