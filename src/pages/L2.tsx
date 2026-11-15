import { useChain } from '../components/ChainContext'
import { StepTrace, ValidationNote } from '../components/StepTrace'
import { Callout, DataTable, ExportBar, ExportButton, Kpi, Panel, Pill, SectionHeading, StepHead } from '../components/ui'
import { fileStem, saveCsv, saveXlsx } from '../lib/exports'
import { decimal, money, num, pct } from '../lib/format'

const INCOTERM_ROWS = [
  { task: 'Emballage et marquage export', seller: 'Oui', buyer: 'Non' },
  { task: 'Transport local jusqu’au lieu de livraison FCA', seller: 'Oui', buyer: 'Non' },
  { task: 'Dédouanement export (Maroc)', seller: 'Oui', buyer: 'Non' },
  { task: 'Chargement sur le véhicule au lieu FCA', seller: 'Oui', buyer: 'Non' },
  { task: 'Fret principal et transit international', seller: 'Non', buyer: 'Oui' },
  { task: 'Assurance de la marchandise en transit', seller: 'Optionnel', buyer: 'Recommandé' },
  { task: 'Dédouanement import (France)', seller: 'Non', buyer: 'Oui' },
  { task: 'Livraison finale Lyon', seller: 'Non', buyer: 'Oui' },
]

