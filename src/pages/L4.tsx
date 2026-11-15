import { useChain } from '../components/ChainContext'
import { StepTrace, ValidationNote } from '../components/StepTrace'
import { Callout, DataTable, ExportBar, ExportButton, Kpi, Panel, Pill, SectionHeading, StepHead, severityTone } from '../components/ui'
import { fileStem, saveCsv, saveXlsx } from '../lib/exports'
import { decimal, num, stamp } from '../lib/format'

export function L4() {
  const { result, scenario } = useChain()
  const { l4, dataset } = result
  const op = dataset.operation
  const stem = fileStem(op.id, 'L4', scenario)

  const journalHeader = ['ID', 'Horodatage', 'Lieu', 'Statut', 'Source', 'Écart vs ETA (h)', 'Alerte']
  const journalRows = l4.rows.map((e) => [
    e.id,
    new Date(e.at).toLocaleString('fr-FR'),
    e.place,
    e.note ? `${e.status} — ${e.note}` : e.status,
    e.source,
    e.delayH ?? '',
    e.flag ?? '',
  ])

  const exportXlsx = () =>
    saveXlsx(`${stem}.xlsx`, [
      { name: 'Journal événements', header: journalHeader, rows: journalRows, widths: [10, 20, 30, 52, 14, 16, 22] },
      {
        name: 'Alertes',
        header: ['ID', 'Horodatage', 'Sévérité', 'Alerte', 'Détail'],
        rows: l4.alerts.map((a) => [a.id, new Date(a.at).toLocaleString('fr-FR'), a.severity, a.title, a.detail]),
        widths: [8, 20, 12, 34, 70],
      },
      {
        name: 'Rapport réception',
        header: ['Rubrique', 'Valeur'],
        rows: [
          ['Opération', op.id],
          ['Statut livraison', l4.delivered ? 'Livrée' : 'Non livrée'],
          ['ETA contractuelle', new Date(op.eta).toLocaleString('fr-FR')],
          ['Retard final', `${l4.delayH} h`],
          ['Transit réel', `${decimal(l4.transitDays)} jours`],
          ['Incidents', l4.incidents],
          ['Preuve de réception', l4.proof || 'ABSENTE'],
          ['Réserves', l4.reserves],
          ['Doublons écartés', l4.duplicates.join(', ') || 'aucun'],
          ['Incohérence de séquence', l4.sequenceIssue ?? 'aucune'],
        ],
        widths: [30, 80],
      },
    ])

  return (
    <>
      <StepHead
        code="L4"
        title="Expédition et traçabilité"
        owner="Exploitant logistique"
        problem="Détecter un incident ou un retard sans attendre la réclamation du client."
        result="Journal d’événements horodaté, alertes qualifiées, ETA simulée et rapport de réception."
        inputs="CSV d’événements transporteur, ETA contractuelle, incidents, preuve de réception."
        workflow="Déclencheur événement → vérification → règle de retard → alerte et rapport de réception."
        format="CSV/XLSX + PDF"
        validation="Événements horodatés, doublons détectés, incidents qualifiés."
        indicator="Délais d’alerte, nombre d’anomalies"
      />

      <Panel>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi label="Retard final" value={num(l4.delayH, 1)} unit="h" hint={`ETA au ${stamp(op.eta)} — livraison ${l4.rows.at(-1) ? stamp(l4.rows.at(-1)!.at) : '—'}`} tone={l4.delayH > 0 ? 'warn' : 'ok'} />
          <Kpi label="Transit réel" value={decimal(l4.transitDays)} unit="jours" hint={`Prévu : ${result.l6.transitPlanned} jours au L2`} />
          <Kpi label="Incidents qualifiés" value={String(l4.incidents)} hint="Livraison non aboutie + réserves de réception" tone="warn" />
          <Kpi label="Anomalies de données" value={String(l4.duplicates.length + (l4.sequenceIssue ? 1 : 0))} hint={`${l4.duplicates.length} doublon(s), séquence ${l4.sequenceIssue ? 'incohérente' : 'conforme'}`} tone={l4.sequenceIssue || l4.duplicates.length ? 'warn' : 'ok'} />
        </div>
        <div className="mt-3">
          <Callout tone="neutral" title="Règle de détection">
            Chaque événement est ingéré, dédoublonné par identifiant, contrôlé en séquence puis comparé à l’ETA. Une livraison
            postérieure à l’ETA déclenche une alerte majeure ; une tentative de livraison ou des réserves déclenchent une alerte
            mineure ; un doublon ou une réception antérieure à l’arrivée sont des anomalies de données.
          </Callout>
        </div>
      </Panel>

      <Panel>
        <SectionHeading index="L4.1" aside={`${l4.rows.length} événements retenus · ${l4.duplicates.length} doublon(s) écarté(s)`}>
          Journal d’événements
        </SectionHeading>
        <DataTable
          dense
          rows={l4.rows}
          columns={[
            { key: 'id', label: 'ID', width: '5.5rem', render: (e) => <span className="text-[12px] text-muted tabular-nums">{e.id}</span> },
            { key: 'at', label: 'Horodatage', width: '6.5rem', render: (e) => <span className="tabular-nums">{stamp(e.at)}</span> },
            { key: 'place', label: 'Lieu', width: '12rem', render: (e) => e.place },
            {
              key: 'status',
              label: 'Statut',
              render: (e) => (
                <span>
                  <span className="leading-snug">{e.status}</span>
                  {e.note && <span className="mt-0.5 block text-[12px] text-muted">{e.note}</span>}
                </span>
              ),
            },
            { key: 'source', label: 'Source', width: '7rem', render: (e) => <span className="text-[12px] text-muted">{e.source}</span> },
            {
              key: 'flag',
              label: 'Écart / alerte',
              width: '11rem',
              render: (e) =>
                e.flag ? (
                  <Pill tone={e.flag.startsWith('Retard') ? 'warn' : 'neutral'}>{e.flag}</Pill>
                ) : (
                  <span className="text-[12px] text-muted">—</span>
                ),
            },
          ]}
        />
      </Panel>

      <div className="grid gap-2 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Panel>
          <SectionHeading index="L4.2" aside={`${l4.alerts.length} alerte(s) émise(s)`}>
            Alertes et rapport d’écarts
          </SectionHeading>
          {l4.alerts.length === 0 ? (
            <p className="text-[13.5px] text-muted">Aucune alerte : expédition conforme à l’ETA.</p>
          ) : (
            <ul className="grid gap-2">
              {l4.alerts.map((a) => (
                <li key={a.id} className="rounded-[var(--radius-card-sm)] bg-soft p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill tone={severityTone(a.severity)}>{a.severity}</Pill>
                    <span className="text-[11px] text-muted tabular-nums">{a.id}</span>
                    <span className="text-[11px] text-muted tabular-nums">{stamp(a.at)}</span>
                  </div>
                  <p className="mt-1.5 text-[13px] font-medium leading-snug">{a.title}</p>
                  <p className="text-[12.5px] leading-snug text-muted">{a.detail}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel>
          <SectionHeading index="L4.3" aside="Rapport transmis au client">
            Réception et conclusions
          </SectionHeading>
          <dl className="grid gap-2 text-[13px]">
            {[
              ['Statut', l4.delivered ? 'Livrée avec réserves' : 'Non livrée'],
              ['Retard', `${num(l4.delayH, 1)} h après l’ETA contractuelle`],
              ['Réserves', l4.reserves],
              ['Preuve de réception', l4.proof || 'Absente — rapport non opposable'],
              ['Doublons', l4.duplicates.length ? l4.duplicates.join(', ') : 'aucun'],
              ['Séquence', l4.sequenceIssue ?? 'conforme'],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-wrap justify-between gap-2 border-b border-line pb-2 last:border-0">
                <dt className="text-muted">{k}</dt>
                <dd className="max-w-[62%] text-right leading-snug">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-3">
            <Callout tone={l4.proof ? 'ok' : 'warn'} title="Suite donnée">
              {l4.proof
                ? 'Réclamation transporteur ouverte sur les deux cartons écrasés, photos et PV joints. Le client est informé sous 24 h avec la chronologie complète.'
                : 'Sans PV de réception ni photos, la réclamation transporteur est irrecevable : la preuve doit être réclamée avant clôture de l’expédition.'}
            </Callout>
          </div>
          <div className="mt-3">
            <ValidationNote>
              Exploitant logistique : chronologie validée, {l4.incidents} incident(s) qualifié(s). Les alertes sont diffusées au
              transitaire et au client ; les événements restent horodatés en UTC+1.
            </ValidationNote>
          </div>
        </Panel>
      </div>

      <ExportBar note={`Journal CSV, alertes et rapport — ${stem}`}>
        <ExportButton onClick={() => saveCsv(`${stem}-journal.csv`, journalHeader, journalRows)}>Exporter CSV</ExportButton>
        <ExportButton onClick={exportXlsx}>Exporter XLSX</ExportButton>
        <ExportButton onClick={() => window.print()}>Version PDF</ExportButton>
      </ExportBar>

      <StepTrace code="L4" />
    </>
  )
}
