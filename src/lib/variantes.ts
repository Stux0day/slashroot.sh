// Variantes qu'un article MDX peut distinguer avec <Mode pour="."> et filtrer
// avec <FiltreMode axe="." /> : des axes indépendants, chacun avec ses
// variantes. Sur les axes à deux variantes, la seconde s'affiche en vert, la
// première en rouge.

interface ConfigAxe {
  nom: string;
  variantes: readonly string[];
  // Clé de localStorage et attribut posé sur <html> (data-filtre-…).
  cle: string;
  attribut: string;
  /** Libellé du choix qui affiche toutes les variantes. */
  tout: string;
  /** Version courte de `tout`, pour le sélecteur du rail. */
  toutCourt: string;
  /** Choix à la première visite : une variante, ou 'tout'. */
  defaut: string;
  /** Choix retenu article par article plutôt que pour tout le site : le
   *  schéma 2 d'un article n'a rien à voir avec celui d'un autre. */
  parArticle: boolean;
  /** Passages <Mode> encadrés et marqués d'une pastille. Sans cadre, le
   *  passage n'est qu'un bloc que le filtre affiche ou masque : pour des
   *  parties entières d'article, qui ont déjà leur titre. */
  encadre: boolean;
  /** Choisir une variante mène à son passage, depuis n'importe quel
   *  sélecteur : pour des parties entières d'article. Les petits passages
   *  dispersés dans le texte (BIOS, UEFI) n'ont pas de début où aller. */
  defiler: boolean;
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
    defiler: false,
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
    defiler: false,
  },
  schema: {
    nom: 'Schéma',
    variantes: ['schema1', 'schema2', 'schema3', 'schema4'],
    cle: 'filtre-schema',
    attribut: 'filtreSchema',
    tout: 'Tous',
    toutCourt: 'tous',
    // Un schéma à la fois : l'article entier, avec toutes ses maquettes,
    // décourage avant la première commande.
    defaut: 'schema1',
    parArticle: true,
    encadre: false,
    defiler: true,
  },
} as const satisfies Record<string, ConfigAxe>;

export type Axe = keyof typeof AXES;
export type Variante = (typeof AXES)[Axe]['variantes'][number];

export const VARIANTES: Record<Variante, { axe: Axe; libelle: string; court: string; seconde: boolean }> = {
  bios: { axe: 'demarrage', libelle: 'BIOS', court: 'BIOS', seconde: false },
  uefi: { axe: 'demarrage', libelle: 'UEFI', court: 'UEFI', seconde: true },
  openrc: { axe: 'init', libelle: 'OpenRC', court: 'OpenRC', seconde: false },
  systemd: { axe: 'init', libelle: 'systemd', court: 'systemd', seconde: true },
  schema1: { axe: 'schema', libelle: 'Schéma 1', court: '1', seconde: false },
  schema2: { axe: 'schema', libelle: 'Schéma 2', court: '2', seconde: false },
  schema3: { axe: 'schema', libelle: 'Schéma 3', court: '3', seconde: false },
  schema4: { axe: 'schema', libelle: 'Schéma 4', court: '4', seconde: false },
};

export const estVariante = (v: string): v is Variante => v in VARIANTES;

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
