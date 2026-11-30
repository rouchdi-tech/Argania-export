#!/usr/bin/env bash
# Prépare la publication du dashboard « Argania Performance » en une seule commande.
#
#   bash livrables/build/sites/deploy.sh
#
# 1. recopie docs/dashboard/ (source versionnée dans le dépôt) vers le staging
#    public livrables/build/sites/public/, ainsi que le support de soutenance
#    docs/presentation/index.html et les images docs/images/ qu'il affiche ; la
#    bibliothèque de documents docs/documents/index.html est publiée sous
#    /documents/ avec les documents qu'elle référence, y compris des versions
#    web allégées du dossier PDF, de l'étude de marché, du rapport et des
#    visuels produit (originaux intacts dans le dépôt). Le site est plafonné à
#    10 Mio au total : la seule pièce qui ne tient pas (preuves des journaux)
#    reste dans le dépôt et la page la signale ;
# 2. contrôle que la page, les trois fichiers Argania_Performance_*, la vidéo
#    (sous la limite de 10 Mio par fichier imposée par Sites), le support avec
#    ses images et chaque document publié de la bibliothèque sont présents et
#    non vides, que les liens pointent bien sur ces noms et que le total du
#    staging reste sous la limite d'upload du site ;
# 3. récapitule la commande de déploiement à lancer juste après.
#
# Le déploiement lui-même passe par le service Sites de Freebuff (aucun CLI ni
# identifiant Cloudflare n'est installé sur la machine) : l'étape 2 garantit que
# l'arborescence envoyée est complète avant cet appel.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
SRC="$ROOT/docs/dashboard"
STAGE="$ROOT/livrables/build/sites/public"
MANIFEST="$ROOT/livrables/build/sites/deploy.json"

XLSX="pilotage-export/Argania_Performance_Pilotage_Export.xlsx"
PDF="pilotage-export/Argania_Performance_Rapport_KPI.pdf"
HTML="pilotage-export/Argania_Performance_Pilotage_Export.html"
VIDEO="video/chaine-ia-export-v3.mp4"
POSTER="video/affiche.jpg"

[ -f "$SRC/index.html" ] || { echo "ERREUR: $SRC/index.html introuvable" >&2; exit 1; }

echo "→ Synchronisation $SRC → $STAGE"
rm -rf "$STAGE"
mkdir -p "$STAGE"
cp -R "$SRC/." "$STAGE/"

echo "→ Support de soutenance $ROOT/docs/presentation → $STAGE/presentation"
PRESENTATION="$ROOT/docs/presentation/index.html"
IMAGES="$ROOT/docs/images"
DECK_IMAGES=(01-cockpit.png 02-sourcing.png 04-douane.png 05-performance.png logigramme-workflow.svg)

[ -f "$PRESENTATION" ] || { echo "ERREUR: $PRESENTATION introuvable" >&2; exit 1; }
mkdir -p "$STAGE/presentation" "$STAGE/images"
cp "$PRESENTATION" "$STAGE/presentation/index.html"
for img in "${DECK_IMAGES[@]}"; do
  if [ ! -f "$IMAGES/$img" ]; then
    echo "ERREUR: image du support introuvable : docs/images/$img" >&2
    exit 1
  fi
  cp "$IMAGES/$img" "$STAGE/images/$img"
done

echo "→ Bibliothèque de documents $ROOT/docs/documents → $STAGE/documents"
DOCS_SRC="$ROOT/docs"
DOCS_DST="$STAGE/documents"
DOC_PAGE="$DOCS_SRC/documents/index.html"
[ -f "$DOC_PAGE" ] || { echo "ERREUR: $DOC_PAGE introuvable" >&2; exit 1; }

