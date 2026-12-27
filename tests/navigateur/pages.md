# Pages de vérification du navigateur

Écrit au ménage du lot 212 (§ 0, 10 décembre 2026). Chaque lot qui ajoute ou retire un contrôle tient ce fichier à jour ; les specs y nomment les contrôles à rejouer (`CLAUDE.md`, rituel, point 3).

**Sortes** : *logique* = le seul cadre 390 × 844 ; *mise en page* = 320 × 640, 390 × 844 et 768 × 1024 (600 × 960 et 1180 × 820 en plus seulement pour le passage à 600 px ou la colonne en paysage) ; *regard* = rien de vérifié automatiquement, à regarder.

**Passage dans l'appli entière** (lot 307) : toujours avec `?contenu=fictif`, sur une adresse locale. Sans le paramètre, l'appli joue le contenu réel du serveur de test : seul l'auteur fait ce passage.

**Lancer un seul contrôle** : `?seulement=` existe dans `bestiaire.html`, `progression.html`, `reprise.html`, `vibration.html`, `revelation.html`, `carte-animations.html` (nom exact, avec `&taille=390x844`), `jeu.html` (texte contenu dans le nom, avec `&taille=390`), `contenu.html` (`?seulement=K3`, numéro exact ; `&taille=390x844` pour K5), `carte.html` (numéros séparés par des virgules, `?seulement=16,19,21,23,25`, chacun dans les cadres de sa sorte ; `&taille=390x844` pour un seul cadre), `fiche.html` (numéros séparés par des virgules, `?seulement=24`, `&taille=390x844` ; depuis le lot 216), `style.html` (`?seulement=ST4`, `&taille=390x844`), `navigation.html` (`?seulement=26`) et `design.html` (`?seulement=L106-19` pour ceux du lot 106, `?seulement=19` pour les autres). Ces trois derniers depuis le lot 212. Les autres pages se lancent en entier par leur bouton : une spec qui y nomme un contrôle fait ajouter ce paramètre à la page.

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

## `contenu.html` — lots 107 et 307

Vraie base IndexedDB, base d'essai `microbio-essai-307`. `?seulement=K3` (numéro exact), `&taille=390x844` pour K5.

| N° | Sorte | Objet |
|---|---|---|
| 20 | logique | première ouverture : paquet rangé |
| 21 | logique | second chargeur : paquet relu avant tout appel à la source |
| 22 | logique | source qui rejette : paquet gardé |
| 25 | logique | seconde ouverture avec une migration de plus : `base-perimee` |
| K1 | logique | enregistrement `internes` d'origine `fictif` : paquet du serveur rangé à l'origine `serveur`, effacement puis rechargement une fois |
| K2 | logique | garde fausse : `en_attente`, base à la nouvelle version, paquet en cours inchangé ; garde vraie et `reprendre()` : appliqué |
| K3 | logique | enregistrement `admin` de `compte-B` : supprimé de la vraie base après `pret` |
| K4 | logique | `droit_refuse` à `charger('admin')` : enregistrement `admin` supprimé |
| K5 | mise en page | message sans contenu sur `--paillasse`, trois états, 320 × 640, 390 × 844, 768 × 1024 |
| K6 | logique | « Réessayer » : clavier, toucher, désactivé pendant le chargement, message disparu au succès |
| K7 | logique | vrai module d'appel et serveur de test, session de l'auteur requise (sinon « SAUTÉ ») |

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

États de `fiche-etats.js` ; contrôles dans `fiche-controles.js`. `?seulement=24` lance ce contrôle seul (lot 216).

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

## `style.html` — lot 216

Quinze mondes fictifs de cinq niveaux, Profil et `demarrerStyle` avec un dépôt en mémoire. `?seulement=ST4`, `&taille=390x844`, `?auto=1` pour tout lancer ; captures : `?cadre=pile|zoom|menu&style=serieux|cartoon` (`&monde=8` : monde centré). Les recouvrements se mesurent sur le contour réel des dessins, pas sur leur rectangle.

| N° | Sorte | Objet |
|---|---|---|
| ST1 | mise en page | pile, chaque style : places et tailles des quinze objets ; cartoon : aucun résumé ni scotch recouvert, rien hors de la colonne |
| ST2 | mise en page | vue zoomée, chaque style : objet visible à gauche de la boîte, aucun point ni scotch recouvert |
| ST3 | mise en page | menu : cartes de même taille, aperçus dans leur case, textes entiers, « Fermer » atteignable |
| ST4 | logique | changement de style au monde 8 (pile, puis zoom) : objets changés, vue, monde et défilement gardés |
| ST5 | logique | Profil : lame, menu, `aria-pressed`, ligne dans le dépôt, menu toujours ouvert |
| ST6 | logique | focus : lame → menu → carte → Échap → lame ; Entrée et Espace imités par le clic natif du bouton |
| ST7 | logique | fiche d'un niveau : objet du style en cours |
| ST8 | logique | console sans erreur ; symboles des fioles inchangés |

