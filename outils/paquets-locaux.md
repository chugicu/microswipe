# Jouer ton vrai contenu sur ton ordinateur (lot 214)

Ce mode d'emploi sert jusqu'à l'arrivée du serveur (lot 307). Ton contenu reste sur ton ordinateur : il n'entre jamais dans le dépôt ni sur GitHub Pages.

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

L'outil construit le paquet « internes » (seulement ce qui est validé : le vrai filtre du serveur) et le paquet « admin » (tout), et les écrit dans `contenu-local/paquets-locaux.js`. La console ne montre que des nombres et des codes. En cas d'échec (code affiché), **rien n'est écrit** : les paquets précédents restent tels quels.

## 4. Lire le rapport

`contenu-local/rapport.md`, réécrit à chaque passage, sans aucune valeur de tes cellules :

- le résumé des deux paquets ;
- les questions non servies aux internes, et pourquoi (`question_non_validee`, `fait_non_valide`, `monde_invisible`…) ;
- pour chaque niveau : questions prévues, jouables, et celles que le moteur écarte (mécanique, réglages, leurres…) ;
- les anomalies du classeur (onglet ignoré, ligne sans identifiant, identifiant inattendu, référence inconnue, formule, cellule booléenne…).

## 5. Ouvrir l'appli

1. Sers l'appli depuis la racine du dépôt, en écoutant sur le réseau : `python3 -m http.server 8000 --bind 0.0.0.0` (commande notée aussi dans `PROGRESS.md`, section « Environnement »).
2. Sur l'ordinateur : `http://localhost:8000/`.
3. Sur ton téléphone, sur le même Wi-Fi : `http://<adresse de l'ordinateur>:8000/` (par exemple `http://192.168.1.20:8000/`). Sans installation ni hors-ligne : en `http`, le téléphone n'a pas de service worker.
4. En jeu normal, tu joues ce qui est validé. En mode test (Profil → Admin → « Entrer en mode test »), tu vois tout, validé ou non.

**Efface les données du site** dans le navigateur au premier passage au contenu local, et au retour au jeu fictif. Sinon la progression du jeu fictif reste attachée à des identifiants que ton contenu réutilise (`MON-01`, `NIV-0001`…).

Après une modification du classeur : relance l'outil, puis recharge la page. La nouvelle version remplace l'ancienne.

## 6. Revoir le jeu fictif

- Ajoute `?contenu=fictif` à l'adresse (par exemple `http://localhost:8000/?contenu=fictif`), ou supprime `contenu-local/`.
- Sur GitHub Pages, l'appli joue toujours le jeu fictif.
