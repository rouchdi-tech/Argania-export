import { useChain } from '../components/ChainContext'
import { StepTrace, ValidationNote } from '../components/StepTrace'
import {
  Callout,
  DataTable,
  ExportBar,
  ExportButton,
  Meter,
  Panel,
  SectionHeading,
  StepHead,
} from '../components/ui'
import { COMPANY } from '../lib/dataset'
import { fileStem, saveCsv, saveXlsx } from '../lib/exports'
import { decimal, money, num, pct } from '../lib/format'

const MARKET_NOTE = [
  'La France reste le premier marché européen de la cosmétique naturelle et biologique en valeur. Pour un producteur marocain, elle combine une exigence documentaire forte (responsable de mise sur le marché, CPNP, étiquetage en français) et une concurrence dense sur le segment de l’huile d’argan, où la différenciation passe par la traçabilité de la coopérative et la certification privée.',
  'Le canal spécialisé (boutiques bio, parapharmacies, e-commerce thématique) accepte des prix d’achat supérieurs de 10 à 15 % à ceux de la grande distribution, mais exige des volumes unitaires plus faibles et une conformité irréprochable. Le canal grossiste apporte du volume et de la notoriété au prix d’une pression tarifaire et de délais de référencement plus longs.',
  'Hypothèses à confirmer par une source datée avant toute décision : tailles de segment, taux de croissance et prix moyens sont des estimations internes de travail, non des données de marché sourcées.',
]