# Tout fichier listé ici est copié sous /documents/fichiers/ et doit être cité
# par la page. Ajouter un document = l'ajouter à cette liste et à la page ; le
# contrôle plus bas refuse l'écart dans les deux sens. Seuls les documents
# légers sont publiés : le site est plafonné à 10 Mio au total.
DOC_FILES=(
  dossier-export/README.md
  dossier-export/annexes/01-DUM-declaration-douane.png
  dossier-export/annexes/02-facture.png
  dossier-export/annexes/03-cmr-lettre-de-voiture.png
  dossier-export/annexes/04-liste-de-colisage.png
  dossier-export/annexes/05-certificat-onssa.png
  dossier/DOSSIER-ARGANIA.docx
  marche/ETUDE-MARCHE.md
  demonstration/GUIDE-DEMONSTRATION.pdf
  demonstration/GUIDE-DEMONSTRATION.md
  conformite/PARCOURS-JURY.md
  conformite/README.md
  livrables/02_CARTOGRAPHIE_7_ETAPES.pdf
  livrables/02_CARTOGRAPHIE_7_ETAPES.docx
  livrables/03_FICHES_TECHNIQUES_AUTOMATISATION.xlsx
  livrables/05_DATASETS_ENTREE.xlsx
  livrables/06_PROMPTS_REGLES_WORKFLOW.xlsx
  livrables/07_JOURNAL_nominal.xlsx
  livrables/07_JOURNAL_perturbe.xlsx
  livrables/09_BENCHMARK_MANUEL_AUTOMATISE.xlsx
  livrables/MANIFESTE.txt
  livrables/README.md
  livrables/04_LIVRABLES/EXP-2026-014_L0_nominal.xlsx
  livrables/04_LIVRABLES/EXP-2026-014_L1_nominal.docx
  livrables/04_LIVRABLES/EXP-2026-014_L1_nominal.xlsx
  livrables/04_LIVRABLES/EXP-2026-014_L2_nominal.xlsx
  livrables/04_LIVRABLES/EXP-2026-014_L3_nominal.docx
  livrables/04_LIVRABLES/EXP-2026-014_L3_nominal.xlsx
  livrables/04_LIVRABLES/EXP-2026-014_L3_nominal.json
  livrables/04_LIVRABLES/EXP-2026-014_L4_nominal.csv
  livrables/04_LIVRABLES/EXP-2026-014_L4_nominal.xlsx
  livrables/04_LIVRABLES/EXP-2026-014_L5_nominal.xlsx
  livrables/04_LIVRABLES/EXP-2026-014_L6_nominal.pdf
  livrables/04_LIVRABLES/EXP-2026-014_L6_nominal.xlsx
  livrables/04_LIVRABLES/EXP-2026-014_L6_regeneration.xlsx
  workflow/README.md
  workflow/etapes/L0.md
  workflow/etapes/L1.md
  workflow/etapes/L2.md
  workflow/etapes/L3.md
  workflow/etapes/L4.md
  workflow/etapes/L5.md
  workflow/etapes/L6.md
  workflow/n8n/README.md
  workflow/n8n/README-IMPORT.md
  workflow/n8n/IMPORT-CHECKLIST.md
  workflow/n8n/argania-export-7-etapes.json
  workflow/n8n/operation.json
  workflow/n8n/datasets/partenaires-sourcing.json
  workflow/n8n/datasets/comparateur-transport.json
  workflow/n8n/datasets/douane-positions.json
  workflow/n8n/datasets/incidents-l4.json
  workflow/n8n/datasets/regles-l5.json
  workflow/n8n/datasets/tarifs-paiement.json
  produit/README.md
  produit/NOMENCLATURE.xlsx
  produit/NOMENCLATURE.csv
  produit/images/prompts.md
)

