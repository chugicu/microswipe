# PROGRESS — MicroSwipe

Mémoire du projet d'une session à l'autre : lis ce fichier en premier, mets-le à jour en dernier.

## État

- Dernier lot codé : **203** (fiche de niveau, fiche du boss, continuité colonie → médaillon), le 7 décembre 2026 : code et 260 tests Node réussis (16 du lot) ; **pas encore committé**. **Vérification navigateur (Chrome du volet, 7 décembre)** : `fiche.html` passée sur les huit états fictifs (contrôles 15 à 25, cinq cadres) : tout réussit ; le contrôle 22 (focus) échouait sur le `focus()` par script (Chrome n'applique `:focus-visible` qu'après une vraie touche) : le contrôle vérifie maintenant la règle, et **l'anneau a été vu à la main avec Tab : `--orange`, 3 px, décalé de 3 px** sur Fermer et « Jouer » du boss. Série « mouvement réduit » coché : 28/28. Catalogue `design.html` : 13/13, section « Médaillon » vue. Contrôle 26 : `carte.html` 39/39, `design.html` 13/13 (les pages des lots 106 et 109 ne sont pas relancées). Les contrôles de `design.html` utilisent « Retour » : à lancer dans un onglet sans historique. **Reste** : captures aux quatre tailles pour que l'auteur juge (critère 3), critères 4 (appli entière en 390 × 844) et 6 (téléphone, tablette), contrôles 17, 20, 24 passés sur les huit états sans échec mais jamais regardés à l'œil.
- Avant lui : **202** (carte : pile de boîtes, vue zoomée, états des niveaux), le 7 décembre 2026 : code, 243 tests Node réussis, **11 objets de paillasse validés par l'auteur** sur le catalogue ; pas encore committé. Page `tests/navigateur/carte.html` : contrôles 16 à 22 réussis à 390, 600, 768 et 1180 px lors d'un lancement volet visible ; passage complet de `carte.html` réussi (39/39, 7 décembre, volet visible). Captures aux quatre tailles non faites.
- Avant lui : **201** (moteur de niveaux, logique pure), le 6 décembre 2026 : code et tests Node (223, dont 47 du lot) réussis ; aucun écran, rien à vérifier dans un navigateur (spec § 9). Spec amendée le 6 décembre et index copiés depuis `documents-depot/specs/`.
- Avant lui : **109** (grands écrans), le 6 décembre 2026 : code, tests Node (174) et contrôles 9 à 15 (28 lignes, quatre tailles, Chrome du navigateur intégré) réussis ; **critères 3, 5 et 6 non faits** (voir « Points à vérifier »). Avant lui, dernier lot fait : **108** (vérifications sur iPhone et Android), du 3 au 6 décembre 2026 : page de vérification publiée (`main` = `41bea9d`), tests Node (166) réussis, mesures M1 à M9 faites dans les quatre contextes (Android sur une tablette), compte rendu et conséquences à trancher dans « Points vérifiés ».
- **Correction** : `origin/main` était bien à `d13a7ae` (lot 106 publié) ; seule la branche `main` locale, jamais mise à jour, restait à `1fee088`. Le 3 décembre 2026, `main` avancée jusqu'à `669fc3c` (page de vérification publiée, critère 3), puis jusqu'au commit de la ligne de Profil. Reports du lot 106 dans `documents-depot/` et `claude/depot/` faits par l'auteur (dit par lui le 3 décembre ; `docs/` et `documents-depot/` identiques à cette date).
- Avant lui : **106** (design system 2 : mouvement, transitions, navigation du bas, écrans), le 3 décembre 2026 : code, tests Node (161), contrôles 14 à 26 réussis à 390 et 800 px ; **étapes 1 et 2 validées par l'auteur** (critère 3), après retouches ; mouvement réduit et service worker à vérifier (voir « Points à vérifier ») ; Retour Android vérifié au lot 108 ; publié. Avant lui : **105** (design system 1), le 24 novembre 2026 : code, tests Node (148), contrôles 16 à 22 et critères 2 à 6 vérifiés ; **critère 3 validé par l'auteur** (aspect du catalogue à 390 et 800 px, dialogue sur paillasse claire compris). Avant lui : **107** (chargement du contenu), le 24 novembre 2026 : code, tests Node et critère 6 vérifiés ; mouvement réduit soldé au lot 105. Avant lui : **104** (stockage local IndexedDB), le 23 novembre 2026, page de vérification passée dans Chrome et Safari (ordinateur). Avant lui : **103** (coquille PWA), le 23 novembre 2026, **sauf** l'activation de GitHub Pages, la publication et les vérifications sur téléphone (voir « Reste »). Avant lui : **102** (format du paquet de contenu et jeu de données fictif), le 23 novembre 2026. Avant lui : **101** (dépôt, garde-fous, `node --test`, `PROGRESS.md`, documents dans `docs/`), le 17 novembre 2026.
- Prochain lot : à choisir par l'auteur (208, qui remplace la source provisoire de la carte), après avoir tranché les conséquences du lot 108

## Environnement

