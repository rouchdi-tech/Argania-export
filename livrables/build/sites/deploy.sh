#!/usr/bin/env bash
# Prépare la publication du dashboard « Argania Performance » en une seule commande.
#
#   bash livrables/build/sites/deploy.sh
#
# 1. recopie docs/dashboard/ (source versionnée dans le dépôt) vers le staging
#    public livrables/build/sites/public/, ainsi que le support de soutenance
#    docs/presentation/index.html et les images docs/images/ qu'il affiche ;
# 2. contrôle que la page, les trois fichiers Argania_Performance_*, la vidéo
#    (sous la limite de 10 Mio par fichier imposée par Sites) et le support avec
#    ses images sont présents et non vides, et que les liens pointent bien sur
#    ces noms ;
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
VIDEO="video/chaine-ia-export-v2.mp4"
POSTER="video/affiche.jpg"

[ -f "$SRC/index.html" ] || { echo "ERREUR: $SRC/index.html introuvable" >&2; exit 1; }

echo "→ Synchronisation $SRC → $STAGE"
rm -rf "$STAGE"
mkdir -p "$STAGE"
cp -R "$SRC/." "$STAGE/"

echo "→ Support de soutenance $ROOT/docs/presentation → $STAGE/presentation"
PRESENTATION="$ROOT/docs/presentation/index.html"
IMAGES="$ROOT/docs/images"
DECK_IMAGES=(01-cockpit.png 02-sourcing.png 04-douane.png 05-performance.png logigramme-workflow.png)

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

[ "$fail" -eq 0 ] && echo "  ✓ les 4 liens du tableau de bord et les ${#DECK_IMAGES[@]} images du support pointent sur les fichiers copiés"

[ -f "$MANIFEST" ] || { echo "ERREUR: manifeste $MANIFEST introuvable" >&2; exit 1; }

if [ "$fail" -ne 0 ]; then
  echo "ÉCHEC: staging incomplet, ne pas déployer." >&2
  exit 1
fi

cat <<EOF

Staging prêt : $STAGE
Manifeste    : $MANIFEST
Support      : /presentation/index.html (images sous /images/)
Site         : 3f7c1a4e-9b2d-4c58-8a61-2d0e5b7c9f34
  preview    : https://argania-export-dashboard-y7d9px-preview.freebuff.site
  production : https://argania-export-dashboard-y7d9px.freebuff.site

Dernière étape, dans Freebuff (l'outil de déploiement n'a pas de CLI local) :
  « redéploie le site Argania Export — Dashboard sur preview et production »
EOF

# Astuce : si un CLI de déploiement est ajouté plus tard, l'appeler ici en
# réutilisant $MANIFEST ; le reste du script n'a pas à changer.
