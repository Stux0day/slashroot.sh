// Variantes qu'un article MDX peut distinguer avec <Mode pour="…"> et filtrer
// avec <FiltreMode axe="…" /> : deux axes indépendants, chacun à deux
// variantes. La seconde variante d'un axe s'affiche en vert, la première en
// rouge.

export const AXES = {
  demarrage: {
    nom: 'Mode de démarrage',
    variantes: ['bios', 'uefi'],
    // Clé de localStorage et attribut posé sur <html> (data-filtre-mode) :
    // gardés tels quels pour ne pas perdre les choix déjà mémorisés.
    cle: 'filtre-mode',
    attribut: 'filtreMode',
    tout: 'BIOS + UEFI',
  },
  init: {
    nom: "Système d'initialisation",
    variantes: ['openrc', 'systemd'],
    cle: 'filtre-init',
    attribut: 'filtreInit',
    tout: 'OpenRC + systemd',
  },
} as const;

export type Axe = keyof typeof AXES;
export type Variante = (typeof AXES)[Axe]['variantes'][number];

export const VARIANTES: Record<Variante, { axe: Axe; libelle: string; seconde: boolean }> = {
  bios: { axe: 'demarrage', libelle: 'BIOS', seconde: false },
  uefi: { axe: 'demarrage', libelle: 'UEFI', seconde: true },
  openrc: { axe: 'init', libelle: 'OpenRC', seconde: false },
  systemd: { axe: 'init', libelle: 'systemd', seconde: true },
};

export const estVariante = (v: string): v is Variante => v in VARIANTES;