- Node 26.13.1 (22 ou plus requis), git 2.56.1, Claude Code 2.1.126. `gh` n'est pas installé : le dépôt distant a été créé à la main sur github.com.
- Dépôt : `chugicu/microswipe` (public), adresse prévue `https://chugicu.github.io/microswipe/` (GitHub Pages non activé : à faire avec l'auteur, lot 103).
- Branche de travail : `dev`. `main` n'a reçu que le premier commit.
- **Après un clone : `git config core.hooksPath .githooks`** (le crochet ne s'active que par cette commande).
- Identité git du dépôt : nom `chugicu`, adresse `noreply` de GitHub.

## Méthode

- Rituel du `CLAUDE.md` : lire `PROGRESS.md` et la spec du lot, ne faire que ce lot, tester (`node --test`), mettre à jour `PROGRESS.md`, enregistrer sur `dev` (commit en français, puis push, jamais `main`).
- Une spec nouvelle est écrite sans contenu médical et rangée dans `claude/depot/specs/` du projet claude.ai ; le premier commit du lot qui l'utilise la copie telle quelle dans `docs/specs/`, avec l'index s'il a changé ; aucune spec n'est prise ailleurs que dans `claude/depot/` (confirmé par l'auteur le 17 novembre 2026).
- Les documents de `docs/` et `CLAUDE.md` sont copiés octet pour octet depuis `claude/depot/` : un défaut s'y signale, il ne s'y corrige pas ici.

## Arborescence

| Dossier | Contenu | Créé par |
|---|---|---|
| `client/` | Code du téléphone, modules ES natifs. | Lots 102 et suivants (le lot 101 n'y met que le logo, dans `client/images/`). Lot 102 : `client/contenu/`, `client/donnees-fictives/`. |
| `serveur/` | Code Apps Script ; chargé en CommonJS par Node grâce à `serveur/package.json`. | Lot 301. |
| `tests/client/`, `tests/serveur/`, `tests/integration/` | Tests Node, rangés comme le code qu'ils testent. | Lots suivants. |
| `tests/navigateur/` | Pages de vérification à ouvrir dans un navigateur ; jamais lancées par `node --test`. | Lots 104 et suivants. |
| `tests/outillage/` | Tests du lot 101 et fichiers d'essai (`esm/`, `cjs/`). | Lot 101. |
| `docs/`, `docs/specs/` | Documents du projet, sans contenu médical. | Lot 101. |
| `contenu-local/` | Contenu réel de travail ; **exclu de git**. | Lot 214, sur l'ordinateur de l'auteur. |
| `.githooks/`, `.claude/` | Garde-fous. | Lot 101. |

Un dossier vide n'est pas créé (git ne le garde pas). La place de la page d'entrée de l'appli et du service worker est décidée par le lot 103.

**Règles de `node --test`**

- Lancé sans argument à la racine, il trouve tout fichier nommé `*.test.js`, dans tous les sous-dossiers.
- Un fichier d'aide des tests (données, doublure, chargeur) ne se termine pas par `.test.js`, ne commence pas par `test-` et ne se trouve pas dans un dossier nommé `test` : sinon Node le lance comme un test.
- Un test importe un module du client par un chemin relatif.
- Un test charge un fichier du serveur par `createRequire(import.meta.url)`, puis `require` ; Node le lit en CommonJS parce que le `package.json` de son dossier le dit (`tests/outillage/cjs/` le prouve).

## Interfaces exposées

### Lot 101

- **Racine** : `package.json` (`type` = `module`, `scripts.test` = `node --test`, aucune dépendance, aucun `package-lock.json`), `README.md`, `CLAUDE.md`, `.gitignore`, `.gitattributes`.
- **Importer un module du client depuis un test** : chemin relatif, par exemple `import { X } from '../../client/…/module.js'` (modèle : `tests/outillage/esm/module-essai.js`, importé par `tests/outillage/modules.test.js`).
- **Charger un fichier du serveur depuis un test** : `const require = createRequire(import.meta.url); const f = require('../../serveur/…/fichier.js');` (modèle : `tests/outillage/cjs/fichier-essai.js`, avec son `package.json` local `{ "type": "commonjs" }`). Le fichier se termine par le bloc `if (typeof module !== 'undefined') { module.exports = { … }; }`.
- **Garde-fous (trois fichiers)** :
  - `.gitignore` : `contenu-local/`, tableurs et exports (`*.xlsx`, `*.xlsm`, `*.xls`, `*.ods`, `*.csv`, `*.tsv`), `Code.gs`, `Defaults.gs`, secrets (`.clasprc.json`, `.env`, `.env.*`, `*.pem`), `.claude/settings.local.json`, outils. `.clasp.json` n'est pas ignoré (lot 301).
  - `.githooks/pre-commit` (shell POSIX, exécutable dans git) : refuse un commit sur `main` et tout commit qui contient un fichier sous `contenu-local/`, un tableur, `Code.gs`, `Defaults.gs`, `.clasprc.json`, `.env` ou `.env.*`. Il ne lance pas les tests.
  - `.claude/settings.json` (versionné) : refus de `git commit` avec `--no-verify` ou `-n`, de `git push` forcé, de `git config` sur `core.hooksPath` ; demande avant `git push` vers `main`, `git merge`, `git checkout` ou `git switch` vers `main`, `git reset --hard`, `git branch -D`. Syntaxe retenue pour Claude Code 2.1.126 : `Bash(commande *joker*)`, le `*` valant n'importe quel texte ; ordre d'évaluation refus, puis demande, puis autorisation. Limite connue : une règle Bash lit le texte de la commande, pas le programme (`git -C . push` passe à côté) ; le crochet reste le verrou principal.
  - `.claude/settings.local.json` (non versionné) : refus d'`Edit` sur les copies locales de Carnet Réa et d'EchoLearn (chemins de l'ordinateur de l'auteur, jamais dans le dépôt). `Write` n'a pas de règle propre : `Edit(...)` couvre les outils d'écriture.
- **`contenu-local/`** : dossier du contenu réel de travail, à la racine, exclu de git, créé par le lot 214 sur l'ordinateur de l'auteur.
- **Logo** (PNG 1024 × 1024, fond crème `#FFE9B0`, copiés octet pour octet ; les icônes de l'appli en sont tirées au lot 103) :
  - `client/images/logo-ios.png` : dessin grand, peu de marge. Usage : icône de l'iPhone, écran d'ouverture, barre du haut.
  - `client/images/logo-android.png` : dessin plus petit, entouré d'une marge (Android rogne les icônes). Usage : icônes du manifeste (Android).
- **Documents copiés** : `CLAUDE.md` ; `docs/briefing.md`, `architecture.md`, `schema-de-donnees.md`, `plan-de-developpement.md`, `design-system.md` ; `docs/specs/index.md` et vingt specs `docs/specs/lot-N.md`. `docs/design-system.md` est présent : les lots 105 et 106 peuvent commencer.
- **Tests** : `tests/outillage/modules.test.js` (1 à 3), `garde-fous.test.js` (4 à 8), `documents.test.js` (9 à 12). Le test 11 est un rapport : il n'échoue jamais et écrit fichier, ligne et identifiant.

### Lot 102

- **`client/contenu/forme-du-paquet.js`** (module pur, lots 107 et 307) :
  - `controlerFormeDuPaquet(paquet)` → tableau de défauts `{ regle, chemin }`, vide si la forme est bonne ; ne modifie pas son argument. Règles : `objet`, `type`, `cle_manquante`, `cle_inattendue`, `version`, `date`, `section`, `id`, `valeur_non_texte`, `colonne_reservee`, `faits`, `composition_prevue`, `reglages`, `etat_des_questions`. Le chemin n'a jamais de valeur du contenu : `questions/Q-000003/Énoncé`, `faits/Faits_fictifs/FF-02`, `reglages/etoiles.seuil_1` ; une ligne sans `ID` lisible est désignée par sa position : `questions/ligne-3/ID`.
  - Constantes exportées : `TYPES_DE_PAQUET`, `SECTIONS_DE_LIGNES`, `CLES_DU_PAQUET`, `CLE_ETAT_DES_QUESTIONS`, `COLONNES_RESERVEES`, `MODELE_DATE_UTC`.
- **`client/donnees-fictives/paquets-fictifs.js`** (lots 107, 201, 208, 213, 401) :
  - `paquetInternesFictif()` et `paquetAdminFictif()` → un **nouvel** objet à chaque appel, de la forme de `lot-306.md` § 6.2 (clés dans l'ordre : `type`, `versionContenu`, `genereLe`, `mondes`, `niveaux`, `composition`, `questions`, `faits`, `compositionPrevue`, `reglages`, puis `etatDesQuestions` pour « admin »).
  - `ATTENDU_FICTIF` = `{ internes, admin }`. Chaque côté : `mondes`, `niveaux`, `questions`, `composition` (listes d'`ID`, dans l'ordre), `faits` (`{ <Onglet>: { <ID>: <colonnes servies> | null } }`, `null` = toutes les colonnes), `compositionPrevue`. En plus : `internes.colonnes` (colonnes servies des quatre sections) et `admin.etatDesQuestions`.
- **`client/donnees-fictives/lignes-fictives.js`** : les lignes complètes (`LIGNES_MONDES`, `LIGNES_NIVEAUX`, `LIGNES_COMPOSITION`, `LIGNES_QUESTIONS`, `LIGNES_FAITS_FICTIFS`, `LIGNES_AUTRES_FAITS_FICTIFS`), `EN_TETES`, `REGLAGES_FICTIFS`, `VERSION_CONTENU` (1) et `GENERE_LE`. Un lot qui ajoute un cas **ajoute des lignes** ici, avec de nouveaux identifiants.
- **À savoir pour les lots suivants**
  - `COLONNES_RESERVEES` est écrite deux fois : client (ce lot) et serveur (lot 306) ; si l'une change, l'autre suit.
  - Le paquet internes fictif ne donne aucune question écartée ; le paquet admin en donne une (`Q-000017` dans `NIV-0008`, motif `valeur_sans_correspondance`) (lots 201, 213).
  - Toute modification du jeu fictif ajoute des lignes plutôt qu'elle n'en change, et augmente `versionContenu` et `contenu.version` : changer `VERSION_CONTENU` dans `lignes-fictives.js` suffit pour les deux (lots 107, 204 à 206).
  - Pour simuler un monde devenu invisible, retire sa ligne de `mondes` dans une copie locale du paquet internes (lot 208, critère 5.7) : le paquet internes est déjà filtré, `Visible` n'y change rien.
  - Clés `Milieu` du jeu : `sang`, `bcp`, `chocolat`, `neutre`, celles du design system § 3.8 (lots 105, 202).
  - Le mot `Statut` n'est lu nulle part dans `client/donnees-fictives/` : l'assemblage n'applique que les listes de `ATTENDU_FICTIF`.
- **Tests** : `tests/client/contenu/forme-du-paquet.test.js` (1 à 6, avec une cinquantaine de sous-cas) et `tests/client/donnees-fictives/paquets-fictifs.test.js` (7 à 20). Le test 14 recalcule les questions servies et leurs motifs à part, sans `ATTENDU_FICTIF`.

### Lot 103

**Règles pour tous les lots suivants**

- **Tout lot qui modifie un fichier servi au téléphone augmente `VERSION_CLIENT` (`client/version.js`) et `VERSION_DE_LA_COQUILLE` (`sw.js`, une seule ligne) de 1, et ajoute ses fichiers à `FICHIERS_DE_LA_COQUILLE`** (`client/coquille/sw/regles-sw.js`). Les tests 8 et 9 échouent sinon. Un fichier de `client/verifications/` (lot 108) est hors coquille.
- **Chaque lot branche son démarrage dans `client/demarrage.js`**, en l'ajoutant à `DEMARRAGES_BRANCHES`, sans l'attendre (lot 107 : `demarrerContenu`). Une erreur est écrite par `console.error` et n'arrête rien.
- **Le lot 107 appelle `definirFournisseurDuLogo`** avec la lecture de `accueil.logo` dans le paquet « internes » rangé.
- Aucun appel à `caches` hors `sw.js` ; aucun `fetch(` dans `client/` (test 11).
- **Limite acceptée** : une appli installée que l'interne ne ferme jamais reçoit la mise à jour quand le téléphone la ferme lui-même.
- **Publication** (§ 6.9) : adresse publique `https://chugicu.github.io/microswipe/` ; à chaque publication, accord de l'auteur, avance rapide de `main` jusqu'à `dev`, jamais de contenu réel. La version publiée est vue comme « production » par `choisirEnvironnement` (lot 301) et par le droit provisoire du mode test (lot 213) : le mode test n'y est pas proposé, c'est voulu.

**Qui affiche quoi** (invitation à installer)

| Lot | Affichage |
|---|---|
| 106 | Ligne de Profil (`TEXTES_INSTALLATION.ligneProfil`) tant que `installee` est faux et que `moyen` n'est pas `aucun` ; un appui ouvre la carte d'invitation. |
| 207 | Place sur l'écran de fin de niveau pour la carte : titre, texte, puis `consignes` (iPhone : `consignesIphone`) ou bouton `Installer` (`bouton`), et `Plus tard`. |
| 208 | Après chaque fin de partie enregistrée (hors mode test) : `doitInviterApresPartie(somme des tentatives des lignes du compte, installee)` vrai et `moyen` ≠ `aucun` → demander la carte. Rien d'autre n'est stocké. « Plus tard » ne laisse aucune trace. |

**Fichiers et signatures**

- `index.html`, `manifest.webmanifest`, `sw.js`, `.nojekyll` (racine). `client/version.js` : `VERSION_CLIENT` (1). Icônes : `client/images/icone-192.png`, `icone-512.png`, `icone-apple-180.png` (faites avec `sips`, outil non versionné). Feuille de style : `client/coquille/coquille.css` (variables du design system § 3.1, § 3.10, § 5.4, § 6).
- `client/coquille/sw/regles-sw.js` (classique, CommonJS pour Node grâce à son `package.json`) : `PREFIXE_DES_CACHES`, `DOSSIERS_HORS_COQUILLE`, `FICHIERS_DE_LA_COQUILLE`, `nomDuCache(version)`, `cachesASupprimer(noms, version)`, `strategiePour({ methode, url, mode }, portee, fichiers)` → `page` | `coquille` | `reseau` | `ignorer`.
- `client/coquille/regles.js` (ES, pur) : `DUREE_ACCUEIL_MS`, `CLE_LOGO_A_L_OUVERTURE`, `logoActive(reglages)`, `doitMasquerLAccueil({ ecouleMs, appliPrete, toucher, logo })`, `PARTIES_D_INVITATION`, `estInstallee({ affichageAutonome, standaloneIos })`, `moyenDInstallation({ agentUtilisateur, pointsDeContact, invitationNative })`, `doitInviterApresPartie(n, installee)`, `TEXTES_INSTALLATION`.
- `client/coquille/accueil.js` : `definirFournisseurDuLogo(fn)` (`fn()` → promesse d'un booléen), `annoncerAppliPrete()`, `accueilTermine` (promesse), et `retenirAccueil()` (ajout, voir Décisions) → fonction qui libère, ou `null` si l'accueil a déjà disparu.
- `client/coquille/mise-a-jour.js` : `demarrerMiseAJour({ pendantLAccueil })` (promesse), `versionEnAttente()`.
- `client/coquille/installation.js` : `demarrerInstallation()`, `etatDeLInstallation()` → `{ installee, moyen }`, `lancerInstallationNative()` → promesse de `acceptee` | `refusee` | `indisponible`, `evenements` (`EventTarget`, événement `installation-changee`).
- `client/demarrage.js` : `DEMARRAGES_BRANCHES` (liste de fonctions), ordre fixé par la spec § 6.7.
- **Tests** : `tests/client/coquille/regles-sw.test.js` (1 à 3), `regles.test.js` (4 à 7), `coherence.test.js` (8 à 12).

### Lot 104

**Règles pour les lots suivants (107, 208, 209, 309…)**

- **Un lot qui a besoin d'un magasin ou d'un index ajoute une migration à la fin de `MIGRATIONS`** (`client/stockage/migrations.js`), avec la version suivante ; **une migration enregistrée n'est jamais modifiée, renumérotée ni retirée**. Aucune migration ne supprime un magasin ni des données (à demander à l'auteur). Un magasin et son index peuvent être dans la même migration. Un lot qui ajoute une migration ajoute aussi sa migration aux tests : le test 9 vérifie que la liste réelle tient les règles.
- **Règle du travail des transactions** : dans `travail`, n'attends que les opérations de `t`. Attendre autre chose (réseau, minuterie, autre base) laisse le navigateur clore la transaction : ce qui a été écrit avant est enregistré, et l'opération suivante rejette `transaction_inactive`. Lis ce qu'il faut avant la transaction, calcule dedans sans rien attendre d'autre (lots 107, 208, 309).
- **`creerBaseEnMemoire` sert aux tests ; elle n'est jamais importée par `client/`** (test 11). Elle ne détecte pas la règle du travail : seule la page de vérification le peut.
- **Un échec d'ouverture n'arrête pas le jeu** : `ouvrirBaseDuJeu()` rejette `stockage_indisponible` (navigation privée, IndexedDB absent…) ; le lot garde alors ses données en mémoire (specs 208 § 6.7 et 309 § 6.5). Les lots n'appellent jamais `ouvrirBase` pour la base de l'appli. Ce lot n'appelle pas `ouvrirBaseDuJeu` au démarrage : le premier lot qui s'en sert est le 107 (qui branche son démarrage dans `DEMARRAGES_BRANCHES`).
- **Événement `base-perimee`** (lot 103, voir « Points à vérifier ») : `base.evenements` (`EventTarget`) l'émet quand un autre onglet a demandé une version plus récente ; la base est alors déjà fermée (toute opération rejette `base_fermee`). Personne ne l'écoute encore.
- Jamais de suppression de la base `microbio` (aucune fonction du client n'en a). Seule la page de vérification supprime sa base d'essai `microbio-essai-104`.

**Fichiers et signatures** (toutes les fonctions de la base rendent une promesse)

- `client/stockage/regles.js` (pur) : `CODES_D_ERREUR` (les quinze codes du § 6.1), `creerErreurDeStockage(code)`, `estCleValide(cle)`, `comparerCles(a, b)`, `extraireCle(valeur, cheminDeCle)`, `bornesDuPrefixe(prefixe)` → `{ depuis, jusqua }`, `validerMigrations(migrations)` → `[{ version, regle }]`, `simulerSchema(migrations)` → `{ version, magasins: { <nom>: { cle, index: { <nom>: { cle, unique } } } } }`, `migrationsAAppliquer(migrations, ancienneVersion)`, `verifierRequete(requete, schemaDuMagasin)` → `{ index, depuis, jusqua, limite }` (`null` quand absent ; `cle` et `prefixe` deviennent des bornes incluses).
- `client/stockage/migrations.js` : `NOM_BASE` (`microbio`), `MIGRATIONS` (la migration 1, sans étape).
- `client/stockage/base-locale.js` : `ATTENTE_BLOCAGE_MS` (5000), `ouvrirBase({ nom, migrations, fabrique })` → base, `ouvrirBaseDuJeu()` → base (gardée ; un rejet est oublié, l'appel suivant réessaie). Seul fichier du client à citer `indexedDB`.
- **La base** (réelle ou en mémoire) : `version`, `schema`, `evenements`, `lire(magasin, cle)` (`null` si absent), `lireTout(magasin, requete)`, `compter(magasin, requete)`, `ecrire(magasin, valeur)` → la clé, `ecrirePlusieurs(magasin, valeurs)` → tableau des clés, `supprimer(magasin, cle)`, `supprimerPlusieurs(magasin, cles)`, `vider(magasin)`, `transaction(magasins, 'lecture' | 'ecriture', travail)`, `fermer()`. Requête : `{ index, cle | prefixe | depuis et/ou jusqua, limite }` (voir spec § 6.5). `t` (dans `travail`) : `lire`, `lireTout`, `compter`, `ecrire`, `supprimer`, `vider`, qui prennent le nom du magasin en premier argument.
- `tests/client/stockage/base-memoire.js` : `creerBaseEnMemoire({ migrations, versionEnregistree })` → promesse d'une base de même interface, avec en plus `rouvrir(nouvellesMigrations)` (même données ; l'ancienne base se ferme et émet `base-perimee` si la version monte).
- `tests/client/stockage/scenarios.js` : `SCENARIOS` (1 à 13), `MIGRATIONS_D_ESSAI`, `attendreCode(promesse, code)`. Un scénario reçoit `{ ouvrir(migrations) }`. Un lot qui teste son dépôt avec `creerBaseEnMemoire` peut réutiliser `MIGRATIONS_D_ESSAI` ou écrire ses propres migrations.
- `tests/navigateur/stockage.html` et `stockage.js` : page de vérification (15 scénarios), à servir par un petit serveur local (par exemple `python3 -m http.server`, depuis la racine du dépôt) et à ouvrir à `/tests/navigateur/stockage.html`, puis « Lancer ».
- **Tests** : `tests/client/stockage/regles.test.js` (1 à 9), `base-memoire.test.js` (10 et 11), `base-locale.test.js` (12 à 15, hors liste de la spec : ouverture sans navigateur, critères 2 à 4 vérifiés dans les fichiers).

### Lot 107

**Ce que les lots suivants reçoivent**

| Lot | Usage |
|---|---|
| 202 | `contenuDuJeu().lirePaquet('internes')` et l'événement `contenu-change` (`detail` = `{ type, versionContenu }`). **Le lot 202 fournit l'index du paquet en cours** (`indexerPaquet` du lot 201), recalculé à chaque `contenu-change`, `null` tant qu'aucun paquet n'est là ; le lot 201 ne lit ni `contenuDuJeu()` ni `contenu-change` (amendement de la spec 201 du 6 décembre). |
| 204, 207 | Le lot qui crée les parties (`creerPartie`, 204) règle `definirGardeDeRechargement(() => !partieEnCours)` ; le lot 207 appelle `propositionDeRechargement().reprendre()` quand l'interne quitte l'écran de fin de niveau, re-tests compris. Sans cela, le dialogue de rechargement peut s'afficher en pleine partie. |
| 213, 307 | Seul le paquet « internes » est rangé ; **le paquet « admin » reste en mémoire jusqu'au lot 307** (213 le charge par son propre chargeur ; `charger('admin')` rejette `type_non_range`). |
| 307 | La source répond comme l'action `contenu` du serveur. Le lot 307 remplace `sourceFictive` par `(type, versionLocale) => appelerServeur('contenu', { paquet: type, versionLocale })` et **supprime `source-fictive.js`** (et son entrée de `FICHIERS_DE_LA_COQUILLE`). Il ajoute les déclencheurs et le choix du moment. |
| 309 | `versionContenuLocale()` et `charger()`. **`versionContenuLocale()` vaut `null` tant qu'aucun paquet n'est là.** |
| 402 | `lirePaquet('internes')`, relu à chaque appel de l'estimateur. |

- **Le paquet rendu est gelé** (`gelerEnProfondeur`) : aucun module ne le modifie ; en mode strict, une modification lève une erreur.
- **Le lot 107 écoute `base-perimee` et propose de recharger** ; le lot qui crée les parties règle `definirGardeDeRechargement` ; le lot 207 appelle `propositionDeRechargement().reprendre()` quand l'interne quitte l'écran de fin de niveau (lots 204, 207).

**Fichiers et signatures**

- `client/contenu/regles.js` (pur) : `TYPES_RANGES` (`internes`), `TYPES_DE_PAQUET_DEMANDABLES` (`internes`, `admin`), `MAGASIN_CONTENU` (`contenu`), `lireEnregistrement(valeur, type)` → enregistrement ou `null`, `deciderApresReponse(reponse, type)` → `{ action, motif, erreur }` (`erreur` = `null` sauf motif `refus`), `creerEnregistrement(paquet, recuLe)`, `gelerEnProfondeur(objet)`.
- `client/contenu/chargeur.js` : `creerChargeurDeContenu({ obtenirBase, source, maintenant })` → `{ pret, lirePaquet(type = 'internes'), versionContenuLocale(type = 'internes'), etat(type = 'internes') → { present, versionContenu, range, dernierResultat }, charger(type = 'internes') → { resultat: 'remplace' | 'a_jour' | 'garde', motif, erreur? }, basePerimee(), evenements }` ; événements `contenu-change` et `base-perimee`.
- `client/contenu/source-fictive.js` : `sourceFictive(type, versionLocale)`. Seul fichier de `client/` à importer `paquetInternesFictif`.
- `client/contenu/demarrage.js` : `demarrerContenu()` → le chargeur (un second appel n'en crée pas d'autre), `contenuDuJeu()` → le chargeur ou `null`. Branché dans `DEMARRAGES_BRANCHES` ; règle le fournisseur du logo ; relie `base-perimee` à `propositionDeRechargement().signaler`.
- `client/contenu/rechargement.js` : `TEXTES_RECHARGEMENT`, `creerPropositionDeRechargement({ afficher, peutInterrompre })` → `{ signaler, reprendre, enAttente, refuser }`, `definirGardeDeRechargement(fn)`, `propositionDeRechargement()`.
- `client/contenu/dialogue-rechargement.js` : `afficherDialogueDeRechargement({ plusTard, recharger? })` (seul fichier du lot qui touche la page). Règles CSS dans `coquille.css` (`.dialogue-voile`, `.dialogue`, `.bouton-principal`, `.bouton-secondaire`).
- Migration 2 (lot 107) : magasin `contenu`, clé `type`. `VERSION_CLIENT` et `VERSION_DE_LA_COQUILLE` passés de 3 à 4.
- **Tests** : `tests/client/contenu/regles.test.js` (1 à 5), `chargeur.test.js` (6 à 19 et 24), `rechargement.test.js` (23). Page de vérification : `tests/navigateur/contenu.html` et `contenu.js` (20 à 22 et 25), à servir comme celle du lot 104 puis « Lancer ».

### Lot 105

**Règles pour tous les lots suivants**

- **Toute valeur visuelle se lit dans `client/design/jetons.css` ; une valeur absente se demande, puis s'ajoute là et dans le tableau du `lot-105.md` § 6.1** (le test 1 compare les deux).
- **Tout dialogue passe par `ouvrirDialogue`.**
- **Un composant commun se range dans `client/design/` et s'ajoute au catalogue `tests/navigateur/design.html`.**
- Aucune couleur en dur hors de `jetons.css` (et `milieux.js` pour le JavaScript) ; aucun `:root` ailleurs ; aucune taille de texte en `px` ; seules `transform` et `opacity` s'animent (tests 2 à 4).
- Un bouton en relief appelle `.bouton-principal`, `.bouton-boss` ou `.bouton-tous-les-mondes` ; son icône est un `<svg>` enfant, dont la taille se règle sur place (20 px dans principal et boss ; fixée au lot 202 pour « tous les mondes »).

**Ce que les lots suivants reçoivent**

| Lot | Usage |
|---|---|
| Tous | Voir les règles ci-dessus. |
| 106 | Montée (`--duree-longue`, `--courbe-sortie`), fermeture et glissement de la fiche, branchés sur `ouvrirFiche` / `fermer` ; ressorts ; changements d'écran ; règle générale du mouvement réduit ; plans `--plan-*`. Le mouvement réduit du dialogue est déjà fait. Retour des boutons plats : le lot 106 peut remplacer la compression par un ressort. |
| 202 | `milieuDe`, `poserMilieu`, `.gelose`, `--paillasse`, `creerScotch`, `creerRangeeDEtoiles`, `ORDRE_DE_REMPLISSAGE`, `.bouton-tous-les-mondes` (et son icône), `--or-1` à `--or-3`, `--contamination-1` et `-2`. Les objets de paillasse et la pastille d'état sont à lui. |
| 203 | `ouvrirFiche`, `.paillasse-claire`, `.paillasse-sombre` (et son grain), `creerTrio` (`fiche`), `creerScotch`, `.bouton-principal`, `.bouton-boss`, `.lien-action`, `.bouton-icone`. Le médaillon et le tampon sont à lui. Focus sur la paillasse sombre : point signalé 79. |
| 207 | `creerTrio` (`fin`), `ORDRE_DE_REMPLISSAGE`, `creerScotch`, `.bouton-principal`, `.bouton-secondaire`. |
| 403, 505, 506, 315 | `ouvrirDialogue` pour leurs confirmations ; `irreversible: true` pour « Archiver » (§ 12.5) et toute action qui ne se défait pas. |

**Fichiers et signatures**

- `client/design/jetons.css` (le seul `:root`), `polices.css`, `composants.css` (boutons, matières, fiche, dialogue, scotch, étoiles, `.chiffres`).
- `client/design/milieux.js` : `MILIEUX` (sang, bcp, chocolat, neutre), `CLE_MILIEU_DE_SECOURS`, `milieuDe(cle)`, `poserMilieu(element, cle)`.
- `client/design/matieres.js` : `FILTRES_DE_MATIERE`, `balisageDesMatieres()`, `installerMatieres()` (en tête de `DEMARRAGES_BRANCHES`).
- `client/design/regles-dialogue.js` : `preparerDialogue(options)` (pure, erreur `dialogue_mal_forme`). `client/design/dialogue.js` : `ouvrirDialogue(options)` → `{ element, fermer() }` (`element` = le voile, `null` tant que le dialogue attend son tour).
- `client/design/fiche.js` : `ouvrirFiche({ libelle, contenu, sombre, surFermeture })` → `{ element, corps, fermer() }` (erreur `fiche_mal_formee` sans `libelle`).
- `client/design/piege-focus.js` (ajout, non listé au § 5) : `memoriserLeFocus()`, `pieger(conteneur, evenement)`, communs au dialogue et à la fiche.
- `client/design/scotch.js` : `ANGLE_DU_SCOTCH_MIN`, `ANGLE_DU_SCOTCH_MAX`, `angleDuScotch(angle)`, `creerScotch({ texte, revision, angle, lu })` → un `<span class="scotch-enveloppe">` qui contient le `<span class="scotch">` (l'ombre est un `drop-shadow` de l'enveloppe).
- `client/design/etoiles.js` : `ORDRE_DE_REMPLISSAGE`, `etatsDuTrio(nombre)`, `creerEtoile({ pleine, taille, sombre })`, `creerTrio({ nombre, pourcentages, variante, libelle })` (`libelle` = `aria-label`), `creerRangeeDEtoiles({ nombre })`.
- **Polices** (`client/polices/`, téléchargées une fois le 24 novembre 2026, avec l'accord de l'auteur, depuis `fonts.googleapis.com/css2?family=Inter:wght@400..800&family=Bricolage+Grotesque:opsz,wght@12..96,600..700&family=Caveat:wght@600..700&display=swap`) : fichiers variables, latin et latin-ext, sur `fonts.gstatic.com` : `inter-latin.woff2` (48 432 o, `/s/inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2`), `inter-latin-ext.woff2` (85 272 o, `…SjIa25L7W0Q5n-wU.woff2`), `bricolage-grotesque-latin.woff2` (76 868 o, `/s/bricolagegrotesque/v9/3y9K6as8bTXq_nANBjzKo3IeZx8z6up5BeSl9D4dj_x9PpZBMlGIInHWVyNJ.woff2`), `bricolage-grotesque-latin-ext.woff2` (30 636 o, `…PpZBMlGGInHWVyNJtvI.woff2`), `caveat-latin.woff2` (74 572 o, `/s/caveat/v23/Wnz6HAc5bAfYB2Q7ZjYYiAzcPA.woff2`), `caveat-latin-ext.woff2` (29 528 o, `…Q7aDYYiAzcPDKo.woff2`). Licences : `OFL-inter.txt` (4 377 o), `OFL-bricolage-grotesque.txt` (4 403 o), `OFL-caveat.txt` (4 385 o), depuis `raw.githubusercontent.com/google/fonts/main/ofl/{inter,bricolagegrotesque,caveat}/OFL.txt`.
- `VERSION_CLIENT` et `VERSION_DE_LA_COQUILLE` passés de 4 à 5 ; les 21 nouveaux fichiers de `client/` sont dans `FICHIERS_DE_LA_COQUILLE`.
- Rebranchement du lot 107 : `client/contenu/dialogue-rechargement.js` appelle `ouvrirDialogue` (signature inchangée) ; `coquille.css` ne garde que la page, la colonne et l'accueil.
- **Tests** : `tests/client/design/jetons.test.js` (1 à 6), `polices.test.js` (7 à 9), `composants.test.js` (10 à 15), aide `aides-css.js`. Catalogue et contrôles 16 à 22 : `tests/navigateur/design.html` (+ `design.js`, `design.css`), à servir comme celui du lot 107, puis « Lancer ».

### Lot 106

**Règles pour tous les lots suivants**

- **Tout ce qui doit fermer au Retour passe par `pileDeRetour().ajouter` ; `history` n'est touché que par `client/design/retour.js`.**
- **Les ordres 10, 20 et 30 des lignes de Profil sont pris (installation, 309, 402).**
- **L'icône d'Admin n'existe pas : le lot 213 la demande à l'auteur.**
- Seules `transform` et `opacity` s'animent, en CSS comme en JavaScript (`element.animate` compris : test 13). Une durée ou un ressort se lit par `lireDuree` / `parametresDuRessort` dans `jetons.css`, jamais en dur. Mouvement réduit (§ 6.3) : fondu de `--duree-courte`, sans déplacement ni échelle ; ce qui suit le doigt le suit toujours ; une séquence saute à son état final.
- Un nouveau fichier de `client/` s'ajoute à `FICHIERS_DE_LA_COQUILLE` (test 9 du lot 103), et les versions montent si le lot est publié.

**Ce que les lots suivants reçoivent** (§ 6.15)

| Lot | Usage |
|---|---|
| Tous | `lireJeton`, `mouvementReduit`, `surMouvementReduit` ; règle générale du mouvement réduit (§ 6.3) ; tout ce qui doit fermer au Retour passe par `pileDeRetour().ajouter` (jamais `history` ailleurs que dans `retour.js`). |
| 202 | `definirEcran('carte', …)` ; `basculerBarres()` sur un toucher de la paillasse hors d'un niveau ou d'une boîte ; `definirTitreDeLaCarte` ; `definirTotalEtoiles` ; `barres-change` et `--hauteur-navigation` pour « Tous les mondes » ; `jouerSequence` pour les animations de la carte (§ 7.3, avec le lot 212). |
| 203 | `ouvrirFiche` en mouvement ; marque son bandeau `data-poignee` ; ajoute la continuité colonie → médaillon. |
| 204 | `ouvrirEcranEnfant` pour l'écran de jeu, avec `surRetour` (quitter la partie ou demander confirmation : à sa spec) ; `animerRessort` pour la carte de swipe (`vif` au départ, `doux` au retour). |
| 207 | `ouvrirEcranEnfant` pour l'écran de fin ; `jouerSequence` pour son rythme (§ 14.3) ; `creerCarteInvitation` pour la carte d'invitation (`demanderInvitation`, contrat du lot 208). |
| 210, 404 | `definirEcran('collection', …)`, `definirEcran('modes', …)`. |
| 213 | `ajouterEntree({ id: 'admin', libelle: 'Admin', … })` et `retirerEntree` ; `--decalage-bandeau-test` sur `document.documentElement` quand la bannière est affichée ; `definirTotalEtoiles(null)` en mode test. **Icône d'Admin à demander à l'auteur** (design system § 15, point 9). |
| 309, 402 | `ajouterLigneProfil` (ordres 20 et 30, icônes `envoi` et `elo`), `rafraichirProfil`. |

**Fichiers et signatures**

- `client/design/ressort.js` (pur) : `RESSORTS` (`vif`, `doux`), `pasDuRessort(etat, cible, { raideur, amortissement, arretEcart, arretVitesse }, dt)` → `{ position, vitesse, auRepos }` (semi-implicite, sous-pas de 4 ms au plus), `simulerRessort(depart, cible, parametres, pas)` → `{ positions, duree }` (erreur `ressort_sans_fin` au-delà de 10 000 ms).
- `client/design/mouvement.js` : `lireJeton(nom)` (erreur `jeton_absent`), `lireNombre(nom)` (`jeton_illisible`), `lireDuree(nom)` (ms), `parametresDuRessort(nom)`, `mouvementReduit()`, `surMouvementReduit(fn)` → désabonnement, `animerRessort({ appliquer, depuis, vers, vitesse, ressort })` → `{ termine, arreter() }`.
- `client/design/regles-sequence.js` (pur) : `preparerSequence(etapes, { maximum, seuilPassable })` → `{ dureeTotale, passable }` (erreurs `sequence_mal_formee`, `sequence_trop_longue`). `client/design/sequence.js` : `jouerSequence(etapes)` → `{ termine, passer() }` (étape = `{ element, images, options }` ; un toucher passe une séquence passable).
- `client/design/regles-fiche.js` (pur) : `decisionAuRelachement({ deplacement, hauteur, vitesse, seuilDistance, seuilVitesse })`, `peutTirerLaFiche({ surPoignee, defilementEnHaut, versLeBas })`. `client/design/fiche.js` : `ouvrirFiche` (signature du lot 105 inchangée) monte, se ferme et se tire au doigt ; une seule fiche à la fois.
- `client/design/retour.js` : `creerPileDeRetour({ empiler, reculer, ecouter })` → `{ ajouter(fermer) → retirer(), nombre() }` (un `fermer` qui rend `'garder'` remet l'entrée) ; `pileDeRetour()` (unique, sur `history.pushState` sans changer l'adresse).
- `client/design/dialogue.js` : `ouvrirDialogue` (signature du lot 105 inchangée), piste B (titre en scotch), action `.bouton-danger` si `irreversible`, Retour = bouton secondaire ; deux dialogues à la suite gardent le voile.
- `client/design/icones.js` : `ICONES` (11 tracés du § 6.13), `creerIcone(nom, taille, trait = 1.8)` (erreur `icone_inconnue`). `client/design/lame.js` : `creerLame({ icone, texte, surAppui })` (bouton si `surAppui`, sinon ligne d'information). `client/design/invitation.js` : `TEXTES_ETAPES_IPHONE`, `contenuDeLInvitation(moyen)`, `creerCarteInvitation({ moyen, surInstaller, surPlusTard })`. `client/design/ecran-vide.js` : `creerEcranVide({ icone, texte })`.
- `client/navigation/regles.js` (pur) : `ONGLETS_DE_BASE`, `ONGLET_D_ACCUEIL`, `TEXTES_ECRANS_VIDES`, `listeDesOnglets(entrees)`, `effetDuChangementDOnglet(depuis, vers)`, `titreDeLaBarre(onglet, titreDeLaCarte)`, `ordonnerLignes(lignes)`, `ligneDInstallation(etat)`.
- `client/navigation/barres.js` : `evenements` (`barres-change`), `mettreAJourLaNavigation(onglets, courant, surChoix)`, `insererLesBarres(conteneur)`, `retirerLesBarres()`, `remettreLesBarres()`, `definirTitreDeLaCarte(valeur)`, `definirTotalEtoiles(nombre | null)`, `montrerBarres()`, `cacherBarres()`, `basculerBarres()`, `barresVisibles()`, `cacherApresLOuverture()`.
- `client/navigation/routeur.js` : `evenements` (`onglet-change`, `ecran-enfant-change`), `installerLeRouteur(conteneur)`, `definirEcranParDefaut(id, fabrique)`, `definirEcran(id, fabrique)`, `rafraichirEcran(id)`, `ouvrirOnglet(id)`, `ongletCourant()`, `ajouterEntree({ id, libelle, icone, fabrique })` (erreur `onglet_en_double`), `retirerEntree(id)` (`onglet_de_base`, `onglet_inconnu`), `ouvrirEcranEnfant({ libelle, contenu, surRetour })` → `{ element, corps, fermer() }`.
- `client/navigation/demarrage.js` : `afficherLaNavigation(conteneur, dependances)` (appelé par `client/demarrage.js` ; la coquille vide du lot 103 n'est plus affichée). `client/navigation/navigation.css`, chargé par `index.html`.
- `client/ecrans/carte.js` (`ecranCarte`), `modes.js` (`ecranModes`), `collection.js` (`ecranCollection`) : écrans par défaut ; `client/ecrans/profil.js` : `ajouterLigneProfil({ id, ordre, lire })` (erreur `ligne_en_double`), `rafraichirProfil()`, `creerEcranProfil(deps)`.
- `client/design/etoiles.js` (lot 105, retouché) : trio fiche 50 / 66 / 58 px, fin 64 / 84 / 74 px ; `creerRangeeDEtoiles` se remplit de gauche à droite (et non plus selon `etatsDuTrio`).
- `VERSION_CLIENT` et `VERSION_DE_LA_COQUILLE` passés de 5 à 6 ; tous les nouveaux fichiers sont dans `FICHIERS_DE_LA_COQUILLE`.
- **Tests** : `tests/client/design/mouvement.test.js` (1 à 6), `tests/client/navigation/navigation.test.js` (7 à 13). Contrôles 14 à 20 dans le catalogue `tests/navigateur/design.html` ; 21 à 26 dans `tests/navigateur/navigation.html` (+ `navigation.js`), à servir comme les autres, puis « Lancer ».

### Lot 108

**Règles pour les lots suivants**

- **Page de vérification à retirer à la recette (lot 319)** : `client/verifications/` (hors coquille), les deux imports dynamiques de `client/demarrage.js` (page et ligne de Profil `Vérifications 108`), et les deux exceptions du test 14 du lot 104 (voir Décisions).
- **Règle G14 décidée d'avance** (décision 3 de la spec) : si la vibration ne marche pas sur iPhone, le réglage « Vibration en cas d'erreur » est masqué là où elle ne marche pas ; le retour d'erreur reste visuel partout. Le lot qui code G14 le teste par `"vibrate" in navigator` et par le ressenti mesuré ici.

**Fichiers et signatures**

- `client/verifications/regles.js` (pur) : `MESURES` (`[id, titre]` de M1 à M9), `creerMarqueur(octets, date)` → `{ code, date }`, `comparerMarqueurs(ecrit, lu)` → `partage` | `separe` | `autre`, `resumerMesures(mesures)` → texte, une ligne par mesure (« non mesuré » si absente).
- `client/verifications/page-108.js` : `afficherLaPageDeVerification(conteneur)` ; base d'essai `microbio-essai-108` (magasin `marqueurs`, clé `cle`), seule base qu'elle supprime.
- `client/demarrage.js` : si `location.hash` vaut exactement `#verifications-108`, import dynamique de la page **à la place de la navigation** ; sinon rien ne change.
- `client/verifications/ligne-profil.js` : `ORDRE_LIGNE_VERIFICATION` (90), `ajouterLigneDeVerification()` ; la ligne recharge l'appli à `#verifications-108`. Chargée par import dynamique depuis `client/demarrage.js` : hors ligne, elle manque sans rien casser.
- `VERSION_CLIENT` et `VERSION_DE_LA_COQUILLE` passés de 6 à 7, puis à 8 (ligne de Profil).
- **Tests** : `tests/client/verifications/regles.test.js` (1, 2, 3, 5, et 6 pour la ligne de Profil ; le test 4 est la suite entière des tests du lot 103).

### Lot 109

**Règles pour les lots suivants**

- **Une mise en page se choisit par `@media (min-width: 600px)`, c'est-à-dire par la largeur de la colonne, jamais par le type d'appareil ; 600 px est la seule valeur permise hors de `jetons.css`.** `--largeur-colonne` n'existe plus : `--largeur-colonne-max` (768 px).
- **Le voile et l'écran « Tourne ton téléphone » sont les seuls éléments hors de la colonne.** Aucun `container-type`.
- **`orientation-change` (`evenements` de `client/coquille/orientation.js`, `detail.bloquee`) est le point de branchement du lot 204** : pause de la partie (chronomètre arrêté) à `true`, reprise à `false`.

| Lot | Reçoit |
|---|---|
| 202 | La carte suit la colonne : une seule échelle ; vue zoomée à 92 % de la largeur de la colonne, au plus 62 % de la hauteur de l'écran et 640 px ; pile à 49 %, au plus 300 px, résumés 320 px ; zone touchable d'au moins 48 px (58 px pour le boss) mesurée à l'écran ; glissement de 70 px et effet élastique mesurés à l'écran. Le fond de page passe à `--paillasse` de lui-même sur la carte. |
| 203 | Contenu de la fiche dans `.colonne-de-lecture` ; la fiche fait déjà 600 px au plus. |
| 204 | Écran de jeu dans `.zone-de-jeu`, swipe mesuré sur elle ; pause sur `orientation-change`. |
| 207 | Boîte de fin : 236 px, 300 px à partir de 600 px (jetons à ajouter) ; contenu dans `.colonne-de-lecture`. |
| 213 | Bannière du mode test dans la colonne ; sous l'écran de rotation (70 contre 80). |
| 319 | Vérification sur tablette (Galaxy Tab S), deux orientations. |

**Fichiers et signatures**

- `client/design/jetons.css` : `--largeur-colonne-max`, et à la fin `--seuil-large`, `--largeur-lecture`, `--largeur-fiche-max`, `--largeur-jeu-max`, `--largeur-lame-large`, `--ombre-colonne`, `--plan-orientation`.
- `client/design/mouvement.js` : `lireLongueur(nom)` → nombre de px (`jeton_illisible`, `jeton_absent`). `client/design/icones.js` : `telephone-tourne` (12 icônes).
- `client/design/composants.css` : `.colonne-de-lecture`, `.zone-de-jeu`, fiche à `--largeur-fiche-max` ; condition du dialogue réécrite `(min-width: 600px)` (était `601px`).
- `client/navigation/fond.js` : `matiereDuFond({ onglet, ecranEnfantOuvert })` (pure), `installerFondDePage({ evenements, ongletCourant })`, appelée par `afficherLaNavigation`. `navigation.css` : `.fond-de-page`, entrées de la navigation, lames et carte d'invitation en mise en page large.
- `client/coquille/regles-orientation.js` (pur) : `TEXTE_ORIENTATION`, `estTelephone({ largeurEcran, hauteurEcran, seuil })`, `estEnPaysage({ typeOrientation, largeurFenetre, hauteurFenetre })`, `orientationBloquee(mesures)`.
- `client/coquille/orientation.js` : `demarrerOrientation({ lireMesures, ecouter } = {})`, `orientationBloquee()`, `evenements`. Seul fichier qui lit `screen`. Branché après `installerMatieres` dans `DEMARRAGES_BRANCHES`.
- `client/ecrans/profil.js` et `client/design/ecran-vide.js` : classe `colonne-de-lecture`. `manifest.webmanifest` : `orientation` = `any`.
- `VERSION_CLIENT` et `VERSION_DE_LA_COQUILLE` passés de 8 à 9 ; trois fichiers ajoutés à `FICHIERS_DE_LA_COQUILLE`.
- **Tests** : `tests/client/grands-ecrans/grands-ecrans.test.js` (1 à 8). Pages : `tests/navigateur/grands-ecrans.html` (contrôles 9 à 16, bouton « Lancer » ; le 16 dans un cinquième cadre de 820 × 1180), `grands-ecrans-appli.html` ; sections ajoutées à `design.html`.
- Tests des lots précédents modifiés (permis) : test 10 du lot 103 (`any`) ; test 11 du lot 106 (douze icônes **et** expression `[a-z-]+` du nom, sans quoi `telephone-tourne` n'était pas lu).

### Lot 201

**Règles pour les lots suivants**

- **Le moteur est pur** (`client/jeu/moteur/`) : ni `document`, `window`, `navigator`, `indexedDB`, `fetch`, `Date`, `Math.random`, `setTimeout` ; le hasard arrive par un paramètre ; aucune fonction ne modifie un objet reçu. Erreur prévue = `creerErreurDeJeu(code)` (`message` et `code` valent le code).
- **L'index du paquet en cours est fourni par le lot 202, pas par ce lot** (lots 202, 208, 213, 402) : `indexerPaquet(contenuDuJeu().lirePaquet('internes'))`, recalculé à chaque `contenu-change`.
- **Saisie `{ reponse, temps, reponsesProposees }`** (lots 204 à 207, 404 à 408, 601 à 610) : chaque mécanique y met le nombre de réponses qu'elle a réellement montrées (entier de 2 à 100) ; **le moteur ne le calcule pas et ne lui donne aucune valeur par défaut** ; une saisie sans nombre valide lève `reponses_proposees_invalides` avant toute modification. Un champ ajouté plus tard s'ajoute à l'objet, sans changer les signatures.
- **Les bornes 2 et 100 de `reponsesProposees` sont aussi écrites dans la spec 308 ; le minimum aussi dans la spec 401** ; 2000 et 1000 aussi dans la 308. Si l'une change, les autres suivent.
- **Format de `Réglages` d'un niveau** (lots 204 à 206, 502) : texte JSON `{ "v": 1, "correspondances": { "<Onglet>:<Champ>": { "<valeur du fait>": "<réponse du jeu>" } } }` ; texte vide = lisible, sans table. **Le moteur ignore les autres clés** (directions du swipe, chrono, vies…) : elles appartiennent aux lots des mécaniques.
- **L'état d'une partie est un objet JSON simple** (lot 209) : ni fonction ni `Map` ; `JSON.parse(JSON.stringify(etat))` le rend à l'identique. `reponsesProposees` n'y est pas.
- **`estSimplifiee(question)`** et la règle pédagogique 4 (lots 404 à 408) : les autres modes ne servent jamais une question simplifiée ; le moteur ne donne que le booléen `simplifie` du niveau (l'écran 203 affiche le texte type du briefing § 2).
- **Écrans** (lots 204, 207) : ils ne font avancer une partie que par `appliquerReponse` et `appliquerReTest`. Une nouvelle mécanique (phase 6) ajoute sa ligne à `FORMES_PAR_MECANIQUE`, dans son propre lot.
- **Abonnés** (lots 208, 309) : `emetteurDuJeu.abonnerAuxReponses` / `abonnerAuxFinsDePartie` ; chaque abonné reçoit une copie gelée ; son rendu n'est jamais attendu (une promesse rejetée est écrite par `console.error`) ; règle d'architecture 7 : un abonné qui enregistre ignore un événement dont `modeTest` vaut `true`.

**Fichiers et signatures**

- `client/jeu/moteur/constantes.js` : `MODE_CAMPAGNE`, `TYPES_JOUABLES`, `FORMES_PAR_MECANIQUE`, `CLES_SEUILS_ETOILES`, `SEPARATEUR_DE_LISTE`, `OUI`, `LONGUEUR_MAX_REPONSE_DONNEE`, `QUESTIONS_MAX_PAR_PARTIE`, `REPONSES_PROPOSEES_MIN`, `REPONSES_PROPOSEES_MAX`, `TOLERANCE_SCORE`, `ALPHABET_ID_PARTIE`, `MOTIFS_D_ECART`, et `POURCENT` (100, ajout : voir Décisions).
- `client/jeu/moteur/lecture.js` : `creerErreurDeJeu(code)`, `texte(valeur)`, `lireListe(texteBrut)`, `lireReferences(texteFait)` → `[{ onglet, identifiant }]` | `null`, `lireChamps(texteChamp, nombreDeFaits)` → noms | `null`, `lireEntier(texteBrut)` → entier | `null`, `lireReglagesDuNiveau(texteReglages)` → `{ lisible, correspondances }`, `lireSeuilsEtoiles(reglages)` → `[s1, s2, s3]` | `null`, `indexerPaquet(paquet)` → `{ type, versionContenu, reglages, mondes, niveaux, niveauxParId, questionsParId, compositionParNiveau, faitsParCle, compositionPrevue, etatDesQuestions }` (recherches par `Map` ; `faitsParCle` : `Onglet:ID` → tableau de lignes).
- `client/jeu/moteur/reponses.js` : `preparerQuestion(question, reglagesDuNiveau, index)` → `{ jouable: true, question: { id, mecanique, forme, faits: [{ onglet, identifiant, champ }], attendu, leurres } }` | `{ jouable: false, motif }` ; `corriger(questionPreparee, reponse)` → `{ resultat, reponseDonnee, detail }` (erreur `reponse_mal_formee`).
- `client/jeu/moteur/niveau.js` : `preparerNiveau(index, idNiveau)` → `{ niveau, type, jouable, questions, ecartees: [{ question, motif }], prevues, incomplet, simplifie }` (erreur `niveau_inconnu`) ; `estSimplifiee(question)`.
- `client/jeu/moteur/partie.js` : `genererIdPartie(octets)` (9 octets → `p` + 9 caractères), `tirerSansRemise(elements, nombre, aleatoire)` (`tirage_impossible`), `optionsDuNiveau(index, idPartie)` → `{ idPartie, seuilsEtoiles, seuilDeReussite, tirage: null, reTestAutorise: true, modeTest: false }` (`reglage_invalide`), `creerPartie(niveauPrepare, options)` → état (`niveau_non_jouable`, `option_invalide`, `niveau_trop_long`), `questionCourante(etat)`, `estTerminee(etat)`, `estNombreDeReponsesProposees(n)`, `controlerSaisie(saisie)` (`saisie_mal_formee`, `temps_invalide`, `reponses_proposees_invalides`), `repondre(etat, saisie)` → `{ etat, correction, evenementReponse, evenementFin }` (`partie_terminee`), `questionsARetester(etat)`, `repondreReTest(etat, idQuestion, saisie)` → `{ etat, correction, evenementReponse }` (`re_test_refuse`), `calculerScore(etat)`, `calculerEtoiles(score, seuils)`, `estReussie(score, seuilDeReussite)`, `resumerPartie(etat)` (`partie_en_cours`). `correction` = `{ resultat, reponseDonnee, detail, attendu }`.
- Événement de réponse, 12 champs dans cet ordre : `question`, `mode`, `niveau`, `partie`, `questionsDeLaPartie`, `resultat`, `reponseDonnee`, `temps`, `reponsesProposees`, `certitude` (toujours `''`), `reTest`, `modeTest`. Fin de partie : `partie`, `mode`, `niveau`, `type`, `questionsDeLaPartie`, `score`, `etoiles`, `reussi`, `modeTest`, `resultats: [{ question, resultat }]`, produite à la dernière réponse comptée, avant les re-tests.
- `client/jeu/moteur/evenements.js` : `creerEmetteur()` → `{ abonnerAuxReponses(fn) → retirer, abonnerAuxFinsDePartie(fn) → retirer, emettreReponse(e), emettreFinDePartie(e) }` ; `emetteurDuJeu` (instance unique).
- `client/jeu/moteur/conduite.js` : `appliquerReponse(etat, saisie, emetteur = emetteurDuJeu)` → `{ etat, correction, fin }` ; `appliquerReTest(etat, idQuestion, saisie, emetteur = emetteurDuJeu)` → `{ etat, correction }`. Rien n'est émis si la réponse est refusée.
- Les sept fichiers sont dans `FICHIERS_DE_LA_COQUILLE` ; **`VERSION_CLIENT` et `VERSION_DE_LA_COQUILLE` passés de 11 à 12**. `client/demarrage.js` inchangé (aucun démarrage).
- **Tests** : `tests/client/jeu/moteur/` : `lecture.test.js` (1 à 8), `reponses.test.js` (9 à 17, plus 17 bis et 17 ter), `niveau.test.js` (18 à 22, plus 18 bis), `partie.test.js` (23 à 37, plus 27 bis : `niveau_trop_long`, 26 bis), `evenements.test.js` (38 à 43, plus 41 bis), `jeu-de-donnees.test.js` (44), `saisie.test.js` (45, 46) ; aide `paquet-de-test.js` (paquet du § 8.1, `saisie()`, `suiteFixe()`, `avecCode()`, `CHAMPS_EVENEMENT`).
- **Relecture du lot 201, tests corrigés le 6 décembre 2026** (code du moteur inchangé ; 228 tests réussis, dont 5 ajoutés : 17 bis, 17 ter, 18 bis, 26 bis, 41 bis) :
  - test 41 réécrit : l'abonné ne fait plus d'`assert` (l'émetteur avale ses erreurs) mais note ce qu'il observe (`Object.isFrozen`, `Reflect.set` qui rend `false`) ; vérifications après l'émission ; copie distincte de l'événement émis et copie propre à chaque abonné, à tous les niveaux ; 41 bis pour l'événement de réponse ;
  - tests 30 et 32 : `calculerEtoiles(0.57, [57, …])` = 1, `estReussie(0.29, 29)` et `estReussie(0.58, 58)` vrais, `0.56` sous 57 faux ; `TOLERANCE_SCORE = 0` les fait maintenant échouer ;
  - 18 bis : question simplifiée mais écartée → `simplifie` faux ; 17 bis : `Champ` `constructor` → `champ_absent`, valeur de fait `toString` → `valeur_sans_correspondance` (et mécanique héritée → `mecanique_inconnue`) ; 17 ter : clé `__proto__` dans `Réglages` ;
  - test 24 : `aleatoire()` hors de [0, 1) et `nombre` non entier → `tirage_impossible` ; tests 26 et 26 bis : l'état contient des copies des questions préparées, avec ou sans tirage ;
  - **contrôle par mutation** (copie temporaire du moteur, puis `git checkout`) : tolérance à 0, gel superficiel, aucune copie, copie non gelée, copie partagée entre abonnés, question écartée comptée simplifiée, `in` au lieu de `hasOwnProperty`, contrôle de tirage retiré, contrôle d'entier retiré, état sans copie : chacune fait échouer au moins un test.
  - **Points 6 à 8 de la relecture, non traités, à trancher par l'auteur** : (6) `genererIdPartie` ne contrôle pas son entrée (moins de 9 octets, valeur négative ou décimale → `pundefinedaaaaaaaa`, rattrapé plus loin par `option_invalide` ; un contrôle demanderait un nouveau code d'erreur) ; (7) doublons silencieux dans `Réglages` (deux valeurs identiques après retrait des espaces, ou deux tables au même `Onglet:Champ` : la dernière gagne ; on pourrait les déclarer `reglages_illisibles`) ; (8) `appliquerReponse(etat, saisie, null)` : la valeur par défaut ne s'applique pas à `null`, d'où une `TypeError` sans rien émis (sans effet tant que les écrans n'en passent pas).
- **Sortie du test 44** (paquets gelés par `gelerEnProfondeur`) : « internes », 9 niveaux, aucune question écartée, `NIV-0002` incomplet (3 sur 4) ; « admin », 11 niveaux, une écartée : `Q-000017` dans `NIV-0008` (`valeur_sans_correspondance`), `NIV-0008` incomplet (1 sur 2). Conforme à l'attendu du `lot-102.md` § 6.13.

### Lot 203

- **Chemins et signatures** : `client/progression/regles-du-boss.js` (`lireReglesDuBoss(ligneDuMonde)` ; **le lot 208 l'importe, il ne la récrit pas**) ; `client/fiche/regles-fiche.js` (`TEXTES_DE_LA_FICHE`, `formater`, `modeleDeLaFiche({ etat, index, idNiveau, preparer, apparence })`) ; `client/fiche/gestes-mimes.js` (`definirGesteMime(mecanique, fabrique)`, `gesteMimeDe`, `imagesClesDuSwipe`) ; `client/fiche/dessin-fiche.js` (`creerContenuDeFiche(modele, rappels)` → `{ contenu, centre, geste, jouerApparition }`) ; `client/fiche/fiche-du-niveau.js` (`demarrerFiche`, `ouvrirFicheDuPoint`, `fermerLaFiche(puis)`, `definirLancementDuNiveau`, `definirLienFichesEspeces`, `definirComplementDeFiche`) ; `client/design/medaillon.js` (`creerMedaillon`), `tampon.js` (`creerTampon`), `regles-continuite.js` (`trajetDeContinuite`, `continuitePossible`) ; `client/carte/source.js` : `lireLaSource()`.
- **La fiche n'appelle jamais `creerPartie`** : le lancement passe par `definirLancementDuNiveau` (défaut : ferme la fiche puis annonce « Le jeu arrive bientôt »). Lot 204 : le remplacer. Lots 205, 206, 601 à 611 : `definirGesteMime`. Lot 210 : `definirLienFichesEspeces`. Lot 213 : `definirComplementDeFiche` et `apparence: 'test'`.
- **Sur la paillasse sombre, l'anneau de focus est `--orange`, 3 px, décalé de 3 px** (seulement `:focus-visible`).
- **Écarts à la lettre de la spec** : (1) l'option `continuite` de `ouvrirFiche` porte aussi `sinon()`, appelée quand la fiche monte sans continuité (hors mouvement réduit) pour jouer l'apparition du médaillon ; (2) le fantôme et le médaillon se placent par des variables CSS (`--fantome-x`, `--taille-icone-medaillon`…), parce que le test 13 du lot 106 n'autorise que `transform`, `opacity` et `setProperty('--…')` dans `client/design/` ; (3) `fiche-du-niveau.js` masque l'objet du monde par un test de recouvrement mesuré, refait au redimensionnement.
- **Tests anciens adaptés, accord de l'auteur le 7 décembre** (hors du § 8.1) : lot 109 test 1 (jetons du lot 203 en fin de liste) et test 6 (18 icônes) ; lot 202 test 14 (`demarrerCarte, demarrerFiche]`). Permis : test 1 du lot 105 (tableau du lot 203), test 11 du lot 106 (dix-huit icônes), compte des filtres de matière (quatre).
- **Boss non jouable dans l'état provisoire** : un boss dont `etat` vaut `verrouille` sans raison (cas de l'état provisoire quand le paquet n'a pas assez de questions) s'affiche en « verrouillé » avec une liste de conditions remplies ; la spec ne le prévoit pas (§ 6.7, règle 9). À trancher avec le lot 208.
- **Valeurs « (proposé) » du § 6.1 et textes « nouveau » du § 6.2** : à juger par l'auteur sur captures (critère 3), pas encore vus.

### Lot 202

**Règles pour les lots suivants**

- **La carte lit une source remplaçable** : `definirSourceDeLaCarte(source)` (`client/carte/source.js`) ; `sourceProvisoire()` donne l'état « tout ouvert ». **Le lot 208 la remplace et supprime `client/carte/etat-provisoire.js`.** La forme attendue est celle du `lot-208.md` § 6.4.
- **L'index du paquet en cours** vient de `indexEnCours()` (`client/contenu/index-en-cours.js`), recalculé à chaque `contenu-change` ; l'événement `index-change` annonce un nouvel index. `demarrerIndexEnCours` est branché dans `DEMARRAGES_BRANCHES` avant `demarrerCarte`.
- **Les objets de paillasse** (`client/design/objets.js`) : `OBJETS_DE_PAILLASSE`, `objetParNom`, `balisageDeLObjet`, `creerObjet(nom)`. Les lots 203 et 207 les reprennent. Aucune couleur écrite : seulement des jetons de la palette `--objet-*` et quelques jetons existants.
- **Pastille d'état** : `creerPastilleDEtat({ etat, texte })`, états `maitrise`, `en-cours`, `ouvert`, `ferme`. **Annonce** : `annoncer(texte)` (`client/design/annonce.js`).
- **Pour les lots suivants** : les jetons 85 du § 6.1 sont dans `jetons.css` après ceux du lot 109 ; trois icônes ajoutées (`tous-les-mondes`, `bouclier`, `loupe`) ; 13 fichiers ajoutés à `FICHIERS_DE_LA_COQUILLE`, `VERSION_CLIENT` et `VERSION_DE_LA_COQUILLE` à 13.

**Fichiers** : `client/carte/` (`regles-strie.js`, `regles-carte.js`, `camera.js`, `etat-provisoire.js`, `source.js`, `dessin.js`, `gestes.js`, `carte.js`, `carte.css`), `client/contenu/index-en-cours.js`, `client/design/{objets,pastille-etat,annonce}.js`, règles ajoutées à `composants.css`. `client/ecrans/carte.js` délègue à `creerCarte`.

**Tests** : `tests/client/carte/{strie,camera,provisoire,modele,structure}.test.js`, `tests/client/contenu/index-en-cours.test.js` ; pages `tests/navigateur/carte.html` (états fictifs dans `carte-etats.js`) et sections « Objets de paillasse », « Pastille d'état », « Annonce » dans `design.html`.

**Interprétations et écarts, à connaître**

- **Deux tests du lot 109 adaptés, sur demande de l'auteur (7 décembre)** : le test 1 (« jetons ») cherche les huit jetons du lot 109 juste avant ceux du lot 202 ; le test 6 attend 15 icônes (12 + 3). Ce ne sont pas les deux extensions permises par `CLAUDE.md` : la spec 202 se contredit, l'auteur a tranché.
- **Test 1 du lot 105 et test 11 du lot 106** : étendus comme prévu (jetons du § 6.1 et icônes du § 6.10 de la spec 202).
- **Jeton `--montee-annonce` absent** : l'annonce lit `--montee-dialogue` (même valeur, 12 px).
- **`docs/design-system.md` copié** dans le dépôt alors que la spec ne le demande pas (la spec 202 le cite).
- **Palette des objets** : la tache rouge de la cassette utilise `--faux`, demandé par l'auteur ; il n'est pas dans la liste du § 6.1, ajouté à la liste du test 15.
- **Poses des objets en coordonnées de scène** ; tailles d'anneau et de verrou prises dans le § 6.8 ; `elementDuPoint` ajouté à ce que rend `creerCarte` ; forme de l'argument de l'action `jouer` : celle du `lot-208.md` § 6.4.
- **Retouches de l'auteur sur la pile, le 7 décembre 2026** (écarts à la spec 202 § 6.8 et § 6.9, à reporter à la source si l'auteur les garde) : (1) les résumés suivent la caméra à la même vitesse que les boîtes (transition de leur `transform` en `--duree-camera`) et n'apparaissent qu'à la fin du mouvement ; (2) la pastille d'un monde ouvert, en cours ou maîtrisé montre `★ recueillies / possibles` (3 par niveau, boss exclu), seulement quand la source montre les étoiles (`pastilleOuvertTotal`, `pastilleEnCoursTotal`, `pastilleMaitriseTotal`) ; (3) `posePile` = `{ x, y, rotation, echelle }` : décalage depuis le centre du résumé et échelle relative à celle des boîtes (environ ×2 par rapport à avant), propres à chaque objet, au lieu de « centré, 112 px sous le résumé ». **Mouvement de la pile vérifié par l'auteur le 7 décembre 2026 (« c'est bon »).**
- **Retouches du 7 décembre (suite)** : (4) beaucoup de niveaux : colonies, étiquettes et étoiles rétrécissent (`densiteDuMonde`, 1 jusqu'à 7 points, 0,62 au plus bas) ; (5) molette et pavé tactile : un geste ne change que d'un monde (silence de 180 ms exigé entre deux gestes, l'inertie n'en relance plus un).
- **Aspect « maîtrisé » (demande de l'auteur, 7 décembre)** : colonies en or franc (dégradé des jetons `--etoile-or-*` et `--or-3`, halo plus large) et éclat blanc qui scintille (`@keyframes eclat`, transform et opacity, décalé par colonie) ; fixe en mouvement réduit. Écart au `--colonie-or` / `--colonie-or-halo` de la spec § 6.1 (jetons laissés tels quels, plus utilisés par la carte) ; aucun jeton ajouté. À reporter à la source si l'auteur le garde.
- **Critère 6 (mouvement réduit)** : le fondu est porté par les étiquettes, objets et résumés, pas par le plateau (qui change sans transition) ; la page contrôle 25 vérifie tous les enfants de `.carte`.

**Les onze objets nouveaux, validés par l'auteur le 7 décembre 2026** (tracés définitifs ; unités propres à chaque objet) :

- **sachet** (110 × 160) ; zoom {"x":-40,"y":90,"rotation":14}, pile {"rotation":-10,"echelle":0.6} :
  ```svg
  <path d="M8 20H102V150a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z" style="fill: var(--objet-verre); stroke: var(--objet-verre-bord)" stroke-width="1.6"/><rect x="8" y="34" width="94" height="10" style="fill: var(--bleu)"/><path d="M14 39H96" fill="none" style="stroke: var(--objet-reflet-doux)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 8H102V20H8z" style="fill: var(--objet-verre); stroke: var(--objet-verre-bord)" stroke-width="1.6"/><circle cx="55" cy="14" r="3.2" style="fill: var(--objet-clair); stroke: var(--objet-verre-bord)" stroke-width="1"/><rect x="30" y="86" width="50" height="52" rx="7" style="fill: var(--objet-papier); stroke: var(--objet-metal)" stroke-width="1.4"/><rect x="27" y="76" width="56" height="14" rx="4" style="fill: var(--orange)"/><path d="M38 108h34M38 120h22" fill="none" style="stroke: var(--objet-trait)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 54V140" fill="none" style="stroke: var(--objet-reflet)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  ```
- **cassette** (80 × 170) ; zoom {"x":-24,"y":140,"rotation":-16}, pile {"rotation":12,"echelle":0.58} :
  ```svg
  <rect x="4" y="4" width="72" height="162" rx="12" style="fill: var(--objet-papier); stroke: var(--objet-metal)" stroke-width="1.4"/><rect x="4" y="152" width="72" height="14" rx="8" style="fill: var(--objet-ombre-interne)"/><circle cx="40" cy="122" r="17" style="fill: var(--objet-clair); stroke: var(--objet-metal)" stroke-width="1.4"/><circle cx="40" cy="122" r="9" style="fill: var(--surface)"/><circle cx="43" cy="119" r="3.6" style="fill: var(--faux)"/><rect x="18" y="32" width="44" height="52" rx="6" style="fill: var(--objet-verre); stroke: var(--objet-verre-bord)" stroke-width="1.2"/><path d="M26 50h28" fill="none" style="stroke: var(--bleu)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 68h28" fill="none" style="stroke: var(--bleu)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="0.5"/><path d="M20 18h40" fill="none" style="stroke: var(--objet-trait)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 20V142" fill="none" style="stroke: var(--objet-reflet)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  ```
- **pipette** (40 × 190) ; zoom {"x":-6,"y":70,"rotation":22}, pile {"rotation":64,"echelle":0.56} :
  ```svg
  <path d="M20 3c8 0 13 6 13 14v26H7V17C7 9 12 3 20 3z" style="fill: var(--orange)"/><rect x="9" y="42" width="22" height="12" rx="2" style="fill: var(--objet-fonce)"/><path d="M13 54h14V150L20 186 13 150z" style="fill: var(--objet-tube); stroke: var(--objet-tube-bord)" stroke-width="1.4"/><path d="M14.2 118V150L20 178 25.8 150V118z" style="fill: var(--objet-liquide)" opacity="0.85"/><path d="M17 60V140" fill="none" style="stroke: var(--objet-reflet)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 100h6" fill="none" style="stroke: var(--objet-trait)" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
  ```
- **disques** (68 × 150) ; zoom {"x":-20,"y":180,"rotation":-10}, pile {"rotation":-8,"echelle":0.6} :
  ```svg
  <circle cx="25" cy="27" r="23" style="fill: var(--objet-papier); stroke: var(--objet-metal)" stroke-width="1.6"/><circle cx="25" cy="27" r="4" style="fill: var(--objet-fonce)"/><path d="M8 27h8M34 27h8M25 10v8M25 36v8" fill="none" style="stroke: var(--objet-trait)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="44" cy="72" r="23" style="fill: var(--objet-papier); stroke: var(--objet-metal)" stroke-width="1.6"/><circle cx="44" cy="72" r="4" style="fill: var(--orange)"/><path d="M27 72h8M53 72h8M44 55v8M44 81v8" fill="none" style="stroke: var(--objet-trait)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="27" cy="120" r="23" style="fill: var(--objet-papier); stroke: var(--objet-metal)" stroke-width="1.6"/><circle cx="27" cy="120" r="4" style="fill: var(--bleu)"/><path d="M10 120h8M36 120h8M27 103v8M27 129v8" fill="none" style="stroke: var(--objet-trait)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  ```
- **pince** (40 × 190) ; zoom {"x":-8,"y":100,"rotation":-18}, pile {"rotation":70,"echelle":0.56} :
  ```svg
  <path d="M20 6C14 60 11 130 7 184" fill="none" style="stroke: var(--objet-metal)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 6C26 60 29 130 33 184" fill="none" style="stroke: var(--objet-metal)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><rect x="14" y="2" width="12" height="16" rx="4" style="fill: var(--objet-fonce)"/><path d="M16.5 30C13.5 66 12 100 10 132" fill="none" style="stroke: var(--objet-reflet)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M23.5 30C26.5 66 28 100 30 132" fill="none" style="stroke: var(--objet-reflet-doux)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 170L9 186M35 170L31 186" fill="none" style="stroke: var(--objet-fonce)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  ```
- **gants** (130 × 150) ; zoom {"x":-55,"y":120,"rotation":12}, pile {"rotation":-6,"echelle":0.55} :
  ```svg
  <g><path d="M14 148V104C14 96 6 92 5 80C4 70 11 66 16 72L22 82V34C22 27 32 27 32 34V70H33V16C33 9 43 9 43 16V70H44V24C44 17 54 17 54 24V74H55V42C55 35 65 35 65 42V104C65 126 60 136 58 148Z" style="fill: var(--bleu)"/><rect x="13" y="128" width="46" height="20" rx="4" style="fill: var(--objet-reflet-doux)"/><path d="M26 40V86" fill="none" style="stroke: var(--objet-reflet)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="translate(136 0) scale(-1 1)"><path d="M14 148V104C14 96 6 92 5 80C4 70 11 66 16 72L22 82V34C22 27 32 27 32 34V70H33V16C33 9 43 9 43 16V70H44V24C44 17 54 17 54 24V74H55V42C55 35 65 35 65 42V104C65 126 60 136 58 148Z" style="fill: var(--bleu)"/><rect x="13" y="128" width="46" height="20" rx="4" style="fill: var(--objet-reflet-doux)"/><path d="M26 40V86" fill="none" style="stroke: var(--objet-reflet)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g>
  ```
- **ecouvillon** (30 × 190) ; zoom {"x":-4,"y":60,"rotation":26}, pile {"rotation":68,"echelle":0.58} :
  ```svg
  <rect x="7" y="2" width="16" height="30" rx="4" style="fill: var(--orange)"/><path d="M11 8v18M15 8v18M19 8v18" fill="none" style="stroke: var(--objet-reflet-doux)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><rect x="13.5" y="30" width="3" height="136" rx="1.5" style="fill: var(--objet-clair); stroke: var(--objet-metal)" stroke-width="0.8"/><path d="M15 152C7 160 8 182 15 188C22 182 23 160 15 152z" style="fill: var(--objet-papier); stroke: var(--objet-metal)" stroke-width="1"/><path d="M11 164q4 3 8 0M11 172q4 3 8 0M12 180q3 2.5 6 0" fill="none" style="stroke: var(--objet-clair)" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 40V150" fill="none" style="stroke: var(--objet-reflet)" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
  ```
- **hemoculture** (76 × 160) ; zoom {"x":-28,"y":190,"rotation":-14}, pile {"rotation":10,"echelle":0.58} :
  ```svg
  <rect x="20" y="4" width="36" height="14" rx="3" style="fill: var(--bleu)"/><rect x="16" y="16" width="44" height="8" rx="2" style="fill: var(--objet-metal)"/><path d="M24 24h28v14c0 6 20 8 20 24V146a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8V62c0-16 20-18 20-24z" style="fill: var(--objet-verre); stroke: var(--objet-verre-bord)" stroke-width="1.4"/><path d="M5 80H71V146a7 7 0 0 1-7 7H12a7 7 0 0 1-7-7z" style="fill: var(--objet-liquide)" opacity="0.8"/><rect x="14" y="94" width="48" height="40" rx="3" style="fill: var(--objet-papier)"/><path d="M20 106h36M20 116h24" fill="none" style="stroke: var(--objet-trait)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 70V140" fill="none" style="stroke: var(--objet-reflet)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  ```
- **lunettes** (190 × 76) ; zoom {"x":-110,"y":230,"rotation":-20}, pile {"rotation":-12,"echelle":0.58} :
  ```svg
  <path d="M22 38H3M168 38h19" fill="none" style="stroke: var(--objet-fonce)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><rect x="20" y="12" width="68" height="52" rx="22" style="fill: var(--objet-verre); stroke: var(--objet-fonce)" stroke-width="5"/><rect x="102" y="12" width="68" height="52" rx="22" style="fill: var(--objet-verre); stroke: var(--objet-fonce)" stroke-width="5"/><path d="M88 36h14" fill="none" style="stroke: var(--objet-fonce)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M32 28q8-8 20-8" fill="none" style="stroke: var(--objet-reflet)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M114 28q8-8 20-8" fill="none" style="stroke: var(--objet-reflet)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  ```
- **papier** (130 × 170) ; zoom {"x":-50,"y":70,"rotation":10}, pile {"rotation":6,"echelle":0.6} :
  ```svg
  <path d="M6 4H100L124 28V164H6z" style="fill: var(--objet-papier); stroke: var(--objet-clair)" stroke-width="1.4"/><path d="M100 4V28H124z" style="fill: var(--objet-clair)"/><path d="M20 50q10-8 20 0t20 0t20 0M20 72q12-8 24 0t24 0M20 94q8-8 16 0t16 0t16 0t16 0" fill="none" style="stroke: var(--objet-trait)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M28 118c20-14 60-10 62 6s-30 22-52 14" fill="none" style="stroke: var(--orange)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M30 148h58l-6-5m6 5l-6 5" fill="none" style="stroke: var(--orange)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  ```
- **tasse** (150 × 150) ; zoom {"x":-65,"y":200,"rotation":0}, pile {"rotation":0,"echelle":0.6} :
  ```svg
  <ellipse cx="72" cy="128" rx="62" ry="13" style="fill: var(--objet-papier); stroke: var(--objet-metal)" stroke-width="1.4"/><ellipse cx="72" cy="124" rx="44" ry="8" style="fill: var(--objet-ombre-interne)"/><path d="M118 52h8c18 0 24 12 24 24s-8 26-30 26h-8" fill="none" style="stroke: var(--objet-metal)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 38H120V86C120 112 104 126 72 126C40 126 24 112 24 86z" style="fill: var(--objet-papier); stroke: var(--objet-metal)" stroke-width="1.6"/><ellipse cx="72" cy="38" rx="48" ry="10" style="fill: var(--objet-papier); stroke: var(--objet-metal)" stroke-width="1.6"/><ellipse cx="72" cy="39" rx="41" ry="7" style="fill: var(--objet-fonce)"/><path d="M34 54V86C34 100 40 108 48 113" fill="none" style="stroke: var(--objet-reflet)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M58 22c-5-6 5-9 0-16M78 22c-5-6 5-9 0-16" fill="none" style="stroke: var(--objet-reflet)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  ```

## Décisions

- 23 novembre 2026 (lot 103, après essai sur téléphone) : la coquille se zoomait et se déplaçait dans tous les sens ; sur le choix de l'auteur, zoom par pincement, déplacement horizontal et rebond de la page sont bloqués (`maximum-scale=1, user-scalable=no`, `touch-action: pan-y`, `overscroll-behavior: none`, `gesturestart` annulé pour l'iPhone). Le défilement vertical reste. Contrepartie : plus d'agrandissement du texte par pincement. `VERSION_CLIENT` et `VERSION_DE_LA_COQUILLE` passent à 2. Publié le 23 novembre ; installé sur le téléphone de l'auteur : icône correcte. Vérifié par l'auteur sur Safari (iPhone) avec la version 2 : ni zoom ni déplacement. Critère 7 : icône et affichage vus ; mode avion, installation sous Android et critères 3 et 4 (navigateur de bureau) restent à vérifier.

- 17 novembre 2026 : `.claude/settings.local.json` créé avec des refus d'`Edit` sur les dossiers locaux de Carnet Réa et d'EchoLearn trouvés sur l'ordinateur (l'auteur pensait ne rien avoir en local ; des copies existent, il n'a pas désigné lesquelles, la règle large a été prise par prudence).
- 17 novembre 2026 : le crochet est écrit avec une fonction `est_interdit` et non un `case` dans `$(…)`, que le `sh` de macOS ne lit pas.
- 17 novembre 2026 : `documents-depot/` (copie locale de `claude/depot/`, relue et acceptée par l'auteur) est la seule source des documents ; elle est hors du dépôt.

- 23 novembre 2026 (lot 102) : la spec ne fixe pas la forme de `ATTENDU_FICTIF` : forme retenue ci-dessus (listes d'`ID`, `faits` en `ID` → colonnes, `null` pour « toutes »). Autres précisions prises, dans l'esprit de la spec : une ligne sans `ID` lisible est désignée par sa position (`ligne-N`) ; une entrée de `etatDesQuestions` doit avoir exactement les deux clés `servie` et `motifs` ; un `ID` absent ou non texte ne donne que le défaut `id` (pas aussi `valeur_non_texte`) ; avec un type inconnu, `etatDesQuestions` n'est ni attendu ni inattendu ; l'ordre des clés de `compositionPrevue` suit l'ordre des niveaux.
- 23 novembre 2026 (lot 102) : le fichier `lignes-fictives.js` contient le mot `Statut` en plus des en-têtes et des lignes : dans la petite fonction qui remplit les colonnes de validation d'une ligne (données, pas assemblage). `paquets-fictifs.js` ne le contient pas.
- 23 novembre 2026 (lot 103) : **`theme_color` = `#EEF2F6` (`--fond`)**, barre d'état de l'iPhone `default` ; le design system n'en fixait aucune, l'auteur a choisi `--fond`. Le même `#EEF2F6` est dans la balise `theme-color` de `index.html`.
- 23 novembre 2026 (lot 103) : mise à jour. Seule une version **déjà en attente à l'ouverture** s'applique (message `passer`, un rechargement, accueil retenu) ; une version trouvée pendant cette ouverture attend la suivante (critère 4 : « à la première ouverture, rien ne change »). Pour retenir l'accueil pendant le rechargement, `accueil.js` expose `retenirAccueil()`, ajout non listé dans le § 6.4 mais nécessaire à « avant que l'accueil disparaisse ». Message `passer` = la chaîne `'passer'`.
- 23 novembre 2026 (lot 103) : `strategiePour` ne rend `page`/`coquille`/`reseau` que pour `GET` ; tout autre méthode → `ignorer`. `sw.js` répond aux requêtes `reseau` par un appel réseau direct, sans rien ranger.
- 23 novembre 2026 (lot 103) : le logo discret de la coquille vide reprend la taille et le rayon de la barre du haut (36 px, rayon 10, design system § 9.14), centré dans la colonne : le design system ne donne pas de taille propre à la coquille vide. L'accueil n'a pas d'indice `z-index` (le design system n'en fixe pas pour lui) : il passe au-dessus du contenu parce qu'il est positionné ; **un lot qui positionne ses éléments avec un `z-index` doit vérifier que l'accueil reste au-dessus.**
- 23 novembre 2026 (lot 103) : la police de l'accueil est celle du système ; `client/polices/` (design system § 4.1) n'existe pas encore : les lots qui l'ajoutent l'inscrivent dans `FICHIERS_DE_LA_COQUILLE`.
- 23 novembre 2026 (lot 103) : sans transition possible (accueil jamais peint avant la disparition, ou animations réduites), il disparaît sans fondu.
- 23 novembre 2026 (lot 104) : précisions prises là où la spec se taisait, dans son esprit. Liste de migrations vide → défaut `version` (la base ne s'ouvre pas à la version 0). Bornes `depuis` > `jusqua` → `requete_invalide` (le navigateur les refuse aussi). `depuis` ou `jusqua` seul est admis. Une requête non objet → `requete_invalide`. `mode` autre que `lecture` / `ecriture` → `transaction_echouee` ; liste de magasins vide ou magasin inconnu → `magasin_inconnu`. `ecrirePlusieurs` rend le tableau des clés. Dans une transaction, seules `magasin_hors_transaction` et `transaction_en_lecture` annulent d'office la transaction, même si `travail` attrape l'erreur ; les autres erreurs d'opération ne l'annulent que si `travail` les laisse remonter (sauf violation d'unicité d'index, que le navigateur annule). Un enregistrement dont la clé d'index est absente ou invalide n'est pas dans l'index (comme le navigateur). `ouvrirBase` : une mise à niveau qui échoue pour une raison inconnue après son début → `migration_echouee` ; si `base_bloquee` a été rendu, une mise à niveau qui démarre ensuite est annulée et la connexion fermée (rien ne change après l'échec annoncé).
- 23 novembre 2026 (lot 104) : trois fichiers de `client/stockage/` ajoutés à `FICHIERS_DE_LA_COQUILLE`, `VERSION_CLIENT` et `VERSION_DE_LA_COQUILLE` passés de 2 à 3 (règle du lot 103). `client/demarrage.js` inchangé.
- 23 novembre 2026 (lot 104) : l'auteur décide que **l'écoute de `base-perimee` et la proposition de recharger la page sont faites par le lot 107** (premier lot qui ouvre la base). **Spec 107 mise à jour le 23 novembre 2026** (choix 7 et § 6.6 : écoute de l'événement, `propositionDeRechargement()`, dialogue § 9.11 du design system, jamais pendant une partie, tests 23 à 25 ; fait dans `docs/specs/lot-107.md` et dans la copie locale `documents-depot/specs/lot-107.md`, identiques). Textes du dialogue validés par l'auteur le 23 novembre 2026. **À reporter dans `claude/depot/specs/lot-107.md` du projet claude.ai**, source des specs. La spec 104 (§ 6, décision 6) dit encore « affaire du lot 103 » : non corrigée ici (les documents se corrigent à la source) ; la spec 107 fait foi sur ce point.
- 24 novembre 2026 (lot 107) : précisions prises là où la spec se taisait, dans son esprit. `deciderApresReponse` rend `erreur: null` hors du motif `refus`. Le résultat de `charger` n'a la clé `erreur` que pour le motif `refus`. Un enregistrement rangé n'est lu que si son `paquet` passe `controlerFormeDuPaquet` (§ 6.2). `afficherDialogueDeRechargement` prend `{ plusTard, recharger? }` ; sans `recharger`, il appelle `location.reload()`. Le dialogue prend le focus lui-même (`tabindex="-1"`, sans anneau) ; pas de fermeture par la touche Échap (non prévue). `rechargement.js` et `dialogue-rechargement.js` s'importent l'un l'autre (cycle sans effet : rien n'est utilisé à l'import). Reflet du bouton principal : `--gris-sur-encre` (le design system ne donne pas la couleur du « reflet clair de 1 px »). Les polices Bricolage et Inter n'existent pas encore (`client/polices/`) : le dialogue utilise la police du système, comme l'accueil.
- 24 novembre 2026 (lot 107) : le dialogue est au plan 60 (design system § 5.4) ; l'accueil n'a pas de `z-index` : un dialogue qui s'afficherait pendant la seconde de l'accueil passerait au-dessus (cas quasi impossible, non traité).
- 24 novembre 2026 (lot 107) : hauteurs des boutons du dialogue, 60 px (principal) et 50 px (secondaire) : conformes au § 9.1 du design system, gardées telles quelles, même côte à côte au-delà de 600 px (constat de l'auteur).

- 24 novembre 2026 (lot 105) : **bouton en relief, ombre fixe** (choix de l'auteur). Avec `transform` et `opacity` seuls, il faut trois calques (face, tranche fixe, ombre qui s'efface) et un `<button>` n'a que deux pseudo-éléments sans balisage de plus. Réalisation : le bouton descend de 4 px ; `::before` = face (dégradé, reflet), `::after` = tranche et ombre, qui restent en place (la tranche remonte de 4 px, il en reste 1 px). **L'ombre ne change pas à l'appui** : `--ombre-relief-appui` et `--ombre-relief-boss-appui` sont dans `jetons.css` (test 1) mais inutilisées. Mesuré : tranche `translateY(5px)` au repos, `1px` à l'appui.
- 24 novembre 2026 (lot 105) : **test 10 du lot 101 modifié, avec l'accord de l'auteur** : `docs/specs/index.md` (copie octet pour octet) cite « claude/depot » (lignes 14, 356, 359) ; il rejoint `lot-101.md` dans les exceptions du test (`tests/outillage/documents.test.js`, une ligne).
- 24 novembre 2026 (lot 105) : précisions prises là où la spec se taisait. Matière claire : lumière et ombre sont des couches de fond de l'élément, donc sous la marbrure et le grain (la spec les met au-dessus) : écart de rendu minime, noté pour le catalogue. `creerScotch` rend l'enveloppe, pas le scotch. `ouvrirDialogue` rend un `element` nul tant que le dialogue attend. Dialogue : Échap et Tab sont pris en phase de capture sur `window` et arrêtés, pour qu'une fiche ouverte dessous ne reprenne pas le focus. Fiche : `libelle` absent → erreur `fiche_mal_formee`. Trio : le pourcentage du milieu est relevé avec son étoile. Rangée sombre : marge 2 px 4 px posée en padding. Les jetons du dialogue passent aux polices du design system (titre en Bricolage) : seul changement visible du dialogue de rechargement avec la police.
- 24 novembre 2026 (lot 105) : **le dialogue prend la matière `.paillasse-claire` et `--reflet-fiche` au lieu de `--surface`**, sur demande de l'auteur (design system, décision 18, qui l'emporte sur le § 9.11 ; écart à signaler à la source). Classe ajoutée dans `dialogue.js`.
- 24 novembre 2026 (lot 105) : le lot 107 a été codé avant ; son `afficherDialogueDeRechargement` rend maintenant le retour d'`ouvrirDialogue` (`{ element, fermer }`) au lieu du voile.

- 3 décembre 2026 (lot 106) : **retouches demandées par l'auteur**, valeurs ajoutées dans `jetons.css` et dans le tableau du § 6.1 de `docs/specs/lot-105.md` (test 1 du lot 105) : boutons du dialogue à la même hauteur (`--hauteur-bouton-dialogue` 50 px ; l'action en relief prend cette hauteur moins sa tranche et le texte du secondaire) ; deux dialogues à la suite gardent le voile, la carte du second arrive en `--duree-longue` (plus de flash) ; icônes de Modes (tubes inclinés en V, liquide et bulles) et de Collection (bocal d'échantillons) redessinées ; lames centrées de 84 × 300 px au plus (`--hauteur-lame` 84 px, `--largeur-lame`), texte non sélectionnable, bout dépoli en verre délavé (`--lame-depoli` en dégradé, `--lame-depoli-grain` passé au grain fin) ; étoile de droite du trio un peu plus grande que celle de gauche (fiche 58 px, fin 74 px) ; rangée de la pastille remplie de gauche à droite.
- 3 décembre 2026 (lot 106) : précisions et écarts. **Contrôle 21 du lot 105 adapté** (page `tests/navigateur/design.js`) : la fiche se ferme maintenant en animation, le contrôle attend la fin au lieu de lire tout de suite. Test 13 : `client/design/etoiles.js` en est exclu (styles de taille posés une fois, sans animation). Contrôle 23 lancé en premier (il demande la carte d'origine) ; si la fenêtre n'a pas le focus, un `focusin` est émis à la main (vérifié aussi au vrai clavier). Quelques `px` de `navigation.css` (marges de la pastille, de la navigation, de l'étiquette) sont écrits tels que le design system les donne. **Catalogue** : `body { overscroll-behavior: auto; }` dans `tests/navigateur/design.css` seulement, parce que celui de `coquille.css` (lot 103) empêchait le défilement à la molette. Les ronds pleins des boutons du catalogue restent (emplacement d'icône d'essai), choix de l'auteur.

- 3 décembre 2026 (lot 108) : écarts entre la spec et l'état réel, signalés à l'auteur. **La page remplace la navigation** (la spec parle de « coquille vide », remplacée par la navigation au lot 106). **M9 n'affiche pas le nom du cache réel** : le test 11 du lot 103 interdit l'API de cache dans `client/` ; la page affiche `VERSION_CLIENT`, l'état du service worker et le nom attendu `microbio-coquille-v<version>`, marqué « déduit ». Base `microbio-essai-108` malgré la règle 13 (« une seule base ») : même précédent que `microbio-essai-104`.
- 3 décembre 2026 (lot 108) : **test 14 du lot 104 adapté, avec l'accord de l'auteur** : il exempte `client/verifications/page-108.js` (la page supprime sa base d'essai, § 6.3 de la spec) et `tests/client/verifications/regles.test.js` (le test 5 nomme le mot qu'il cherche, comme `base-locale.test.js`). Partout ailleurs la règle reste entière.
- 3 décembre 2026 (lot 108) : M1 se compare d'un contexte à l'autre par un champ où l'auteur saisit le code écrit dans l'autre contexte (rien n'est gardé d'un contexte à l'autre hors de la base d'essai). Le compte rendu copié commence par une ligne de contexte (installée ou navigateur, agent utilisateur), puis les neuf lignes de `resumerMesures`.
- 3 décembre 2026 (lot 108) : **ligne temporaire « Vérifications 108 » dans Profil, accordée par l'auteur** : sur iPhone, l'appli installée depuis l'adresse avec l'ancre s'ouvre sur la carte (elle démarre au `start_url` du manifeste, `./`, sans l'ancre ; manifeste non modifié). La ligne est le « lien ouvert depuis l'appli » de la spec (§ 6.1). Icône `fleche`, ordre 90.

- Rien n'est poussé : le commit du lot 102 est sur `dev`, local ; le push attend l'accord de l'auteur.

- 6 décembre 2026 (lot 201) : précisions prises là où la spec se taisait, dans son esprit. **Constante `POURCENT` (100) ajoutée à `constantes.js`** : `score × 100` et les bornes 1 à 100 des seuils s'y lisent, pour qu'aucun autre fichier du moteur n'écrive 100 ; c'est l'échelle des pourcentages, pas un seuil (critère 3) : **validé par l'auteur le 6 décembre 2026**. Seuils de `creerPartie` « croissants » lus comme `s1 ≤ s2 ≤ s3` (comme `lireSeuilsEtoiles`). `creerPartie` contrôle `jouable` avant les options. `tirage.nombre` non entier → `option_invalide` ; hors bornes → `tirage_impossible` ; `aleatoire()` hors de [0, 1) → `tirage_impossible`. Une clé de table de `Réglages` sans `:` est gardée telle quelle (elle ne correspond à aucun couple). Les clés venues du contenu (`__proto__`) sont posées comme propriétés propres. `correction` de `repondreReTest` porte aussi `attendu`. Chaque abonné reçoit sa propre copie gelée en profondeur. L'état copie les questions préparées (aucun partage avec le niveau préparé).
- 6 décembre 2026 (lot 201) : `docs/specs/lot-201.md` et `docs/specs/index.md` copiés depuis `documents-depot/specs/` (versions amendées le 6 décembre) ; la spec du dépôt n'avait pas l'amendement. Le même jour, après la mise à jour de `documents-depot/` par l'auteur (amendements « lot 109, retour d'essai » : colonne sans plafond en portrait, `--plan-accueil`, tirets des noms d'icônes) : `docs/design-system.md`, `docs/specs/index.md`, `lot-103.md`, `lot-105.md` et `lot-106.md` recopiés ; tests inchangés et réussis (223). `amendements-lot-109-retour-essai.md` (note avant / après) n'est pas copié, comme `cadrage-lot-611.md`. `lot-109.md`, mis à jour ensuite par l'auteur dans `documents-depot/`, recopié aussi : `docs/` est identique à `documents-depot/` (hors fichiers non copiés). La spec 109 amendée ajoute le contrôle 16 (cinquième cadre de 820 × 1180 : `#appli`, barre du haut et navigation à la largeur du cadre) : **écrit le 6 décembre** dans `tests/navigateur/grands-ecrans.js`, avec le contrôle 9 aligné sur la règle amendée (en portrait, largeur du cadre). Page lancée dans le navigateur intégré, panneau visible : **29 contrôles réussis sur 29**. Panneau caché, `design.html` à 1180 px tombait à 12 sur 13 (animations ralenties en arrière-plan) : relancer la page avec le navigateur au premier plan.

## Points vérifiés

### Lot 108 — mesures sur téléphone (3 au 6 décembre 2026)

Version publiée : `VERSION_CLIENT` 8 (`main` = `41bea9d`), sur `https://chugicu.github.io/microswipe/`. Appareils :

- **iPhone 13, iOS 26.5.2, Safari 26.5.2** (l'agent utilisateur annonce « iPhone OS 18_7 » : iOS 26 fige ce numéro).
- **Tablette Samsung sous Android, Chrome 140** (agent utilisateur réduit : « Android 10 ; K ») ; modèle et version d'Android non précisés. **Aucun téléphone Android** : les colonnes Android sont mesurées sur cette tablette (§ 7 de la spec, manque noté).

| Mesure | iPhone navigateur | iPhone installée | Android navigateur (tablette) | Android installée (tablette) |
|---|---|---|---|---|
| M1 Partage du stockage | Chaque contexte ne relit que son propre marqueur (deux fois, verdict affiché `autre` à cause d'anciens marqueurs) ; puis, base de l'appli effacée et marqueur écrit dans Safari : l'appli lit « aucun ». → **`separe`** dans les deux sens | idem → **`separe`** | Code écrit dans Chrome lu par l'appli installée → **`partage`** ; sens inverse « bon » selon l'auteur (valeur non collée) | **`partage`** |
| M2 Vibration | Fonction absente ; rien senti | Fonction absente ; rien senti | Présente, `vibrate(200)` rend `true` ; **rien senti** | Présente, rend `true` ; **rien senti** |
| M3 Stockage persistant | Avant `false`, demande `false`, après `false` ; pas de fenêtre | Avant `false`, demande **`true`**, après `true` ; pas de fenêtre | Avant `false`, demande `false`, après `false` ; pas de fenêtre | Avant `false`, demande **`true`**, après `true` ; pas de fenêtre |
| M4 Place | Quota 39 322 Mo, usage 3 Mo | Quota 39 322 Mo, usage 1 Mo | Quota 64 496 Mo, usage 1 Mo | Quota 64 496 Mo, usage 1 Mo |
| M5 Installation | `installee` false, moyen `consignes` ; justes | `installee` true, moyen `consignes` ; justes | `installee` false, moyen `bouton` ; justes | `installee` true, moyen `aucun` ; justes |
| M6 Hors ligne | — (mesure de l'appli installée) | La carte s'ouvre en mode avion | — | S'ouvre en mode avion |
| M7 Portrait | Pivote ; colonne centrée | Pivote ; colonne centrée | Pivote ; colonne centrée | Pivote ; colonne centrée |
| M8 Authentification par le téléphone | `PublicKeyCredential` présent ; disponible `true` | Présent ; `true` | Présent ; `true` | Présent ; `true` |
| M9 Version | 7, service worker en service (`activated`) | 8 | 8, service worker en service (`activated`) | « bon » selon l'auteur (valeur non collée ; la ligne de Profil de la version 8 était là) |

Cache M9 : nom attendu `microbio-coquille-v<version>`, déduit et non lu (voir Décisions du lot 108). Aucune fenêtre d'autorisation inattendue, aucune clé créée.

**Ouverture de la page dans l'appli installée** : par l'ancre, impossible (l'appli démarre au `start_url`, `./`) ; ouverte par la ligne temporaire « Vérifications 108 » de Profil (accord de l'auteur).

**Base d'essai `microbio-essai-108`** (critère 4) : effacée sur la tablette Android selon l'auteur (« c'est bon pour android ») ; sur l'iPhone, effacée dans Safari et dans l'appli installée (confirmé par l'auteur le 6 décembre 2026). Sur l'ordinateur de développement, effacée et `microbio` intacte (vérifié).

**Critère 7 du lot 106 (Retour Android)** : « bon » selon l'auteur le 6 décembre 2026, sur la tablette, sans détail (Profil → carte → sortie de l'appli).

**Conséquences, à trancher par l'auteur** (rien n'est codé) :

1. **M1 `separe` sur iPhone** : l'appli installée a sa propre session ; connexion et Face ID à refaire une fois dans l'appli (architecture § 3). À reporter dans la spec 303.
2. **M1 `partage` sur Android** : la session de Carnet Réa pourrait être visible depuis l'appli installée ; le lot 303 tranche (point signalé 11). Les deux comportements coexistent : le lot 303 doit traiter les deux.
3. **M2 négatif sur iPhone** : **déjà décidé** (décision 3) : réglage G14 masqué là où la vibration ne marche pas ; le retour d'erreur reste visuel partout. Le lot qui code G14 le teste par `"vibrate" in navigator` (absent sur iPhone) et par le ressenti mesuré ici. **Sur Android, M2 n'est pas concluant** : la fonction existe et répond `true`, mais rien n'est senti sur une tablette, probablement sans moteur de vibration. À mesurer sur un téléphone Android avant le lot G14 ; sinon, G14 s'afficherait sur un appareil qui ne vibre pas.
4. **M3** : aucune fenêtre d'autorisation, nulle part. La demande est refusée dans les navigateurs et acceptée dans les applis installées. Le lot 309 peut garder sa demande à la première fin de partie (`lot-309.md` § 10) : à confirmer par l'auteur.
5. **M5** : justes partout ; rien à corriger.
6. **M6** : réussi sur les deux appareils ; rien à corriger.
7. **M7** : l'écran pivote partout, appli installée comprise (`orientation: portrait` du manifeste non appliqué) ; rien à faire : la colonne centrée est la règle (lot 103, décision 6).
8. **M8** : disponible partout, appli installée comprise ; rien à reporter dans la spec 303.
9. **Tablette : l'appli n'occupe qu'une colonne de 480 px** (remarque de l'auteur, capture du 6 décembre). Conforme au design system (§ 5 : colonne de 480 px centrée au-delà de 480 px). Faut-il l'élargir sur les grands écrans ? Décision du design system à rouvrir par l'auteur, ou non.
10. **Ouverture de la page dans l'appli installée** : la ligne « Vérifications 108 » de Profil est publiée et visible de tous ; à retirer à la recette (lot 319) avec la page.

## Points à vérifier

- **Lot 202, passage de `carte.html` le 7 décembre 2026, volet visible : 39 contrôles réussis sur 39** (cinq cadres, état « en cours »). Les échecs vus volet caché venaient de la page : transitions démarrées en retard dans les cadres réduits (`calme` attend maintenant la fin des animations), contrôle 26 qui comparait au mauvais centre, contrôle 25 qui attendait des règles CSS que la page n'émule pas (seul `matchMedia` l'est : la feuille est lue, et le fondu de 120 ms du script est mesuré). **À faire** : captures aux quatre tailles ; les autres états fictifs de la page ; critère 3 (aspect, textes « nouveau ») à valider par l'auteur ; réserve du critère 6 (mouvement réduit en vrai, émulé seulement).

- **Lot 109, à faire par l'auteur** : critère 3 (regarder la carte, Profil, Modes, une fiche, un dialogue, l'écran « Tourne ton téléphone » aux quatre tailles, via `tests/navigateur/grands-ecrans.html` ; jonction entre colonne et fond, point signalé 93) ; critère 4 (mode appareil de Chrome, paysage/portrait) et critère 5 (mouvement réduit) non faits ; critère 6 (Galaxy Tab S, téléphone Android) à vérifier après publication, sinon repris au lot 319. Modèle exact de la tablette : non donné.
- **Lot 109, critère 6, retour de l'auteur le 6 décembre 2026** (Galaxy Tab S9 FE, portrait, et téléphone Android) : l'écran « Tourne ton téléphone » convient sur téléphone en paysage ; la tablette est « mieux, plus large » mais la colonne (768 px au plus, décision 2) laisse une marge de matière de chaque côté, ce que l'auteur trouve insuffisant (**à trancher**, rien changé) ; **le lancement sur téléphone est jugé laid** : le logo apparaît quelques millisecondes, puis une page avec un bandeau jaune (**cause non établie**, à décrire par l'auteur ; paysage sur tablette et installation de l'appli non revus).
- **Lot 109, retouche du 6 décembre** (accord de l'auteur) : jeton `--plan-accueil` = 1 (`jetons.css`, tableau du `lot-105.md` § 6.1) donné à `#accueil` ; mesuré avant correction : la carte recouvrait l'accueil pendant l'ouverture (défaut du lot 106). **À revérifier sur l'iPhone** (navigateur et appli installée) ; écart au design system § 5.4 : amendé à la source le 6 décembre (design system § 5.4, specs 103, 105, 106) et recopié. `VERSION_CLIENT` et `VERSION_DE_LA_COQUILLE` à 10.
- **Lot 109, décision de l'auteur du 6 décembre (après essai sur la Galaxy Tab S9 FE)** : **en portrait, la colonne n'a plus de plafond** (`@media (orientation: portrait)` dans `coquille.css` et `navigation.css`) ; le plafond `--largeur-colonne-max` (768 px) ne vaut qu'en paysage. Contenu, lames, fiche et navigation gardent leurs largeurs de lecture. Écart à la décision 50 / § 5.5 du design system et au lot 109 § 6.2 : amendé à la source le 6 décembre et recopié (design system, spec 109). Conséquence : une fenêtre d'ordinateur plus haute que large est aussi pleine largeur. `VERSION_CLIENT` et `VERSION_DE_LA_COQUILLE` à 11.
- **Lot 109, critère 6 soldé le 6 décembre 2026** : l'auteur a vérifié la version 11 sur sa **Galaxy Tab S9 FE** (« c'est bon », portrait sans plafond, paysage plafonné à 768 px) et sur son iPhone (lancement corrigé, version 10) ; écran « Tourne ton téléphone » validé sur téléphone en paysage. Restent non faits : critères 4 et 5 (mode appareil de Chrome, mouvement réduit), vérification sur téléphone Android ; amendements à la source faits et recopiés (décision 50 / § 5.5, § 5.4)  ; contrôle 16 écrit et réussi.
- Lot 109 : **lancer `grands-ecrans.html` dans un onglet neuf** (sans historique) : l'appli appelle `history.back()` dans un cadre, qui recule tout l'onglet et peut le renvoyer à une page vue avant.
- Lot 109 : le contrôle 10 attend que le fond de page reçoive le test de position dans la marge ; le fond n'a donc pas `pointer-events: none` (il est sous tout le reste, sans effet). Les cadres du contrôle 9 à 14 ferment fiche, dialogue et écran enfant par un `popstate` rejoué : Chrome ignore `history.back()` sans geste dans un cadre.

- `docs/specs/cadrage-lot-611.md` n'est **pas** copié : la spec (§ 6.6) ne liste que l'index et les `lot-N.md`. À confirmer par l'auteur si le cadrage doit aussi entrer dans `docs/specs/`.
- Règle de refus `git config *core.hooksPath*` : elle bloque aussi la simple lecture (`git config core.hooksPath`) dans une session Claude Code. Le test 7 la lit par Node, sans passer par cette règle.
- Les règles `git commit -n` ne voient pas un drapeau groupé (`-an`) ; seul le crochet le couvrirait, et il ne voit pas les options.
- Rapport du test 11 : 102 identifiants au format du tableur, tous dans des tableaux de formats ou des exemples des documents copiés (briefing, schéma, specs 101, 305, 505, 506) ; relu par l'auteur avant l'envoi de `dev`.
- Lot 103, vérifications faites dans Chrome (Claude in Chrome), en local le 23 novembre : critère 3 (service worker actif, cache `microbio-coquille-v2` de 19 fichiers, page rechargée serveur coupé, aucune erreur console) et critère 4 (versions passées à 3 : à la 1re ouverture, aucun rechargement et la version 3 attend ; à la suivante, un seul rechargement, cache v3 en place, v2 supprimé, cache fictif `carnet-rea-essai` conservé ; versions remises à 2). Observation : dans cet essai, l'application de la version en attente a pris plusieurs secondes (onglet Chrome en arrière-plan, probablement) pendant lesquelles l'accueil est resté affiché : il n'a pas de délai maximal (la spec n'en fixe pas). Si un téléphone montre un accueil qui dure trop, à signaler à l'auteur. Critère 7 confirmé par l'auteur le 23 novembre : installation sur iPhone (icône, plein écran, mode avion) et sous Android. Le navigateur intégré à Claude Code ne gère pas les service workers. Un `404` sur `favicon.ico` est normal (aucun favicon dans le lot).
- **Lot 104 — `base-perimee` (tranché : lot 107, voir Décisions)** : le § 6 (décision 6) de la spec dit que « proposer de recharger la page est l'affaire du lot 103 », or le lot 103 n'a rien prévu pour cet événement (ni `mise-a-jour.js`, ni les specs 103). Rien n'est codé : l'événement existe sur `base.evenements`, personne ne l'écoute. À décider avec l'auteur : quel lot écoute l'événement et affiche la proposition (lot 107, premier utilisateur de la base ? un lot dédié ?).
- **Lot 104, vérifications dans un navigateur** (page `tests/navigateur/stockage.html`, servie en local, le 23 novembre) : **Chrome 156 (macOS), via Claude in Chrome** : les 15 scénarios réussissent, `microbio-essai-104` n'existe plus (`indexedDB.databases()` vide). En plus, sur une base jetable (hors dépôt, console) : `migration_echouee` (index unique sur des doublons : la base reste en version 1, données intactes), `base_bloquee` au bout de 5,0 s (une connexion qui ignore `versionchange` ; la base reste en version 1 après le déblocage), `base-perimee` émis une fois et ancienne base fermée (`base_fermee`). **Safari (ordinateur), passé par l'auteur le 23 novembre** : « 15 scénarios réussis » (version de Safari et dernière ligne sur la base d'essai non précisées ; le scénario 14 réussit donc aussi, pas d'écart avec Chromium). Non testés : iPhone (lot 108), Firefox. Le navigateur intégré à Claude Code n'a pas été utilisé.
- **Lot 107, critère 6, vérifié le 24 novembre 2026** dans le navigateur intégré à Claude Code, en 390 px, appli servie par un petit serveur local sans cache (Python, hors dépôt ; avec `python3 -m http.server`, le navigateur gardait les modules en cache et ne voyait pas la version modifiée). Copies temporaires annulées, `git status` propre.
  - 6.1 à 6.3, 6.5 à 6.7 : **réussis** (enregistrement `internes` rangé ; `recuLe` inchangé au rechargement ; version + 1 rangée au rechargement ; logo affiché à la première ouverture puis absent à la suivante ; page de vérification « 4 scénarios réussis sur 4 », `microbio-essai-107` absente ensuite ; dialogue affiché dans le premier onglet, « Plus tard » le ferme sans retour, le rechargement retrouve la base).
  - 6.4 : **réussi pour le lot 107, avec une réserve** : seules erreurs de la console, l'inscription du service worker, que le navigateur intégré ne gère pas (`sw.js` bien servi ; déjà noté au lot 103). Aucun indicateur de chargement.
  - Mouvement réduit (fin du 6.7) : **vérifié seulement par lecture de la feuille de style chargée** (en mouvement réduit, fondu de 120 ms sans `transform`, plus de transition des boutons) : l'outil ne sait pas émuler le réglage. **À vérifier en vrai au lot 106** (émulation de Chrome, ou téléphone).
  - Captures du dialogue faites à 390 px (boutons empilés) et à 800 px (côte à côte, « Recharger » à droite).
- **Lot 105, vérifications du 24 novembre 2026** (appli servie par un petit serveur Python sans cache, hors dépôt ; navigateur intégré pour le catalogue, **Chrome 158 piloté par CDP dans un profil jetable** pour le reste, le navigateur intégré ne gérant ni service worker ni émulation du mouvement réduit) :
  - critère 2 : contrôles 16 à 22 « 7 contrôles réussis sur 7 » à 390 et à 800 px ; aucune erreur dans la console ; Inter, Bricolage Grotesque et Caveat chargées ; avec le service worker actif et le réseau coupé, les trois polices sont servies par le cache (200) ;
  - critère 4 : cache `microbio-coquille-v5` de 48 fichiers, dont les 9 fichiers de `client/polices/` et 11 de `client/design/` ;
  - critère 5 : seconde connexion à `microbio` en version 99 → le dialogue s'affiche avec les mêmes textes, le focus est dans le dialogue ; Échap le ferme et il ne revient pas ; à l'appui (état forcé), le bouton descend de 4 px et la tranche passe de 5 à 1 px, sans saut d'ombre (ombre fixe). Le bouton « Recharger » n'a pas été cliqué (rechargement de page non exercé) ;
  - **critère 6, soldé** : en émulation `prefers-reduced-motion: reduce`, le dialogue apparaît et disparaît en fondu de 0,12 s (`linear`), sans échelle, retiré 123 ms après la fermeture (contre 0,24 s et 249 ms sans réduction) ; transition des boutons 0 s. **La réserve du lot 107 est donc soldée** (vérifiée dans Chrome, pas sur iPhone).
  - **Critère 3 validé par l'auteur le 24 novembre 2026** : captures du catalogue à 390 et 800 px, puis du dialogue sur paillasse claire. Rendu des filtres de bruit : fluide dans Chrome de l'ordinateur ; coût sur iPhone à mesurer au lot 108.
- **Lot 106, vérifications du 3 décembre 2026** (navigateur intégré, serveur Python sans cache) : `node --test` 161 réussis ; catalogue « 13 contrôles réussis » et `navigation.html` « 6 contrôles réussis » à 390 et 800 px, sans erreur dans la console ; appli : bandeaux 2,5 s puis cachés, rappel par un toucher, onglets, bouton précédent → carte puis sortie de la page, rechargement → carte. `git diff` vide sur les tests Node des lots 103, 105 et 107. **Non vérifiés** (le navigateur intégré ne gère ni l'émulation du mouvement réduit ni le service worker) : critère 5 (mouvement réduit), critère 6 en mouvement réduit, cache de la version 6, glissement de la fiche sur un vrai écran tactile. **Critère 7** : vérifié par l'auteur le 6 décembre 2026 sur une tablette Android (voir « Points vérifiés », lot 108). Profil vu vide dans le navigateur intégré (aucun moyen d'installer) : la ligne d'installation et les deux variantes de la carte d'invitation ont été vues dans le catalogue et dans `navigation.html` avec des doublures.
- **Lot 106 — à reporter dans `documents-depot/` puis `claude/depot/`** (les copies de `docs/` ont été modifiées ici, à la demande de l'auteur) : `design-system.md` § 9.3 (icônes Modes et Collection), § 9.5 (tailles 58 / 74 px, rangée de gauche à droite), § 9.11 (boutons du dialogue à la même hauteur), § 9.20 (lame centrée, 300 px au plus, 84 px au moins, texte non sélectionnable, bout en verre délavé) ; `specs/lot-105.md` § 6.1 (`--lame-depoli`, `--hauteur-lame`, `--hauteur-bouton-dialogue`, `--largeur-lame`, `--lame-depoli-grain`) et lignes de `creerTrio` / `creerRangeeDEtoiles` ; `specs/lot-106.md` § 6.13 (tracés de `modes` et `collection`). Tant que ce n'est pas fait, une nouvelle copie octet pour octet effacerait ces changements et ferait échouer le test 1 du lot 105 et le test 11 du lot 106.
- Licence du dépôt : non choisie (point signalé de l'index).

## Idées notées

- Aucune.

## Reste

- Lot 103 : terminé et publié (Pages activé, `main` avancée le 23 novembre jusqu'à 57d26d6, critères 1 à 9 vérifiés). Les notes de PROGRESS.md postérieures sont sur `dev`.
- Lot 104 : publication (avance de `main`) seulement avec l'accord de l'auteur.
- Lot 105 : fait et poussé sur `dev` (critère 3 validé). Corriger dans le design system les trois écarts de la décision 10 de la spec (§ 4.2, § 7.1, § 3.4) : à la source.
- Lot 107 : fait ; mouvement réduit du dialogue soldé au lot 105 ; **à reporter dans `claude/depot/specs/lot-107.md`** si la spec y a encore l'ancienne version (voir Décisions du lot 104). Publication (avance de `main`) seulement avec l'accord de l'auteur.
- Lot 106 : fait et poussé sur `dev` (étapes 1 et 2 validées par l'auteur). Publié ; reports dans `documents-depot/` et `claude/depot/` faits (dit par l'auteur le 3 décembre 2026) ; Retour Android vérifié (lot 108). Reste : mouvement réduit et service worker.
- Lot 201 : fait et poussé sur `dev` ; aucune publication nécessaire (pas d'écran). `POURCENT` validé par l'auteur. Rien ne reste : `docs/` est aligné sur `documents-depot/`.
- Lot 202 : codé, non committé ; voir « Points à vérifier ».
- Lot 108 : fait et publié. Reste : trancher les conséquences (« Points vérifiés ») ; mesurer M2 sur un téléphone Android  ; retirer la page et la ligne de Profil à la recette (lot 319).
- `main` n'avance qu'avec l'accord de l'auteur.

### Lot 203 — retouches après essai sur téléphone
- Voile (flou) retiré de la fiche ; commit `ea3a12d` poussé sur `dev`, `origin/main` avancé au même commit à la demande de l'auteur.
- Continuité colonie → médaillon ralentie : montée de la fiche et fantôme à `--duree-camera` (700 ms) à l'ouverture ; fermeture inchangée (240 ms). Contrôle 16 du navigateur attend 700 ms.
- Bandeau de la fiche : fond uni `--gelose-milieu` (plus de dégradé plus clair à gauche) ; la lueur du boss est limitée au centre.
- À traiter : saccade de la caméra entre mondes (lot 202), non mesurable hors téléphone ; piste : filtres (flou, grain SVG) dans le plateau mis à l'échelle.
- Saccade de la caméra : essai (retrait des filtres pendant le mouvement) abandonné, l'effet visuel déplaisait ; code retiré. Reste à traiter (lot 202), piste : alléger ou figer les filtres du plateau sans les faire disparaître.
