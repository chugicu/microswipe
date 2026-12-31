# Atelier des sons

Programmes qui ont composé et rendu `sons/` (lot 713). L'appli n'en a pas besoin ; ils servent à modifier une musique ou un bruitage.

| Fichier | Rôle |
|---|---|
| `themes.py`, `boss.py` | Les partitions : accords, mélodies en degrés de la gamme, accompagnements. **C'est là qu'on change une musique.** |
| `bruits.py`, `bruits_boss.py` | Les bruitages. |
| `studio.py`, `ecriture.py` | Instruments, espace, mixage ; langage d'écriture. |
| `rendu_musique.py`, `analyse.py`, `couture.py`, `export.py` | Rendu, mesures, contrôle des raccords, MP3 et `client/son/catalogue.js`. |
| `convertir.py` | Range les instruments téléchargés et mesure leur hauteur. |

Il faut Python 3 (numpy, scipy, soundfile, pyloudnorm), ffmpeg, et une sélection des banques CC0 VCSL et VSCO-2-CE (github.com/sgossner), absentes du dépôt à cause de leur poids. Les chemins en tête des programmes sont ceux de l'atelier : à adapter.

Ordre : `rendu_musique.py [clé]`, `bruits_boss.py [début du nom]`, `export.py <dossier sons> <catalogue.js>`, puis `node --test tests/client/son/*.test.js`.
