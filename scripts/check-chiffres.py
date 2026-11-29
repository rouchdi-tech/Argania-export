#!/usr/bin/env python3
"""Vérifie que chaque total annoncé dans la documentation dérive de sa source.

Sources de vérité, relues à chaque exécution :
- `tests/golden/orchestration-nominal.json` et `orchestration-perturbe.json` —
  la sortie du moteur (`toOrchestration(runChain(...))`) pour les deux jeux,
  figée et vérifiée par `tests/golden.test.ts` ;
- `docs/workflow/n8n/operation.json` — l'opération EXP-2026-014 (entrées) ;
- `docs/livrables/04_LIVRABLES/EXP-2026-014_L3_nominal.json` — la fiche douanière ;
- `docs/video/durees.json` — les minutages produits par `docs/video/build.py` ;
- les deux MP4 (taille réelle sur disque) ;
- `livrables/build/calculs.py` — les six dossiers du TD, réimporté (ses `assert`
  valident ses propres totaux). Ce fichier n'étant pas versionné, son absence est
  signalée sans faire échouer le contrôle : un clone neuf doit pouvoir le lancer.

Deux contrôles complémentaires :
1. **Relations** — les champs de la source doivent rester cohérents entre eux
   (1 200 × 24 = 28 800 ; 28 800 × 10,85 = 312 480 ; marge = 14 459,80 / 28 800…).
2. **Documents** — pour chaque total, toutes ses occurrences dans les Markdown
   et HTML suivis par git sont capturées par des ancres de contexte (libellé et
   unité) ; un nombre capturé différent de la source fait échouer le contrôle.
   Un total qui n'apparaît plus nulle part échoue aussi : c'est le signe d'un
   tableau ou d'une phrase supprimés par mégarde.

Chaque ancre associe un libellé (« Valeur en douane », « poids taxable », « marge »…)
à une unité : aucune expression régulière ne porte sur la prose libre. Les briques
`NOMBRE`, `GROUPE`, `TAUX`, `EUR` et `MAD` ci-dessous évitent de recopier la même
classe de caractères et ferment les faux positifs connus — un total groupé
(« 2 331 ») n'est pas un coefficient (« 333 »), et « 10,85 MAD/EUR » n'est pas une
valeur en douane.

Deux chiffres par total quand le dossier illustre les deux jeux : le nominal est
l'indicateur du golden nominal, la variante (`variantes`) celui du golden
perturbé quand il diffère. Aucun KPI du dossier export n'est écrit en dur ici,
et `operation.json` doit concorder avec le nominal du moteur — sans quoi le
moteur et l'opération décrivent deux dossiers différents.
"""
from __future__ import annotations

import importlib.util
import json
import re
import subprocess
import sys
from bisect import bisect_right
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

RACINE = Path(__file__).resolve().parent.parent
OPERATION = RACINE / 'docs/workflow/n8n/operation.json'
L3 = RACINE / 'docs/livrables/04_LIVRABLES/EXP-2026-014_L3_nominal.json'
DUREES = RACINE / 'docs/video/durees.json'
NOMINAL = RACINE / 'tests/golden/orchestration-nominal.json'
PERTURBE = RACINE / 'tests/golden/orchestration-perturbe.json'
CALCULS = RACINE / 'livrables/build/calculs.py'
VIDEO_WEB = RACINE / 'docs/dashboard/video/chaine-ia-export-v2.mp4'
VIDEO_MASTER = RACINE / 'docs/video/chaine-ia-export.mp4'

ESPACES = '\u00a0\u202f\u2009\u2007 '
ECHECS: list[str] = []

