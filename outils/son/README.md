# Atelier des sons

Programmes qui ont composé et rendu `sons/` (lot 713). L'appli n'en a pas besoin ; ils servent à modifier une musique ou un bruitage.

| Fichier | Rôle |
|---|---|
| `themes.py`, `boss.py`, puis `arrangements.py`, `boss2.py` (deuxième version : refrains, ponts), `mondes_suite.py` (mondes 13 à 20) | Les partitions : accords, mélodies en degrés de la gamme, accompagnements. **C'est là qu'on change une musique.** |
| `bruits.py`, `bruits_boss.py` | Les bruitages. |
| `studio.py`, `ecriture.py` | Instruments, espace, mixage ; langage d'écriture. |
| `rendu_musique.py`, `analyse.py`, `couture.py`, `export.py` | Rendu, mesures, contrôle des raccords, MP3 et `client/son/catalogue.js`. |
| `convertir.py`, `ranger2.py` | Rangent les instruments téléchargés et mesurent leur hauteur. |
| `tout.sh` | Rend et mesure tout, un morceau par processus. |

Il faut Python 3 (numpy, scipy, soundfile, pyloudnorm), ffmpeg, et les banques citées dans `sons/LICENCE.md`, absentes du dépôt à cause de leur poids. Les chemins en tête des programmes sont ceux de l'atelier : à adapter.

Ordre : `tout.sh [clés]`, `bruits_boss.py [début du nom]`, `export.py <dossier sons> <catalogue.js>`, puis `node --test tests/client/son/*.test.js`.