# Pièces publiées en version web allégée : le dépôt garde les originaux
# (impression, retouche), seules ces copies passent sous /documents/fichiers/.
# optimize-web.py réencode les images des PDF (texte vectoriel intact),
# quantifie celles du Word et convertit les visuels en JPEG.
DOC_WEB_PDF=(
  dossier-export/DOSSIER-EXPORT-Argania.pdf
  marche/ETUDE-MARCHE.pdf
  livrables/01_RAPPORT_PROFESSIONNEL.pdf
)
DOC_WEB_DOCX=(
  "livrables/01_RAPPORT_PROFESSIONNEL.docx|1600|256"
  "livrables/07_PREUVES_CAPTURES_JOURNAUX.docx|1600|256"
)
DOC_WEB_IMG=(
  produit/images/01-flacon-hero.png
  produit/images/03-rituel-argan.png
  produit/images/05-palette-expedition.png
)

# Fichiers lourds restants : la page les liste et renvoie au dépôt, sans les
# publier (même allégés, ils ne tiendraient pas sous le plafond). Chacun doit
# exister dans docs/ et être annoncé par la page avec un champ « repo: ». La
# liste est vide aujourd'hui : toutes les pièces ont une version web.
DOC_REPO=()

# Repères visuels : servis depuis /images/ (partagés avec le support de
# soutenance) et non recopiés sous /documents/fichiers/.
DOC_MEDIA=(
  01-cockpit.png
  02-sourcing.png
  03-conformite.png
  04-douane.png
  05-performance.png
  06-dossier.png
  logigramme-workflow.png
  logigramme-workflow.svg
  logigramme-workflow.pdf
)

mkdir -p "$DOCS_DST/fichiers"
cp "$DOC_PAGE" "$DOCS_DST/index.html"
for rel in "${DOC_FILES[@]}"; do
  src_file="$DOCS_SRC/$rel"
  dst_file="$DOCS_DST/fichiers/$rel"
  if [ ! -f "$src_file" ]; then
    echo "ERREUR: document introuvable : docs/$rel" >&2
    exit 1
  fi
  mkdir -p "$(dirname "$dst_file")"
  cp "$src_file" "$dst_file"
done

echo "→ Versions web allégées (originaux intacts dans le dépôt)"
OPTIMIZE="$ROOT/livrables/build/sites/optimize-web.py"
[ -f "$OPTIMIZE" ] || { echo "ERREUR: $OPTIMIZE introuvable" >&2; exit 1; }
PYTHON=$(command -v python3 || command -v python || true)
[ -n "$PYTHON" ] || { echo "ERREUR: python introuvable (Pillow et PyMuPDF requis)" >&2; exit 1; }
for rel in "${DOC_WEB_PDF[@]}"; do
  "$PYTHON" "$OPTIMIZE" pdf "$DOCS_SRC/$rel" "$DOCS_DST/fichiers/$rel" 1600 82
done
for spec in "${DOC_WEB_DOCX[@]}"; do
  IFS='|' read -r rel width colors <<< "$spec"
  "$PYTHON" "$OPTIMIZE" docx "$DOCS_SRC/$rel" "$DOCS_DST/fichiers/$rel" "$width" "$colors"
done
for rel in "${DOC_WEB_IMG[@]}"; do
  "$PYTHON" "$OPTIMIZE" image "$DOCS_SRC/$rel" "$DOCS_DST/fichiers/${rel%.png}.jpg" 1280 82
done

# Tout ce qui est publié : les copies à l'identique plus les versions web.
DOC_ALL=("${DOC_FILES[@]}" "${DOC_WEB_PDF[@]}")
for spec in "${DOC_WEB_DOCX[@]}"; do DOC_ALL+=("${spec%%|*}"); done
for rel in "${DOC_WEB_IMG[@]}"; do DOC_ALL+=("${rel%.png}.jpg"); done

for img in "${DOC_MEDIA[@]}"; do
  if [ ! -f "$IMAGES/$img" ]; then
    echo "ERREUR: image de la bibliothèque introuvable : docs/images/$img" >&2
    exit 1
  fi
  cp "$IMAGES/$img" "$STAGE/images/$img"
done