# ---------------------------------------------------------------------------
# Briques d'ancres
# ---------------------------------------------------------------------------
# Un nombre tel qu'il est écrit dans le dossier : il commence par un chiffre
# (jamais par une virgule ou un point de ponctuation) et peut grouper ses
# milliers par une espace insécable.
NOMBRE = r'\d[\d\u00a0\u202f\s.,]*?'
# Un entier groupé (« 28 800 », « 2 331 ») : un total, pas « 500 » ni « 333 ».
GROUPE = r'\d{1,3}(?:[\s\u00a0\u202f]\d{3})+'
# Un pourcentage à une décimale (« 50,2 », « 81,3 »).
TAUX = r'(?P<n>\d{1,3}[.,]\d+)'
MONTANT = rf'(?P<n>{NOMBRE})'
ENTIER = rf'(?P<n>{GROUPE})'
DECIMAL = r'(?P<n>\d+[.,]\d+)'
EUR = r'\s*(?:EUR|€)'
# `MAD` suivi de « /EUR » est un taux de change, pas une valeur en douane.
MAD = r'\s*MAD(?![/\w])'
PCT = r'\s*%'


# ---------------------------------------------------------------------------
# Nombres écrits à la française
# ---------------------------------------------------------------------------
def en_nombre(texte: str) -> float:
    """« 312 480 », « 50,2 », « 7,8 » → 312480.0, 50.2, 7.8."""
    propre = texte.strip()
    for espace in ESPACES:
        propre = propre.replace(espace, '')
    propre = propre.replace(',', '.')
    return float(propre.rstrip('.'))


def formater(valeur: float, decimales: int) -> str:
    """312480, 0 → « 312 480 » ; 50.2, 1 → « 50,2 » (espace insécable)."""
    return f'{valeur:,.{decimales}f}'.replace(',', '\u00a0').replace('.', ',')


def secondes(match: re.Match[str]) -> float:
    """« 7 min 36 » → 456."""
    return int(match.group('a')) * 60 + int(match.group('b'))


@dataclass(frozen=True)
class Total:
    nom: str
    valeur: float
    decimales: int
    unite: str
    ancres: tuple[str, ...]
    lecteur: Callable[[re.Match[str]], float] | None = None
    variantes: tuple[tuple[str, float], ...] = ()

    def admissibles(self) -> list[tuple[str, float]]:
        return [('nominal', self.valeur), *self.variantes]


# ---------------------------------------------------------------------------
# Sources
# ---------------------------------------------------------------------------
def charger_json(chemin: Path, quoi: str) -> dict:
    try:
        return json.loads(chemin.read_text(encoding='utf-8'))
    except (OSError, json.JSONDecodeError) as erreur:
        ECHECS.append(f'{quoi} illisible ({chemin.relative_to(RACINE)}) : {erreur}')
        return {}


def taille_mo(chemin: Path) -> float:
    try:
        return chemin.stat().st_size / 1_000_000
    except OSError:
        ECHECS.append(f'vidéo absente : {chemin.relative_to(RACINE)}')
        return 0.0


def indicateur(charge: dict, etape: str, cle: str) -> float:
    """Indicateur d'une étape dans un payload d'orchestration du moteur."""
    for pas in charge.get('etapes', []):
        if pas.get('id') == etape:
            valeur = pas.get('indicateurs', {}).get(cle)
            if valeur is not None:
                return float(valeur)
            ECHECS.append(f'golden : indicateur {etape}.{cle} absent')
            return 0.0
    ECHECS.append(f'golden : étape {etape} absente')
    return 0.0


def charger_calculs():
    """Réimporte calculs.py : ses asserts valident les six dossiers du TD."""
    try:
        spec = importlib.util.spec_from_file_location('calculs_argania', CALCULS)
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)  # type: ignore[union-attr]
        return module
    except (OSError, AssertionError) as erreur:
        ECHECS.append(f'calculs.py incohérent : {erreur}')
        return None


