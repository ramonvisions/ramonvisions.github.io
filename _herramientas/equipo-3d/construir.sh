#!/bin/bash
# Empaqueta el apartado 3D. Uso: bash _herramientas/equipo-3d/construir.sh  (necesita Node)
set -e
cd "$(dirname "$0")"
T="${TMPDIR:-/tmp}/e3-build"; mkdir -p "$T"; cp equipo-3d.js piezas-3d.js camera-experience.js "$T"/; O="$(cd ../../assets && pwd)/equipo-3d.js"
cd "$T"; [ -f package.json ] || npm init -y >/dev/null; [ -d node_modules/three ] || npm i three@0.180.0 esbuild@0.25 --silent
npx esbuild equipo-3d.js --bundle --format=esm --minify --target=es2022 --legal-comments=eof --outfile="$O" --log-level=warning
npx esbuild piezas-3d.js --bundle --format=esm --minify --target=es2022 --legal-comments=eof --outfile="$(dirname "$O")/piezas-3d.js" --log-level=warning
