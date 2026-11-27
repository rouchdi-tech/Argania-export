/**
 * Horodatage unique de la génération.
 *
 * `runChain` estampille chaque run (`runAt`, `runId`) et les écrivains Office
 * inscrivent une date de création : sans ancrage, deux exécutions de
 * `bun run livrables` produisent des fichiers différents et la CI ne peut pas
 * vérifier que le dossier versionné correspond au code.
 *
 * L'ancre se choisit dans cet ordre :
 *   1. `ARGANIA_RUN_AT` — date ISO 8601 imposée (démonstration datée) ;
 *   2. `SOURCE_DATE_EPOCH` — secondes Unix, convention des builds reproductibles ;
 *   3. la constante `DEFAULT` — régénération de référence, sans variable.
 */
const DEFAULT = '2026-03-02T09:00:00.000Z'

function resolveGeneratedAt(): string {
  const explicit = process.env.ARGANIA_RUN_AT?.trim()
  if (explicit) {
    const parsed = Date.parse(explicit)
    if (Number.isNaN(parsed)) throw new Error(`ARGANIA_RUN_AT invalide (ISO 8601 attendu) : ${explicit}`)
    return new Date(parsed).toISOString()
  }
  const epoch = process.env.SOURCE_DATE_EPOCH?.trim()
  if (epoch) {
    if (!/^\d+$/.test(epoch)) throw new Error(`SOURCE_DATE_EPOCH invalide (secondes Unix attendues) : ${epoch}`)
    return new Date(Number(epoch) * 1000).toISOString()
  }
  return DEFAULT
}

export const GENERATED_AT = resolveGeneratedAt()