# ---------------------------------------------------------------------------
# Relations entre les champs de la source
# ---------------------------------------------------------------------------
def verifier_relations(op: dict, l3: dict, durees: dict, calculs,
                       nominal: dict, perturbe: dict) -> int:
    controles = 0

    def attendre(condition: bool, message: str) -> None:
        nonlocal controles
        controles += 1
        if not condition:
            ECHECS.append(f'relation : {message}')

    quantite = op.get('quantite', 0)
    prix = op.get('prix_unitaire_eur', 0)
    valeur = op.get('valeur_totale_eur', 0)
    taux = op.get('taux_mad_eur', 0)
    douane = op.get('valuation_domicile_mad', 0)

    attendre(quantite * prix == valeur, f'{quantite} × {prix} ≠ {valeur}')
    attendre(
        round(valeur * taux, 2) == douane,
        f'{valeur} × {taux} = {round(valeur * taux, 2)} ≠ {douane} (valeur en douane)',
    )
    attendre(
        l3.get('valeur', {}).get('facture_eur') == valeur,
        f'L3 facture {l3.get("valeur", {}).get("facture_eur")} ≠ opération {valeur}',
    )
    attendre(
        l3.get('valeur', {}).get('valeur_douane_mad') == douane,
        f'L3 valeur en douane {l3.get("valeur", {}).get("valeur_douane_mad")} '
        f'≠ opération {douane}',
    )

    marge_eur = op.get('marge_nette_eur', 0)
    marge_pct = op.get('marge_nette_pourcent', 0)
    attendre(
        round(marge_eur / valeur * 100, 1) == marge_pct,
        f'marge {marge_eur} / {valeur} = {round(marge_eur / valeur * 100, 1)} % '
        f'≠ {marge_pct} %',
    )

    atlas = op.get('cout_fret_atlas_eur', 0)
    maghreb = op.get('cout_fret_maghreb_eur', 0)
    ecart = op.get('ecart_fret_eur', 0)
    ecart_pct = op.get('ecart_fret_pourcent', 0)
    attendre(
        round(atlas - maghreb, 2) == ecart,
        f'{atlas} − {maghreb} = {round(atlas - maghreb, 2)} ≠ écart {ecart}',
    )
    attendre(
        round(ecart / maghreb * 100, 1) == ecart_pct,
        f'écart {ecart} / {maghreb} = {round(ecart / maghreb * 100, 1)} % '
        f'≠ {ecart_pct} %',
    )

    total = op.get('cout_totale_eur', 0)
    budget = op.get('budget_eur', 0)
    attendre(
        round((total - budget) / budget * 100, 1) == op.get('ecart_budget_pourcent'),
        f'coût {total} contre budget {budget} ≠ {op.get("ecart_budget_pourcent")} %',
    )

    # Le poids taxable du dossier est le plus grand des deux poids taxables.
    poids = max(op.get('poids_brut_approx_kg', 0), op.get('volume_m3', 0) * 333)

    # Le nominal du moteur doit décrire la même opération que operation.json.
    attendre(
        nominal['operation']['valeur_totale'] == valeur,
        f'moteur nominal {nominal["operation"]["valeur_totale"]} ≠ opération {valeur}',
    )
    attendre(
        indicateur(nominal, 'L3', 'valeur_douane_mad') == douane,
        'moteur nominal : valeur en douane L3 ≠ operation.json',
    )
    for etape, cle, champ, attendu in (
        ('L6', 'marge_pct', 'marge_nette_pourcent', marge_pct),
        ('L5', 'couverture_pct', 'couverture_risques_pourcent',
         op.get('couverture_risques_pourcent')),
        ('L6', 'ecart_pct', 'ecart_budget_pourcent',
         op.get('ecart_budget_pourcent')),
        ('L4', 'retard_h', 'retard_h', op.get('retard_h')),
        ('L2', 'poids_taxable_kg', 'poids taxable', poids),
    ):
        moteur = indicateur(nominal, etape, cle)
        attendre(
            abs(moteur - attendu) < 1e-9,
            f'moteur nominal {etape}.{cle} = {moteur} ≠ {champ} = {attendu}',
        )

    champs = op.get('champs_douane_utilisables', '')
    champs_moteur = (
        f'{int(indicateur(nominal, "L3", "champs_exploitables"))}/'
        f'{int(indicateur(nominal, "L3", "champs_total"))}'
    )
    attendre(
        champs == champs_moteur,
        f'champs douaniers « {champs} » ≠ moteur nominal « {champs_moteur} »',
    )

    # Le transport du jeu perturbé confirme le coût Maghreb de operation.json.
    attendre(
        indicateur(nominal, 'L2', 'transport_eur') == atlas,
        'moteur nominal : transport L2 ≠ cout_fret_atlas_eur',
    )
    attendre(
        indicateur(perturbe, 'L2', 'transport_eur') == maghreb,
        'moteur perturbé : transport L2 ≠ cout_fret_maghreb_eur',
    )

    segments = durees.get('segments', [])
    total_s = durees.get('total_s', 0)
    outro = durees.get('outro_anim_s', 0)
    attendre(len(segments) == 20, f'{len(segments)} séquences au lieu de 20')
    if segments:
        debuts = [segment['debut'] for segment in segments]
        attendre(
            debuts == sorted(debuts),
            'les débuts de séquences ne sont pas croissants dans durees.json',
        )
        attendre(
            all(segment['fin'] > segment['debut'] for segment in segments),
            'une séquence a une fin antérieure à son début',
        )
        fin = segments[-1]['fin']
        attendre(
            abs(total_s - (fin + outro)) <= 1,
            f'total {total_s} s ≠ dernière fin {fin} s + clôture {outro} s',
        )

    if calculs is not None:
        attendre(
            calculs.TOTAL == 902284,
            f'calculs.py : total TD {calculs.TOTAL} au lieu de 902 284 MAD',
        )
        dossiers = (calculs.A['vd_mad'], calculs.B['vd'], calculs.C['vd'],
                    calculs.D['vd'], calculs.E['vd'], calculs.F['vd'])
        attendre(
            calculs.TOTAL == sum(dossiers),
            'calculs.py : total TD différent de la somme des six dossiers '
            f'({formater(sum(dossiers), 2)} MAD)',
        )

    return controles


