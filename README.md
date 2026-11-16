# Chaîne IA import-export — Argania Cosmétique

Cockpit d'une chaîne d'automatisation en sept étapes (L0 → L6) appliquée à une
seule opération d'exportation marocaine : **EXP-2026-014**, 1 200 flacons d'huile
d'argan bio expédiés de Casablanca vers Lyon en Incoterms® 2020 **FCA**.

Le projet répond à la problématique du module : transformer les données dispersées
d'une opération import-export en **sept livrables fiables, traçables et
exploitables**, avec des calculs déterministes, une IA bornée et une validation
humaine à chaque étape.

> Toutes les données sont **estimatives et fictives** : prix, cotations, notes de
> partenaires, taux de change, coûts et délais. Aucun système officiel (PortNet,
> ADII, CPNP, ONSSA) n'est connecté, aucune déclaration, aucun paiement et aucun
> contrat d'assurance n'est exécuté.

![Cockpit de la chaîne import-export](docs/captures/01-cockpit.png)

## En 5 minutes

```sh
npm install
npm run dev        # http://localhost:5305
npm run typecheck  # contrôle des types
npm run build      # dist/client + dist/creative_agency/index.js
```

1. Le cockpit `/` résume l'opération, les sept étapes et les alertes.
2. Chaque étape `/l0` … `/l6` affiche sa fiche technique, ses tableaux et ses exports.
3. `/dossier` rassemble le rapport professionnel, la cartographie, les prompts,
   les règles, le journal complet et tous les exports.
4. Le rail gauche bascule entre **jeu nominal** et **jeu perturbé** : une entrée
   change, les sept livrables et le journal sont recalculés au même identifiant.

## Les sept livrables

| Étape | Utilisateur métier | Livrable produit | Exports |
| --- | --- | --- | --- |
| **L0** | Achats / développement | Matrice scorée de 3 partenaires + note de marché | XLSX, CSV |
| **L1** | Conformité / import | Fiche réglementaire sourcée + check-list | DOCX, XLSX, CSV |
| **L2** | Transport | Comparateur de cotations + dossier d'expédition | XLSX, CSV |
| **L3** | Déclarant / douane | Dossier douanier préparatoire (espèce, valeur, origine) | DOCX, XLSX, JSON |
| **L4** | Exploitant logistique | Journal d'événements + rapport d'alertes | CSV, XLSX |
| **L5** | Finance / risk manager | Registre de risques + contrôle du paiement | XLSX, CSV |
| **L6** | Direction | Tableau de bord des coûts + plan d'amélioration | XLSX, CSV |

Chaque page porte la fiche technique de l'étape (utilisateur, problème, entrées,
workflow, validation, indicateur), les contrôles exécutés et son journal horodaté.
Les PDF s'obtiennent par l'impression du navigateur ; L1 et L3 disposent en plus
d'un **DOCX natif** paginé.

| Sourcing scoré | Préparation douanière |
| --- | --- |
| ![Matrice de sourcing](docs/captures/02-sourcing.png) | ![Préparation douanière](docs/captures/04-douane.png) |

| Performance finale | Dossier de livraison |
| --- | --- |
| ![Analyse post-opérationnelle](docs/captures/05-performance.png) | ![Dossier de livraison](docs/captures/06-dossier.png) |

## Chiffres du jeu nominal

| Indicateur | Valeur |
| --- | --- |
| Valeur de l'opération | 28 800 EUR (1 200 × 24,00) |
| Poids taxable retenu | 2 331 kg — max(500 kg ; 7 m³ × 333) |
| Comparateur transport | 2 618,67 EUR vs 2 501,70 EUR → Atlas Freight, −116,97 EUR (−4,5 %) |
| Valeur en douane | 312 480 MAD (28 800 × 10,85) |
| Champs douaniers exploitables | 12/16, 6 contrôles, 2 positions tarifaires candidates |
| Suivi | retard 17,8 h, transit 8,1 jours, 3 alertes, 2 incidents |
| Risques | couverture 81,3 %, impayé critique niveau élevé, LC recommandée (72 EUR) |
| Performance | coûts 3 300,20 EUR pour 3 262 EUR budgétés (+1,2 %), marge nette 50,2 % |
| Gain de temps estimé | 16 h → 2,1 h (−86,9 %) |

## Le jeu perturbé

Sept entrées sont dégradées pour démontrer les garde-fous :

| Entrée | Réaction attendue |
| --- | --- |
| Poids des critères = 110 % | score L0 **bloqué**, aucun classement diffusé |
| Surcharge carburant Atlas à 9 % | écart 0,15 % < 2 % → **Maghreb Logistique** retenu (délai) |
| Colisage 1 140 vs 1 200 facturés | contrôle **bloquant**, dossier douanier non validé, 10/16 champs |
| EUR.1 absent | alerte majeure, préférence tarifaire non invoquable |
| Doublon EVT-006 | dédoublonnage, anomalie mineure |
| Réception avant l'arrivée | anomalie majeure de séquence |
| Paiement 60 j sans LC | criticité 20 « critique », couverture 75 % |

