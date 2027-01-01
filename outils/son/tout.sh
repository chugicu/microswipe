#!/bin/bash
# rend puis mesure, un morceau par processus (mémoire) : ./tout.sh [clés]
L=${@:-accueil sprint collection $(seq -f 'monde-%02g' 1 12) $(seq -f 'boss-%02g' 1 12)}
echo $L | tr ' ' '\n' | xargs -P2 -I{} sh -c 'python3 -W ignore -c "import rendu_musique as r; r.un(\"{}\")" 2>sortie/err-{}.txt; python3 -W ignore analyse.py {} > sortie/m-{}.txt 2>>sortie/err-{}.txt'
