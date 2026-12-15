# Vérifier ton classeur hors ligne (lot 214)

L'appli ne lit plus ces paquets (lot 307) : la commande sert à vérifier un classeur hors ligne. Le contenu joué vient du fichier Contenu, par le serveur. Ton contenu reste sur ton ordinateur : il n'entre jamais dans le dépôt ni sur GitHub Pages.

## 1. Ranger le classeur

- Mets ton classeur dans `contenu-local/contenu.xlsx` (dossier à la racine du dépôt, à créer s'il manque). Un autre chemin est possible avec `--classeur`.
- `contenu-local/` et tous les `.xlsx` sont exclus de git. **Ne déplace jamais `contenu-local/` hors de `.gitignore`, ne force jamais un commit** (`git add -f`) : le crochet le refuse, et le dépôt est public.

## 2. Onglets et en-têtes

Ligne 1 de chaque onglet : les en-têtes, écrits exactement comme dans le schéma (`docs/schema-de-donnees.md`), accents compris. Une ligne par enregistrement ensuite.

| Onglet | Obligatoire | En-têtes |
|---|---|---|
| `Mondes`, `Niveaux`, `Composition`, `Questions` | Oui | Ceux du schéma (§ 3.1, § 3.2, § 3.6, § 3.4). **Pas de colonne `Statut`** dans `Mondes`, `Niveaux`, `Composition`. |
| `Reglages` | Oui | `Clé`, `Valeur`. Les trois seuils d'étoiles (`etoiles.seuil_1`, `etoiles.seuil_2`, `etoiles.seuil_3`) sont obligatoires. |
| `Sources` | Non | `ID`, `Source`, `Version` (et `Archivé le` s'il y a lieu). |
| Onglets de faits | Ceux que citent tes questions | Noms exacts des onglets du tableur ; `ID` ; `Statut` et, s'il y a lieu, `Champs validés` et `Archivé le`. |
| Onglet des espèces | Si `bestiaire.onglet` est rempli dans `Reglages` | L'onglet nommé par cette clé (bestiaire, lot 210). |

- **Identifiants** : tu les écris toi-même, aux formats du schéma (`MON-01`, `NIV-0001`, `CMP-000001`, `Q-000001`). Ce sont ceux que le fichier Contenu gardera : **ne renomme jamais un identifiant et ne le réutilise jamais**, même après archivage.
- **Format texte** : mets au format texte (avant de saisir) les colonnes d'identifiants et de valeurs. Sinon Excel peut changer un identifiant fait de chiffres en nombre, ou une valeur en date (l'outil lit alors le numéro de série de la date).
- Pas de formule : l'outil garde la valeur calculée et le signale.
- La colonne `Réglages` des niveaux est un texte JSON (spec 201) : un niveau qui contient une question QCU, QCM ou Tri porte la clé de sa mécanique (`qcu`, `qcm`, `tri`), sinon ses questions sont écartées par le moteur. Le rapport te le montre.

## 3. Lancer l'outil

Depuis la racine du dépôt :

```
node outils/paquets-locaux.js
```

ou, pour un autre classeur : `node outils/paquets-locaux.js --classeur <chemin>`. `--aide` affiche l'usage.

L'outil construit le paquet « internes » (seulement ce qui est validé : le vrai filtre du serveur) et le paquet « admin » (tout), pour en faire le rapport. Il n'écrit rien d'autre que `contenu-local/rapport.md`. La console ne montre que des nombres et des codes. Sortie 0 si le classeur est accepté, 1 sinon.

## 4. Lire le rapport

`contenu-local/rapport.md`, réécrit à chaque passage, sans aucune valeur de tes cellules :

- le résumé des deux paquets ;
- les questions non servies aux internes, et pourquoi (`question_non_validee`, `fait_non_valide`, `monde_invisible`…) ;
- pour chaque niveau : questions prévues, jouables, et celles que le moteur écarte (mécanique, réglages, leurres…) ;
- les anomalies du classeur (onglet ignoré, ligne sans identifiant, identifiant inattendu, référence inconnue, formule, cellule booléenne…).
