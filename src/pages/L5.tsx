import { useChain } from '../components/ChainContext'
import { StepTrace, ValidationNote } from '../components/StepTrace'
import { Callout, DataTable, ExportBar, ExportButton, Kpi, Panel, Pill, SectionHeading, StepHead, statusLabel } from '../components/ui'
import { cx } from '../lib/cx'
import { fileStem, saveCsv, saveXlsx } from '../lib/exports'
import { money, pct } from '../lib/format'

export function L5() {
  const { result, scenario } = useChain()
  const { l5, dataset } = result
  const op = dataset.operation
  const stem = fileStem(op.id, 'L5', scenario)
  const amount = op.qty * op.unitPrice

  const registerHeader = ['ID', 'Risque', 'Famille', 'Probabilité (1-5)', 'Gravité (1-5)', 'Criticité', 'Niveau', 'Mesure de réduction', 'Couverture', 'Responsable']
  const registerRows = l5.risks.map((r) => [r.id, r.label, r.family, r.probability, r.gravity, r.criticality, r.level, r.measure, r.coverage, r.owner])

  const exportXlsx = () =>
    saveXlsx(`${stem}.xlsx`, [
      { name: 'Registre risques', header: registerHeader, rows: registerRows, widths: [7, 38, 16, 14, 12, 11, 11, 44, 14, 14] },
      {
        name: 'Contrôle paiement',
        header: ['Réf', 'Pièce', 'Obligatoire', 'Disponible', 'Responsable', 'Commentaire'],
        rows: dataset.paymentDocs.map((d) => [d.id, d.label, d.required ? 'oui' : 'non', d.provided ? 'oui' : 'non', d.owner, d.note ?? '']),
        widths: [6, 42, 12, 12, 16, 44],
      },
      {
        name: 'Options de paiement',
        header: ['Option', 'Coût estimé (EUR)', 'Sécurité', 'Délai', 'Commentaire'],
        rows: l5.options.map((o) => [o.label, o.cost, o.security, o.delay, o.note]),
        widths: [42, 16, 10, 32, 60],
      },
      {
        name: 'Synthèse',
        header: ['Indicateur', 'Valeur'],
        rows: [
          ['Opération', op.id],
          ['Montant de la créance', `${amount.toFixed(2)} EUR`],
          ['Exposition sur le solde (70 %)', `${l5.exposure.toFixed(2)} EUR`],
          ['Taux de couverture des risques', `${l5.coveragePct} %`],
          ['Risques critiques', l5.criticalCount],
          ['Paiement recommandé', `${l5.recommendedOption.label} — ${l5.recommendedOption.cost.toFixed(2)} EUR`],
          ['Pièces manquantes', l5.missingDocs.map((d) => d.label).join(' · ') || 'aucune'],
          ['Limite', 'Aucun paiement, crédit documentaire ou contrat d’assurance réellement exécuté.'],
        ],
        widths: [38, 90],
      },
    ])

  return (
    <>
      <StepHead
        code="L5"
        title="Financement et gestion des risques"
        owner="Responsable financier / risk manager"
        problem="Contrôler l’exposition de l’entreprise et les pièces qui conditionnent le paiement."
        result="Matrice de risques, dossier de contrôle des conditions de paiement et note de choix du paiement."
        inputs="Montant, devise, clauses contractuelles, offres d’assurance fictives et pièces commerciales."
        workflow="Extraction → barème gravité/probabilité → contrôle des pièces → note IA bornée."
        format="XLSX + PDF"
        validation="Aucun paiement, crédit documentaire ou contrat d’assurance réellement exécuté."
        indicator="Risques couverts, documents manquants"
      />

      <Panel>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi label="Montant de la créance" value={money(amount).replace(' €', '')} unit="€" hint={`Exposition sur le solde 70 % : ${money(l5.exposure)}`} />
          <Kpi label="Risques couverts" value={pct(l5.coveragePct)} hint={`${l5.risks.length} risques, ${l5.criticalCount} critique(s)`} tone={l5.coveragePct >= 80 ? 'ok' : 'warn'} />
          <Kpi label="Paiement recommandé" value={l5.recommendedOption.label.split(' irrévocable')[0]} hint={`Coût estimé ${money(l5.recommendedOption.cost)} — sécurité ${l5.recommendedOption.security}`} tone="violet" />
          <Kpi label="Pièces manquantes" value={String(l5.missingDocs.length)} hint={`sur ${dataset.paymentDocs.length} pièces exigées`} tone={l5.missingDocs.length ? 'warn' : 'ok'} />
        </div>
        <div className="mt-3">
          <Callout tone="warn" title="Aucune exécution réelle">
            Le workflow ne paie pas, n’ouvre pas de crédit documentaire et ne souscrit aucune assurance. Les conditions de paiement
            sont contrôlées et chiffrées ; la banque et l’assureur restent les seuls exécutants.
          </Callout>
        </div>
      </Panel>

      <div className="grid gap-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <Panel>
          <SectionHeading index="L5.1" aside="Barème 1 à 5 · criticité = P × G">
            Matrice probabilité / gravité
          </SectionHeading>
          <div className="overflow-x-auto">
            <div className="min-w-[420px]">
              <div className="mb-1 grid grid-cols-[2rem_repeat(5,minmax(0,1fr))] gap-1">
                <span className="text-[10px] text-muted">P\\G</span>
                {[1, 2, 3, 4, 5].map((g) => (
                  <span key={g} className="text-center text-[10px] text-muted">
                    G{g}
                  </span>
                ))}
              </div>
              <div className="grid gap-1">
                {[5, 4, 3, 2, 1].map((p) => (
                  <div key={p} className="grid grid-cols-[2rem_repeat(5,minmax(0,1fr))] gap-1">
                    <span className="self-center text-[10px] text-muted">P{p}</span>
                    {[1, 2, 3, 4, 5].map((g) => {
                      const crit = p * g
                      const cellRisks = l5.risks.filter((r) => r.probability === p && r.gravity === g)
                      return (
                        <div
                          key={g}
                          className={cx(
                            'min-h-12 rounded-[10px] p-1.5',
                            crit >= 17 ? 'bg-danger-soft' : crit >= 10 ? 'bg-warn-soft' : crit >= 5 ? 'bg-soft' : 'bg-success-soft/70',
                          )}
                        >
                          <span className="block text-[9.5px] text-muted tabular-nums">{crit}</span>
                          {cellRisks.map((r) => (
                            <span key={r.id} className="block text-[11px] leading-tight font-medium">
                              {r.id}
                            </span>
                          ))}
                        </div>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-muted">
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-danger-soft" /> critique ≥ 17</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-warn-soft" /> élevé 10–16</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-soft" /> moyen 5–9</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-success-soft" /> faible ≤ 4</span>
          </div>
        </Panel>

        <Panel>
          <SectionHeading index="L5.2" aside="Registre exporté en XLSX">
            Registre des risques
          </SectionHeading>
          <DataTable
            dense
            rows={l5.risks}
            columns={[
              { key: 'id', label: 'Réf', width: '3rem', render: (r) => <span className="text-[12px] text-muted">{r.id}</span> },
              {
                key: 'label',
                label: 'Risque',
                render: (r) => (
                  <span>
                    <span className="leading-snug">{r.label}</span>
                    <span className="block text-[11.5px] text-muted">{r.family}</span>
                  </span>
                ),
              },
              { key: 'pg', label: 'P×G', align: 'right', width: '4rem', render: (r) => `${r.probability}×${r.gravity}` },
              { key: 'crit', label: 'Criticité', width: '9rem', render: (r) => <Pill tone={statusLabel(r.level)}>{r.criticality} · {r.level}</Pill> },
              { key: 'cov', label: 'Couverture', width: '7.5rem', render: (r) => <Pill tone={statusLabel(r.coverage)}>{r.coverage}</Pill> },
            ]}
          />
        </Panel>
      </div>

      <div className="grid gap-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel>
          <SectionHeading index="L5.3" aside="Coût estimé sur la créance">
            Note de choix du paiement
          </SectionHeading>
          <DataTable
            dense
            rows={l5.options}
            columns={[
              { key: 'label', label: 'Option', render: (o) => <span className={o.id === l5.recommendedOption.id ? 'font-medium' : ''}>{o.label}</span> },
              { key: 'cost', label: 'Coût', align: 'right', render: (o) => money(o.cost) },
              { key: 'sec', label: 'Sécurité', align: 'right', render: (o) => <Pill tone={o.security === 'élevé' ? 'ok' : o.security === 'moyen' ? 'warn' : 'danger'}>{o.security}</Pill> },
            ]}
          />
          <div className="mt-3">
            <Callout tone="violet" title="Recommandation">
              {l5.recommendedOption.label} pour {money(amount)} : la règle RG-L5-02 s’applique au-delà de 25 000 EUR lorsque le risque
              d’impayé atteint le niveau élevé. Coût estimé {money(l5.recommendedOption.cost)}, contre une exposition de{' '}
              {money(l5.exposure)} sur le solde non garanti.
            </Callout>
          </div>
        </Panel>

        <Panel>
          <SectionHeading index="L5.4" aside={`${dataset.paymentDocs.filter((d) => d.provided).length}/${dataset.paymentDocs.length} pièces`}>
            Contrôle documentaire avant levée
          </SectionHeading>
          <DataTable
            dense
            rows={dataset.paymentDocs}
            columns={[
              { key: 'label', label: 'Pièce', render: (d) => d.label },
              { key: 'owner', label: 'Responsable', width: '8rem', render: (d) => <span className="text-[12px] text-muted">{d.owner}</span> },
              { key: 'state', label: 'État', width: '7rem', render: (d) => <Pill tone={d.provided ? 'ok' : 'danger'}>{d.provided ? 'disponible' : 'manquante'}</Pill> },
            ]}
          />
          {l5.missingDocs.length > 0 && (
            <div className="mt-3">
              <Callout tone="danger" title="La banque refusera la levée">
                {l5.missingDocs.map((d) => `${d.label}${d.note ? ` (${d.note})` : ''}`).join(' · ')}. Le dossier documentaire doit être
                complet avant présentation : une seule pièce absente suffit à bloquer le paiement.
              </Callout>
            </div>
          )}
          <div className="mt-3">
            <ValidationNote>
              Direction financière : conditions de paiement validées sous réserve de l’ouverture effective du crédit documentaire et
              de la levée des {l5.missingDocs.length} pièce(s) manquante(s). Aucune couverture de change n’est en place.
            </ValidationNote>
          </div>
        </Panel>
      </div>

      <ExportBar note={`Registre, contrôle documentaire et options — ${stem}.xlsx`}>
        <ExportButton onClick={exportXlsx}>Exporter XLSX</ExportButton>
        <ExportButton onClick={() => saveCsv(`${stem}-risques.csv`, registerHeader, registerRows)}>Exporter CSV</ExportButton>
        <ExportButton onClick={() => window.print()}>Version PDF</ExportButton>
      </ExportBar>

      <StepTrace code="L5" />

      <Panel>
        <SectionHeading>Lecture du jeu perturbé</SectionHeading>
        <p className="text-[13px] leading-relaxed text-ink-2">
          Dans le jeu perturbé, le paiement passe à 60 jours sans garantie : la probabilité d’impayé monte de 2 à 4 et la criticité de
          10 à 20, niveau critique. Le taux de couverture tombe à {pct(l5.coveragePct)} et le certificat bio expiré s’ajoute aux pièces
          manquantes. La recommandation de crédit documentaire reste identique, mais la note signale désormais deux risques non
          couverts au lieu d’un.
        </p>
      </Panel>
    </>
  )
}
