# Pages de vérification du navigateur

Écrit au ménage du lot 212 (§ 0, 10 décembre 2026). Chaque lot qui ajoute ou retire un contrôle tient ce fichier à jour ; les specs y nomment les contrôles à rejouer (`CLAUDE.md`, rituel, point 3).

**Sortes** : *logique* = le seul cadre 390 × 844 ; *mise en page* = 320 × 640, 390 × 844 et 768 × 1024 (600 × 960 et 1180 × 820 en plus seulement pour le passage à 600 px ou la colonne en paysage) ; *regard* = rien de vérifié automatiquement, à regarder.

**Lancer un seul contrôle** : `?seulement=` existe dans `bestiaire.html`, `progression.html`, `reprise.html`, `vibration.html`, `revelation.html`, `carte-animations.html` (nom exact, avec `&taille=390x844`), `jeu.html` (texte contenu dans le nom, avec `&taille=390`), `carte.html` (numéros séparés par des virgules, `?seulement=16,19,21,23,25`, chacun dans les cadres de sa sorte ; `&taille=390x844` pour un seul cadre), `navigation.html` (`?seulement=26`) et `design.html` (`?seulement=L106-19` pour ceux du lot 106, `?seulement=19` pour les autres). Ces trois derniers depuis le lot 212. Les autres pages se lancent en entier par leur bouton : une spec qui y nomme un contrôle fait ajouter ce paramètre à la page.

**Avant de jouer une page sur un port local où l'appli a été ouverte** : désinscrire son service worker. Ouvrir `jeu.html`, `design.html` et l'appli dans un onglet neuf.

## `stockage.html` — lot 104

Vraie base IndexedDB, base d'essai `microbio-essai-104`. Scénarios de `tests/client/stockage/scenarios.js`.

| N° | Sorte | Objet |
|---|---|---|
| 1 | logique | base neuve : version et magasins |
| 2 | logique | écrire, lire, supprimer, vider |
| 3 | logique | clé composée et préfixe |
| 4 | logique | index composé, préfixe et limite |
| 5 | logique | compter |
| 6 | logique | transaction sur deux magasins |
| 7 | logique | tout ou rien |
| 8 | logique | mode lecture et magasin non listé |
| 9 | logique | mise à niveau avec des données |
| 10 | logique | base plus récente que le code |
| 11 | logique | clé absente ou de type interdit |
| 12 | logique | valeur non copiable |
| 13 | logique | copie des valeurs |
| 14 | logique | attendre une minuterie dans une transaction |
| 15 | logique | migration invalide : refusée avant toute ouverture |

## `contenu.html` — lot 107

Vraie base IndexedDB, base d'essai.

| N° | Sorte | Objet |
|---|---|---|
| 20 | logique | première ouverture : paquet rangé |
| 21 | logique | second chargeur : paquet relu avant tout appel à la source |
| 22 | logique | source qui rejette : paquet gardé |
| 25 | logique | seconde ouverture avec une migration de plus : `base-perimee` |

## `design.html` — lots 105 et 106 (catalogue)

Catalogue du design system (sections à regarder, ajoutées par les lots 105 à 211), puis contrôles automatiques (bouton « Lancer »).

| N° | Sorte | Objet |
|---|---|---|
| catalogue | regard | composants, matières, médaillon, tampon, objets, annonce, cartes de jeu |
| L106 14 | logique | `ouvrirFiche` : montée de 400 ms, voile de 240 ms, fermeture |
| L106 15 | logique | glissement : 20 % lentement revient, 40 % ferme |
| L106 16 | logique | contenu défilé : le geste ne tire pas la fiche |
| L106 17 | logique | Retour : le dialogue se ferme avant la fiche |
| L106 18 | logique | dialogue piste B : scotch tourné et centré, danger sans fond |
| L106 19 | logique | séquence passable : un toucher saute à la fin |
| 16 | logique | dialogue : rôles, libellés et focus |
| 17 | logique | Tab et Maj+Tab restent dans le dialogue |
| 18 | logique | Échap = secondaire, le focus revient |
| 19 | logique | toucher sur le voile |
| 20 | logique | deux dialogues : un seul à la fois |
| 21 | logique | fiche |
| 22 | logique | `installerMatieres` deux fois : un seul svg |