## Vidéo de démonstration

**[`docs/video/chaine-ia-import-export.mp4`](docs/video/chaine-ia-import-export.mp4)** — 2 min 59, 1920 × 1080, commentée par une voix française de synthèse, sous-titrée (`docs/video/sous-titres.srt`).

| Temps | Chapitre |
| --- | --- |
| 00:00 | Ouverture — l'opération EXP-2026-014 |
| 00:15 | Le cockpit |
| 00:38 | L0 — sourcing scoré |
| 01:07 | Le jeu perturbé et le garde-fou |
| 01:26 | L3 — douane |
| 01:50 | L6 — performance |
| 02:10 | Le dossier de preuves |
| 02:31 | Conclusion — trois priorités |

Le montage est reproductible : texte dans `docs/video/script.json`, voix par
`tts.ps1`, assemblage par `build.py` (voir [`docs/video/README.md`](docs/video/README.md)).

## Documentation

- **[`docs/presentation.html`](docs/presentation.html)** — support de soutenance,
  13 diapositives A4 paysage (imprimable en PDF depuis le navigateur) : problème,
  architecture, les sept étapes, chiffres, gouvernance, limites, recommandations.
  GitHub affiche un fichier HTML comme du code : pour le voir en diapositives,
  `python -m http.server 8099 --directory docs` puis ouvrir
  `http://localhost:8099/presentation.html`, ou télécharger le fichier.
- **[`docs/GUIDE-DEMONSTRATION.md`](docs/GUIDE-DEMONSTRATION.md)** — parcours de
  démonstration de 6 minutes, chiffres attendus, gestes à montrer, questions
  fréquentes du jury et limites à annoncer.
- **`docs/captures/`** — captures d'écran du cockpit, du sourcing, de la conformité,
  de la douane, de la performance et du dossier.

## Comment ça marche

- **`src/lib/dataset.ts`** — entreprise, opération, jeux nominal et perturbé,
  critères, partenaires, cotations, obligations, champs douaniers, événements,
  risques, budgets, règles, prompts, dictionnaire des champs, hypothèses.
- **`src/lib/engine.ts`** — moteur déterministe : scores, poids taxable, coût
  complet, contrôles douaniers, retards, criticité, réconciliation. Produit les
  sept résultats, le journal, les alertes et les anomalies.
- **`src/lib/office.ts`** — socle ZIP/XML. **`src/lib/xlsx.ts`** et
  **`src/lib/docx.ts`** écrivent des fichiers Office natifs sans dépendance.
  **`src/lib/exports.ts`** expose XLSX, DOCX, CSV (BOM, `;`), JSON, Markdown.
- **`src/pages/`** — cockpit, une page par étape, dossier. **`src/components/`** —
  coquille et rail d'étapes, interface, panneau de traçabilité.
- **`src/worker/index.ts`** — Worker Hono : `GET /api/health` et service des
  assets ; le moteur tourne côté navigateur.

```
src/lib/dataset.ts  →  engine.ts  →  pages L0…L6  →  exports XLSX / DOCX / CSV / JSON
                          ↓
                   journal + anomalies + alertes (StepTrace)
```

## Workflow automatisé (n8n)

Le cockpit montre la chaîne ; un orchestrateur la pilote. Le Worker expose le
moteur (`POST /api/chain`, `GET /api/chain/:step`) et le workflow n8n enchaîne les
sept étapes avec un garde-fou par étape, une validation humaine et un dossier
archivable.

```sh
curl -s -X POST http://localhost:5305/api/chain \
  -H 'content-type: application/json' -d '{"scenario":"perturbe"}' | head -c 400
```

- **[`docs/workflow/README.md`](docs/workflow/README.md)** — contrat d'API, statuts
  (`valide` / `a_valider` / `bloque`), correspondance étapes ↔ nœuds, sécurité,
  exploitation.
- **[`docs/workflow/n8n/argania-export-7-etapes.json`](docs/workflow/n8n/argania-export-7-etapes.json)**
  — workflow importable (17 nœuds) ; import et test dans
  [`docs/workflow/n8n/README.md`](docs/workflow/n8n/README.md).
- **`docs/workflow/etapes/`** — une fiche par étape : objectif, entrées, règles,
  garde-fou, sortie, indicateurs, validation humaine, échecs connus, test.

## Limites

- Données estimatives ; sources réglementaires à re-télécharger et dater.
- Espèce tarifaire, valeur en douane et base de taxation soumises à un expert.
- Aucune DUM, aucun paiement, aucune assurance : les livrables sont préparatoires.
- Gain de temps et taux d'erreur estimés, non instrumentés.
- Les images de `public/images/` proviennent du gabarit d'origine et ne sont pas
  utilisées par l'application.

## Auteur

Aymane Rouchdi — projet professionnel de fin de module, 2026.