## `etat.html` — lot 310

Vraies progression, carte animée et bestiaire dans un cadre de 390 × 844, base d'essai `microbio-essai-310` (supprimée avant et après) ; synchroniseur, garde et origine en doublures. `?seulement=E3`, `?auto=1` pour tout lancer (une trentaine de secondes, dont E3 presque tout).

| N° | Sorte | Objet |
|---|---|---|
| E1 | logique | base vide, deux niveaux réussis au serveur : la carte les montre, encore après rechargement |
| E2 | logique | 3 étoiles ici, 2 au serveur : 3 étoiles gardées |
| E3 | logique | rien pendant une partie ; après, l'animation de la carte est la même qu'avec un seul téléphone, que la réponse arrive avant ou pendant l'animation |
| E4 | logique | rencontres reçues avant le paquet, puis paquet chargé : fioles pleines, niveaux joués |

## `signalement.html` — lot 311

Vrais jeu, écran de fin, revue et formulaire dans un cadre ; synchroniseur, origine du contenu et compte en doublures. `?seulement=G3`, `&taille=320`, `?auto=1`. Environ deux minutes en entier.

| N° | Sorte | Objet |
|---|---|---|
| G1 | logique | QCU, bandeau déplié : le lien ouvre la fiche sans mener à la suite ; taper dans le formulaire non plus ; Annuler, puis un appui → suite |
| G2 | logique | Envoyer : annonce, « Signalé », un signalement en file, un envoi |
| G3 | logique | Swipe, bandeau compact : pas de geste, carte suivante inerte, temps arrêté, aucune touche ; dernière question : la fin toute seule attend la fiche |
| G4 | logique | Revue : un lien par entrée, un seul formulaire à la fois ; question déjà signalée, au re-test et dans la revue |
| G5 | logique | Mode test, jeu fictif, sans compte : aucun lien |
| G6 | mise en page | Lien sous « Faux », bonne réponse jamais coupée, hauteur de la tête inchangée, zone ≥ 44 px ; fiche et revue sans débordement |
| G7 | logique | Retour et Échap ferment la fiche, pas la partie ; une seule reprise |

## `arrivee.html` — lot 312

Vrais écrans de l'arrivée sur le calque du compte ; serveur, préférences et Profil en doublure ; pseudos fictifs. `?seulement=A6`, `&taille=390x844`, `?auto=1` pour tout lancer, `?etat=notice|changee|refus|classement|erreurPseudo|horsLigne|profil|ficheClassement|ficheNotice` pour un écran seul. Les fiches de Profil s'ouvrent sur la page entière : **pour A9, régler la fenêtre à la taille voulue** (320 × 640, 390 × 844, 768 × 1024). Service worker à désinscrire avant.

| N° | Sorte | Objet |
|---|---|---|
| A1 | mise en page | notice entière, le calque défile à 320 × 640 |
| A2 | mise en page | classement, aide et message d'erreur |
| A3 | mise en page | refus et « horsLigne » |
| A4 | logique | « J'accepte » une seule fois, focus sur le titre, échec |
| A5 | logique | « Je refuse », « Relire la notice », « Me déconnecter » |
| A6 | logique | pseudo invalide, pris, valide ; « Ne pas apparaître » |
| A7 | logique | notice plus récente : notice seule |
| A8 | logique | réseau coupé, « Réessayer » |
| A9 | mise en page | Profil : deux lignes et deux fiches |
| A10 | logique | ordre au clavier, Entrée, calque inerte, console |

## `evaluation.html` — lot 313

Vraie appli dans un cadre, vrais déroulement, pages et écran de jeu, niveau de test fictif des quatre mécaniques ; serveur et compte en doublures ; base d'essai `microbio-essai-313` (la base de l'appli n'est pas ouverte). `?seulement=V6`, `&taille=390`, `?auto=1` pour tout lancer (quelques minutes). Les listes en haut de page ouvrent un cas à la main.

| N° | Sorte | Objet |
|---|---|---|
| V1 | mise en page | introductions du pré-test, du post-test et du post-test en retard |
| V2 | mise en page | attente, erreur, hors ligne, envoi raté |
| V3 | mise en page | fin du pré-test ; fin du post-test et ses deux scores |
| V4 | logique | test entier : ni bandeau, ni marque, ni secousse ; `reponsesProposees` juste |
| V5 | logique | aucun événement du jeu ; `file`, `reprise`, `progression`, `bestiaire` inchangés |
| V6 | logique | croix, rechargement, « Reprendre » à la bonne question |
| V7 | logique | Retour et clavier, page bloquante et non bloquante |
| V8 | logique | envoi coupé puis rétabli : une seule partie |
| V9 | logique | partie en attente : le test d'abord, la partie ensuite |
| V10 | logique | post-test reçu pendant une partie : affiché sur la carte ; ligne de Profil |