# ---------------------------------------------------------------------------
# Documents : chaque occurrence d'un total doit valoir la source
# ---------------------------------------------------------------------------
def fichiers_publies() -> list[Path]:
    sortie = subprocess.run(
        ['git', 'ls-files', '-z', '*.md', '*.html'],
        cwd=RACINE,
        check=True,
        capture_output=True,
    ).stdout.decode('utf-8')
    return [RACINE / chemin for chemin in sortie.split('\0') if chemin]


def couper(ligne: str, largeur: int = 110) -> str:
    return ligne if len(ligne) <= largeur else ligne[:largeur - 3] + '…'


def verifier_documents(totaux: list[Total]) -> tuple[int, int]:
    fichiers = fichiers_publies()
    textes: dict[Path, tuple[str, list[int]]] = {}
    occurrences = 0
    vus: set[Path] = set()

    for total in totaux:
        trouves = 0
        attendus = ' ou '.join(
            f'{formater(valeur, total.decimales)} {total.unite} ({jeu})'
            for jeu, valeur in total.admissibles()
        )
        tolerance = 0.5 * 10 ** -total.decimales + 1e-9

        for chemin in fichiers:
            if chemin not in textes:
                texte = chemin.read_text(encoding='utf-8', errors='replace')
                debuts = [0]
                for ligne in texte.splitlines(keepends=True):
                    debuts.append(debuts[-1] + len(ligne))
                textes[chemin] = (texte, debuts)
            texte, debuts = textes[chemin]
            lignes = texte.splitlines()

            for ancre in total.ancres:
                for trouve in re.finditer(ancre, texte):
                    trouves += 1
                    occurrences += 1
                    vus.add(chemin)
                    numero = bisect_right(debuts, trouve.start())
                    ligne = couper(lignes[numero - 1].strip())
                    try:
                        valeur = (
                            total.lecteur(trouve)
                            if total.lecteur
                            else en_nombre(trouve.group('n'))
                        )
                    except (ValueError, IndexError):
                        ECHECS.append(
                            f'{chemin.relative_to(RACINE)}:{numero} — {total.nom} : '
                            f'nombre illisible « {trouve.group(0)} » dans « {ligne} »'
                        )
                        continue
                    if any(
                        abs(valeur - candidate) < tolerance
                        for _, candidate in total.admissibles()
                    ):
                        continue
                    ECHECS.append(
                        f'{chemin.relative_to(RACINE)}:{numero} — {total.nom} : '
                        f'{formater(valeur, total.decimales)} {total.unite} '
                        f'au lieu de {attendus} (« {ligne} »)'
                    )
        if trouves == 0:
            ECHECS.append(f'{total.nom} : aucune occurrence trouvée ({attendus})')

    return occurrences, len(vus)