## `navigation.html` — lot 106

| N° | Sorte | Objet |
|---|---|---|
| 21 | logique | quatre entrées, page courante, titre de Profil |
| 22 | logique | Carte → Profil → Modes, puis Retour → Carte |
| 23 | logique | bandeaux sur la carte : ouverture, toucher, focus, étoiles |
| 24 | logique | Profil : ligne d'installation, invitation, ordre des lignes |
| 25 | logique | entrée ajoutée puis retirée |
| 26 | logique | écran enfant : bandeaux retirés, Retour, « garder » |

## `grands-ecrans.html` — lot 109

Monte `grands-ecrans-appli.html` (l'appli avec des mesures d'écran simulées) dans quatre cadres (390, 600, 768 × 1024, 1180 × 820), plus 820 × 1180 pour le 16.

| N° | Sorte | Objet |
|---|---|---|
| 9 | mise en page | colonne : largeur et centrage, ombre |
| 10 | mise en page | fond de page |
| 11 | mise en page | mise en page des écrans dans la colonne |
| 12 | mise en page | fiche et voile |
| 13 | mise en page | dialogue |
| 14 | logique | orientation |
| 16 | mise en page | colonne en portrait à 820 × 1180 : pleine largeur, bandeaux compris |

Le 15 (relancer `design.html` et `navigation.html` à 390 et 1180 px) est retiré au lot 212.

## `carte.html` — lot 202

États fictifs de `carte-etats.js` ; `?cadre=<état>` montre la carte seule (`&reduit=1`, `?sans=` et `?avec=` : essais de saccade sur téléphone).

| N° | Sorte | Objet |
|---|---|---|
| 16 | mise en page | vue zoomée : monde à ouvrir, taille et centrage de la boîte |
| 17 | mise en page | zones touchables des points |
| 18 | logique | glissement : défilement natif aimanté, changement de monde |
| 19 | mise en page | pile : boîtes, résumés, pincement |
| 20 | logique | bandeaux : toucher la paillasse bascule les barres |
| 21 | logique | toucher un point : annonce d'un niveau fermé, action d'un niveau ouvert |
| 22 | logique | titre et total d'étoiles |
| 23 | logique | états fictifs : dessins, ondes, couvercles, or, « Jouer », mode test |
| 24 | mise en page | douze niveaux et son boss : strie retournée au rang pair |
| 25 | logique | mouvement réduit : plus d'ondes, plateau sans transition, fondus courts |
| 26 | mise en page | redimensionnement : monde gardé et centré |

Les contrôles 16 à 22 tournent dans les cinq cadres pour l'état choisi (avec `?seulement=`, dans les cadres de leur sorte) ; 23 à 26 à 390 × 844. Le 27 (« lots précédents : à relancer ») est retiré au lot 212.

## `fiche.html` — lot 203

États de `fiche-etats.js` ; contrôles dans `fiche-controles.js`.

| N° | Sorte | Objet |
|---|---|---|
| 15 | mise en page | ouverture |
| 16 | mise en page | continuité du point vers le médaillon |
| 17 | mise en page | sans continuité |
| 18 | logique | fermeture |
| 19 | logique | Jouer |
| 20 | logique | niveaux (états de la fiche) |
| 21 | mise en page | boss |
| 22 | logique | focus |
| 23 | logique | geste mimé |
| 24 | mise en page | mise en page |
| 25 | logique | mouvement réduit |

## `jeu.html` — lots 204 à 206

États de `jeu-etats.js` ; contrôles dans `jeu-controles.js` (swipe et QCU) et `jeu-controles-tri.js` (Tri). Pages d'essai sans contrôle : `jeu-telephone.html` (liens par état pour l'iPhone), `jeu-mesure.html` (images par seconde).

