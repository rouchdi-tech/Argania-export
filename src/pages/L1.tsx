import { useChain } from '../components/ChainContext'
import { StepTrace, ValidationNote } from '../components/StepTrace'
import { Callout, DataTable, ExportBar, ExportButton, Kpi, Panel, Pill, SectionHeading, StepHead, statusLabel } from '../components/ui'
import { COMPANY } from '../lib/dataset'
import type { DocBlock } from '../lib/docx'
import { fileStem, saveCsv, saveDocx, saveXlsx } from '../lib/exports'
import { num, pct } from '../lib/format'

export function L1() {
  const { result, scenario } = useChain()
  const { l1, dataset } = result
  const op = dataset.operation
  const stem = fileStem(op.id, 'L1', scenario)

  const rows = dataset.compliance.map((c) => ({
    ...c,
    sourced: Boolean(c.source && c.sourceDate),
  }))

  const headerRows = rows.map((c) => [
    c.id,
    c.obligation,
    c.authority,
    c.document,
    c.source,
    c.sourceDate || 'non datée',
    c.version,
    c.sourced ? c.status : 'non sourcé',
    c.action,
  ])

  const docxBlocks = (): DocBlock[] => [
    { type: 'title', text: 'Fiche réglementaire — export de cosmétique' },
    { type: 'subtitle', text: `${COMPANY.name} · opération ${op.id} · ${op.product} · destination France` },
    {
      type: 'callout',
      text: 'Document préparatoire produit par le workflow L1 : aucune conclusion de conformité. Chaque ligne non couverte par une source officielle datée reste « à vérifier » et doit être validée par le responsable conformité.',
    },
    { type: 'heading', text: '1. Identification' },
    {
      type: 'table',
      header: ['Rubrique', 'Valeur'],
      widths: [32, 68],
      rows: [
        ['Entreprise', COMPANY.name],
        ['Opération', `${op.id} — exportation`],
        ['Produit', op.product],
        ['Acheteur', op.buyer],
        ['Incoterm® 2020', op.incoterm],
        ['Responsable métier', 'Responsable conformité / import'],
        ['Run de génération', result.runId],
      ],
    },
    { type: 'heading', text: '2. Obligations applicables' },
    {
      type: 'table',
      header: ['Réf', 'Obligation', 'Autorité', 'Document requis', 'Source datée', 'Statut'],
      widths: [6, 30, 17, 20, 18, 9],
      rows: rows.map((r) => [
        r.id,
        r.obligation,
        r.authority,
        r.document,
        `${r.source} — ${r.sourceDate || 'date absente'} (${r.version})`,
        r.sourced ? r.status : 'non sourcé',
      ]),
    },
    { type: 'heading', text: '3. Actions de vérification' },
    { type: 'table', header: ['Réf', 'Action'], widths: [8, 92], rows: rows.map((r) => [r.id, r.action]) },
    { type: 'heading', text: '4. Check-list documentaire' },
    {
      type: 'table',
      header: ['Pièce', 'Obligatoire', 'Disponible', 'Responsable', 'Commentaire'],
      widths: [34, 11, 11, 16, 28],
      rows: dataset.complianceDocs.map((d) => [
        d.label,
        d.required ? 'oui' : 'non',
        d.provided ? 'disponible' : 'manquante',
        d.owner,
        d.note ?? '',
      ]),
    },
    { type: 'heading', text: '5. Synthèse et limites' },
    {
      type: 'paragraph',
      text: `${l1.sourced} des ${l1.applicable} obligations applicables disposent d’une source datée (${l1.sourcedPct} %). ${l1.confirmed} sont confirmées, ${l1.toVerify} restent à vérifier, ${l1.unsourced.length} ne sont pas sourcées. ${l1.docsProvided}/${l1.docsRequired} pièces obligatoires sont disponibles.`,
    },
    {
      type: 'paragraph',
      text: 'Limite méthodologique : un corpus documentaire daté ne couvre pas une évolution réglementaire postérieure. Les sources citées doivent être re-téléchargées et datées le jour du dépôt ; la veille réglementaire reste humaine.',
    },
    {
      type: 'paragraph',
      small: true,
      text: `Généré le ${new Date(result.runAt).toLocaleString('fr-FR')} — run ${result.runId} — données estimatives, aucune valeur officielle.`,
    },
  ]

  const exportXlsx = () =>
    saveXlsx(`${stem}.xlsx`, [
      {
        name: 'Fiche réglementaire',
        header: ['Réf', 'Obligation', 'Autorité', 'Document requis', 'Source', 'Date source', 'Version', 'Statut', 'Action de vérification'],
        rows: headerRows,
        widths: [6, 52, 26, 38, 42, 12, 22, 14, 44],
      },
      {
        name: 'Check-list pièces',
        header: ['Réf', 'Pièce', 'Obligatoire', 'Disponible', 'Responsable', 'Commentaire'],
        rows: dataset.complianceDocs.map((d) => [d.id, d.label, d.required ? 'oui' : 'non', d.provided ? 'oui' : 'non', d.owner, d.note ?? '']),
        widths: [6, 40, 12, 12, 20, 44],
      },
      {
        name: 'Synthèse',
        header: ['Indicateur', 'Valeur'],
        rows: [
          ['Obligations applicables', l1.applicable],
          ['Obligations sourcées', `${l1.sourced} (${l1.sourcedPct} %)`],
          ['Obligations confirmées', l1.confirmed],
          ['Obligations à vérifier', l1.toVerify],
          ['Pièces obligatoires fournies', `${l1.docsProvided}/${l1.docsRequired}`],
          ['Statut du livrable', 'Fiche préparatoire — validation conformité requise'],
          ['Limite', 'Aucune conclusion de conformité ; sources à re-télécharger et dater avant dépôt.'],
        ],
        widths: [38, 70],
      },
    ])

  return (
    <>
      <StepHead
        code="L1"
        title="Vérification des réglementations"
        owner="Responsable conformité / import"
        problem="Éviter l’omission d’une obligation applicable à un cosmétique exporté vers la France."
        result="Fiche des obligations sourcées, liste des autorités, documents requis et points non confirmés."
        inputs="Description produit, pays de destination, sources officielles datées et extraits documentaires."
        workflow="Recherche documentaire/RAG → extraction des règles → citations → check-list → approbation."
        format="DOCX/PDF + XLSX"
        validation="Chaque règle sourcée et datée ; statut « à vérifier » en cas d’incertitude."
        indicator="Part de contrôles sourcés, oublis détectés"
      />

      <Panel>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi label="Obligations sourcées" value={pct(l1.sourcedPct)} hint={`${l1.sourced}/${l1.applicable} obligations avec source datée`} tone={l1.sourcedPct === 100 ? 'ok' : 'warn'} />
          <Kpi label="Confirmées" value={String(l1.confirmed)} hint={`sur ${l1.applicable} obligations applicables`} />
          <Kpi label="À vérifier" value={String(l1.toVerify)} hint="Statut « à vérifier » conservé dans le livrable" tone="warn" />
          <Kpi label="Pièces disponibles" value={`${l1.docsProvided}/${l1.docsRequired}`} hint={`${l1.missingDocs.length} pièce(s) manquante(s) suivie(s)`} tone={l1.missingDocs.length ? 'warn' : 'ok'} />
        </div>
        <div className="mt-3">
          <Callout tone="warn" title="Livrable préparatoire, jamais une attestation">
            Le workflow produit une fiche de travail sourcée, pas une conclusion de conformité. Toute ligne non couverte par un
            extrait officiel daté reste « à vérifier », et la validation revient au responsable conformité.
          </Callout>
        </div>
      </Panel>

      <Panel>
        <SectionHeading index="L1.1" aside={`${num(rows.length)} obligations · ${l1.unsourced.length} non sourcée(s)`}>
          Fiche réglementaire
        </SectionHeading>
        <DataTable
          dense
          rows={rows}
          columns={[
            { key: 'id', label: 'Réf', width: '3rem', render: (r) => <span className="text-muted tabular-nums">{r.id}</span> },
            {
              key: 'obligation',
              label: 'Obligation',
              render: (r) => (
                <span>
                  <span className="leading-snug">{r.obligation}</span>
                  <span className="mt-0.5 block text-[12px] text-muted">{r.authority}</span>
                </span>
              ),
            },
            { key: 'document', label: 'Document requis', render: (r) => <span className="text-[12.5px] text-ink-2">{r.document}</span> },
            {
              key: 'source',
              label: 'Source datée',
              render: (r) => (
                <span className="text-[12px]">
                  <span className="block text-ink-2">{r.source}</span>
                  <span className="block text-muted">
                    {r.sourceDate || 'date absente'} · {r.version}
                  </span>
                </span>
              ),
            },
            {
              key: 'status',
              label: 'Statut',
              width: '8.5rem',
              render: (r) => <Pill tone={r.sourced ? statusLabel(r.status) : 'danger'}>{r.sourced ? r.status : 'non sourcé'}</Pill>,
            },
            { key: 'action', label: 'Action de vérification', render: (r) => <span className="text-[12.5px] leading-snug text-muted">{r.action}</span> },
          ]}
        />
      </Panel>

      <div className="grid gap-2 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Panel>
          <SectionHeading index="L1.2" aside="Pièces à réunir avant expédition">
            Check-list documentaire
          </SectionHeading>
          <DataTable
            dense
            rows={dataset.complianceDocs}
            columns={[
              { key: 'label', label: 'Pièce', render: (d) => d.label },
              { key: 'owner', label: 'Responsable', width: '8rem', render: (d) => <span className="text-muted">{d.owner}</span> },
              {
                key: 'state',
                label: 'État',
                width: '7rem',
                render: (d) => <Pill tone={d.provided ? 'ok' : d.required ? 'danger' : 'neutral'}>{d.provided ? 'fournie' : d.required ? 'manquante' : 'optionnelle'}</Pill>,
              },
            ]}
          />
          {l1.missingDocs.length > 0 && (
            <div className="mt-3">
              <Callout tone="warn" title="Pièces bloquantes pour la suite">
                {l1.missingDocs.map((d) => d.label).join(' · ')}. Sans elles, l’étape L5 refusera la levée documentaire et le
                transitaire peut refuser l’enlèvement.
              </Callout>
            </div>
          )}
        </Panel>

        <Panel>
          <SectionHeading index="L1.3" aside="Validation et limites">
            Approbation conformité
          </SectionHeading>
          <ValidationNote>
            Fiche approuvée avec réserves : {l1.toVerify} obligations restent « à vérifier » et doivent être levées avant dépôt réel.
            Les sources citées ({dataset.compliance.length} références) doivent être re-téléchargées et datées le jour de la
            déclaration.
          </ValidationNote>
          <div className="mt-3 grid gap-2">
            <p className="text-[13px] leading-relaxed text-ink-2">
              <strong>Oublis détectés :</strong> {l1.unsourced.length ? l1.unsourced.join(', ') : 'aucun'} obligation(s) sans source
              datée. Les contrôles de complétude portent sur les 8 obligations extraites du support et du corpus fourni.
            </p>
            <p className="text-[13px] leading-relaxed text-ink-2">
              <strong>Limite méthodologique :</strong> un RAG fermé sur un corpus daté ne détecte pas une évolution réglementaire
              postérieure. La date de consultation fait partie du livrable, la veille reste humaine.
            </p>
          </div>
        </Panel>
      </div>

      <ExportBar note={`Fiche, check-list et synthèse — ${stem}.xlsx`}>
        <ExportButton onClick={exportXlsx}>Exporter XLSX</ExportButton>
        <ExportButton onClick={() => saveCsv(`${stem}-obligations.csv`, ['Réf', 'Obligation', 'Autorité', 'Document', 'Source', 'Date', 'Version', 'Statut', 'Action'], headerRows)}>
          Exporter CSV
        </ExportButton>
        <ExportButton onClick={() => saveDocx(`${stem}.docx`, docxBlocks(), { operationId: op.id })}>Exporter DOCX</ExportButton>
      </ExportBar>

      <StepTrace code="L1" />
    </>
  )
}
