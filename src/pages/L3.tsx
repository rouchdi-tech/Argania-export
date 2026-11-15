import { useChain } from '../components/ChainContext'
import { StepTrace, ValidationNote } from '../components/StepTrace'
import { Callout, DataTable, ExportBar, ExportButton, Kpi, Panel, Pill, SectionHeading, StepHead, statusLabel } from '../components/ui'
import type { DocBlock } from '../lib/docx'
import { fileStem, saveDocx, saveJson, saveXlsx } from '../lib/exports'
import { money, num, pct } from '../lib/format'

export function L3() {
  const { result, scenario } = useChain()
  const { l3, dataset } = result
  const op = dataset.operation
  const stem = fileStem(op.id, 'L3', scenario)
  const blockingChecks = l3.checks.filter((c) => c.status === 'bloquant')

  const dossier = {
    meta: {
      operation: op.id,
      scenario,
      run: result.runId,
      generatedAt: result.runAt,
      disclaimer: 'Dossier préparatoire simulé — aucune déclaration officielle déposée, aucun système douanier connecté.',
    },
    regime: 'Exportation définitive',
    bureau: dataset.customs.find((f) => f.key === 'office')?.value ?? '',
    incoterm: op.incoterm,
    especeTarifaire: {
      candidates: l3.hsCandidates,
      retenue: null,
      statut: 'à valider par un expert douane',
    },
    valeurs: {
      factureEur: l3.invoiceTotal,
      tauxMadEur: op.rate,
      valeurDouaneMad: l3.customsValueMad,
    },
    poids: { netKg: l3.computedNet, brutKg: op.grossKg },
    colis: { cartons: op.cartons, palettes: op.pallets, quantiteFacturee: op.invoiceQty, quantiteColisage: op.packingQty },
    champs: dataset.customs,
    controles: l3.checks,
    statut: l3.blocked ? 'non validé — contradictions bloquantes' : 'prêt pour revue experte',
  }

  const fieldsHeader = ['Champ', 'Valeur', 'Origine', 'Statut']
  const fieldsRows = dataset.customs.map((f) => [f.label, f.value, f.origin, f.status])
  const checksHeader = ['Contrôle', 'Résultat', 'Détail', 'Règle']
  const checksRows = l3.checks.map((c) => [c.label, c.status, c.detail, c.rule])

  const docxBlocks = (): DocBlock[] => [
    { type: 'title', text: 'Fiche préparatoire douanière' },
    { type: 'subtitle', text: `Opération ${op.id} — exportation définitive · ${op.product} · ${op.buyer}` },
    {
      type: 'callout',
      text: 'Document de travail interne, non officiel : aucune déclaration en douane n’a été déposée et aucun système douanier n’est connecté. Espèce tarifaire, valeur en douane et origine sont soumises à un expert.',
    },
    { type: 'heading', text: '1. Cadre déclaratif' },
    {
      type: 'table',
      header: ['Rubrique', 'Valeur'],
      widths: [32, 68],
      rows: [
        ['Régime', 'Exportation définitive'],
        ['Bureau de douane', dossier.bureau],
        ['Incoterm® 2020', op.incoterm],
        ['Origine déclarée', 'Maroc (MA)'],
        ['Destination', op.buyer],
        ['Run', result.runId],
      ],
    },
    { type: 'heading', text: '2. Valeur, poids et colis' },
    {
      type: 'table',
      header: ['Élément', 'Valeur', 'Origine'],
      widths: [34, 34, 32],
      rows: [
        ['Valeur facture (FCA)', money(l3.invoiceTotal), 'Facture commerciale'],
        ['Taux de conversion', `${op.rate} MAD/EUR`, 'Hypothèse de travail'],
        ['Valeur en douane', `${num(l3.customsValueMad)} MAD`, 'Valeur FCA × taux'],
        ['Quantité facturée', `${num(op.invoiceQty)} flacons`, 'Facture'],
        ['Quantité colisagée', `${num(op.packingQty)} flacons`, 'Liste de colisage'],
        ['Poids net recalculé', `${num(l3.computedNet)} kg`, 'Quantité × 0,3 kg'],
        ['Poids brut', `${num(op.grossKg)} kg`, 'Liste de colisage'],
        ['Colis', `${op.cartons} cartons / ${op.pallets} palettes`, 'Liste de colisage'],
      ],
    },
    { type: 'heading', text: '3. Espèce tarifaire' },
    {
      type: 'paragraph',
      text: `Deux positions restent candidates : ${l3.hsCandidates.join(' et ')}. Aucune n’est confirmée par l’assistance : l’arbitrage relève d’un expert douane, avec un impact direct sur la base de taxation et sur les contrôles à l’import.`,
    },
    {
      type: 'table',
      header: ['Position', 'Libellé', 'Statut'],
      widths: [24, 54, 22],
      rows: l3.hsCandidates.map((h) => {
        const [code, ...label] = h.split(' — ')
        return [code, label.join(' — ') || h, 'à valider']
      }),
    },
    { type: 'heading', text: '4. Champs déclaratifs' },
    {
      type: 'table',
      header: ['Champ', 'Valeur', 'Origine', 'Statut'],
      widths: [28, 34, 26, 12],
      rows: dataset.customs.map((f) => [f.label, f.value, f.origin, f.status]),
    },
    { type: 'heading', text: '5. Contrôles de cohérence' },
    {
      type: 'table',
      header: ['Contrôle', 'Résultat', 'Détail'],
      widths: [30, 12, 58],
      rows: l3.checks.map((c) => [c.label, c.status, c.detail]),
    },
    { type: 'heading', text: '6. Conclusion et réserves' },
    {
      type: 'paragraph',
      text: l3.blocked
        ? `Dossier non validé : ${blockingChecks.map((c) => c.label).join(' ; ')}. Les quantités doivent être corrigées avant toute transmission à l’expert.`
        : `Aucune contradiction bloquante : ${l3.fieldsCorrect}/${l3.fieldsTotal} champs sont confirmés ou dérivés. Les alertes restantes portent sur la preuve d’origine et sur l’arbitrage tarifaire.`,
    },
    {
      type: 'paragraph',
      text: 'Réserves : espèce tarifaire et base de taxation à viser par un expert douane ; preuve d’origine EUR.1 à obtenir avant enlèvement ; aucune DUM déposée, aucun système douanier connecté.',
    },
    {
      type: 'paragraph',
      small: true,
      text: `Généré le ${new Date(result.runAt).toLocaleString('fr-FR')} — run ${result.runId} — données estimatives, aucune valeur officielle.`,
    },
  ]

  const exportXlsx = () =>
    saveXlsx(`${stem}.xlsx`, [
      { name: 'Champs déclaratifs', header: fieldsHeader, rows: fieldsRows, widths: [34, 48, 34, 14] },
      { name: 'Contrôles', header: checksHeader, rows: checksRows, widths: [46, 14, 72, 12] },
      {
        name: 'Synthèse',
        header: ['Rubrique', 'Valeur'],
        rows: [
          ['Opération', op.id],
          ['Régime', 'Exportation définitive'],
          ['Valeur facture', `${l3.invoiceTotal.toFixed(2)} EUR`],
          ['Taux retenu', `${op.rate} MAD/EUR (hypothèse)`],
          ['Valeur en douane', `${l3.customsValueMad.toLocaleString('fr-FR')} MAD`],
          ['Espèce tarifaire', `${l3.hsCandidates.join(' / ')} — à valider`],
          ['Champs exploitables', `${l3.fieldsCorrect}/${l3.fieldsTotal}`],
          ['Contrôles bloquants', blockingChecks.length],
          ['Statut', dossier.statut],
          ['Avertissement', 'Fiche préparatoire non officielle — revue d’un expert douane obligatoire.'],
        ],
        widths: [34, 92],
      },
    ])

  return (
    <>
      <StepHead
        code="L3"
        title="Préparation douanière"
        owner="Déclarant / responsable douane"
        problem="Réduire les incohérences d’un dossier déclaratif avant transmission à l’expert."
        result="Fiche préparatoire sur espèce, valeur et origine, avec dossier déclaratif simulé et contradictions signalées."
        inputs="Facture, liste de colisage, origine déclarée, positions tarifaires candidates à vérifier."
        workflow="Extraction → suggestion de champs → contrôles de cohérence → statut de validation."
        format="DOCX/PDF + JSON"
        validation="Aucune DUM déposée ; espèce tarifaire et base de taxation soumises à revue experte."
        indicator="Taux de champs corrects, contradictions bloquées"
      />

      <Panel>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi label="Valeur en douane" value={num(l3.customsValueMad)} unit="MAD" hint={`${money(l3.invoiceTotal)} FCA × ${op.rate} (taux estimatif)`} />
          <Kpi label="Champs exploitables" value={pct((l3.fieldsCorrect / l3.fieldsTotal) * 100)} hint={`${l3.fieldsCorrect}/${l3.fieldsTotal} confirmés ou dérivés`} tone={l3.fieldsCorrect / l3.fieldsTotal > 0.7 ? 'ok' : 'warn'} />
          <Kpi label="Contrôles conformes" value={`${l3.checks.filter((c) => c.status === 'conforme').length}/${l3.checks.length}`} hint={`${l3.checks.filter((c) => c.status === 'alerte').length} en alerte`} />
          <Kpi label="Statut du dossier" value={l3.blocked ? 'Non validé' : 'Prêt revue'} hint={l3.blocked ? `${blockingChecks.length} contradiction(s) bloquante(s)` : 'Sous réserve de la revue experte'} tone={l3.blocked ? 'danger' : 'ok'} />
        </div>
        <div className="mt-3">
          <Callout tone={l3.blocked ? 'danger' : 'warn'} title="Garde-fou : aucune déclaration officielle">
            Ce dossier est un document de travail interne. Aucune DUM n’est déposée, aucun système douanier (BAD, PortNet) n’est
            connecté. L’espèce tarifaire proposée par l’assistance n’est jamais confirmée par le modèle : elle porte le statut « à
            valider » jusqu’au visa de l’expert.
          </Callout>
        </div>
      </Panel>

      <div className="grid gap-2 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Panel>
          <SectionHeading index="L3.1" aside={`${l3.missingFields.length} champ(s) à lever`}>
            Champs de la fiche préparatoire
          </SectionHeading>
          <DataTable
            dense
            rows={dataset.customs}
            columns={[
              { key: 'label', label: 'Champ', render: (f) => <span className="leading-snug">{f.label}</span> },
              { key: 'value', label: 'Valeur', render: (f) => <span className="font-medium">{f.value}</span> },
              { key: 'origin', label: 'Origine', render: (f) => <span className="text-[12px] text-muted">{f.origin}</span> },
              { key: 'status', label: 'Statut', width: '6.5rem', render: (f) => <Pill tone={statusLabel(f.status)}>{f.status}</Pill> },
            ]}
          />
        </Panel>

        <Panel>
          <SectionHeading index="L3.2" aside="Six contrôles déterministes">
            Contrôles de cohérence
          </SectionHeading>
          <ul className="grid gap-2">
            {l3.checks.map((c) => (
              <li key={c.id} className="rounded-[var(--radius-card-sm)] bg-soft p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[13px] font-medium leading-snug">{c.label}</p>
                  <Pill tone={statusLabel(c.status)}>{c.status}</Pill>
                </div>
                <p className="mt-1 text-[12.5px] leading-snug text-muted">{c.detail}</p>
                <p className="mt-1 text-[11px] text-faint">{c.rule}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel>
        <SectionHeading index="L3.3" aside="Deux positions candidates — arbitrage expert nécessaire">
          Espèce tarifaire et valeur
        </SectionHeading>
        <div className="grid gap-2 md:grid-cols-3">
          <Callout tone="warn" title="Position 1515 90 90">
            Huiles végétales fixes, autres. Cohérente avec un produit non transformé, mais la présentation en flacon cosmétique
            retail interroge la frontière avec les préparations de beauté.
          </Callout>
          <Callout tone="warn" title="Position 3304 99 00">
            Préparations de beauté et de soin. Défendable si le produit est conditionné et présenté comme soin, avec un impact direct
            sur la base de taxation et les contrôles à l’import.
          </Callout>
          <Callout tone="neutral" title="Décision du workflow">
            Aucune position n’est retenue automatiquement : le champ reste « à valider » et la valeur en douane est calculée sur la
            valeur FCA, sans ajustement, sous réserve de la règle d’origine préférentielle.
          </Callout>
        </div>
        <div className="mt-3">
          <Callout tone={l3.blocked ? 'danger' : 'ok'} title={l3.blocked ? 'Contradictions bloquantes détectées' : 'Aucune contradiction bloquante'}>
            {l3.blocked
              ? blockingChecks.map((c) => `${c.label} : ${c.detail}`).join(' — ')
              : 'Quantité facturée, quantité colisagée, poids net et poids brut concordent. Les alertes restantes portent sur la preuve d’origine et sur l’arbitrage tarifaire, qui relèvent d’une décision humaine.'}
          </Callout>
        </div>
        <div className="mt-4">
          <ValidationNote>
            Expert douane : visa requis sur l’espèce tarifaire, la valeur en douane et la preuve d’origine avant toute déclaration.
            Le dossier exporté en JSON conserve les deux positions, les contrôles et le statut exact de chaque champ.
          </ValidationNote>
        </div>
      </Panel>

      <Panel>
        <SectionHeading index="L3.4" aside="Sortie JSON native du workflow">
          Aperçu du dossier déclaratif
        </SectionHeading>
        <details className="rounded-[var(--radius-card-sm)] bg-soft p-3">
          <summary className="cursor-pointer text-[13px] font-medium">Afficher le JSON préparatoire</summary>
          <pre className="mt-3 max-h-96 overflow-auto text-[11.5px] leading-relaxed whitespace-pre-wrap text-ink-2">
            {JSON.stringify(dossier, null, 2)}
          </pre>
        </details>
      </Panel>

      <ExportBar note={`Fiche, contrôles et JSON — ${stem}`}>
        <ExportButton onClick={exportXlsx}>Exporter XLSX</ExportButton>
        <ExportButton onClick={() => saveJson(`${stem}.json`, dossier)}>Exporter JSON</ExportButton>
        <ExportButton onClick={() => saveDocx(`${stem}.docx`, docxBlocks(), { operationId: op.id })}>Exporter DOCX</ExportButton>
      </ExportBar>

      <StepTrace code="L3" />
    </>
  )
}
