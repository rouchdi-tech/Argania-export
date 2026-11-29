#!/usr/bin/env bash
# Prépare la publication du dashboard « Argania Performance » en une seule commande.
#
#   bash livrables/build/sites/deploy.sh
#
# 1. recopie docs/dashboard/ (source versionnée dans le dépôt) vers le staging
#    public livrables/build/sites/public/ ;
# 2. contrôle que la page, les trois fichiers Argania_Performance_* et la vidéo
#    (sous la limite de 10 Mio par fichier imposée par Sites) sont présents et
#    non vides, et que les liens de la page pointent bien sur ces noms ;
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
[ "$fail" -eq 0 ] && echo "  ✓ les 4 liens (3 livrables + vidéo) pointent sur les fichiers copiés"

[ -f "$MANIFEST" ] || { echo "ERREUR: manifeste $MANIFEST introuvable" >&2; exit 1; }

if [ "$fail" -ne 0 ]; then
  echo "ÉCHEC: staging incomplet, ne pas déployer." >&2
  exit 1
fi

cat <<EOF

Staging prêt : $STAGE
Manifeste    : $MANIFEST
Site         : 3f7c1a4e-9b2d-4c58-8a61-2d0e5b7c9f34
  preview    : https://argania-export-dashboard-y7d9px-preview.freebuff.site
  production : https://argania-export-dashboard-y7d9px.freebuff.site

Dernière étape, dans Freebuff (l'outil de déploiement n'a pas de CLI local) :
  « redéploie le site Argania Export — Dashboard sur preview et production »
EOF

# Astuce : si un CLI de déploiement est ajouté plus tard, l'appeler ici en
# réutilisant $MANIFEST ; le reste du script n'a pas à changer.