export function L0() {
  const { result, scenario } = useChain()
  const { l0, dataset } = result
  const op = dataset.operation
  const stem = fileStem(op.id, 'L0', scenario)

  const ranked = [...l0.scores].sort((a, b) => (b.final ?? -1) - (a.final ?? -1))
  const scoreOf = (parts: { score: number }[], i: number) => parts[i]?.score ?? 0

  const matrixHeader = [
    'Partenaire',
    'Ville',
    'Prix (EUR/flacon)',
    'Volume annuel (u)',
    'Score prix',
    'Score volume',
    'Solidité',
    'Conformité',
    'Logistique',
    'Notoriété',
    'Score pondéré /100',
    'Rang',
  ]
  const matrixRows = ranked.map((s, i) => [
    s.name,
    s.city,
    s.price,
    s.volume,
    scoreOf(s.parts, 0),
    scoreOf(s.parts, 1),
    scoreOf(s.parts, 2),
    scoreOf(s.parts, 3),
    scoreOf(s.parts, 4),
    scoreOf(s.parts, 5),
    s.final ?? 'bloqué',
    s.final === null ? '—' : i + 1,
  ])

  const exportXlsx = () =>
    saveXlsx(`${stem}.xlsx`, [
      { name: 'Matrice sourcing', header: matrixHeader, rows: matrixRows, widths: [24, 12, 16, 16, 11, 12, 10, 11, 11, 11, 18, 7] },
      {
        name: 'Critères',
        header: ['Critère', 'Poids (%)', 'Sens', 'Échelle de notation'],
        rows: dataset.criteria.map((c) => [c.label, c.weight, c.kind === 'lower' ? 'plus bas = mieux' : c.kind === 'higher' ? 'plus haut = mieux' : 'note experte', c.scale]),
        widths: [34, 12, 18, 52],
      },
      {
        name: 'Synthèse',
        header: ['Rubrique', 'Contenu'],
        rows: [
          ['Entreprise', COMPANY.name],
          ['Opération', op.id],
          ['Somme des poids', `${l0.weightSum} %`],
          ['Statut du calcul', l0.blocked ? 'BLOQUÉ — poids invalides' : 'calculé'],
          ['Recommandation du modèle', l0.recommended ? `${l0.recommended.name} — ${l0.recommended.final}/100` : 'non calculable'],
          ['Écart avec le 2e', l0.gap ? `${l0.gap} point(s)` : '—'],
          ['Décision humaine', l0.decision.choice],
          ['Justification', l0.decision.justification],
          ['Validé par', `${l0.decision.by} — ${l0.decision.at}`],
          ['Limite', 'Notes de partenaires estimatives ; prix et volumes à confirmer par offre écrite.'],
        ],
        widths: [28, 100],
      },
    ])

  return (
    <>
      <StepHead
        code="L0"
        title="Sourcing et sélection des partenaires"
        owner="Responsable achats / développement international"
        problem="Comparer trois partenaires fiables et justifier un choix d’implantation commerciale."
        result="Matrice scorée de trois partenaires, synthèse de marché, critères pondérés et recommandation validée."
        inputs="Profils partenaires (CSV/XLSX), besoin d’achat, critères du comité, note de marché estimative."
        workflow="Import → validation des poids → score déterministe → commentaire IA borné → export XLSX/PDF."
        format="XLSX + PDF"
        validation="Score vérifié, somme des poids = 100, justification humaine consignée."
        indicator="Exactitude des scores, temps de création"
      />

      <Panel>
        <SectionHeading index="L0.1" aside={`Somme des poids : ${l0.weightSum} %`}>
          Critères pondérés
        </SectionHeading>
        <DataTable
          dense
          rows={dataset.criteria}
          columns={[
            { key: 'label', label: 'Critère', render: (c) => c.label },
            { key: 'weight', label: 'Poids', align: 'right', width: '5rem', render: (c) => `${c.weight} %` },
            { key: 'kind', label: 'Sens', width: '9rem', render: (c) => (c.kind === 'lower' ? 'plus bas = mieux' : c.kind === 'higher' ? 'plus haut = mieux' : 'note experte') },
            { key: 'scale', label: 'Échelle', render: (c) => <span className="text-muted">{c.scale}</span> },
          ]}
          footer={['Total', `${l0.weightSum} %`, l0.blocked ? 'garde-fou déclenché' : 'garde-fou satisfait', '']}
        />
      </Panel>

      {l0.blocked ? (
        <Callout tone="danger" title="Score multicritère bloqué par le garde-fou">
          La somme des poids vaut {l0.weightSum} % au lieu de 100 %. Aucun classement n’est produit ni transmis : la chaîne signale
          l’anomalie en L0, conserve les notes brutes et attend correction. C’est la démonstration qu’une IA de synthèse ne doit pas
          masquer une entrée invalide.
        </Callout>
      ) : (
        <Panel>
          <SectionHeading index="L0.2" aside="Scores recalculés à partir des notes et des poids, sans intervention du modèle">
            Matrice de sélection
          </SectionHeading>
          <DataTable
            rows={ranked}
            columns={[
              {
                key: 'name',
                label: 'Partenaire',
                render: (s) => (
                  <span>
                    <span className="font-medium">{s.name}</span>
                    <span className="block text-[12px] text-muted">{s.city} · {num(s.volume)} u/an</span>
                  </span>
                ),
              },
              { key: 'price', label: 'Prix', align: 'right', render: (s) => money(s.price) },
              { key: 'prix', label: 'Score prix', align: 'right', render: (s) => decimal(scoreOf(s.parts, 0)) },
              { key: 'volume', label: 'Score volume', align: 'right', render: (s) => decimal(scoreOf(s.parts, 1)) },
              { key: 'conf', label: 'Conformité', align: 'right', render: (s) => `${scoreOf(s.parts, 3)}/5` },
              {
                key: 'final',
                label: 'Score pondéré',
                width: '11rem',
                render: (s) => (
                  <span className="flex items-center gap-2">
                    <span className="w-10 text-right font-medium tabular-nums">{s.final}</span>
                    <Meter value={s.final ?? 0} tone={s.id === l0.recommended?.id ? 'violet' : 'ok'} />
                  </span>
                ),
              },
            ]}
            footer={['Score le plus élevé', '', '', '', '', l0.recommended ? `${l0.recommended.name} · ${l0.recommended.final}/100` : '—']}
          />
          <div className="mt-4 grid gap-2 lg:grid-cols-2">
            <Callout tone="violet" title="Recommandation du moteur">
              {l0.recommended?.name} obtient {l0.recommended?.final}/100, avec {l0.gap} point(s) d’avance sur le deuxième. Le
              classement combine prix offert, volume annuel, solidité, conformité, logistique et notoriété, tous pondérés par le
              comité.
            </Callout>
            <ValidationNote>
              {l0.decision.choice} — {l0.decision.justification} Décision prise le {l0.decision.at} par {l0.decision.by}.
            </ValidationNote>
          </div>
        </Panel>
      )}

      <Panel>
        <SectionHeading index="L0.3" aside="Synthèse IA bornée — données estimatives, sources à compléter">
          Note de marché
        </SectionHeading>
        <div className="grid gap-4 lg:grid-cols-3">
          {MARKET_NOTE.map((p, i) => (
            <p key={i} className="text-[13.5px] leading-relaxed text-ink-2">
              {p}
            </p>
          ))}
        </div>
        <div className="mt-4">
          <Callout tone="warn" title="Ce que le modèle n’a pas le droit de faire">
            Inventer un chiffre de marché, modifier un score ou conclure un référencement. Le prompt PR-L0 impose « à confirmer » dès
            qu’une donnée manque ; les notes et les poids restent des entrées validées par le comité.
          </Callout>
        </div>
      </Panel>

      <ExportBar note={`Matrice, critères et synthèse — ${stem}.xlsx`}>
        <ExportButton onClick={exportXlsx}>Exporter XLSX</ExportButton>
        <ExportButton onClick={() => saveCsv(`${stem}-matrice.csv`, matrixHeader, matrixRows)}>Exporter CSV</ExportButton>
        <ExportButton onClick={() => window.print()}>Version PDF</ExportButton>
      </ExportBar>

      <StepTrace code="L0" />

      <Panel>
        <SectionHeading>Protocole de test</SectionHeading>
        <div className="grid gap-3 text-[13px] leading-relaxed text-ink-2 sm:grid-cols-2">
          <p>
            <strong>Jeu nominal :</strong> poids à 100 %, scores calculés, recommandation P2 puis décision humaine motivée en faveur
            de P1 pour la commande pilote. Les deux informations coexistent dans le livrable.
          </p>
          <p>
            <strong>Jeu perturbé :</strong> un poids de conformité passe de 15 à 20 % et celui de logistique de 10 à 15 % : la somme
            vaut 110 %, le calcul est bloqué et le livrable affiche l’anomalie au lieu d’un classement faux.
          </p>
        </div>
        <div className="mt-3">
          <p className="text-[12px] text-muted">
            Régénération : modifiez le scénario dans le rail, les sept livrables et le journal sont recalculés au même identifiant
            d’opération. Indicateur suivi : {pct(100)} de scores traçables, temps de création estimé 45 min → moins d’une seconde.
          </p>
        </div>
      </Panel>
    </>
  )
}
