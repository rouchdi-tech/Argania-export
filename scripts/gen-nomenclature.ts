/**
 * Régénère docs/produit/NOMENCLATURE.xlsx depuis docs/produit/NOMENCLATURE.csv.
 *
 * Le CSV reste la source unique des lignes ; le classeur ajoute la structure
 * attendue par un acheteur : nomenclature détaillée, synthèse par niveau et
 * fiche d'identité produit. Aucune dépendance externe.
 *
 *   node --experimental-strip-types scripts/gen-nomenclature.ts
 */
import { readFileSync, writeFileSync } from 'node:fs'

import { buildXlsx, type Cell } from '../src/lib/xlsx.ts'

const SOURCE = 'docs/produit/NOMENCLATURE.csv'
const TARGET = 'docs/produit/NOMENCLATURE.xlsx'
const FLACONS = 1200

/** Périmètres de la synthèse, dans l'ordre de lecture du dossier produit. */
const NIVEAUX = [
  { niveau: 1, nom: 'Composants du flacon fini' },
  { niveau: 2, nom: 'Emballage d’expédition' },
  { niveau: 3, nom: 'Conditionnement, contrôle qualité et frais de structure' },
]

/** Totaux publiés dans docs/produit/README.md : le script refuse de dériver. */
const ATTENDUS: Record<number, number> = { 1: 2988, 2: 247.5, 3: 7804.5 }
const TOTAL_ATTENDU = 11040

type Ligne = {
  niveau: number
  code: string
  designation: string
  specification: string
  matiere: string
  qteFlacon: number
  qteTotale: number
  unite: string
  prixUnitaire: number
  total: number
  fournisseur: string
  etape: string
}

const nombre = (valeur: string) => Number(valeur.trim().replace(/\s/g, '').replace(',', '.'))
const arrondi = (valeur: number) => Math.round(valeur * 100) / 100

function lireLignes(): Ligne[] {
  const [, ...corps] = readFileSync(SOURCE, 'utf8').split(/\r?\n/).filter((ligne) => ligne.trim() !== '')

  return corps
    .map((ligne) => ligne.split(';'))
    .filter((colonnes) => Number.parseInt(colonnes[0], 10) > 0)
    .map((colonnes) => ({
      niveau: Number.parseInt(colonnes[0], 10),
      code: colonnes[1].trim(),
      designation: colonnes[2].trim(),
      specification: colonnes[3].trim(),
      matiere: colonnes[4].trim(),
      qteFlacon: nombre(colonnes[5]),
      qteTotale: nombre(colonnes[6]),
      unite: colonnes[7].trim(),
      prixUnitaire: nombre(colonnes[8]),
      total: nombre(colonnes[9]),
      fournisseur: colonnes[10].trim(),
      etape: colonnes[11].trim(),
    }))
}

const identite: Cell[][] = [
  ['Référence opération', 'EXP-2026-014', 'Dossier L6'],
  ['Dénomination', 'Huile d’argan cosmétique bio', 'README produit §1'],
  ['INCI', 'ARGANIA SPINOSA KERNEL OIL', 'README produit §1'],
  ['Catégorie', 'Huile végétale fixe, grade cosmétique', 'README produit §1'],
  ['Origine', 'Maroc — coopérative partenaire d’Essaouira', 'README produit §1'],
  ['Procédé', 'Pressage à froid, filtration, conditionnement en flacon', 'README produit §1'],
  ['Conditionnement unitaire', 'Flacon verre ambré 100 ml, bouchon compte-gouttes 18 mm', 'README produit §2'],
  ['Conditionnement d’expédition', 'Carton 12 flacons, palette 20 cartons, 5 palettes', 'README produit §3'],
  ['Quantité de l’opération', '1 200 flacons · 100 cartons · 5 palettes', 'README produit §7'],
  ['Prix de vente', '24,00 EUR par flacon · 28 800,00 EUR', 'README produit §7'],
  ['Incoterm', 'FCA Casablanca (Aïn Sebaâ) — Incoterms® 2020', 'README produit §7'],
  ['Destination', 'Lyon, France', 'README produit §7'],
  ['Paiement', '30 % à la commande, 70 % crédit documentaire irrévocable confirmé à vue', 'README produit §7'],
  ['Taux de change', '1 EUR = 10,85 MAD', 'README produit §7'],
  [
    'Avertissement',
    'Prix indicatifs à confirmer par devis fournisseurs ; données estimatives et fictives, aucun système officiel connecté.',
    'README produit §4',
  ],
]

