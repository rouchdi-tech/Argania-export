import { useChain } from '../components/ChainContext'
import { StepTrace, ValidationNote } from '../components/StepTrace'
import { Callout, DataTable, ExportBar, ExportButton, Kpi, Meter, Panel, Pill, SectionHeading, StepHead } from '../components/ui'
import { BENCHMARK, HYPOTHESES } from '../lib/dataset'
import { fileStem, saveCsv, saveXlsx } from '../lib/exports'
import { decimal, money, num, pct } from '../lib/format'

export function L6() {
  const { result, scenario } = useChain()
  const { l6, dataset } = result
  const op = dataset.operation
  const stem = fileStem(op.id, 'L6', scenario)
  const maxLine = Math.max(...l6.lines.map((l) => Math.max(l.budget, l.actual)))

  const budgetHeader = ['Ligne de coût', 'Budget (EUR)', 'Réalisé (EUR)', 'Écart (EUR)', 'Écart (%)', 'Signalé']
  const budgetRows = l6.lines.map((l) => [l.label, l.budget, l.actual, l.variance, l.variancePct, l.flagged ? 'oui' : 'non'])

  const kpiRows: [string, string | number][] = [
    ['Chiffre d’affaires', `${l6.revenue.toFixed(2)} EUR`],
    ['Revient matière', `${l6.cogs.toFixed(2)} EUR`],
    ['Coûts logistiques et financiers', `${l6.actualTotal.toFixed(2)} EUR`],
    ['Marge nette', `${l6.margin.toFixed(2)} EUR`],
    ['Taux de marge', `${l6.marginPct} %`],
    ['Coût logistique par flacon', `${l6.costPerUnit.toFixed(2)} EUR`],
    ['Transit prévu', `${l6.transitPlanned} jours`],
    ['Transit réel', `${decimal(l6.transitReal)} jours`],
    ['Incidents', l6.incidents],
    ['Alertes', l6.alertCount],
    ['Gain de temps', `${l6.timeSavedPct} % (${l6.manualHours} h → ${l6.autoHours} h)`],
    ['Réconciliation des coûts', l6.reconciled ? 'vérifiée' : 'refusée'],
  ]

  const exportXlsx = () =>
    saveXlsx(`${stem}.xlsx`, [
      { name: 'Budget vs réalisé', header: budgetHeader, rows: budgetRows, widths: [40, 14, 14, 13, 11, 10] },
      { name: 'KPI', header: ['Indicateur', 'Valeur'], rows: kpiRows, widths: [40, 34] },
      {
        name: 'Plan amélioration',
        header: ['Réf', 'Levier', 'Action', 'Gain estimé', 'Responsable', 'Échéance'],
        rows: dataset.improvement.map((a) => [a.id, a.lever, a.action, a.gain, a.owner, a.due]),
        widths: [6, 22, 60, 24, 14, 12],
      },
      {
        name: 'Comparatif manuel-automatisé',
        header: ['Indicateur', 'Manuel', 'Automatisé', 'Hypothèse'],
        rows: BENCHMARK.map((b) => [b.label, b.manual, b.automated, b.note]),
        widths: [40, 18, 18, 62],
      },
      { name: 'Hypothèses', header: ['Hypothèse'], rows: HYPOTHESES.map((h) => [h]), widths: [120] },
    ])

  return (
    <>
      <StepHead
        code="L6"
        title="Analyse post-opérationnelle"
        owner="Direction logistique / management"
        problem="Piloter les écarts de coût, de délai et d’incidents, puis décider des améliorations."
        result="Tableau de bord des coûts, délais et écarts avec plan d’amélioration et rapport final."
        inputs="Budgets, coûts réalisés, délais, incidents et livrables L0–L5."
        workflow="Consolidation → calculs KPI → visualisation → synthèse IA → archivage."
        format="XLSX / dashboard + PDF"
        validation="Réconciliation des coûts, dates de référence, versionning et revue humaine."
        indicator="Gain de temps, taux d’erreur, coût par opération"
      />

      <Panel>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi label="Coût logistique et financier" value={money(l6.actualTotal).replace(' €', '')} unit="€" hint={`Budget ${money(l6.budgetTotal)} — ${pct(Math.abs(l6.variancePct))} d’écart`} tone={Math.abs(l6.variancePct) > 5 ? 'warn' : 'ok'} />
          <Kpi label="Coût par flacon" value={money(l6.costPerUnit)} hint="Coûts de l’opération rapportés aux 1 200 unités" />
          <Kpi label="Marge nette" value={pct(l6.marginPct)} hint={`${money(l6.margin)} après revient matière et coûts`} tone={l6.marginPct > 40 ? 'ok' : 'warn'} />
          <Kpi label="Délai réel" value={decimal(l6.transitReal)} unit="jours" hint={`Prévu ${l6.transitPlanned} jours · ${l6.incidents} incident(s)`} tone={l6.transitReal > l6.transitPlanned ? 'warn' : 'ok'} />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-[var(--radius-card-sm)] bg-soft p-4">
            <p className="caps text-muted">Écart budget</p>
            <p className="mt-1 text-[22px] font-medium tabular-nums">{l6.variance >= 0 ? '+' : ''}{money(l6.variance)}</p>
            <Meter value={Math.abs(l6.variancePct)} max={10} tone={Math.abs(l6.variancePct) > 5 ? 'warn' : 'ok'} label={`${pct(Math.abs(l6.variancePct))} du budget — seuil d’alerte 10 %`} />
          </div>
          <div className="rounded-[var(--radius-card-sm)] bg-soft p-4">
            <p className="caps text-muted">Gain de temps vs manuel</p>
            <p className="mt-1 text-[22px] font-medium tabular-nums">{pct(l6.timeSavedPct)}</p>
            <Meter value={l6.timeSavedPct} tone="violet" label={`${l6.manualHours} h manuelles → ${l6.autoHours} h assistées`} />
          </div>
          <div className="rounded-[var(--radius-card-sm)] bg-soft p-4">
            <p className="caps text-muted">Qualité de service</p>
            <p className="mt-1 text-[22px] font-medium tabular-nums">{l6.incidents} incident(s)</p>
            <Meter value={l6.incidents} max={5} tone={l6.incidents > 2 ? 'danger' : 'warn'} label={`${l6.alertCount} alertes, réclamation sur 2 cartons`} />
          </div>
        </div>
      </Panel>

      <Panel>
        <SectionHeading index="L6.1" aside="Budget (gris) vs réalisé (violet), en EUR">
          Coûts par ligne
        </SectionHeading>
        <div className="grid gap-1.5">
          {l6.lines.map((l) => (
            <div key={l.id} className="grid grid-cols-[minmax(9rem,1.1fr)_minmax(0,2fr)_5.5rem] items-center gap-3">
              <span className="text-[12px] leading-snug">{l.label}</span>
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded-full bg-line">
                  <div className="h-full rounded-full bg-line-strong" style={{ width: `${(l.budget / maxLine) * 100}%` }} />
                </div>
                <div className="h-1.5 w-full rounded-full bg-line">
                  <div className={l.flagged ? 'h-full rounded-full bg-warn' : 'h-full rounded-full bg-violet'} style={{ width: `${(l.actual / maxLine) * 100}%` }} />
                </div>
              </div>
              <span className={l.flagged ? 'text-right text-[12px] text-warn tabular-nums' : 'text-right text-[12px] text-muted tabular-nums'}>
                {l.variancePct > 0 ? '+' : ''}{decimal(l.variancePct)} %
              </span>
            </div>
          ))}
        </div>
        <div className="mt-5">
          <DataTable
            dense
            rows={l6.lines}
            columns={[
              { key: 'label', label: 'Ligne', render: (l) => <span className="leading-snug">{l.label}</span> },
              { key: 'note', label: 'Commentaire', render: (l) => <span className="text-[12px] text-muted">{l.note}</span> },
              { key: 'budget', label: 'Budget', align: 'right', render: (l) => money(l.budget) },
              { key: 'actual', label: 'Réalisé', align: 'right', render: (l) => money(l.actual) },
              { key: 'var', label: 'Écart', align: 'right', render: (l) => <span className={l.variance > 0 ? 'text-warn' : 'text-success'}>{l.variance > 0 ? '+' : ''}{money(l.variance)}</span> },
              { key: 'pct', label: 'Écart %', align: 'right', width: '5.5rem', render: (l) => <span className="tabular-nums">{decimal(l.variancePct)} %</span> },
              { key: 'flag', label: 'Signal', width: '5.5rem', render: (l) => <Pill tone={l.flagged ? 'warn' : 'ok'}>{l.flagged ? '>10 %' : 'ok'}</Pill> },
            ]}
            footer={['Total', '', money(l6.budgetTotal), money(l6.actualTotal), `${l6.variance >= 0 ? '+' : ''}${money(l6.variance)}`, `${decimal(l6.variancePct)} %`, l6.reconciled ? 'réconcilié' : 'refusé']}
          />
        </div>
      </Panel>

      <div className="grid gap-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel>
          <SectionHeading index="L6.2" aside={`${dataset.improvement.length} actions priorisées`}>
            Plan d’amélioration
          </SectionHeading>
          <DataTable
            dense
            rows={dataset.improvement}
            columns={[
              { key: 'action', label: 'Action', render: (a) => <span className="leading-snug">{a.action}</span> },
              { key: 'gain', label: 'Gain estimé', width: '8rem', render: (a) => <span className="text-[12px]">{a.gain}</span> },
              { key: 'owner', label: 'Pilote', width: '6rem', render: (a) => <span className="text-[12px] text-muted">{a.owner}</span> },
              { key: 'due', label: 'Échéance', width: '6rem', render: (a) => <span className="text-[12px] tabular-nums text-muted">{a.due}</span> },
            ]}
          />
          <div className="mt-3">
            <Callout tone="violet" title="Synthèse IA du run">
              L’opération dégage {money(l6.margin)} de marge nette ({pct(l6.marginPct)}), avec un coût logistique maîtrisé à{' '}
              {pct(Math.abs(l6.variancePct))} du budget. Les deux dérives viennent du transport local et des formalités, non du fret
              négocié. Le retard de {decimal(l6.transitReal - l6.transitPlanned)} jour est imputable à l’attente au terminal
              d’Algeciras ; la réclamation sur les deux cartons écrasés reste à instruire.
            </Callout>
          </div>
        </Panel>

        <Panel>
          <SectionHeading index="L6.3" aside="Hypothèses explicites">
            Comparatif manuel / automatisé
          </SectionHeading>
          <DataTable
            dense
            rows={BENCHMARK}
            columns={[
              { key: 'label', label: 'Indicateur', render: (b) => <span className="leading-snug">{b.label}</span> },
              { key: 'manual', label: 'Manuel', align: 'right', width: '6rem', render: (b) => b.manual },
              { key: 'auto', label: 'Automatisé', align: 'right', width: '6rem', render: (b) => <span className="font-medium text-violet-deep">{b.automated}</span> },
            ]}
          />
          <div className="mt-3">
            <ValidationNote>
              Direction : KPI réconciliés ({num(l6.lines.length)} lignes), budget et réalisé au même périmètre, écarts &gt; 10 % signalés.
              Les gains de temps et taux d’erreur sont des estimations déclarées, pas des mesures instrumentées hors de la chaîne.
            </ValidationNote>
          </div>
        </Panel>
      </div>

      <Panel>
        <SectionHeading index="L6.4" aside="Traçabilité de l’analyse">
          Hypothèses du dossier
        </SectionHeading>
        <ol className="grid gap-1.5 sm:grid-cols-2">
          {HYPOTHESES.map((h, i) => (
            <li key={h} className="flex gap-2 text-[12.5px] leading-snug text-ink-2">
              <span className="text-[11px] text-muted tabular-nums">{String(i + 1).padStart(2, '0')}</span>
              {h}
            </li>
          ))}
        </ol>
      </Panel>

      <ExportBar note={`Budget, KPI, plan et hypothèses — ${stem}.xlsx`}>
        <ExportButton onClick={exportXlsx}>Exporter XLSX</ExportButton>
        <ExportButton onClick={() => saveCsv(`${stem}-budget.csv`, budgetHeader, budgetRows)}>Exporter CSV</ExportButton>
        <ExportButton onClick={() => window.print()}>Version PDF</ExportButton>
      </ExportBar>

      <StepTrace code="L6" />
    </>
  )
}