# Captures du site : PNG quantifié sur place (même nom, mêmes dimensions), les
# originaux restant intacts dans le dépôt. Gain ~1,6 Mio, sans écart perceptible
# sur des captures d'interface — c'est ce qui fait tenir les preuves des journaux.
echo "→ Captures du site en PNG 256 couleurs"
for f in "$STAGE"/images/*.png; do
  "$PYTHON" "$OPTIMIZE" png "$f" "$f" 256
done

fail=0
check_file() {
  local rel="$1" min="$2"
  local f="$STAGE/$rel"
  if [ ! -f "$f" ]; then
    echo "  ✗ manquant : $rel" >&2; fail=1; return
  fi
  local size
  size=$(wc -c < "$f")
  if [ "$size" -lt "$min" ]; then
    echo "  ✗ trop petit ($size o) : $rel" >&2; fail=1; return
  fi
  echo "  ✓ $rel ($size o)"
}

echo "→ Contrôles"
check_file "index.html" 5000
check_file "$XLSX" 20000
check_file "$PDF" 5000
check_file "$HTML" 50000
check_file "$VIDEO" 1000000
check_file "$POSTER" 10000
check_file "presentation/index.html" 40000
for img in "${DECK_IMAGES[@]}"; do
  check_file "images/$img" 10000
done

# Sites refuse tout fichier de plus de 10 Mio : la vidéo web doit rester sous la limite.
video_size=$(wc -c < "$STAGE/$VIDEO")
if [ "$video_size" -gt 10485760 ]; then
  echo "  ✗ vidéo trop lourde ($video_size o > 10 Mio) : réencoder avant de déployer" >&2; fail=1
else
  echo "  ✓ vidéo sous la limite de 10 Mio ($video_size o)"
fi

for rel in "$XLSX" "$PDF" "$HTML" "$VIDEO"; do
  if ! grep -q "$rel" "$STAGE/index.html"; then
    echo "  ✗ lien absent de index.html : $rel" >&2; fail=1
  fi
done
for img in "${DECK_IMAGES[@]}"; do
  grep -q "\.\./images/$img" "$STAGE/presentation/index.html" \
    || { echo "  ✗ lien absent du support : ../images/$img" >&2; fail=1; }
done
refs=$(grep -o '\.\./images/[A-Za-z0-9._-]*' "$STAGE/presentation/index.html" | sort -u | wc -l)
if [ "$refs" -ne "${#DECK_IMAGES[@]}" ]; then
  echo "  ✗ le support référence $refs images, ${#DECK_IMAGES[@]} copiées" >&2; fail=1
fi

# Bibliothèque de documents : chaque fichier copié doit être cité par la page et
# réciproquement, et aucun fichier ne doit dépasser la limite de Sites.
DOC_PAGE_STAGED="$DOCS_DST/index.html"
for rel in "${DOC_ALL[@]}"; do
  check_file "documents/fichiers/$rel" 100
  grep -Fq "fichiers/$rel" "$DOC_PAGE_STAGED" \
    || { echo "  ✗ document non cité par la page : $rel" >&2; fail=1; }
  doc_size=$(wc -c < "$DOCS_DST/fichiers/$rel")
  if [ "$doc_size" -gt 10485760 ]; then
    echo "  ✗ document trop lourd ($doc_size o) : $rel" >&2; fail=1
  fi
done
if [ "${#DOC_REPO[@]}" -gt 0 ]; then
  for rel in "${DOC_REPO[@]}"; do
    [ -f "$DOCS_SRC/$rel" ] \
      || { echo "  ✗ fichier lourd introuvable dans le dépôt : docs/$rel" >&2; fail=1; }
    [ ! -e "$DOCS_DST/fichiers/$rel" ] \
      || { echo "  ✗ fichier lourd publié par erreur : $rel" >&2; fail=1; }
    grep -Fq "repo: '$rel'" "$DOC_PAGE_STAGED" \
      || { echo "  ✗ fichier lourd non signalé par la page : $rel" >&2; fail=1; }
  done
fi
if grep -Fq "repo: '" "$DOC_PAGE_STAGED" && [ "${#DOC_REPO[@]}" -eq 0 ]; then
  echo "  ✗ la page renvoie au dépôt alors que tout est publié" >&2; fail=1
fi
doc_refs=$(grep -o 'fichiers/[A-Za-z0-9._/-]*' "$DOC_PAGE_STAGED" | sort -u | wc -l)
if [ "$doc_refs" -ne "${#DOC_ALL[@]}" ]; then
  echo "  ✗ la page cite $doc_refs fichiers, ${#DOC_ALL[@]} copiés" >&2; fail=1
fi
for img in "${DOC_MEDIA[@]}"; do
  check_file "images/$img" 1000
  grep -Fq "../images/$img" "$DOC_PAGE_STAGED" \
    || { echo "  ✗ repère visuel non cité par la page : $img" >&2; fail=1; }
done
media_refs=$(grep -o '\.\./images/[A-Za-z0-9._-]*' "$DOC_PAGE_STAGED" | sort -u | wc -l)
if [ "$media_refs" -ne "${#DOC_MEDIA[@]}" ]; then
  echo "  ✗ la page cite $media_refs repères visuels, ${#DOC_MEDIA[@]} copiés" >&2; fail=1
fi
for rel in pilotage-export/Argania_Performance_Pilotage_Export.xlsx \
           pilotage-export/Argania_Performance_Rapport_KPI.pdf \
           pilotage-export/Argania_Performance_Pilotage_Export.html \
           video/chaine-ia-export-v3.mp4 \
           presentation/index.html; do
  grep -Fq "../$rel" "$DOC_PAGE_STAGED" \
    || { echo "  ✗ lien absent de la bibliothèque : ../$rel" >&2; fail=1; }
done

# Sites plafonne l'upload d'un site : le staging complet doit tenir dessous.
total_bytes=$(find "$STAGE" -type f -printf '%s\n' | awk '{ n += $1 } END { print n + 0 }')
if [ "$total_bytes" -gt 10485760 ]; then
  echo "  ✗ staging trop lourd ($total_bytes o > 10 Mio) : alléger avant de déployer" >&2; fail=1
else
  echo "  ✓ staging sous la limite de 10 Mio ($total_bytes o)"
fi

[ "$fail" -eq 0 ] && echo "  ✓ les 4 liens du tableau de bord et les ${#DECK_IMAGES[@]} images du support pointent sur les fichiers copiés"
[ "$fail" -eq 0 ] && echo "  ✓ la bibliothèque cite les ${#DOC_ALL[@]} documents copiés sous /documents/fichiers/"

[ -f "$MANIFEST" ] || { echo "ERREUR: manifeste $MANIFEST introuvable" >&2; exit 1; }

if [ "$fail" -ne 0 ]; then
  echo "ÉCHEC: staging incomplet, ne pas déployer." >&2
  exit 1
fi

cat <<EOF

Staging prêt : $STAGE
Manifeste    : $MANIFEST
Support      : /presentation/index.html (images sous /images/)
Documents    : /documents/index.html (fichiers sous /documents/fichiers/)
               ${#DOC_FILES[@]} copies du dépôt + ${#DOC_WEB_PDF[@]} PDF, ${#DOC_WEB_DOCX[@]} Word et ${#DOC_WEB_IMG[@]} visuels allégés
               captures du site en PNG 256 couleurs, originaux intacts dans le dépôt
Site         : 3f7c1a4e-9b2d-4c58-8a61-2d0e5b7c9f34
  preview    : https://argania-export-dashboard-y7d9px-preview.freebuff.site
  production : https://argania-export-dashboard-y7d9px.freebuff.site

Dernière étape, dans Freebuff (l'outil de déploiement n'a pas de CLI local) :
  « redéploie le site Argania Export — Dashboard sur preview et production »
EOF

# Astuce : si un CLI de déploiement est ajouté plus tard, l'appeler ici en
# réutilisant $MANIFEST ; le reste du script n'a pas à changer.