# ---------------------------------------------------------------------------
def totaux_du_dossier(durees: dict, nominal: dict,
                      perturbe: dict) -> list[Total]:
    """Chaque total, sa source (sortie du moteur) et ses formulations."""

    def variantes(valeur: float, autre: float) -> tuple[tuple[str, float], ...]:
        return () if abs(autre - valeur) < 1e-9 else (('perturbé', autre),)

    valeur_op = float(nominal['operation']['valeur_totale'])
    douane = indicateur(nominal, 'L3', 'valeur_douane_mad')
    champs = indicateur(nominal, 'L3', 'champs_exploitables')
    champs_total = int(indicateur(nominal, 'L3', 'champs_total'))
    marge = indicateur(nominal, 'L6', 'marge_pct')
    couverture = indicateur(nominal, 'L5', 'couverture_pct')
    ecart_budget = indicateur(nominal, 'L6', 'ecart_pct')
    retard = indicateur(nominal, 'L4', 'retard_h')
    poids = indicateur(nominal, 'L2', 'poids_taxable_kg')

    return [
        Total(
            "valeur de l'opération",
            valeur_op,
            0,
            'EUR',
            (
                r'Valeur op[ée]ration[^\d\n]{0,24}' + MONTANT + EUR,
                r'CA de\s*' + MONTANT + EUR,
                r"[Ll]'op[ée]ration\b[^\n]{0,30}?" + MONTANT + EUR,
                r'flacons,\s*' + MONTANT + EUR,
                # La ligne de la DUM, seule occurrence de ce total sans libellé.
                r'Botanique & Co\s*·\s*' + MONTANT + EUR,
            ),
        ),
        Total(
            'valeur en douane',
            douane,
            0,
            'MAD',
            (
                r'Valeur en douane[^\d\n]{0,12}' + MONTANT + MAD,
                r'(?i)/l3[^\n]{0,90}?' + MONTANT + MAD,
                r'Douane<br>\s*' + MONTANT + MAD,
                r'\|\s*Douane\s*\|[^\n]{0,40}?' + MONTANT + MAD,
            ),
        ),
        Total(
            'marge nette',
            marge,
            1,
            '%',
            (
                r'(?i)marge(?:\s+(?:nette|brute))?\s+' + TAUX + PCT,
                r'(?i)label:\s*"Marge (?:nette|brute)"\s*,\s*value:\s*"'
                + TAUX + PCT,
                r'(?i)marge\s+[\d\u00a0\u202f ,.]+\s*EUR\s*\(\s*' + TAUX + PCT,
                TAUX + r'\s*%\s*de marge',
            ),
            variantes=variantes(marge, indicateur(perturbe, 'L6', 'marge_pct')),
        ),
        Total(
            'couverture des risques',
            couverture,
            1,
            '%',
            (
                r'[Cc]ouverture[^\n]{0,26}?' + TAUX + PCT,
                TAUX + r'\s*%\s*couvert',
            ),
            variantes=variantes(
                couverture, indicateur(perturbe, 'L5', 'couverture_pct')
            ),
        ),
        Total(
            'écart de budget',
            ecart_budget,
            1,
            '%',
            (
                r'(?i)budg[ée]t[ée]s\s*\(\+' + TAUX + PCT + r'\)',
                r'\(\+' + TAUX + PCT + r'\s*du budget\)',
                r'(?i)marge[^\n]{0,30}?[ée]cart\s*\+\s*' + TAUX + PCT,
                r'\+\s*' + TAUX + PCT + r'\s*budget',
            ),
            variantes=variantes(
                ecart_budget, indicateur(perturbe, 'L6', 'ecart_pct')
            ),
        ),
        Total(
            'retard de livraison',
            retard,
            1,
            'h',
            (
                r'(?i)retard[^\n]{0,24}?' + TAUX + r'\s*h\b',
                TAUX + r'\s*h\s+de retard',
            ),
        ),
        Total(
            'poids taxable',
            poids,
            0,
            'kg',
            (
                # `ENTIER` exige un nombre groupé : le total « 2 331 kg », ni le
                # coefficient « 333 kg/m³ » ni le poids brut « 500 kg ».
                r'(?i)poids\s+tax\w*[^\n]{0,45}?' + ENTIER + r'\s*kg',
                ENTIER + r'\s*kg\s+taxables\s+en routier',
            ),
        ),
        Total(
            'durée de la vidéo',
            durees['total_s'],
            0,
            's',
            (
                r'(?i)vid[ée]o[^\n]{0,45}?(?P<a>\d+)\s*min\s*(?P<b>\d{2})',
                r'chaine-ia-export\.mp4`?\s*[—-]\s*\**(?P<a>\d+)\s*'
                r'min\s*(?P<b>\d{2})',
            ),
            lecteur=secondes,
        ),
        Total(
            'nombre de séquences vidéo',
            len(durees['segments']),
            0,
            'séquences',
            (r'(?P<n>\d{1,2})\s+s[ée]quences',),
        ),
        Total(
            'taille de la copie web',
            taille_mo(VIDEO_WEB),
            1,
            'Mo',
            (
                r'MP4\s*\(\s*' + DECIMAL + r'\s*Mo\s*\)',
                DECIMAL + r'\s*Mo,\s*1920\s*×',
                r't[ée]l[ée]charge plus\s*' + DECIMAL + r'\s*Mo',
            ),
        ),
        Total(
            'taille du master',
            taille_mo(VIDEO_MASTER),
            1,
            'Mo',
            (r'MP4 source\s*\(\s*' + DECIMAL + r'\s*Mo\s*\)',),
        ),
        Total(
            'champs douaniers exploitables',
            champs,
            0,
            f'champs sur {champs_total}',
            (
                r'(?i)champs douaniers[^\n]{0,24}?(?P<n>\d{1,2})\s*/\s*'
                + str(champs_total),
                r'(?P<n>\d{1,2})\s*/\s*' + str(champs_total) + r'\s*champs',
                r'(?P<n>\d{1,2})\s+champs exploitables sur\s*'
                + str(champs_total),
            ),
            variantes=variantes(
                champs, indicateur(perturbe, 'L3', 'champs_exploitables')
            ),
        ),
    ]


def rapporter() -> int:
    if not ECHECS:
        return 0
    print('Divergences :')
    for echec in ECHECS:
        print(' -', echec)
    return 1


def main() -> int:
    op = charger_json(OPERATION, 'operation.json')
    l3 = charger_json(L3, 'fiche douanière L3')
    durees = charger_json(DUREES, 'durees.json')
    nominal = charger_json(NOMINAL, 'golden nominal')
    perturbe = charger_json(PERTURBE, 'golden perturbé')
    if ECHECS:
        return rapporter()

    calculs = charger_calculs() if CALCULS.exists() else None
    relations = verifier_relations(op, l3, durees, calculs, nominal, perturbe)
    totaux = totaux_du_dossier(durees, nominal, perturbe)
    occurrences, fichiers = verifier_documents(totaux)

    if ECHECS:
        return rapporter()

    print(
        f'Chiffres cohérents : {len(totaux)} totaux, {occurrences} occurrences '
        f'dans {fichiers} fichiers, {relations} relations entre les sources.'
    )
    if calculs is None:
        print('calculs.py absent (non versionné) : contrôles du dossier TD ignorés.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