| N° | Sorte | Objet |
|---|---|---|
| 17 | mise en page | lancement |
| 18 | logique | geste validé (2, 4, 5 directions) |
| 19 | mise en page | geste trop court |
| 20 | logique | vitesse |
| 21 | mise en page | allumage et rotation |
| 22 | logique | boutons et clavier ; glissement sans relâcher |
| 22 | mise en page | cinq directions : cases et recouvrement ; étiquettes devant la carte |
| 23 | mise en page | juste |
| 24 | mise en page | faux |
| 25 | logique | sortie |
| 26 | logique | fin ; geste du swipe inchangé |
| 27 | logique | pause |
| 28 | logique | question écartée |
| 29 | mise en page | mise en page (six états) |
| 30 | mise en page | mouvement réduit |
| 31 | logique | événements |
| QCU 14 | mise en page | lancement |
| QCU 15 | logique | réponse juste (2, 4, 5 choix) |
| QCU 16 | logique | réponse fausse |
| QCU 17 | logique | une seule réponse |
| QCU 18 | logique | clavier |
| QCU 19 | logique | tirage (boss) |
| QCU 20 | logique | niveaux mixtes ; QCU puis swipe |
| QCU 21 | logique | questions écartées ; sans clé |
| QCU 22 | mise en page | mise en page (huit états) |
| QCU 24 | logique | mouvement réduit |
| QCU 25 | logique | pause et sortie |
| QCU 26 | logique | geste immobile en mouvement réduit ; geste mimé |
| QCU 27 | logique | QCM : réponse juste |
| QCU 28 | logique | réponse fausse, temps de lecture puis un appui |
| Tri 1 | logique | lancement |
| Tri 2 | logique | glisser |
| Tri 3 | logique | toucher |
| Tri 5 | logique | valider |
| Tri 6 | logique | tout juste |
| Tri 7 | logique | partiel |
| Tri 8 | logique | aspects (Petri, tubes) |
| Tri 10 | logique | questions écartées ; sans clé Tri |
| Tri 11 | mise en page | mise en page (cinq états) |
| Tri 14 | logique | geste mimé |

Échecs connus antérieurs au lot 209 : 24 (cinq cadres), QCU 16, QCU 22 « choix longs » à 320 × 640 (voir `PROGRESS.md`).

## `fin.html` — lot 207

**N'existe pas** : les pages de contrôle du lot 207 n'ont jamais été écrites (`PROGRESS.md`, « Reste »). Les contrôles « Fin 15 » et « Fin 17 » cités par la spec 212 ne sont pas jouables.

## `progression.html` — lot 208