export function L2() {
  const { result, scenario } = useChain()
  const { l2, dataset } = result
  const op = dataset.operation
  const stem = fileStem(op.id, 'L2', scenario)

  const comparison = [
    { label: 'Fret de base (lignes détaillées)', values: l2.offers.map((o) => money(o.subtotal)) },
    { label: 'Surcharge carburant', values: l2.offers.map((o) => `${o.surchargeLabel} · ${money(o.surchargeAmount)}`) },
    { label: 'Fret total', values: l2.offers.map((o) => money(o.freight)) },
    { label: 'Assurance ad valorem (0,35 %)', values: l2.offers.map((o) => money(o.insurance)) },
    { label: 'Coût de possession pendant transit', values: l2.offers.map((o) => money(o.possession)) },
    { label: 'Coût complet comparable', values: l2.offers.map((o) => money(o.landed)), strong: true },
    { label: 'Coût par kg taxable', values: l2.offers.map((o) => money(o.perKg)) },
    { label: 'Délai annoncé', values: l2.offers.map((o) => `${o.days} jours`) },
    { label: 'Validité de l’offre', values: l2.offers.map((o) => `${o.validityDays} jours`) },
    { label: 'Périmètre', values: l2.offers.map((o) => o.scope) },
    { label: 'Conditions de règlement', values: l2.offers.map((o) => o.payment) },
  ] as { label: string; values: string[]; strong?: boolean }[]

  const exportXlsx = () =>
    saveXlsx(`${stem}.xlsx`, [
      {
        name: 'Comparatif cotations',
        header: ['Poste', ...l2.offers.map((o) => o.carrier)],
        rows: [
          ...l2.offers[0].lines.map((_, i) => [
            `Ligne ${i + 1} — ${l2.offers[0].lines[i].label}`,
            ...l2.offers.map((o) => o.lines[i]?.amount ?? 0),
          ]),
          ['Sous-total (EUR)', ...l2.offers.map((o) => o.subtotal)],
          ['Surcharge carburant (EUR)', ...l2.offers.map((o) => o.surchargeAmount)],
          ['Fret total (EUR)', ...l2.offers.map((o) => o.freight)],
          ['Assurance ad valorem (EUR)', ...l2.offers.map((o) => o.insurance)],
          ['Coût de possession (EUR)', ...l2.offers.map((o) => o.possession)],
          ['Coût complet (EUR)', ...l2.offers.map((o) => o.landed)],
          ['Coût par kg taxable (EUR)', ...l2.offers.map((o) => o.perKg)],
          ['Délai (jours)', ...l2.offers.map((o) => o.days)],
          ['Éligibilité (≤ 8 jours)', ...l2.offers.map((o) => (o.eligible ? 'oui' : 'non'))],
        ],
        widths: [42, 22, 22],
      },
      {
        name: 'Dossier transport',
        header: ['Champ', 'Valeur'],
        rows: [
          ['Opération', op.id],
          ['Produit', op.product],
          ['Incoterm® 2020', op.incoterm],
          ['Origine', 'Casablanca, Maroc'],
          ['Destination', op.buyer],
          ['Colis', `${op.cartons} cartons sur ${op.pallets} palettes`],
          ['Poids brut', `${op.grossKg} kg`],
          ['Volume', `${decimal(op.volumeM3)} m³`],
          ['Poids taxable (route, 333 kg/m³)', `${l2.taxableKg} kg`],
          ['Transporteur retenu', `${l2.recommended.carrier} — ${l2.recommended.days} jours`],
          ['Coût complet retenu', `${l2.recommended.landed.toFixed(2)} EUR`],
          ['Motif de l’arbitrage', l2.reason],
          ['ETA contractuelle', new Date(op.eta).toLocaleString('fr-FR')],
        ],
        widths: [38, 90],
      },
      {
        name: 'Check-list documents',
        header: ['Réf', 'Pièce', 'Obligatoire', 'Disponible', 'Responsable', 'Commentaire'],
        rows: dataset.logisticsDocs.map((d) => [d.id, d.label, d.required ? 'oui' : 'non', d.provided ? 'oui' : 'non', d.owner, d.note ?? '']),
        widths: [6, 42, 12, 12, 18, 42],
      },
      {
        name: 'Incoterm FCA',
        header: ['Tâche', 'Vendeur (Argania)', 'Acheteur (Botanique & Co)'],
        rows: INCOTERM_ROWS.map((r) => [r.task, r.seller, r.buyer]),
        widths: [50, 20, 24],
      },
    ])

  return (
    <>
      <StepHead
        code="L2"
        title="Organisation logistique et documentaire"
        owner="Responsable transport"
        problem="Choisir une cotation justifiée et éviter les pièces manquantes au départ."
        result="Comparateur de deux cotations, dossier d’expédition et check-list documentaire."
        inputs="Incoterm FCA, colis, poids, volume, délais, offres chiffrées, documents disponibles."
        workflow="Lecture des offres → harmonisation des unités → calculs → analyse IA → génération du dossier."
        format="XLSX + PDF"
        validation="Devises, périmètres des offres et responsabilités Incoterm vérifiés."
        indicator="Écart de coût, taux de pièces complètes"
      />

      <Panel>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi label="Poids taxable" value={num(l2.taxableKg)} unit="kg" hint={`max(${op.grossKg} kg ; ${decimal(op.volumeM3)} m³ × 333)`} />
          <Kpi label="Offre retenue" value={l2.recommended.carrier} hint={`${l2.recommended.days} jours — ${money(l2.recommended.landed)} tout compris`} tone="violet" />
          <Kpi label="Écart de coût complet" value={`${money(l2.saving)}`} hint={`${pct(l2.savingPct)} vs l’offre suivante`} tone={l2.savingPct >= 2 ? 'ok' : 'warn'} />
          <Kpi label="Pièces complètes" value={`${l2.docsProvided}/${l2.docsRequired}`} hint={`${l2.missingDocs.length} pièce(s) à obtenir`} tone={l2.missingDocs.length ? 'warn' : 'ok'} />
        </div>
      </Panel>

      <Panel>
        <SectionHeading index="L2.1" aside="Montants en EUR, unités harmonisées avant comparaison">
          Comparateur de cotations
        </SectionHeading>
        <DataTable
          rows={comparison}
          columns={[
            { key: 'label', label: 'Poste de coût', render: (r) => <span className={r.strong ? 'font-medium' : ''}>{r.label}</span> },
            ...l2.offers.map((o, i) => ({
              key: o.id,
              label: `${o.carrier}${o.id === l2.recommended.id ? ' ✓' : ''}`,
              align: 'right' as const,
              render: (r: { values: string[]; strong?: boolean }) => (
                <span className={r.strong ? 'font-medium' : ''}>{r.values[i]}</span>
              ),
            })),
          ]}
        />
        <div className="mt-4 grid gap-2 lg:grid-cols-2">
          <Callout tone="violet" title="Arbitrage appliqué (règle RG-L2-03)">
            {l2.reason}
          </Callout>
          <ValidationNote>
            Transitaire : offre {l2.recommended.id} à confirmer par écrit, notamment le périmètre de la surcharge carburant et la
            validité de {l2.recommended.validityDays} jours. L’assurance n’est pas incluse dans les cotations : elle est ajoutée par
            le moteur pour rendre les offres comparables.
          </ValidationNote>
        </div>
      </Panel>

      <div className="grid gap-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel>
          <SectionHeading index="L2.2" aside="Incoterms® 2020 — vente au départ">
            Partage des responsabilités FCA
          </SectionHeading>
          <DataTable
            dense
            rows={INCOTERM_ROWS}
            columns={[
              { key: 'task', label: 'Tâche', render: (r) => r.task },
              { key: 'seller', label: 'Argania', align: 'right', width: '7rem', render: (r) => r.seller },
              { key: 'buyer', label: 'Acheteur', align: 'right', width: '8rem', render: (r) => r.buyer },
            ]}
          />
        </Panel>

        <Panel>
          <SectionHeading index="L2.3" aside="Dossier transmis au transitaire">
            Dossier logistique d’expédition
          </SectionHeading>
          <dl className="grid gap-2 text-[13px]">
            {[
              ['Expédition', `${op.cartons} cartons · ${op.pallets} palettes · ${op.grossKg} kg brut · ${decimal(op.volumeM3)} m³`],
              ['Itinéraire', l2.recommended.mode],
              ['Enlèvement', `${op.incoterm} — ${new Date(op.departure).toLocaleString('fr-FR')}`],
              ['ETA contractuelle', new Date(op.eta).toLocaleString('fr-FR')],
              ['Assurance', `ad valorem 0,35 % — prime estimée ${money(l2.recommended.insurance)}`],
              ['Documents manquants', l2.missingDocs.length ? l2.missingDocs.map((d) => d.label).join(' · ') : 'aucun'],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-wrap justify-between gap-2 border-b border-line pb-2 last:border-0">
                <dt className="text-muted">{k}</dt>
                <dd className="max-w-[62%] text-right leading-snug">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-3 flex flex-wrap gap-2">
            {dataset.logisticsDocs.map((d) => (
              <Pill key={d.id} tone={d.provided ? 'ok' : d.required ? 'danger' : 'neutral'}>
                {d.label}
              </Pill>
            ))}
          </div>
        </Panel>
      </div>

      <ExportBar note={`Comparatif, dossier et check-list — ${stem}.xlsx`}>
        <ExportButton onClick={exportXlsx}>Exporter XLSX</ExportButton>
        <ExportButton
          onClick={() =>
            saveCsv(
              `${stem}-comparatif.csv`,
              ['Poste', ...l2.offers.map((o) => o.carrier)],
              comparison.map((r) => [r.label, ...r.values]),
            )
          }
        >
          Exporter CSV
        </ExportButton>
        <ExportButton onClick={() => window.print()}>Version PDF</ExportButton>
      </ExportBar>

      <StepTrace code="L2" />
    </>
  )
}
