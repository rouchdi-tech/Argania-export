#!/usr/bin/env node
/**
 * Vérifie que `docs/livrables/` est bien la sortie reproductible du moteur.
 *
 * Quatre contrôles, dans cet ordre :
 *   1. régénération — `bun run livrables` doit reproduire exactement le dossier
 *      versionné (aucun fichier ajouté, supprimé ou modifié) ;
 *   2. déterminisme — une seconde exécution doit produire les mêmes octets ;
 *   3. formats — chaque PDF, DOCX, XLSX, JSON, CSV, Markdown et texte doit être
 *      lisible et complet (en-tête, archive ZIP, JSON analysable) ;
 *   4. manifeste — `MANIFESTE.txt` doit lister tous les fichiers produits, avec
 *      leur taille exacte, et rien d'autre.
 *
 * La comparaison normalise les fins de ligne des fichiers texte : git convertit
 * les CRLF au checkout sur Windows, et un simple `git diff` y signalerait un
 * faux écart, alors que le contenu est identique.
 *
 * Usage : bun run check:livrables (ou node scripts/check-livrables.mjs).
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const DOSSIER = path.join(ROOT, 'docs', 'livrables')
const MANIFESTE = 'docs/livrables/MANIFESTE.txt'
const MOTEUR = process.env.FREEBUFF_BUN || 'bun'
// Le CSV est produit en CRLF pour Excel : on le compare tel quel.
const NORMALISES = new Set(['.md', '.txt', '.json'])
const ECHECS = []

const estZip = (octets) =>
  octets.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])) &&
  octets.includes('[Content_Types].xml')
const nonVide = (octets) => octets.toString('utf8').trim().length > 0

const FORMATS = {
  '.pdf': (octets) =>
    octets.subarray(0, 5).toString('latin1') === '%PDF-' &&
    octets.subarray(-2048).includes('%%EOF'),
  '.docx': estZip,
  '.xlsx': estZip,
  '.json': (octets) => {
    try {
      JSON.parse(octets.toString('utf8'))
      return true
    } catch {
      return false
    }
  },
  '.csv': (octets) =>
    octets.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf])) &&
    octets.toString('utf8').trim().split('\n').length > 1,
  '.md': nonVide,
  '.txt': nonVide,
}

function lister(dossier) {
  const chemins = []
  for (const entree of readdirSync(dossier, { withFileTypes: true })) {
    const chemin = path.join(dossier, entree.name)
    if (entree.isDirectory()) chemins.push(...lister(chemin))
    else chemins.push(chemin)
  }
  return chemins.sort()
}

const relatif = (chemin) => path.relative(ROOT, chemin).split(path.sep).join('/')

function octets(chemin) {
  const brut = readFileSync(chemin)
  if (!NORMALISES.has(path.extname(chemin).toLowerCase())) return brut
  return Buffer.from(brut.toString('utf8').replace(/\r\n/g, '\n'), 'utf8')
}

function etat() {
  const fichiers = new Map()
  for (const chemin of lister(DOSSIER)) {
    const contenu = octets(chemin)
    fichiers.set(relatif(chemin), {
      chemin,
      taille: contenu.length,
      empreinte: createHash('sha256').update(contenu).digest('hex'),
    })
  }
  return fichiers
}

function resume(noms, limite = 6) {
  if (noms.length <= limite) return noms.join(', ')
  return `${noms.slice(0, limite).join(', ')}… (${noms.length} au total)`
}

function comparer(avant, apres, quoi) {
  const ajoutes = [...apres.keys()].filter((nom) => !avant.has(nom))
  const supprimes = [...avant.keys()].filter((nom) => !apres.has(nom))
  const modifies = [...apres]
    .filter(([nom, { empreinte }]) => avant.has(nom) && avant.get(nom).empreinte !== empreinte)
    .map(([nom]) => nom)
  if (!ajoutes.length && !supprimes.length && !modifies.length) return true

  const details = [
    modifies.length && `modifiés : ${resume(modifies)}`,
    ajoutes.length && `ajoutés : ${resume(ajoutes)}`,
    supprimes.length && `supprimés : ${resume(supprimes)}`,
  ].filter(Boolean)
  ECHECS.push(`${quoi} — ${details.join(' ; ')}`)
  return false
}

function regenerer(passe) {
  try {
    execFileSync(MOTEUR, ['run', 'livrables'], { cwd: ROOT, stdio: 'pipe' })
    return true
  } catch (erreur) {
    const sortie = `${erreur.stdout ?? ''}${erreur.stderr ?? ''}`.trim()
    ECHECS.push(
      `régénération ${passe} — « bun run livrables » a échoué\n` +
        sortie.split('\n').slice(-8).map((ligne) => `    ${ligne}`).join('\n'),
    )
    return false
  }
}

function verifier_formats(fichiers) {
  for (const [nom, { chemin }] of fichiers) {
    const controle = FORMATS[path.extname(chemin).toLowerCase()]
    if (!controle) {
      ECHECS.push(`${nom} — extension inattendue dans le dossier généré`)
      continue
    }
    if (!controle(octets(chemin))) {
      ECHECS.push(`${nom} — fichier illisible ou tronqué`)
    }
  }
}

function verifier_manifeste(fichiers) {
  let texte
  try {
    texte = readFileSync(path.join(ROOT, MANIFESTE), 'utf8')
  } catch {
    ECHECS.push(`${MANIFESTE} — manifeste absent`)
    return
  }

  const declares = new Map()
  for (const ligne of texte.matchAll(/^\s{2}(docs\/livrables\/\S+)\s{2,}(\d+) o\s+—/gm)) {
    declares.set(ligne[1], Number(ligne[2]))
  }

  const attendus = new Set([...fichiers.keys()].filter((nom) => nom !== MANIFESTE))
  const oublies = [...attendus].filter((nom) => !declares.has(nom))
  const fantomes = [...declares.keys()].filter((nom) => !attendus.has(nom))
  if (oublies.length) ECHECS.push(`manifeste — fichiers non listés : ${resume(oublies)}`)
  if (fantomes.length) ECHECS.push(`manifeste — fichiers listés mais absents : ${resume(fantomes)}`)

  const tailles = [...attendus]
    .filter((nom) => declares.has(nom) && declares.get(nom) !== fichiers.get(nom).taille)
    .map((nom) => `${nom} (${declares.get(nom)} o annoncés, ${fichiers.get(nom).taille} o)`)
  if (tailles.length) ECHECS.push(`manifeste — tailles divergentes : ${resume(tailles)}`)
}

function main() {
  const avant = etat()
  if (!regenerer(1)) return rapport(0)

  const genere = etat()
  const reproduit = comparer(avant, genere, 'régénération')
  verifier_formats(genere)
  verifier_manifeste(genere)

  if (reproduit && regenerer(2)) {
    comparer(genere, etat(), 'déterminisme (deux passes)')
  }

  return rapport(genere.size)
}

function rapport(nombre) {
  if (ECHECS.length) {
    console.error('Régénération non vérifiable :')
    for (const echec of ECHECS) console.error(' -', echec)
    return 1
  }
  console.log(
    `Livrables vérifiés : ${nombre} fichiers reproduits à l'identique, ` +
      'deux passes identiques, formats valides, manifeste complet.',
  )
  return 0
}

process.exit(main())