| N° | Sorte | Objet |
|---|---|---|
| P1 | logique | premier lancement |
| P2 | logique | un niveau réussi ouvre le suivant |
| P3 | logique | boss : étoiles |
| P4 | logique | boss réussi : monde suivant, carte posée dessus |
| P5 | logique | monde maîtrisé |
| P6 | logique | niveau sans question : sauté |
| P7 | logique | monde invisible : sauté, puis revenu |
| P8 | logique | mode test : rien |
| P9 | logique | dépôt IndexedDB réel (base d'essai) |

## `reprise.html` — lot 209

| N° | Sorte | Objet |
|---|---|---|
| R1 | logique | dépôt IndexedDB réel, base d'essai |
| R2 | mise en page | intercalaire de reprise |
| R3 | logique | « Continuer », jouer jusqu'au bout |
| R4 | logique | « Quitter » sur l'intercalaire |

## `bestiaire.html` — lot 210

| N° | Sorte | Objet |
|---|---|---|
| B1 | mise en page | étagères, état partiel |
| B2 | mise en page | noms longs, état plein : étiquettes |
| B3 | logique | fiole pleine : fiche, puis Retour |
| B4 | logique | fiole vide : pas un bouton, hors du Tab |
| B5 | logique | partie réelle sur NIV-0003 : la Collection se met à jour |
| B6 | logique | la même partie en mode test : rien ne change |
| B7 | mise en page | fiche d'un niveau : lien, petite étagère, fiche directe |
| B8 | mise en page | fiche d'une espèce, planche des dessins, mouvement réduit |
| B9 | logique | configuration retirée : écran vide |
| B10 | logique | nom de famille connu par un titre |

## `revelation.html` — lot 211

| N° | Sorte | Objet |
|---|---|---|
| R1 | mise en page | carte : révélation identique à un niveau normal (verrouillée, puis ouverte) |
| R2 | mise en page | fiche d'une révélation jamais jouée |
| R3 | logique | partie jouée jusqu'au bout : bouton, feuille, Retour |
| R4 | logique | partie quittée avant la fin : pas d'écran de fin, pas de lien |
| R5 | logique | révélation jouée : « Revoir la nuance » sur la fiche |
| R6 | mise en page | écran de fin : place du bouton ; niveau normal sans bouton |
| R7 | logique | invitation demandée : attend la fermeture de la feuille |
| R8 | logique | mode test : lien sans jouer, deux nuances, bouton, rien d'enregistré |
| R9 | logique | feuille de la nuance dans le cadre |

## `carte-animations.html` — lot 212

Situations fictives de `tests/client/carte/situations-animations.js` (premier, trois, rejoue, rien, boss, boss-dernier, maitrise-boss, maitrise-rejoue, test). `?situation=<nom>` montre la carte seule qui joue toute seule (bouton « Rejouer », `&reduit=1`), pour regarder.

| N° | Sorte | Objet |
|---|---|---|
| A1 | logique | `premier` : débuts (colonie 0, étoile 300, strie 700, point suivant 1 300), annonce, fin avant 2 500 ms, aucun fantôme |
| A2 | mise en page | `premier` et `trois` à 800 ms et à la fin : rien hors de la gélose, colonie et étoiles à leur place, strie arrêtée sur le point suivant |
| A3 | logique | `rejoue` : deux étoiles de gauche à droite, ni annonce ni strie |
| A4 | logique | `rien` et `test` : aucune animation, aucune annonce |
| A5 | logique | `boss` : bouclier, annonce, caméra sur le monde 2, couvercle ; monde 2 ouvert avec ses ondes |
| A6 | mise en page | `boss` : départ du couvercle dans la colonne ; plus de couvercle ni de ruban |
| A7 | logique | `maitrise-boss` : reflets à 0, annonces, descente à 1 200, fin vers 2 400 ; `boss-dernier` : « Boss réussi », pas de descente |
| A8 | mise en page | `maitrise-rejoue` : colonies en or, calque du reflet à la taille et à la forme de chaque colonie |
| A9 | logique | toucher à 500 ms : état final, une annonce, la fiche s'ouvre ; glissement pendant la descente : la caméra suit le doigt |
| A10 | logique | `&reduit=1` : état final tout de suite pour chaque situation, seule la dernière annonce |
| A11 | logique | fantômes et calques : `aria-hidden`, `inert`, pas de focus, le toucher passe dessous |

## Appli entière avec les paquets locaux — lot 214

Pas de page : l'appli elle-même, servie localement (`http://localhost:<port>/`), à 390 × 844, données du site effacées. **Seulement si `contenu-local/` n'existe pas au début** (sinon ces contrôles reviennent à l'auteur : la session n'ouvre ni ne modifie ce dossier). Classeur de vérification : `node tests/outils/ecrire-classeur-fictif.js`. À la fin, `contenu-local/` n'existe plus et `git status` est propre. Tout autre passage dans l'appli entière, de tout lot, se fait avec `?contenu=fictif`.

| N° | Sorte | Objet |
|---|---|---|
| L1 | logique | sans `contenu-local/` : jeu fictif ; console : au plus l'échec du chargement du module local |
| L2 | logique | classeur de vérification, outil → sortie 0 ; rechargement : « Monde local 1 », magasin `contenu` à la version de l'outil |
| L3 | logique | `?contenu=fictif` : jeu fictif, aucune demande de `paquets-locaux.js` |
| L4 | logique | mode test : « Monde local 2 · invisible » ; paquet « admin » local (questions non servies et motifs) |
| L5 | logique | outil relancé : version plus grande ; rechargement : magasin `contenu` à la nouvelle version |
| L6 | logique | `etoiles.seuil_2` vidé → sortie 1 ; `paquets-locaux.js` inchangé ; rapport `reglage_invalide` ; l'appli garde la version de L5 |
| L7 | logique | `contenu-local/` supprimé, données effacées : jeu fictif |

## `vibration.html` — lot 215

Boutons « Avec vibration », « Sans vibration » et « Émettre une réponse fausse » ; `?seulement=V4`, `&taille=390x844`, `?auto=1` pour tout lancer. Les contrôles se jouent dans l'ordre V3, V1, V2, V4, V5, V6 (« sans vibration » ne pose aucune lame, il passe donc d'abord).