## `export.html` — lot 314

Profil monté par `afficherLaNavigation`, ligne « Admin » par `demarrerModeTest` avec une doublure du serveur, données fictives. `?seulement=X2`, `&taille=390x844`, `?auto=1` pour tout lancer.

| N° | Sorte | Objet |
|---|---|---|
| X3 | logique | chaque entrée de l'écran Admin suit son droit |
| X1 | mise en page | sous-menu d'Admin ; départ, attente, erreur, vide sans débordement |
| X2 | mise en page | prêt à quatre groupes : tout se lit en défilant |
| X4 | logique | erreur, « Réessayer », prêt ; focus sur « Télécharger » ; `droit_refuse` sans bouton |
| X5 | logique | nom du fichier, cinq fichiers relus dans l'archive ; second appui sans appel |
| X6 | logique | la croix et le Retour ramènent à Admin ; fermé pendant l'attente : rien ; console sans erreur |

## `outils.html` — lots 315 et 316

Vraie navigation et vrai jeu dans un cadre, paquet « admin » fictif, origine du contenu forcée à `serveur` par une doublure, serveur en doublure (aucune demande ne part). `?seulement=O4`, `&taille=390`, `?auto=1`. `?cadre=deux` (ou `qcu4`, `qcm`, `triLames`) ouvre l'appli d'essai seule, avec le choix de la réponse du serveur en bas. Lancer dans un onglet neuf : les retours de l'appli d'essai partagent l'historique de l'onglet.

| N° | Sorte | Objet |
|---|---|---|
| O1 | mise en page | bannière avec ses deux boutons ; liste des outils |
| O2 | mise en page | « Corriger la rédaction » pour un QCU, un QCM, un Tri et un swipe ; erreur de saisie, envoi en cours, échec |
| O3 | mise en page | dialogue d'archivage avec un boss qui ferme ; fiche d'un niveau et ses lignes touchables |
| O4 | logique | QCU raté, outils ouverts : taper ne mène pas à la suite ; fermer puis toucher |
| O5 | logique | Entrée sur « Outils » : la fiche s'ouvre, la question ne change pas |
| O6 | logique | dernière réponse juste puis fausse : la fin (ou le re-test) attend la fermeture ; Retour ensuite |
| O7 | logique | swipe : corriger la question précédente ne change pas la carte en jeu |
| O8 | logique | correction enregistrée, « Rejouer » : nouveau texte ; bannière à jour ; carte redessinée |
| O9 | logique | archiver puis rétablir, aussi depuis la fiche ; question écartée corrigée → jouable |
| O10 | logique | « Quitter » avec la fiche ouverte : ni fiche ni voile ; magasins inchangés |
| O11 | mise en page | « Valider » : swipe sans source, QCU à longue explication, Tri à huit faits ; bouton |
| O12 | mise en page | « Corriger la réponse » : liste, autre valeur et sa note, choix du fait, dialogue avec toutes ses phrases |
| O13 | mise en page | ligne « validée », encadré d'échec, envoi en cours |
| O14 | logique | fin de niveau, tout valider à la suite : chaque écran en haut ; annonce ; fiche fermée |
| O15 | logique | serveur lent : suivante tout de suite ; une demande à la fois ; échec |
| O16 | logique | Tri à huit faits : le bouton est hors écran à l'ouverture et s'atteint en faisant défiler |
| O17 | logique | valeur corrigée, « Rejouer » : nouvelle réponse ; bannière à jour |
| O18 | logique | « Quitter » pendant une validation : carte normale ; magasins inchangés |

États du lot 316 pour `?cadre=` : `aValider`, `sansSource`, `qcuAValider`, `tri8`, `dialogueComplet`.

## `sauvegardes.html` — lot 317

Vrai écran Admin ouvert depuis Profil, serveur en doublure, données fictives. `?seulement=U3`, `&taille=390x844`, `?auto=1` pour tout lancer ; `?etat=rappel` ouvre un seul état (normal, rappel, erreur et rappel, jamais, refus, hors ligne).

| N° | Sorte | Objet |
|---|---|---|
| U1 | mise en page | six états : rien ne déborde |
| U2 | logique | réponse lente : « Entrer en mode test » marche avant ; rien ne se déplace au-dessus du bloc |
| U3 | logique | « C'est fait » : annuler, échec, réussite ; alerte gardée ; annonces dans la largeur |
| U4 | logique | fermé pendant l'attente puis rouvert : nouvel état ; console sans erreur |