async function main() {
  const lignes = lireLignes()
  if (!lignes.length) throw new Error(`Aucune ligne lue dans ${SOURCE}`)

  // Chaque ligne doit se réconcilier : quantité totale × prix unitaire = total.
  const lignesFausses = lignes
    .filter((ligne) => Math.abs(ligne.qteTotale * ligne.prixUnitaire - ligne.total) > 0.005)
    .map((ligne) => `${ligne.code} : ${(ligne.qteTotale * ligne.prixUnitaire).toFixed(5)} au lieu de ${ligne.total}`)

  if (lignesFausses.length) throw new Error(`Lignes non réconciliées : ${lignesFausses.join(', ')}.`)

  const total = arrondi(lignes.reduce((somme, ligne) => somme + ligne.total, 0))
  const coutFlacon = arrondi(total / FLACONS)

  const couts = NIVEAUX.map(({ niveau }) => {
    const perimetre = lignes.filter((ligne) => ligne.niveau === niveau)
    return { niveau, lignes: perimetre.length, cout: arrondi(perimetre.reduce((somme, ligne) => somme + ligne.total, 0)) }
  })

  const ecarts = [
    ...couts
      .filter(({ niveau, cout }) => cout !== ATTENDUS[niveau])
      .map(({ niveau, cout }) => `niveau ${niveau} : ${cout} au lieu de ${ATTENDUS[niveau]}`),
    ...(total === TOTAL_ATTENDU ? [] : [`total : ${total} au lieu de ${TOTAL_ATTENDU}`]),
  ]

  if (ecarts.length) throw new Error(`La nomenclature ne réconcilie plus les totaux publiés (${ecarts.join(', ')}).`)

  const classeur = buildXlsx([
    {
      name: 'Nomenclature',
      header: [
        'Niveau',
        'Code',
        'Désignation',
        'Spécification',
        'Matière',
        'Qté / flacon',
        'Qté pour 1 200',
        'Unité',
        'PU (EUR)',
        'Total (EUR)',
        'Fournisseur',
        'Étape',
      ],
      rows: [
        ...lignes.map<Cell[]>((ligne) => [
          ligne.niveau,
          ligne.code,
          ligne.designation,
          ligne.specification,
          ligne.matiere,
          ligne.qteFlacon,
          ligne.qteTotale,
          ligne.unite,
          ligne.prixUnitaire,
          ligne.total,
          ligne.fournisseur,
          ligne.etape,
        ]),
        ['', '', `Total — ${lignes.length} lignes`, 'Somme des niveaux 1 à 3', '', '', FLACONS, 'flacons', coutFlacon, total, '', ''],
      ],
      widths: [8, 10, 36, 56, 16, 11, 13, 10, 11, 13, 32, 8],
    },
    {
      name: 'Synthèse par niveau',
      header: ['Niveau', 'Périmètre', 'Coût 1 200 flacons (EUR)', 'Coût par flacon (EUR)', 'Part (%)', 'Lignes', 'Contrôle'],
      rows: [
        ...couts.map<Cell[]>(({ niveau, lignes: compte, cout }) => {
          const nom = NIVEAUX.find((entree) => entree.niveau === niveau)?.nom ?? ''
          return [niveau, nom, cout, arrondi(cout / FLACONS), arrondi((cout / total) * 100), compte, 'Réconcilié']
        }),
        ['', 'Total coût de revient', total, coutFlacon, 100, lignes.length, 'Réconcilié'],
      ],
      widths: [8, 52, 22, 20, 10, 9, 13],
    },
    {
      name: 'Identité produit',
      header: ['Champ', 'Valeur', 'Source'],
      rows: identite,
      widths: [30, 76, 20],
    },
  ])

  const buffer = await classeur.arrayBuffer()
  writeFileSync(TARGET, new Uint8Array(buffer))
  console.log(`${TARGET} — ${lignes.length} lignes, ${total.toFixed(2)} EUR, 3 feuilles (${(buffer.byteLength / 1024).toFixed(1)} Ko)`)
}

main().catch((erreur) => {
  console.error(erreur instanceof Error ? erreur.message : erreur)
  process.exit(1)
})