| N° | Sorte | Objet |
|---|---|---|
| V1 | mise en page | « Avec vibration » : lame activée, dernière de Profil, texte dans la lame |
| V2 | mise en page | après un appui : lame désactivée, même lame |
| V3 | logique | « Sans vibration » : aucune lame de vibration |
| V4 | logique | réponse fausse → un appel `vibrate(30)` ; bascule ; second appui |
| V5 | logique | focus gardé sur la lame après Entrée ou Espace (clic natif du bouton) |
| V6 | logique | console : aucune erreur |

## `compte.html` — lots 303 et 304

Écrans du compte réels, doublure de Carnet Réa, doublure de `navigator.credentials`, stockage d'essai en mémoire (jamais les vraies clés `cr:`) ; `?seulement=C4`, `&taille=390x844`, `?auto=1` pour tout lancer. **Service worker à désinscrire** avant (sinon la page répond l'accueil). C11 appelle le serveur de test avec la vraie session du navigateur, s'il y en a une, et affiche l'`ID compte`. C10 monte Profil une seule fois : ses trois cadres reprennent la même mise en place.

| N° | Sorte | Objet |
|---|---|---|
| C1 | mise en page | connexion : logo, titre, champs de 44 px à 16 px, bouton, liens, rien ne déborde |
| C2 | mise en page | mot de passe provisoire |
| C3 | mise en page | verrou « Bonjour Prénom fictif » |
| C4 | logique | champs vides ; réussite : l'écran se retire, `connexion`, second temps |
| C5 | logique | refus : message tel quel, mot de passe vidé, focus ; réseau coupé |
| C6 | logique | `mustChange` : écran, `pasIdentiques`, changement |
| C7 | logique | ordre au clavier, Entrée, calque inerte |
| C8 | logique | verrou : tentative silencieuse réussie, refusée, appui raté |
| C9 | logique | proposition une fois, « Plus tard », « Activer » |
| C10 | mise en page | Profil : « Compte » en tête, ligne du verrou (deux états) |
| C11 | logique | serveur de test, vraie session : `profil` ok, `ID compte` affiché |
| C12 | logique | console : aucune erreur, aucun secret |
| I1 | mise en page | connexion avec `lienInscription` (lot 304) |
| I2 | mise en page | formulaire d'inscription : prénom et nom côte à côte dès 600 px, listes, notice, défilement (quatre cadres, dont 600 × 960) |
| I3 | mise en page | « Chargement… », « inscriptions fermées », « pas de réseau » |
| I4 | logique | `pub` sans `inscriptionAutonome` → fermées ; réseau coupé → `Réessayer` relance `pub` |
| I5 | logique | chaque contrôle du § 6.3 : texte, focus, aucun `register` |
| I6 | logique | refus de Carnet Réa (mots de passe vidés, autres champs gardés) ; double toucher ; hors ligne |
| I7 | logique | succès : « Compte créé », puis proposition du verrou ; jamais deux dialogues ; ordre au clavier |
| I8 | mise en page | dialogue « Compte créé » |
| I9 | logique | vrai module d'appel : `pub` du vrai Carnet Réa, jamais `register` (lancé par l'auteur ; sauté sans réseau) |

