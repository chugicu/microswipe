# Design system et système de mouvement — MicroSwipe

Phase 0, lot 3 (conversation C, 16 et 17 novembre 2026, Opus 5.5). Complète le briefing (§ 6) et le plan de développement (§ 8).

**Mise à jour du 17 novembre, conversation de remise à jour** : logo fourni (§ 9.14 ; décisions 1 et 2) ; spec 102 amendée (§ 3.8) ; monde maîtrisé calculé par la spec 208 (§ 10.4) ; points du § 15 mis à jour.

**Mise à jour du 17 novembre** : la maquette a été retravaillée avec l'auteur (planches « B + D », E1, E2 et E3 de la toile). Les décisions de cette suite sont au § 0 bis ; elles remplacent, là où elles le contredisent, ce qui avait été écrit le 16 novembre. La toile est la **référence visuelle** des lots 202, 203, 212 et suivants ; ce document en est la **règle** : en cas d'écart, ce document l'emporte. Les finitions (alignements, rythmes) se règlent sur l'appli réelle, lot par lot.

**Mise à jour du 3 décembre 2026** (conversation de spec du lot 106, Opus 5.5) : habillage du dialogue (§ 9.11, planche G2 de la toile), bouton de danger (§ 9.1), barre du haut hors de la carte (§ 9.2), navigation (§ 9.3), carte d'invitation (§ 9.13), lames de microscope (§ 9.20), onglets hors de la carte (§ 10 bis), glissement de la fiche (§ 7.2), changements d'écran et bouton Retour (§ 7.6) ; écarts relevés par la spec 105 alignés (index des lots, point 79 : § 3.4, § 3.6, § 3.10, § 4.1, § 4.2, § 5.4, § 6.3, § 7.1) ; valeurs prises dans la toile rassemblées au § 16. Les décisions sont au § 0 ter.

**Mise à jour du 6 décembre 2026** (décision de l'auteur, Opus 5.5) : **grands écrans** (décision 50). La colonne fixe de 480 px cède à une colonne qui s'élargit jusqu'à 768 px, avec deux mises en page, compacte et large, une carte qui suit la largeur et une tablette jouable dans les deux orientations (§ 5.5). Mis à jour en conséquence : § 5.4, § 7.4, § 9.8, § 9.20, § 10.1, § 14.1, § 14.2, § 15 et le tableau « Ce que les lots en tirent ». **Le même jour, avec la spec 109** : écran « Tourne ton téléphone » tranché (décision 51 ; § 5.4, § 5.5), § 15 (points 15 et 16) et tableau « Ce que les lots en tirent » mis à jour.

**Amendé le 6 décembre 2026 (lot 109, retour d'essai)** : après essai de l'auteur sur sa Galaxy Tab S9 FE et son iPhone, pendant le codage du lot 109 : **en portrait, la colonne n'a pas de plafond** et prend toute la largeur de la fenêtre ; le plafond de 768 px ne vaut qu'en paysage (décision 50, § 5.4, § 5.5, tableau « Ce que les lots en tirent ») ; **l'écran d'ouverture a un plan**, `--plan-accueil` = 1 (§ 5.4).

**Mise à jour du 7 décembre 2026** (spec 202, Opus 5.5 ; index des lots, point 99) : décisions de l'auteur sur la carte (décisions 52 à 55, § 0 ter) : **strie organique** (§ 10.3), **carte « tout ouverte »** jusqu'au lot 208 (§ 10.2), **« Monde N » = rang affiché** (§ 10.2), **quinze objets de paillasse** choisis par la colonne `Ordre` du monde (§ 9.18, qui remplace la liste de sept). Alignés sur la spec 202 : angle du scotch de la boîte (§ 3.11), taille de la pastille d'état (§ 9.6), longueur de l'annonce (§ 9.9), libellés de la carte (§ 10.4), carte du mode test (§ 12.3). § 15 (points 10, 17 et 18), tableau « Ce que les lots en tirent » et § 16 mis à jour.

**Mise à jour du 9 décembre 2026** (conversation de remise à jour, Opus 5.5 ; index des lots, points 100 à 106) : alignement sur les specs 203 à 206 et sur le code des lots 203 à 206, retouché à la demande de l'auteur. Décisions 56 à 65 (§ 0 ter) : focus sur la paillasse sombre, écrans de jeu sans maquette préalable, correction en campagne et en classé, apparence sombre du jeu, carte de swipe et boutons de direction, bandeau « Faux » qui ne bloque pas, QCU et QCM, aspects des choix, Tri, réponse fausse en fondu. Mis à jour : § 0 (décision 1), § 3.9, § 3.13 (nouveau), § 6.8, § 7.4, § 7.5, § 8, § 9.4, § 9.15, § 9.16, § 9.19, § 10.6, § 11.1, § 11.3, § 14.1, § 15 (points 6, 7 et 14 fermés ; points 19 à 22), tableau « Ce que les lots en tirent » et § 16.

**Mise à jour du 24 décembre 2026** (spec 216 ; index des lots, point 120) : objets de paillasse en deux styles, sérieux et cartoon (§ 9.18), jetons `--cartoon-*` (§ 3.14), ligne de Profil et icône `style` (§ 10 bis).

**Mise à jour du 26 décembre 2026** (spec 311 ; index des lots, point 118) : lien « Signaler » du bandeau « Faux » (§ 7.5, § 14.1), formulaire de signalement (§ 9.12).

**Ce que ce document fixe** : couleurs, typographie, espacements, rayons, ombres, durées et courbes d'animation, composants, et les écrans du mode test, du boss verrouillé et de l'espace Admin. Tout écran de l'appli prend ses valeurs ici. Une valeur visuelle absente de ce document ne s'invente pas dans un lot : Claude s'arrête et demande.

**Pas de code ici.** Les noms de variables (`--bleu`…) sont des noms à reprendre tels quels au lot 105 ; leur écriture en CSS relève de ce lot.

**Aucun contenu médical** : ce document peut être copié tel quel dans `docs/design-system.md`. Les exemples de textes utilisent des nombres et des identifiants fictifs.

---

## 0. Décisions de l'auteur (16 novembre 2026)

Questions posées après l'audit de la maquette ; réponses de l'auteur.

| # | Question | Décision |
|---|---|---|
| 1 | Fond clair ou sombre | **Clair**, celui de la maquette. Pas de mode sombre au lancement. ~~Le logo garde sa pastille noire.~~ Précisée le 17 novembre (décisions 18 et 31) ; logo MicroSwipe sans pastille, sur fond crème (§ 9.14, mis à jour le 17 novembre). **Exception du 7 décembre** : l'apparence sombre de l'écran de jeu, en alternative (décision 59). |
| 2 | Logo | ~~**Pas encore fourni.**~~ **Fourni le 17 novembre** (logo MicroSwipe, fond crème) : écran d'ouverture sur `#FFE9B0`, logo sans pastille dans la barre du haut (§ 9.14). |
| 3 | Monde fermé | Texte du couvercle : « Réussis le boss du monde précédent pour l'ouvrir. » Aucune jauge d'étoiles sur un monde. |
| 4 | Boss verrouillé | Un toucher ouvre sa fiche, avec la liste de ce qui manque (§ 11). Raison de données : « Ce boss n'est pas encore prêt. » pour l'interne ; le code n'apparaît qu'en mode test. |
| 5 | Niveau verrouillé touché | Bulle « Réussis le niveau précédent ». |
| 6 | Monde maîtrisé | **Boss réussi et 3 étoiles à tous les niveaux du monde.** Colonies dorées. |
| 7 | Après le boss | Bouclier doré et meilleur score en %, **sans étoiles**. Annonce « Boss réussi · le monde N s'ouvre ». |
| 8 | Mécanique affichée | **La mécanique n'apparaît que sur la fiche du niveau** (la puce), jamais dans la boîte de Pétri. L'aspect d'une colonie ne dépend plus de la mécanique (§ 10.3). Libellés : Swipe, QCM, Intrus, Tri, Révélation, Boss, en bleu, orange ou gris, sans violet. **La liste est ouverte** : une mécanique ajoutée plus tard reçoit sa ligne dans la table du § 9.4, et une mécanique inconnue s'affiche sous un libellé générique sans rien casser. **Remplacée le 17 novembre par la décision 26** (§ 0 bis). |
| 9 | Durée sur la fiche | « N questions » seulement, sans durée. |
| 10 | Fiches espèces | Bouton « Revoir les fiches espèces » gardé, masqué tant que le niveau ne mène à aucune fiche débloquée. |
| 11 | Juste / faux | **Le vert et le rouge sont permis pour le retour juste / faux**, toujours avec une icône, une forme et un mouvement (jamais la couleur seule). L'interdit du vert, du rouge, du rose et du violet ne vise que **les dessins de bactéries**. |
| 12 | Fond des écrans de jeu | Neutre, **jamais la gélose du monde**. |
| 13 | Milieux des mondes 4 à 12 | **Fournis par l'auteur.** Ce document fixe les clés des mondes 1 à 3 et une clé de secours (§ 3.8). |
| 14 | Textes du mode test | Ceux de la spec 213, § 6.4, **confirmés**. Bannière orange foncé, en haut. |
| 15 | Outils de correction | Bouton « Outils » dans la bannière, qui ouvre une fiche d'actions. Textes confirmés : « Cette correction touche N questions. Elles sortent du jeu des internes jusqu'à validation. » et « Valider · <source>, p. <page> ». |
| 16 | Import annuel et recalcul | ~~Écrans pensés pour l'**ordinateur**, encore utilisables sur téléphone.~~ **Remplacée le 26 décembre** (spec 501) : l'espace Admin reste dans la colonne de 768 px (§ 13.2). |

Les autres choix de ce document (durées, courbes, espacements, polices hébergées, animations en boucle) sont des choix de conception faits par Claude et annoncés à l'auteur.

## 0 bis. Décisions de l'auteur (17 novembre 2026), en retravaillant la maquette

| # | Sujet | Décision |
|---|---|---|
| 17 | Fiche de niveau | Trop proche d'un document : **refaite en « fiche de paillasse »** (§ 10.6). |
| 18 | Fond | **Clair, mais jamais blanc uni** : matière de paillasse (marbrure, grain, lumière) partout où il y a une surface (§ 9.19). La fiche du boss est **sombre** (§ 11). |
| 19 | Bouton principal | **Bleu nuit (encre) en relief, texte crème** (§ 9.1). Le bleu vif n'est plus la couleur des boutons : il reste pour le focus, les liens et les coches. Le boss garde un bouton **orange** en relief. |
| 20 | Étoiles | Ordre de remplissage : **gauche (60 %), puis droite (80 %), puis la grande du haut (100 %)**, avec un rebond, environ 0,35 s entre deux étoiles (§ 7.3). |
| 21 | Rythme | Animations de célébration **ralenties** : 2 à 2,5 s au total, toujours passables d'un toucher (§ 6.1). |
| 22 | Règle du jeu | Un bloc encadré, avec le nom de la mécanique en étiquette à cheval sur son bord, le geste mimé (Swipe : une carte entre « Non » et « Oui ») et la consigne centrée (§ 10.6). Consigne type d'un Swipe : « La bactérie X possède-t-elle une résistance naturelle pour l'antibiotique Y ? » |
| 23 | Tampon « Version simplifiée » | Posé de travers, **sans animation**. |
| 24 | Objets de paillasse | **Un objet par monde**, toujours le même, posé à côté de sa boîte sur la carte, et repris sur la fiche et l'écran de fin de ce monde. La liste s'allonge quand les mondes s'ajoutent (§ 9.18). **Précisée le 7 décembre (décision 55)** : quinze objets, l'objet d'un monde étant choisi par sa colonne `Ordre`. |
| 25 | Monde fermé | Un **ruban de scotch** scelle le couvercle, avec un scotch écrit à la main : « Réussis le boss du monde N pour l'ouvrir. » (§ 10.2). |
| 26 | Étiquette de la mécanique | **Remplace la décision 8** : l'étiquette (scotch écrit à la main) apparaît **sur la carte, dans la vue zoomée seulement, une fois le niveau joué au moins une fois** ; sur la fiche, le nom de la mécanique est toujours visible. |
| 27 | « À réviser » | Un **scotch gris-bleu**, à la place de l'étiquette de la mécanique (jamais en plus). |
| 28 | Grain des géloses | **Irrégulier** (bruit), jamais une grille de points (§ 9.19). |
| 29 | Carte à deux niveaux | **La pile** (vue d'ensemble) et **le zoom** sur la boîte d'un monde (vue de jeu), avec zoom et dézoom animés (§ 10.1). |
| 30 | Défilement | La pile **et** la vue zoomée défilent verticalement ; dans la vue zoomée, on passe d'un monde à l'autre **sans dézoomer** (§ 10.1). |
| 31 | Bandeaux | Barre du haut et navigation **masquées** : elles apparaissent au toucher de la paillasse. **Bleu nuit uni**, sans texture ; icônes de labo (§ 9.2, § 9.3). |
| 32 | « Tous les mondes » | Un vrai bouton en relief, avec effet d'appui ; jamais un curseur ou une loupe (§ 9.1). |
| 33 | Résumés de la pile | Une petite fiche par monde, avec le scotch « Monde N » à cheval sur son bord, le nom centré (une ligne, ou deux lignes centrées) et une pastille d'état ; les objets sont dans la colonne des résumés, entre eux (§ 10.1). |
| 34 | Monde maîtrisé | **Rejouable**, niveau par niveau, comme tout niveau réussi. |
| 35 | Bandeau de la fiche | Suit la couleur de la gélose du monde (clé `Milieu`). |

## 0 ter. Décisions de l'auteur (24 novembre, 3, 6, 7, 8 et 9 décembre 2026)

Le 24 novembre, avec la spec 105 (écarts du point 79 de l'index) ; le 3 décembre, avec la spec 106, sur les planches F et G de la toile (« Lot 106 : onglets hors carte et habillage du dialogue ») ; le 6 décembre, en tranchant la largeur sur les grands écrans, puis avec la spec 109 ; le 7 décembre, avec les specs 202, 203 et 204 ; les 8 et 9 décembre, avec les specs 205 et 206 et pendant leur codage. Elles remplacent, là où elles le contredisent, ce qui avait été écrit les 16 et 17 novembre.

| # | Sujet | Décision |
|---|---|---|
| 36 | Boutons (24 nov.) | Les valeurs du § 9.1 l'emportent sur l'ancienne échelle : bouton principal Inter 800, 19 px ; bouton secondaire Inter 700, 16 px (§ 4.2). Un bouton en relief **descend** à l'appui, sans changer de couleur (§ 7.1), et **son ombre portée ne change pas** (réalisation du lot 105). |
| 37 | Étoile vide (24 nov.) | Fond plein `#F4F6F9`, contour `--bordure-forte` (§ 9.5) : il n'y a plus d'étoile à « intérieur vide » (§ 3.4). |
| 38 | Inter (24 nov.) | Graisses 400 à 800 (§ 4.1). |
| 39 | Fond du dialogue (24 nov.) | Jamais `--surface` : paillasse claire et reflet de la fiche (décision 18). |
| 40 | Dialogue (3 déc.) | **Piste B, « scotch posé »** (planche G2) : le titre est écrit sur un scotch centré, de travers, à cheval sur le bord haut ; le dialogue se pose en montant (§ 9.11, § 7.6). |
| 41 | Bouton de danger (3 déc.) | **Sans fond** : bord et texte `--faux` posés sur la matière (§ 9.1). C'est l'action d'un dialogue irréversible. |
| 42 | Profil (3 déc.) | Lignes en **lames de microscope** (§ 9.20, planche F). Plus de case blanche. |
| 43 | Invitation sur iPhone (3 déc.) | Consignes **mimées par deux étiquettes encre**, « Partager » puis « Sur l'écran d'accueil », au-dessus du texte validé de la spec 103 (§ 9.13). |
| 44 | Écrans vides (3 déc.) | Modes : « Les modes de jeu arrivent bientôt. » ; Collection : « Ta collection se remplira au fil des niveaux. » (§ 10 bis). |
| 45 | Bandeaux (3 déc.) | **72 px** (barre du haut) et **76 px** (navigation), plus les marges de sécurité : le § 5.4 du 16 novembre (56 et 64 px) cède au § 9.2, au § 9.3 et à la toile. |
| 46 | Barre du haut hors de la carte (3 déc.) | Surtitre « MICROSWIPE », titre = nom de l'onglet ; **pastille du total d'étoiles sur la carte seulement** ; **pas de bouton icône** (§ 9.2). |
| 47 | Bouton Retour d'Android (3 déc.) | Il **referme d'abord** : le dialogue, puis la fiche, puis l'écran enfant, puis ramène à la carte ; depuis la carte, il quitte. L'adresse de la page ne change jamais (§ 7.6). |
| 48 | Glissement de la fiche (3 déc.) | Le doigt la tire depuis son haut, ou depuis son contenu quand celui-ci est remonté tout en haut (§ 7.2). |
| 49 | Retour des boutons plats (3 déc.) | **Transition CSS de 80 ms**, pas de ressort : les ressorts restent pour ce qui suit le doigt (§ 6.3, § 7.1). |
| 50 | Grands écrans (6 déc.) | **Une vraie mise en page dès le lancement** pour les tablettes, les grands téléphones et les téléphones pliants : la colonne suit la largeur de l'écran **jusqu'à 768 px en paysage** ; **en portrait, elle prend toute la largeur de la fenêtre, sans plafond** (retour d'essai du 6 décembre, Galaxy Tab S9 FE) ; deux mises en page, **compacte** (colonne de moins de 600 px) et **large** (600 px et plus) ; la carte suit la largeur ; la tablette se joue **dans les deux orientations**, le téléphone en portrait (§ 5.5). Remplace la colonne fixe de 480 px du § 5.4. Les valeurs chiffrées du § 5.5 sont des choix de Claude, annoncés à l'auteur. |
| 51 | Écran « Tourne ton téléphone » (6 déc., spec 109) | Texte **« Tourne ton téléphone pour jouer. »** confirmé ; icône `telephone-tourne` (un téléphone debout entre deux flèches de rotation, tracé dans `lot-109.md` § 6.7), aux mesures de l'écran vide (§ 9.21) ; **plan 80**, au-dessus de tout, **écran d'ouverture compris**. Un téléphone se reconnaît au **plus petit côté de l'écran de l'appareil** (sous 600 px), pas à la fenêtre. Les reprises des lots 103, 105 et 106 forment le **lot 109**, inséré après le 108 (le 106 étant déjà codé). Vérification sur la **Galaxy Tab S** de l'auteur. |
| 52 | Strie (7 déc., spec 202) | **Organique** : une courbe souple, sans angle, qui monte en allers-retours ; les passes ondulent et penchent un peu, les virages ont chacun leur rayon. **Quatre gabarits fixes** (1 à 4 passes selon le nombre de niveaux du monde), colonies **à pas égal** le long de la strie, **boss au bout** ; **gabarit retourné (miroir gauche-droite) un monde sur deux** : deux boîtes voisines n'ont jamais la même strie (§ 10.3). Deux propositions plus géométriques (un serpentin à angles, puis à demi-cercles) ont été refusées : « moins rectiligne, moins régulier, mais tout en gardant les courbes ». |
| 53 | Carte avant le lot 208 (7 déc., spec 202) | **« Tout ouverte »** : tous les mondes et tous les niveaux jouables ouverts, sans étoiles ni total, pour qu'on puisse essayer la fiche (lot 203) et le jeu (lot 204) sur n'importe quel niveau. Remplacée par la progression au lot 208. Une page de vérification du lot 202 montre **tous** les états de la carte à partir d'états fictifs (§ 10.2). |
| 54 | « Monde N » (7 déc., spec 202) | N = **rang de la boîte parmi celles que voit l'interne**, sans trou. Quand un monde invisible apparaît, les numéros des mondes suivants changent (§ 10.2). |
| 55 | Objets de paillasse (7 déc., spec 202) | **Quinze objets**, un par monde, choisis pour rappeler son thème. Les quatre de la toile gardent leur place ; les lunettes, le papier griffonné et la trace de tasse ferment la liste. Le lot 202 les dessine tous ; **l'auteur valide les onze nouveaux sur le catalogue avant le commit**. Remplace la liste de sept du § 9.18. |
| 56 | Focus sur la paillasse sombre (7 déc., spec 203) | Anneau **`--orange`, 3 px, décalé de 3 px**, sur tous les éléments de la paillasse sombre, bouton « Jouer » du boss compris ; il ne paraît qu'au clavier (§ 8). Refusés : le bleu clair de la toile, or, blanc, crème, anneau double, aqua. |
| 57 | Écrans de jeu (7 déc., spec 204) | **Pas de maquette préalable** : chaque spec fixe la direction à partir du cadre de ce document ; les valeurs nouvelles, marquées « (proposé) » ou « (maquette) » dans le tableau de jetons de la spec, se jugent sur captures du vrai écran (§ 14.1). |
| 58 | Correction (7 déc., spec 204 ; classé changé le 26 déc., spec 404) | **En campagne, au fil de l'eau** : la correction suit chaque réponse. **En classé** : juste ou faux après chaque réponse, rien de plus ; la correction vient au rejeu (§ 7.5). |
| 59 | Apparence sombre du jeu (7 déc., spec 204) | En **alternative** à l'écran de jeu clair : verre dépoli sur paillasse sombre (« proposition 3 »), jetons `--verre-*` (§ 3.13). **Exception à la décision 1.** Pas encore de réglage pour la choisir (§ 15, point 21). |
| 60 | Carte et directions du swipe (7 et 8 déc., spec 204) | **Carte d'encre**, grain sombre, ombre `--ombre-4` ; **boutons de direction en relief d'encre**, technique du bouton principal ; sur téléphone, **variante « B »** : les directions au-dessus et en dessous de la carte, carte pleine largeur, étiquettes toujours devant elle ; à cinq directions, un bouton flottant au milieu à droite (§ 7.4). |
| 61 | Bandeau « Faux » (8 déc., spec 204 amendée) | **Il ne bloque pas** : plus de panneau ni de bouton « Continuer » ; un bandeau compact dans la réserve donne « La bonne réponse : … » (§ 7.5). Au swipe, il reste 5 s ou jusqu'à la réponse suivante ; après la dernière question, il reste jusqu'à un appui ou 5 s. |
| 62 | QCU et QCM (8 et 9 déc., lot 205) | Deux mécaniques : **QCU** (une seule bonne réponse, un toucher répond) et **QCM** (une ou plusieurs bonnes réponses, cocher puis « Valider », **le nombre de bonnes réponses n'est jamais montré**) ; énoncé obligatoire ; nombre de choix fixé par niveau, leurres tirés au hasard (§ 14.1, § 9.4). |
| 63 | Aspects des choix (8 et 9 déc., lot 205) | Trois aspects au choix par niveau, pour le QCU et le QCM : **ardoises** (défaut : bande d'encre, rond orange à gauche), **cartes** (cartes d'encre, une forme géométrique neutre par carte, ni ronde ni en bâtonnet, posée par rang et jamais par réponse), **boîtes de Petri** (colonies rondes et bombées sur le choix coché ou corrigé : une colonie n'est pas une bactérie, la règle des dessins de bactéries ne s'y applique pas) (§ 14.1). |
| 64 | Tri (9 déc., spec 206) | Cases déduites des données ; **tout placer, puis « Valider »** ; bandeau « 2 sur 3 bien placées » ; trois aspects au choix par niveau : **lames** de microscope dans des boîtes à lames (défaut), **scotchs** dans des boîtes de Petri, **tubes** à essai dans des portoirs en bois ; le scotch entre dans l'aspect Petri (§ 9.16, § 14.1). Retouches de l'auteur le même jour : lames écrites au feutre, tubes et portoir retravaillés, Petri agrandies. |
| 65 | Réponse fausse en fondu (9 déc., lot 205) | Au QCU, au QCM et au Tri, la correction **reste affichée** ; **un appui n'importe où** (sauf Quitter) ou une touche mène à la question suivante, ignoré pendant le temps de lecture (700 ms) (§ 7.5). |

Choix de Claude annoncés à l'auteur avec la spec 202 : l'objet d'un monde se choisit par sa colonne `Ordre`, et non par son rang, pour qu'un monde garde son objet quand un autre devient visible (§ 9.18) ; le scotch de la boîte est posé à −4° (−9° dans la toile ; § 3.11) ; la pastille d'état est écrite à 12 px (11,5 px dans la toile ; § 9.6).

Choix de Claude annoncés à l'auteur avec les specs 203 à 206 (détail dans chaque spec) : continuité colonie → médaillon par un fantôme de la colonie (§ 9.15) ; mot « BOSS » à 12 px (§ 11.1) ; au plus 15 petites étoiles dans la condition d'un boss verrouillé (§ 11.3) ; grain de la paillasse sombre (§ 9.19) ; directions du swipe en grille, écart angulaire de 67,5° (§ 7.4) ; dessin de bactérie en six ovales (§ 3.9) ; temps de lecture de 700 ms et enchaînement en fondu (§ 7.5) ; glisser ou toucher pour le Tri (§ 14.1).

---

## 1. Audit de la maquette

**Source** : la toile « Carte Boîte de Pétri » (https://claude.ai/artifact/Fveebyr22jpmKBtPSaK64i), planche « B + D · Carte animée et fiche (jouable) », qui fait référence. Les planches A à D sont les pistes antérieures, tranchées au profit de B + D.

### 1.1 Gardé

- La boîte de Pétri : bord en plastique avec reflets, ménisque, couvercle translucide, condensation, grain, étiquette manuscrite en ruban adhésif, strie d'ensemencement.
- La pile de boîtes, un monde par boîte, reliées par un pointillé.
- Les états des niveaux distingués par **la forme** autant que par la couleur : pointillés, loupe, bouclier, voile, anneau.
- Les points de niveau sont de vrais boutons, avec un libellé pour les lecteurs d'écran (« Niveau 3 : <titre>, réussi »).
- La fiche qui monte du bas, avec ses seuils d'étoiles, ses encadrés « Version simplifiée » et « À réviser », ses deux boutons sous le pouce.
- Les tailles de toucher des boutons (44 à 52 px) et le respect du réglage « réduire les animations ».
- Le bleu `#2B5FD9` pour l'action, l'orange `#F28C28` pour le niveau en cours, les polices Bricolage Grotesque, Inter et Caveat.

### 1.2 Corrigé

| Constat dans la maquette | Correction |
|---|---|
| « swipe S ou R » sur la fiche | Texte de maquette périmé : la consigne vient des données. Les premiers niveaux posent la résistance naturelle en oui / non ; des niveaux avancés demanderont ce qu'annonce l'antibiogramme d'une souche sauvage (S, R ou SFP), décision du 17 novembre. |
| « 30 étoiles pour ouvrir » sur le couvercle du monde 3 | Couvercle d'un monde fermé : « Réussis le boss du monde précédent pour l'ouvrir. » (décision 3). |
| Boss du monde 2 nommé « Lis l'antibiogramme » | Contenu de maquette ; titres et mécaniques viennent des données. |
| Étoiles affichées sur le boss réussi | Bouclier doré et meilleur score en % (décision 7). |
| Seuils 60 / 80 / 100 et total d'étoiles écrits en dur | Lus dans `Reglages` (`etoiles.seuil_1` à `_3`) et calculés par la progression (lot 208). |
| Niveaux verrouillés inactifs : le boss ne peut pas dire pourquoi | Un niveau verrouillé reste touchable (§ 10.5, § 11). |
| Aspect des colonies lié à la mécanique, puce « Étiquettes » | Aspect sans lien avec la mécanique ; puce « Tri » (décision 8). |
| Puce « Intrus » violette | Violet retiré de l'interface (§ 3). |
| « [N] espèces · environ 2 min » | « N questions » (décision 9). |
| Pas d'entrée Admin, ni mode test, ni espace Admin | § 9.3, § 12, § 13. |
| Polices chargées depuis Google Fonts | Hébergées dans le dépôt (§ 4.1) : l'appli marche hors ligne et n'envoie rien à Google. |
| Descente de 1,3 s, couvercle de 1,1 s, changement de monde d'environ 4,5 s | Séquence plafonnée à 1,5 s et passable d'un toucher (§ 7). |
| Cinq animations en boucle (deux ondes, étiquette « Jouer », reflet doré, voile) | Une seule boucle : les ondes du niveau en cours (§ 6.5). |
| Flou, tracé et largeur animés | Seules la position, l'échelle et l'opacité s'animent, sauf le tracé de la strie (§ 6.4). |
| Boutons sans réaction au toucher | Compression dès le contact (§ 7.1). |
| La fiche monte comme un simple panneau | La colonie touchée se transforme en aperçu de la fiche (§ 7.2). |
| Barre du haut de 72 px, aucune marge de sécurité | Barre de 56 px plus la marge de sécurité de l'appareil (§ 5.4). |

---

## 2. Principes

1. **La pédagogie d'abord** : rien ne bouge, ne brille ni ne sonne sans servir la compréhension ou le retour sur l'action.
2. **Jamais d'attente en jeu** : aucune animation ne retarde la question suivante de plus de 240 ms ; aucun indicateur de chargement en jeu. Exceptions limitatives : plan § 8.
3. **Jamais la couleur seule** : toute information portée par une couleur l'est aussi par une icône, une forme, un texte ou un mouvement.
4. **Une main** : actions principales en bas, sous le pouce ; cibles d'au moins 44 × 44 px.
5. **Une seule source de valeurs** : couleurs, tailles et durées viennent des variables de ce document.
6. **Tout est donnée** : aucun monde, niveau, mécanique ni texte de contenu écrit dans un écran. Une valeur de données inconnue (clé de milieu, mécanique) a toujours un affichage de secours.

---

## 3. Couleurs

Contrastes calculés selon WCAG 2.1 ; seuil AA : 4,5:1 pour le texte, 3:1 pour le grand texte (24 px, ou 19 px gras) et pour les éléments graphiques utiles.

### 3.1 Neutres

| Variable | Valeur | Usage | Contraste |
|---|---|---|---|
| `--fond` | `#EEF2F6` | Fond général des écrans (hors carte) | — |
| `--paillasse` | dégradé radial `#F4F6F9` → `#E4E9EF` (68 %) → `#D6DDE6` | Fond de la carte seulement | — |
| `--surface` | `#FFFFFF` | Fiches, cartes, barres, dialogues | — |
| `--surface-2` | `#F1F4F8` | Cases inactives, boutons icône, blocs secondaires | — |
| `--bordure` | `#C9D3DF` | Séparateurs, bord des boutons secondaires (décor : jamais seul indicateur) | 1,5:1 |
| `--bordure-forte` | `#7A8799` | Bord des champs, contour des étoiles vides | 3,6:1 sur blanc |
| `--texte` | `#15202E` | Texte principal | 16,4:1 sur blanc ; 14,6:1 sur `--fond` |
| `--texte-2` | `#4A5A70` | Texte secondaire, libellés de navigation | 7,0:1 sur blanc ; 6,3:1 sur `--fond` |
| `--texte-3` | `#5E6B7D` | Mentions discrètes, « (vide) » | 5,4:1 sur blanc |
| `--voile` | `#0A101C` à 46 % | Assombrissement derrière une fiche ou un dialogue | — |

### 3.2 Bleu : action

| Variable | Valeur | Usage | Contraste |
|---|---|---|---|
| `--bleu` | `#2B5FD9` | Lien, coche d'une condition remplie, anneau de focus (plus le bouton principal depuis le 17 novembre, § 3.10) | blanc dessus 5,6:1 |
| `--bleu-presse` | `#1F4BA8` | Texte sur `--bleu-clair` | sur `--bleu-clair` 7,0:1 |
| `--bleu-clair` | `#E8F0FE` | Puce, encadré d'information, case « Contenu actuel » de l'Admin | — |

### 3.3 Orange : progression et attention

| Variable | Valeur | Usage | Contraste |
|---|---|---|---|
| `--orange` | `#F28C28` | Anneau et étiquette « Jouer » du niveau en cours, jauge | texte `#2A1600` dessus 7,1:1 |
| `--orange-texte` | `#8A4B00` | Texte et icône sur `--orange-clair` | 6,2:1 |
| `--orange-texte-fort` | `#5C3300` | Titre d'encadré, case « Copie » de l'Admin | 10,0:1 sur `--orange-clair` |
| `--orange-clair` | `#FFF4E0` | Encadré « Version simplifiée », pastille du total d'étoiles, case « Copie » | — |
| `--orange-fonce` | `#9A4208` | Bannière du mode test | blanc dessus 6,7:1 |

### 3.4 Étoiles et or

| Variable | Valeur | Usage | Contraste |
|---|---|---|---|
| `--etoile` | `#FFD45A` | Étoile pleine sur la pastille sombre de la carte | 11,0:1 sur `--pastille` |
| `--etoile-vide-sombre` | `#8C96A6` | Étoile vide sur la pastille (contour) | 5,2:1 |
| `--pastille` | `#1B2433` à 80 % | Fond de la pastille d'étoiles sur la carte | — |
| `--etoile-claire` | `#B97A0E` | Étoile pleine sur fond clair (fiche, fin de niveau, en-tête) | 3,6:1 sur blanc |
| `--etoile-vide-claire` | contour `--bordure-forte`, fond plein `#F4F6F9` (`--etoile-vide-fond`, § 9.5 ; décision 37) | Étoile vide sur fond clair | 3,6:1 (contour) |
| `--or-fond` | `#FFF6DC` | Case d'un seuil atteint | — |
| `--or` | dégradé radial `#FFF4C2` → `#F0C44C` → `#B8860B` | Colonies d'un monde maîtrisé, bouclier d'un boss réussi (décor) | — |

Une étoile pleine se distingue d'une vide par **sa forme remplie**, pas seulement par sa couleur.

### 3.5 Retour juste / faux

Permis seulement pour le retour sur une réponse (décision 11), **jamais sur un dessin de bactérie**, jamais sans icône.

| Variable | Valeur | Usage | Contraste |
|---|---|---|---|
| `--juste` | `#1E7A4C` | Bandeau et icône « juste » | blanc dessus 5,3:1 |
| `--juste-clair` | `#E4F3EA`, texte `#155C39` | Fond de la ligne juste dans une correction | 7,0:1 |
| `--faux` | `#C0352B` | Bandeau et icône « faux » ; bouton de danger de l'Admin | blanc dessus 5,6:1 |
| `--faux-clair` | `#FBE7E5`, texte `#9A2A22` | Fond de la ligne fausse ; message d'erreur | 6,5:1 |

### 3.6 Révision et Admin

| Variable | Valeur | Usage |
|---|---|---|
| `--revision` | `#E3E7ED`, texte `#2E3A4B` (9,3:1, calculé au lot 105) | Étiquette « à réviser », encadré « À réviser », case « Référence » de l'Admin |
| Voile de contamination | dégradé radial `#ECEEF2` à 94 % → `#D0D5DC` à 80 % → transparent | Sur la colonie à réviser (décor) |

### 3.7 Couleurs retirées de l'interface

Violet et rose : nulle part dans l'interface. Le bleu-vert `#1D9E8F` du prototype Gram Swipe : nulle part.

### 3.8 Milieux des mondes (colonne `Milieu`)

La colonne `Milieu` d'un monde contient une **clé** ; le client y associe trois couleurs (centre, milieu, bord de la gélose, en dégradé radial centré à 38 % / 34 %).

| Clé | Monde | Centre | Milieu (≈ 55 %) | Bord |
|---|---|---|---|---|
| `sang` | 1 | `#A83A45` | `#87212D` | `#6A1520` |
| `bcp` | 2 | `#86AED3` | `#5E8CB9` | `#46709E` |
| `chocolat` | 3 | `#94694A` | `#74502F` | `#5A3B20` |
| `neutre` | secours | `#E3D7B4` | `#CDBE93` | `#B8A77A` |

- **Mondes 4 à 12** : milieux à fournir par l'auteur (décision 13). Chaque nouveau milieu ajoute une ligne à cette table, puis au client. Une même couleur peut servir à plusieurs mondes.
- **Clé vide ou inconnue → `neutre`**, sans erreur ni message : ajouter un monde ne demande donc aucun code ; seule une couleur de milieu nouvelle en demande (une ligne de table).
- Le jeu de données fictif du lot 102 utilise `sang`, `bcp`, `chocolat` et `neutre` (spec 102 amendée le 17 novembre).
- La gélose n'apparaît que sur la carte et dans l'aperçu rond de la fiche, **jamais derrière un écran de jeu** (décision 12).

### 3.9 Dessins de bactéries

Règle de fond (briefing § 2, règle 6), traduite en couleurs :

- Question sur le Gram : **une couleur unique, ou des couleurs tirées au hasard, dans la palette ci-dessous seulement**. Aucune teinte rose, violette, rouge ni verte.
- Question sur la forme : forme générique, **ovale de rapport longueur / largeur 1,3 à 1,5**, bords arrondis, ni ronde ni en bâtonnet allongé.
- Question sur les deux : les deux règles.
- Un dessin n'est **jamais teinté** par le retour juste / faux : le retour s'affiche autour, jamais sur le dessin.
- **Dessin du swipe** (lot 204) : six ovales en petit amas, dans un champ rond clair (`--dessin-champ-fond`, bord `--dessin-champ-bord`), **toujours génériques**, d'une seule couleur de la palette tirée au hasard à chaque carte, quelle que soit la question ; disposition des ovales : `lot-204.md` § 6.4.

| Variable | Valeur | Teinte |
|---|---|---|
| `--bacterie-1` | `#2B5FD9` | bleu |
| `--bacterie-2` | `#5E8CB9` | bleu gris |
| `--bacterie-3` | `#F28C28` | orange |
| `--bacterie-4` | `#E0A82E` | jaune or |
| `--bacterie-5` | `#8C6A4A` | brun |
| `--bacterie-6` | `#6F7D90` | gris ardoise |

Bandes de teinte (cercle chromatique) **interdites** pour un dessin, à vérifier par un test du lot qui dessine : 330° à 20° (rouge, rose), 80° à 185° (vert, bleu-vert), 260° à 330° (violet). Une couleur ajoutée à cette palette doit tomber hors de ces bandes.

### 3.10 Encre et crème (17 novembre)

La famille qui donne son identité aux boutons, aux bandeaux et à la fiche du boss.

| Variable | Valeur | Usage | Contraste |
|---|---|---|---|
| `--encre` | `#1B2433` | Bouton principal (bas du dégradé), bandeaux, fiche du boss, étiquette de règle | crème dessus 13,0:1 |
| `--encre-haut` | `#2A3850` | Haut du dégradé du bouton principal | crème dessus 9,9:1 |
| `--encre-ombre` | `#070B12` | Tranche du bouton en relief (ombre de 5 px dessous) | — |
| `--creme` | `#FFE9B0` | Texte et icônes sur l'encre, onglet actif | — |
| `--gris-sur-encre` | `#AEB8C6` | Texte secondaire sur l'encre, onglets inactifs | 7,8:1 |
| `--orange-sur-encre` | `#F5B25C` | Mot « Boss », seuil du boss | 8,5:1 |
| `--orange-boss` | dégradé `#F7A04A` → `#F28C28`, tranche `#A0520C`, texte `#2A1600` | Bouton « Jouer » du boss | 8,3:1 sur le haut du dégradé, 7,1:1 sur le bas (calculé au lot 105) |

### 3.11 Scotch (17 novembre)

| Variable | Valeur | Usage | Contraste |
|---|---|---|---|
| `--scotch` | `#FAF4DD` à 96 %, texte `#3A2E14` | Étiquette des boîtes, de la mécanique, scotch qui scelle un monde, « Niveau suivant débloqué » | 12,0:1 |
| `--scotch-revision` | `#CED8E4` à 97 %, texte `#2E3A4B` | Étiquette « à réviser » | 8,0:1 |

Bords irréguliers (découpe en polygone), ombre `--ombre-1`, texte en Caveat, posé légèrement de travers (−4° à +3°). La toile pose le scotch de la boîte à −9° : la spec 202 le ramène à −4°, dans ces bornes (7 décembre).

### 3.12 Pastilles d'état de la pile

| État | Fond / texte | Contraste |
|---|---|---|
| Maîtrisé | `#FFF1C7` / `#6E4A00` | 7,1:1 |
| En cours, ouvert | `--encre` / `--creme` | 13,0:1 |
| Fermé | `#E9EDF2` / `--texte-2` | 6,0:1 |

### 3.13 Matières des écrans de jeu (lots 204 à 206, 9 décembre)

Les écrans de jeu ont ajouté des matières propres, chacune dans le tableau de jetons de sa spec, qui fait foi (lu par le test 1 du lot 105) :

| Matière | Usage | Jetons |
|---|---|---|
| Verre dépoli | Carte et boutons de l'apparence sombre (décision 59) | `--verre-fond`, `--verre-flou`, `--verre-reflet` (`lot-204.md` § 6.1) |
| Verre des lames | Étiquettes du Tri en lames ; bout dépoli écrit au feutre | `--tri-lame-*`, `--tri-feutre` (`lot-206.md` § 6.1) |
| Boîte à lames | Cases du Tri en lames | `--tri-boite-*`, `--tri-fente` |
| Boîte de Petri claire | Cases du Tri en Petri | `--tri-petri-*` |
| Verre des tubes, bouchon strié, étiquette de papier | Étiquettes du Tri en tubes | `--tri-tube-*`, `--tri-bouchon`, `--tri-bouchon-stries` |
| Bois | Portoirs du Tri en tubes | `--tri-bois`, `--tri-bois-sombre`, `--tri-bois-veines`, `--tri-bois-ombre`, `--tri-trou`, `--tri-portoir-*` |

Leurs valeurs sont marquées « (proposé) », « (maquette) » ou « (retouche) » dans ces tableaux, à juger par l'auteur sur captures (§ 15, point 20).

### 3.14 Objets de paillasse, style cartoon (lot 216, 22 décembre)

Couleurs du style cartoon (§ 9.18). Celles qui existent déjà sont reprises par renvoi ; les autres viennent de la planche du 22 décembre. Tableau de référence : `lot-216.md` § 6.1.

| Variable | Valeur |
|---|---|
| `--cartoon-contour` | `var(--encre)` |
| `--cartoon-verre` | `var(--fiole-verre)` |
| `--cartoon-ombre` | `#D6E1ED` |
| `--cartoon-papier` | `#FFFDF6` |
| `--cartoon-reflet` | `var(--fiole-reflet)` |
| `--cartoon-bleu` | `var(--bleu)` |
| `--cartoon-bleu-moyen` | `var(--bacterie-2)` |
| `--cartoon-bleu-clair` | `#8FB3D9` |
| `--cartoon-orange` | `var(--orange)` |
| `--cartoon-jaune` | `var(--objet-liquide)` |
| `--cartoon-acier` | `var(--objet-clair)` |
| `--cartoon-acier-ombre` | `#8E9BAC` |
| `--cartoon-liquide-1` | `#F3D9A0` |
| `--cartoon-liquide-2` | `#F6C9A0` |
| `--cartoon-liquide-3` | `var(--creme)` |
| `--cartoon-cafe-clair` | `var(--fiole-liege)` |
| `--cartoon-cafe` | `var(--bacterie-5)` |

---

## 4. Typographie

### 4.1 Polices

| Rôle | Police | Graisses | Usage |
|---|---|---|---|
| Titres | Bricolage Grotesque | 600, 700 | Titres d'écran et de fiche, score de fin de niveau |
| Texte | Inter | 400 à 800 (décision 38) | Tout le reste |
| Manuscrite | Caveat | 600, 700 | **Seulement** le scotch (§ 3.11) : étiquettes des boîtes, des mécaniques, « à réviser », scotch d'un monde fermé, résumés de la pile, « Niveau suivant débloqué », titre du dialogue (§ 9.11) |
| Identifiants | police à chasse fixe du système (aucun téléchargement) | 400 | Identifiants et codes du mode test et de l'Admin |

- **Hébergées dans le dépôt** (`client/polices/`), au format woff2, réduites aux caractères latins et latins étendus, avec leurs licences (SIL Open Font License) ; mises en cache par le service worker. **Aucun appel à Google Fonts** : hors ligne, et aucune adresse IP envoyée à un tiers.
- Police de repli : celle du système (`system-ui`), pour qu'un texte ne disparaisse jamais pendant le chargement.
- Chiffres à chasse fixe (`tabular-nums` d'Inter) pour les scores, compteurs, étoiles et tableaux.

### 4.2 Échelle

Tailles en px pour une taille de texte du téléphone par défaut ; elles s'expriment en rem (1 rem = 16 px). Le zoom par pincement est bloqué depuis le lot 103 (décision de l'auteur du 23 novembre) ; les tailles restent en rem, pour suivre la taille de texte choisie dans le téléphone.

| Variable | Taille / interligne | Graisse | Usage |
|---|---|---|---|
| `--texte-score` | 36 / 1,1 | Bricolage 700 | Score de fin de niveau |
| `--texte-titre-1` | 24 / 1,15 | Bricolage 700 | Titre d'écran, titre de fiche |
| `--texte-titre-2` | 18 / 1,25 | Bricolage 700 | Titre de la barre du haut, titre de section |
| `--texte-question` | 20 / 1,3 | Inter 600 | Énoncé d'une question, nom au-dessus d'un dessin |
| `--texte-bouton` | 19 / 1 | Inter 800 | Bouton principal, bouton du boss (décision 36) |
| `--texte-corps` | 15 / 1,45 | Inter 400 | Consigne, explication, texte courant |
| `--texte-bouton-2` | 16 / 1 | Inter 700 | Bouton secondaire, choix de QCM (décision 36) |
| `--texte-petit` | 13 / 1,4 | Inter 400 ou 600 | Encadrés, mentions, sous-titres |
| `--texte-legende` | 12 / 1,2 | Inter 600 ou 700 | Navigation, puces, pastilles. **Taille minimale de l'appli.** |
| `--texte-ruban` | 20 / 1 | Caveat 600 | Étiquette des boîtes |
| `--texte-titre-scotch` | 24 / 1 | Caveat 700 | Titre du dialogue, écrit sur son scotch (§ 9.11 ; décision 40) |
| `--texte-etiquette` | 14 / 1,2 | Bricolage 700 | Étiquette encre : nom de la mécanique (§ 9.4), étapes de l'invitation sur iPhone (§ 9.13) |
| `--texte-surtitre` | 12 / 1,2 | Inter 700, petites capitales espacées (0,08 em) | Surtitre de la barre du haut (« CARTE », « MICROSWIPE ») |

L'étiquette manuscrite est décorative : son texte est aussi donné aux lecteurs d'écran par le libellé de la boîte.

---

## 5. Espacements, rayons, ombres, mise en page

### 5.1 Espacements (base 4 px)

| Variable | Valeur | Usage type |
|---|---|---|
| `--esp-1` | 4 | Entre une icône et son libellé serré |
| `--esp-2` | 8 | Entre éléments d'un groupe |
| `--esp-3` | 12 | Dans un encadré, entre boutons empilés (10 dans la maquette → 12) |
| `--esp-4` | 16 | Marge latérale des écrans, entre blocs d'une fiche |
| `--esp-5` | 20 | Marge latérale de la fiche |
| `--esp-6` | 24 | Bas de la fiche, entre sections |
| `--esp-7` | 32 | Grands blocs |
| `--esp-8` | 48 | Respiration d'un écran de fin |

### 5.2 Rayons

| Variable | Valeur | Usage |
|---|---|---|
| `--rayon-1` | 8 | Champs, cellules, petites cases |
| `--rayon-2` | 14 | Encadrés, cases de seuils, cartes de contenu |
| `--rayon-3` | 16 | Boutons, carte de question |
| `--rayon-4` | 26 | Haut de la fiche |
| `--rayon-pastille` | 999 | Puces, pastilles, étiquettes, annonce |

### 5.3 Ombres

| Variable | Valeur | Usage |
|---|---|---|
| `--ombre-1` | 0 1px 3px rgba(0,0,0,.22) | Étiquette, puce posée sur la gélose |
| `--ombre-2` | 0 4px 12px rgba(20,30,50,.16) | Carte de question, bouton principal (teinte du bouton à 30 %) |
| `--ombre-3` | 0 -10px 30px rgba(10,20,40,.25) | Fiche qui monte |
| `--ombre-4` | 0 8px 20px rgba(0,0,0,.28) | Annonce, dialogue |

Au toucher, un élément ombré passe à l'ombre du niveau inférieur.

### 5.4 Mise en page

- **Largeur de référence : 390 px** (téléphone en portrait). La colonne de l'appli suit la largeur de l'écran : **en portrait, toute la largeur de la fenêtre, sans plafond** ; **en paysage, jusqu'à 768 px** (`--largeur-colonne-max`), puis elle reste centrée (retour d'essai du 6 décembre) ; au-delà de 600 px, la mise en page large s'applique ; la tablette se joue dans les deux orientations (§ 5.5, décision 50, qui remplace la colonne fixe de 480 px). Exception : l'espace Admin (§ 13.2).
- **Marges de sécurité** de l'appareil (encoche, barre d'accueil de l'iPhone, barre de gestes d'Android) ajoutées en haut de la barre du haut et en bas de la navigation et de la fiche.
- **Barre du haut** : 72 px + marge haute. **Navigation du bas** : 76 px + marge basse (décision 45 ; § 9.2, § 9.3).
- **Zone du pouce** : les commandes de jeu et les boutons principaux sont dans le tiers bas de l'écran. Rien d'essentiel dans les 72 px du haut, sauf la sortie du mode test.
- **Cibles** : au moins 44 × 44 px de zone touchable, même si le dessin est plus petit ; au moins 8 px entre deux cibles.
- **Plans** (du dessous au dessus) : contenu 0 ; **écran d'ouverture 1** (`--plan-accueil`, retouche du 6 décembre, lot 109) ; barres 20 ; annonce 30 ; voile 40 ; fiche 41 ; dialogue 60 ; bannière du mode test 70 ; **écran « Tourne ton téléphone » 80** (décision 51, § 5.5 : au-dessus de tout, écran d'ouverture compris).
- **L'écran d'ouverture** (§ 7.7) est au plan `--plan-accueil` (1) : au-dessus des écrans des onglets (plan 0), qui, positionnés et placés après lui dans la page, le recouvraient sans ce plan (constaté le 6 décembre dans Chrome et sur l'iPhone de l'auteur) ; sous les bandeaux, qui n'entrent dans la page qu'après sa disparition (lot 106). Un écran enfant (§ 7.6) est au plan du contenu : les bandeaux sont retirés tant qu'il est ouvert.

### 5.5 Grands écrans (décision 50, 6 décembre)

Tablettes, grands téléphones et téléphones pliants ont une vraie mise en page dès le lancement. Les valeurs ci-dessous sont des jetons, à ajouter à `jetons.css` avec les autres.

**La colonne**

- La colonne de l'appli prend toute la largeur de l'écran. **En portrait, sans plafond** : toute la largeur de la fenêtre, quelle qu'elle soit (retour d'essai du 6 décembre : sur la Galaxy Tab S9 FE en portrait, environ 800 px, le plafond laissait une marge d'environ 16 px de chaque côté). **En paysage, jusqu'à `--largeur-colonne-max` (768 px)** ; au-delà, elle reste centrée, sans message. Le plafond et la matière de part et d'autre ne se voient donc qu'en paysage. Une fenêtre d'ordinateur plus haute que large est aussi pleine largeur.
- **De part et d'autre de la colonne, la matière continue** : la paillasse claire (§ 9.19), ou `--paillasse` quand la carte est affichée ; jamais `--fond` uni (décision 18). La colonne porte une ombre douce sur ses deux bords, `--ombre-colonne` : `0 0 24px rgba(20,30,50,.12)`.
- Tout reste dans la colonne : bandeaux, fiche, écran enfant, dialogue, annonce, bannière du mode test. Seul le voile (§ 3.1) couvre tout l'écran, avec l'écran « Tourne ton téléphone » (ci-dessous).
- Exception inchangée : l'espace Admin (§ 13.2).

**Deux mises en page**, choisies par la largeur de la colonne, jamais par le type d'appareil :

| Mise en page | Largeur de la colonne | Exemples |
|---|---|---|
| **Compacte** | moins de 600 px (`--seuil-large`) | tous les téléphones en portrait, grands téléphones compris |
| **Large** | 600 px et plus | iPad et tablettes Android, téléphone pliant ouvert, ordinateur |

Tout le reste de ce document décrit la mise en page compacte ; la large n'en change que ce qui suit. Le seuil de 600 px est celui qui met déjà les boutons du dialogue côte à côte (§ 9.11). CSS ne permet pas de variable dans une condition de largeur (`@media`, `@container`) : 600 px y est écrit en clair, **seule valeur permise hors de `jetons.css`**, et un test vérifie qu'il vaut le jeton.

**Ce que change la mise en page large**

| Élément | Compacte | Large |
|---|---|---|
| Contenu des écrans (fiche, onglets, écran de fin, textes) | toute la colonne, moins les marges | centré dans `--largeur-lecture` : 560 px au plus |
| Fiche (§ 9.8) | toute la colonne | `--largeur-fiche-max` : 600 px au plus, centrée au bas de la colonne ; hauteur inchangée |
| Lames de Profil (§ 9.20) | 300 px au plus | 440 px au plus |
| Entrées de la navigation (§ 9.3) | toute la largeur | réparties sur 560 px au plus, centrées ; le bandeau couvre toujours toute la colonne |
| Boîte de l'écran de fin (§ 14.2) | 236 px | 300 px |
| Zone de jeu (§ 14.1) | toute la colonne | `--largeur-jeu-max` : 560 px au plus, centrée |

Ne changent pas : les tailles de texte (en rem, § 4.2), les boutons, les cibles, les rayons, les espacements, les bandeaux (72 et 76 px), le dialogue (400 px au plus, § 9.11) et l'annonce.

**La carte suit la colonne**, dans les deux mises en page :

- toute la scène (boîtes, colonies, strie, scotchs, pastilles, objets) est dessinée à une seule échelle, celle de la caméra (§ 10.1) ;
- **vue zoomée** : la boîte mesure **92 % de la largeur de la colonne, sans dépasser 62 % de la hauteur de l'écran ni 640 px** (environ 360 px sur un téléphone de 390 px) ;
- **pile** : les boîtes mesurent **49 % de la largeur de la colonne, au plus 300 px** ; les résumés prennent le reste, au plus 320 px de large ;
- la zone touchable d'un point garde **au moins 48 px (58 px pour le boss) à l'écran**, quelle que soit l'échelle : sur un écran étroit, seul le dessin rétrécit ;
- le glissement d'environ 70 px qui change de monde et l'effet élastique (§ 10.1) se mesurent à l'écran, pas dans la scène.

**Zone de jeu** : le swipe (§ 7.4) s'y mesure (seuils, rotation, boutons de direction à ses bords). Sur une tablette tenue à deux mains, les boutons restent ainsi près des pouces ; à vérifier sur tablette au lot 204.

**Orientation**

- **Téléphone** (plus petit côté **de l'écran de l'appareil** sous 600 px ; décision 51 : jamais celui de la fenêtre) : **portrait**. Tourné en paysage, l'appli est recouverte d'un écran plein `--encre`, au plan 80 (au-dessus de tout, écran d'ouverture compris), avec l'icône `telephone-tourne` (un téléphone debout entre deux flèches de rotation ; fixe, sans animation ; 48 px, trait 1,4, `--creme`, mesures de l'écran vide, § 9.21) et le texte **« Tourne ton téléphone pour jouer. »** (`--texte-corps`, `--creme`, centré, 12 px sous l'icône ; marges latérales 32 px ; **texte confirmé par l'auteur le 6 décembre**). L'écran apparaît et disparaît d'un coup. Rien n'est perdu : une partie en cours se met en pause, son chronomètre éventuel s'arrête, et elle reprend là où elle était quand le téléphone revient en portrait.
- **Tablette** (plus petit côté de 600 px ou plus) : **les deux orientations**. En paysage, la colonne de 768 px est centrée ; la carte respecte la limite de hauteur ci-dessus ; la fiche garde au plus 88 % de la hauteur (§ 9.8). L'ordinateur suit la même règle.
- Le manifeste ne fixe donc plus l'orientation : `orientation` passe de `portrait` à `any` (lot 103) ; c'est l'appli qui décide.

**Vérification** : le catalogue `tests/navigateur/design.html` montre chaque composant à quatre tailles : 390 px (téléphone), 600 px (seuil), 768 × 1024 px (tablette en portrait) et 1180 × 820 px (tablette en paysage). Sur un vrai appareil : la Galaxy Tab S de l'auteur (lot 109, puis recette).

---

## 6. Système de mouvement

### 6.1 Durées

| Variable | Valeur | Usage |
|---|---|---|
| `--duree-contact` | 80 ms | Réaction au contact du doigt |
| `--duree-courte` | 120 ms | Fondus, changement d'onglet, petits éléments |
| `--duree-moyenne` | 240 ms | Fermeture, sortie d'un élément, retour juste / faux, changement d'écran |
| `--duree-longue` | 400 ms | Ouverture de la fiche, croissance d'une colonie, révélation |
| Séquence de célébration | **4 500 ms au plus**, au total (relevé le 17 novembre, décision 21 ; relevé de 2 500 à 4 500 ms le 9 décembre sur décision de l'auteur, pour l'écran de fin) | Fiche qui s'ouvre, écran de fin, carte après une partie (§ 7.3) |

### 6.2 Courbes

| Variable | Valeur | Usage |
|---|---|---|
| `--courbe-sortie` | cubic-bezier(0.2, 0.9, 0.25, 1) | Un élément qui **arrive** (fiche qui monte, annonce) : vif puis doux |
| `--courbe-entree` | cubic-bezier(0.4, 0, 1, 1) | Un élément qui **part** (fermeture) |
| `--courbe-standard` | cubic-bezier(0.4, 0, 0.2, 1) | Déplacement d'un point à un autre (descente de la carte, strie) |
| `--courbe-rebond` | cubic-bezier(0.2, 0.8, 0.3, 1.25) | Petits éléments seulement : étoiles, coche, colonie qui pousse |

### 6.3 Ressorts (ce qui suit le doigt)

Tout ce qui suit le doigt revient ou part **en ressort**, jamais avec une durée fixe. Paramètres (masse 1) :

| Ressort | Raideur | Amortissement | Usage |
|---|---|---|---|
| Vif | 420 | 32 | Carte de swipe relâchée qui part (les boutons reviennent par une transition CSS, décision 49) |
| Doux | 260 | 24 | Carte de swipe qui revient au centre, fiche relâchée qui revient |

Le ressort démarre à la vitesse du doigt au moment du relâchement. Il s'arrête quand l'écart est inférieur à 0,5 px et la vitesse à 0,01 px/ms. Ces paramètres sont des jetons de `jetons.css` (lot 106), lus par le code : ils ne s'écrivent nulle part ailleurs.

### 6.4 Règles de performance

- **Seules la position (`translate`), l'échelle, la rotation et l'opacité s'animent.** Jamais une largeur, une hauteur, une marge, une ombre ni un flou.
- Exceptions : le tracé de la strie (une seule ligne SVG courte, § 7.3) ; aucune autre.
- Le grain et la matière (§ 9.19) sont des **filtres fixes** : jamais animés. Leur coût sur iPhone est à mesurer au lot 108.
- Une jauge qui se remplit s'anime par l'échelle horizontale, jamais par sa largeur.
- Le flou derrière la fiche est **fixe** : il est posé sur un calque qui apparaît en opacité.
- Cible : 60 images par seconde sur un téléphone d'entrée de gamme de 2022. Le lot 108 le vérifie sur les deux téléphones.

### 6.5 Boucles

**Une seule animation en boucle dans toute l'appli** : les deux ondes du niveau en cours sur la carte (§ 7.3). Le geste mimé de la règle du jeu (§ 10.6) joue trois fois puis s'arrête : ce n'est pas une boucle. Elle s'arrête quand une fiche est ouverte, quand l'appli passe en arrière-plan et quand le réglage « réduire les animations » est actif. Tout le reste joue une fois.

### 6.6 Réduire les animations

Si le téléphone est réglé pour réduire les animations :

- tout déplacement, zoom ou rebond est remplacé par un fondu de 120 ms ;
- les ondes du niveau en cours sont remplacées par un anneau fixe ;
- la séquence de célébration montre directement son état final, avec l'annonce ;
- le swipe suit toujours le doigt (c'est un geste, pas une animation), **sans rotation** ; la carte part en fondu ;
- la secousse de l'erreur est remplacée par le bandeau seul ; la vibration reste, si elle est activée.

### 6.7 Ce qui se passe d'un toucher

Toute séquence de plus de 400 ms se passe d'un toucher n'importe où : elle saute à son état final (sur l'écran de fin, un toucher hors des boutons). L'appli n'ignore jamais un toucher pendant une animation, sauf pendant les 80 ms d'un appui.

### 6.8 Vibration et sons

- **Vibration** (G14, lot 215) : 30 ms à une réponse fausse (`--duree-vibration`), **activée par défaut**, aussi en mode test ; une lame de Profil qui bascule la coupe, et l'activer fait vibrer une fois. Sur iPhone, où le navigateur ne la permet pas, le réglage est masqué (décision du lot 108). Porté par le **lot 215** (ajouté le 7 décembre), sur l'événement `correction` de l'écran de jeu.
- **Sons** : aucun au lancement (aucun lot ne les porte). S'ils arrivent, ils seront coupés par défaut.

---

## 7. Animations clés

### 7.1 Appui sur un bouton

- **Bouton en relief** (principal, boss, « Tous les mondes ») : au contact, il descend de 4 px et sa tranche passe de 5 px à 1 px ; son ombre portée ne bouge pas ; aucune couleur ne change (décision 36).
- **Bouton plat** (secondaire, lien d'action, icône, danger) : au contact, échelle 0,97. **Onglet de la navigation** : l'icône passe à l'échelle 0,92 (§ 9.3).
- Contact et relâchement : transition de `--duree-contact`, `--courbe-standard` ; **pas de ressort** (décision 49). L'action part au relâchement.
- Doigt qui glisse hors du bouton avant de relâcher : retour à l'état de repos, aucune action.
- Bouton désactivé : aucune réaction.

### 7.2 Fiche de niveau (continuité)

- **Ouverture** : la colonie touchée grandit et glisse jusqu'à la place de l'aperçu rond de la fiche, pendant que la fiche monte du bas ; 400 ms, `--courbe-sortie`. Le voile et le flou apparaissent en 240 ms.
- **Fermeture** (bouton, toucher sur le voile, touche Échap, bouton Retour, ou glissement vers le bas au-delà de 30 % de la hauteur ou à plus de 0,5 px/ms) : l'inverse en 240 ms, `--courbe-entree`. Un glissement trop court ramène la fiche en ressort doux.
- **Glissement** (décision 48) : le doigt tire la fiche depuis son haut (bandeau, poignée), ou depuis son contenu quand celui-ci est remonté tout en haut de son défilement ; sinon, le doigt fait défiler le contenu. La fiche suit le doigt 1:1 vers le bas et ne monte jamais au-dessus de sa place.
- **Mouvement réduit** : la fiche et le voile apparaissent et disparaissent en fondu de 120 ms ; un glissement suit toujours le doigt (c'est un geste) ; relâchée, la fiche part en fondu ou reprend sa place d'un coup.
- La montée, la fermeture et le glissement sont faits au lot 106 ; la continuité colonie → médaillon, au lot 203.
- Fiche du boss ou d'un niveau verrouillé : même animation, depuis le bouclier ou le cercle pointillé.

### 7.3 Sur la carte, après une partie

Enchaînement au retour sur la carte ; total au plus 2,5 s (spec 212) ; passable d'un toucher. **Les durées en service sont celles de `client/design/jetons.css`** (`--carte-…`) ; celles des tableaux ci-dessous sont les valeurs d'origine. **Niveau rejoué** : seules les étoiles gagnées s'animent, sans annonce. Un dessin qui change passe par un fantôme.

| Étape | Animation | Début | Durée | Courbe |
|---|---|---|---|---|
| Niveau réussi | La colonie pousse (échelle 0,05 → 1,08 → 1) | 0 | 400 ms | rebond |
| Étoiles (pastille de la carte) | Une par une, **de gauche à droite** (spec 212) : échelle 0 → 1,18 → 1 et rotation −35° → 0 | 300 ms, puis toutes les 350 ms | 420 ms chacune | rebond |
| Annonce | « Niveau réussi · 2 étoiles » | 300 ms | 240 ms à l'entrée, 2 s affichée, 240 ms à la sortie | sortie / entrée |
| Niveau suivant | La strie se dessine jusqu'au point suivant | 700 ms | 600 ms | standard |
| Point suivant | Ses ondes commencent | 1 300 ms | — | — |

**Boss réussi, changement de monde** :

| Étape | Animation | Début | Durée | Courbe |
|---|---|---|---|---|
| Bouclier | Le bouclier passe à l'or (fondu) | 0 | 240 ms | standard |
| Annonce | « Boss réussi · le monde 3 s'ouvre » | 0 | comme ci-dessus | — |
| Descente | La carte défile jusqu'à la boîte suivante | 300 ms | 700 ms | standard |
| Couvercle | Il se soulève de 14 px, puis glisse vers le haut à droite en tournant de 16° et s'efface | 1 000 ms | 160 ms + 340 ms | standard, puis entrée |

**Monde maîtrisé** : au moment où le monde le devient, un seul reflet passe sur ses colonies dorées (une fois), puis elles restent fixes ; annonce « Monde N maîtrisé ». Si le monde suivant s'ouvre en même temps : le reflet d'abord, la descente ensuite.

**Ondes du niveau en cours** : deux anneaux orange qui grandissent de 1 à 2,1 et s'effacent, 1 800 ms, le second décalé de 900 ms. L'étiquette « Jouer » est fixe.

**Contamination** : le voile apparaît en fondu (400 ms) à l'ouverture de la carte, puis reste fixe. Quand on rejoue le niveau : il se contracte à 0,4 et s'efface (400 ms, entrée), annonce « Colonie assainie ».

Aucune de ces animations ne joue après une partie du mode test (spec 213, § 6.7).

### 7.4 Swipe

- Les largeurs, hauteurs et bords de cette section sont ceux de la **zone de jeu** (§ 5.5, § 14.1), jamais ceux de l'écran.
- La carte suit le doigt **1:1**. Rotation = déplacement horizontal / largeur de la zone de jeu × 12°, au plus 12°.
- **Validation** : déplacement au-delà de 30 % de la largeur (directions gauche et droite) ou de 25 % de la hauteur (haut, bas, diagonales), **ou** vitesse d'au moins 0,6 px/ms dans une direction affichée au relâchement, mesurée sur les 80 dernières ms du geste.
- **Direction** : la direction affichée (2 à 5) la plus proche de l'angle du geste, si l'écart est de moins de 67,5° ; sinon, comme vers une direction non affichée, c'est un geste trop court (spec 204).
- **Zone cible** : le bouton de la direction s'allume progressivement entre 40 % et 100 % du seuil (opacité 0,6 → 1, échelle 1 → 1,06), par un calque allumé dont seules l'opacité et l'échelle changent.
- **Départ** : la carte continue à sa vitesse et sort de la zone de jeu, en 240 ms au plus.
- **Geste trop court** : retour au centre en ressort doux.
- **Boutons aux bords** : chaque direction a un vrai bouton, au bord de la zone de jeu, qui fait partir la carte dans sa direction ; c'est aussi l'accès des lecteurs d'écran et du clavier.
- **Disposition** (décision 60) : en mise en page large, les boutons sont en grille de 3 × 3 autour de la carte ; **sur téléphone** (moins de 600 px), au-dessus de la carte (gauche, haut, droite ; les coins hauts au-dessus d'eux) et en dessous (coins bas et bas), la carte prenant toute la largeur ; à cinq directions, un bouton flottant au milieu à droite, devant la carte, et le geste vise la place du bouton. Détail : `lot-204.md`, décision 8, § 6.9.
- **Aspect** (décision 60) : carte d'encre avec grain sombre et ombre `--ombre-4` ; boutons en relief d'encre, calque allumé crème ; en apparence sombre (décision 59), carte et boutons en verre dépoli.
- **Fluidité** (mesures sur iPhone du 8 décembre) : une seule pose par image d'écran ; mesures et jetons lus une fois à l'appui ; les matières du fond et les calques allumés ont leur propre calque.
- La carte suivante est déjà en place, sous la première, à l'échelle 0,96 ; elle passe à 1 en 240 ms.
- **Vrai/faux éclair** (lot 602, pas encore codé) : deux directions et un chrono de dix secondes ; aucun chrono en mode test.

### 7.5 Retour juste / faux

Tranché par les specs 204 à 206 et le code des 8 et 9 décembre (décisions 58, 61 et 65).

- **Réserve du bandeau** : une bande de 56 px en bas de l'écran de jeu, toujours là, vide hors d'une correction ; elle garde les commandes du bas libres.
- **Juste** : bandeau `--juste` avec une coche qui fait un rebond, monté de sa hauteur en fondu, 240 ms ; il reste 1 200 ms (`--duree-bandeau-juste`) et repart en fondu. La question suivante est jouable dès qu'elle est en place ; la réponse suivante retire le bandeau d'un coup.
- **Faux** : bandeau `--faux` avec une croix et « La bonne réponse : … » (au Tri : « 2 sur 3 bien placées ») ; la réponse choisie fait une secousse horizontale (trois allers-retours de ±6 px, 240 ms) et la bonne réponse est montrée juste ; vibration si activée. **Il ne bloque rien** (décision 61) :
  - **swipe** : le bandeau reste 5 s (`--duree-bandeau-faux`) ou jusqu'à la réponse suivante ; la carte suivante est jouable tout de suite ;
  - **QCU, QCM, Tri** (enchaînement en fondu) : la correction reste sur les choix et le bandeau dans la réserve ; **un appui n'importe où** (sauf Quitter) ou une touche mène à la suite, ignoré pendant le temps de lecture (décision 65) ;
  - **dernière question** fausse : le bandeau reste jusqu'à un appui ou 5 s, puis la partie finit.
- **Lien « Signaler »** (lot 311, validé par l'auteur le 25 décembre) : dans la tête du bandeau « Faux », compact ou déplié, **sous « Faux », à gauche** ; `--texte-legende`, graisse 700, souligné, couleur du texte de la tête. La bonne réponse garde sa largeur, la tête sa hauteur. Sa zone touchable couvre tout le bloc « ✕ Faux » (au moins `--signalement-zone-lien`, 44 px) : y toucher ouvre le formulaire, sans mener à la suite. Une fois envoyé : « Signalé », non souligné, `--opacite-desactive`, inactif.
- Le bandeau porte toujours un texte (« Juste », « Faux », la bonne réponse ou « N sur T bien placées ») : jamais la couleur seule.
- **Enchaînement** : le swipe s'empile (carte suivante dessous, § 7.4) ; le QCU, le QCM et le Tri passent **en fondu** : après une réponse juste, `--duree-lecture-correction` (700 ms) laisse lire la correction, puis la question sort vers la gauche de `--deplacement-question` (24 px) en fondu et la suivante entre de la droite, 240 ms chacune ; entre une question de swipe et une autre mécanique, toujours en fondu.
- **En classé** (lot 404, pas encore codé) : le bandeau dit « Juste » ou « Faux », rien entre les deux et rien de plus (décision 58).
- **L'explication** (P1, lot 207) : quand la question en a une, le bandeau « Faux » **se déplie** au-dessus des commandes (corps en paillasse claire, au plus 60 % de la zone de jeu, qui défile) et **attend un appui pour toutes les mécaniques**, swipe compris. Sans explication, rien ne change.
- Mouvement réduit : bandeaux et changements de question en fondu de 120 ms, sans déplacement ; pas de secousse ni de rebond ; le temps de lecture reste.

### 7.6 Changements d'écran

- Entre les onglets de la navigation : fondu 120 ms, sans déplacement. L'appli s'ouvre toujours sur la carte.
- Vers un écran enfant (fiche espèce, écran de jeu, écran de fin) : l'écran arrive de 16 px plus bas en fondu, 240 ms, `--courbe-sortie` ; retour en sens inverse, 240 ms, `--courbe-entree`. Il occupe toute la colonne : la barre du haut et la navigation sont retirées tant qu'il est ouvert.
- Ouverture d'un dialogue : voile 240 ms ; le dialogue monte de 12 px en passant de l'échelle 0,96 à 1, en fondu, 240 ms, `--courbe-sortie` (décision 40). Fermeture : l'inverse, 240 ms, `--courbe-entree`.
- En mouvement réduit, chacun de ces changements est un fondu de 120 ms, sans déplacement ni échelle.
- **Bouton Retour** d'Android et geste retour (décision 47) : il ferme d'abord le dialogue ouvert (comme son bouton secondaire), sinon la fiche, sinon l'écran enfant ; sinon, depuis un autre onglet, il ramène à la carte ; depuis la carte, il laisse le téléphone quitter l'appli. L'adresse de la page ne change jamais : recharger rouvre la carte.

### 7.7 Logo à l'ouverture (lot 103)

Fond plein écran, logo centré : apparition en fondu 240 ms, affiché environ 1 s (plus longtemps seulement si le démarrage l'est), disparition en fondu 240 ms. Un toucher le fait passer. Avec l'interrupteur `accueil.logo` éteint, rien ne s'affiche.

---

## 8. Accessibilité

- **Contraste AA** partout (tableaux du § 3). Une couleur ajoutée doit être vérifiée par calcul, pas à l'œil.
- **Jamais la couleur seule** (§ 2) : états des niveaux par forme, étoiles par remplissage, juste / faux par icône et texte, comparaison de l'Admin par libellé écrit.
- **Focus visible** : anneau de 3 px `--bleu`, décalé de 2 px, sur tout élément atteint au clavier. **Sur la paillasse sombre** (fiche du boss), anneau `--orange`, 3 px, décalé de 3 px (décision 56).
- **Vrais éléments** : boutons, liens et champs natifs, jamais un bloc rendu cliquable.
- **Libellés** : chaque point de la carte a un libellé complet (« Niveau 4 : <titre>, verrouillé ») ; chaque bouton icône a un libellé ; les dessins décoratifs sont ignorés des lecteurs d'écran.
- **Annonces** (réussite, enregistrement) lues par les lecteurs d'écran sans prendre le focus.
- **Langue** de la page : français.
- **Réduire les animations** : § 6.6.

---

## 9. Composants

Chaque composant a les états : repos, appui (§ 7.1), focus (§ 8), désactivé quand il y a lieu.

### 9.1 Boutons

| Composant | Hauteur | Aspect | Rayon | Texte |
|---|---|---|---|---|
| **Principal** (Jouer, Rejouer, Continuer) | 60 | **En relief** : dégradé `--encre-haut` → `--encre`, tranche de 5 px `--encre-ombre` dessous, reflet clair de 1 px en haut, ombre portée douce ; texte et icône `--creme` | 18 | Inter 800, 19 px |
| **Boss** (Jouer) | 60 | En relief, `--orange-boss` (§ 3.10), icône bouclier | 18 | Inter 800, 19 px |
| **Tous les mondes** | 54 | En relief, comme le principal ; icône de boîtes empilées ; centré en bas, flottant sur la carte | 18 | Inter 800, 15 px |
| Secondaire (Rejouer sur l'écran de fin, Précédent / Suivant de l'Admin) | 50 | Surface claire translucide, bord 1,5 px `#B8C3D1`, texte `--texte` | 16 | Inter 700, 16 px |
| Lien d'action (Revoir les fiches espèces) | 44 | Sans fond, icône + texte `#3A2E14` | — | Inter 600, 15 px |
| Icône | 44 × 44 | Rond, blanc à 88 % sur la gélose, `rgba(255,255,255,.10)` sur l'encre | rond | icône 18 |
| Danger (Admin, action d'un dialogue irréversible) | 48 | **Sans fond** (décision 41), bord 1,5 px `--faux`, texte `--faux` | 16 | Inter 600, 15 px |

- **Appui d'un bouton en relief** : il descend de 4 px et sa tranche passe de 5 px à 1 px, en 80 ms ; il remonte au relâchement ; son ombre portée ne change pas. Un bouton plat se comprime (échelle 0,97). Aucun ressort (§ 7.1).
- **Désactivé** : opacité 0,45, aucune réaction ; si la raison n'est pas évidente, un texte à côté la donne.
- **Enregistrement en cours** (cas permis seulement) : l'indicateur du § 9.10 précède le texte (« Enregistrement… ») ; le bouton est inactif pendant ce temps.
- Jamais de curseur loupe : le curseur d'un élément touchable est la main.

### 9.2 Barre du haut

- **Masquée par défaut** sur la carte (décision 31). Elle apparaît 2,5 s à l'ouverture de l'appli, une fois l'écran d'ouverture disparu, pour qu'on sache qu'elle existe, puis glisse hors de l'écran : translation de toute sa hauteur et fondu, 240 ms, `--courbe-sortie` (en mouvement réduit : fondu de 120 ms). Un toucher sur la paillasse, hors d'un niveau ou d'une boîte, la fait revenir ; un second la cache. Un glissement ne la déclenche pas. Le focus du clavier sur l'un de ses éléments la fait revenir.
- 72 px + marge haute ; padding 0 16 px ; écart 12 px ; fond **`--encre` uni** ; filet `--creme` à 22 % sur le bord bas ; ombre portée `0 10px 24px rgba(10,16,28,.30)` (toile).
- De gauche à droite : logo (§ 9.14) ; surtitre (`--texte-surtitre`, `--gris-sur-encre`) au-dessus du titre (Bricolage 18 px, 700, blanc, sur une ligne, coupé par des points de suspension) ; sur la carte, la pastille du total d'étoiles (padding 6 / 11 px, fond `--creme` à 12 %, filet `--creme` à 30 %, étoile `#F7C843` de 15 px, nombre `--creme` en Inter 800, 14 px, chiffres à chasse fixe).
- **Sur la carte** : surtitre « CARTE », titre « Monde 2 · Entérobactéries » dans la vue zoomée, « Tous les mondes » dans la pile (lot 202) ; la pastille d'étoiles n'apparaît que si la progression donne un total (lots 202 et 208), jamais en mode test (§ 12.3).
- **Hors de la carte** (Modes, Collection, Profil, Admin) : la barre reste affichée ; surtitre « MICROSWIPE », titre = nom de l'onglet ; pas de pastille d'étoiles (décision 46).
- **Pas de bouton icône** (décision 46) : un lot qui en aurait l'usage le demande, avec son icône.

### 9.3 Navigation du bas

- Masquée et rappelée avec la barre du haut, sur la carte seulement (même mouvement, vers le bas).
- 76 px + marge basse ; padding 6 / 8 / 10 px ; une colonne par entrée, écart 4 px ; fond **`--encre` uni** ; filet `--creme` à 22 % sur le bord haut ; ombre portée `0 -10px 24px rgba(10,16,28,.30)` (toile).
- Chaque entrée est un vrai bouton : icône de 22 px (marge 4 / 14 px, rayon 12) au-dessus du libellé (`--texte-legende`), écart 4 px.
- **Carte, Modes, Collection, Profil**, et **Admin** en cinquième entrée pour un compte qui a le droit « contenu ». Icônes de labo, trait 1,8 px :

| Entrée | Icône |
|---|---|
| Carte | Boîte de Pétri vue de dessus, avec sa strie |
| Modes | Deux tubes à essai inclinés en V, avec liquide et bulles (choix de l'auteur, 3 décembre) |
| Collection | Bocal d'échantillons, avec liquide et colonies (choix de l'auteur, 3 décembre) |
| Profil | Blouse de labo |
| Admin | À dessiner avec le lot 501 (une clé de labo, par exemple) |

- Entrée active : `--creme`, 800, pastille `--creme` à 14 % derrière l'icône (rayon 12), avec un filet intérieur `--creme` à 28 % (toile) ; marquée comme page courante. Inactives : `--gris-sur-encre`, 600. Au toucher, l'icône se comprime (0,92).
- Les tracés des quatre icônes sont ceux de la toile (planche « B + D ») ; l'icône d'Admin reste à dessiner (§ 15, point 9).
- En mise en page large, les entrées se répartissent sur 560 px au plus, centrées (§ 5.5).

### 9.4 Nom de la mécanique

- **Sur la fiche** : toujours visible, en étiquette `--encre` / `--creme` (Bricolage 14 px, 700) à cheval sur le bord du bloc de règle du jeu (§ 10.6).
- **Sur la carte** : un scotch écrit à la main au-dessus de la colonie, **dans la vue zoomée seulement**, **une fois le niveau joué au moins une fois** ; jamais sur un boss ni une révélation ; remplacé par « à réviser » quand le niveau l'est (§ 10.4).
- Libellés : le type passe d'abord (« Boss », « Révélation »), puis la mécanique :

| Valeur | Libellé |
|---|---|
| `swipe` | Swipe |
| `qcu` | QCU |
| `qcm` | QCM |
| `tri` | Tri |
| `intrus` | Intrus |
| `arbre` (lot 603) | Arbre |
| `mesures` (lot 606) | Conduite |
| autres mécaniques de la phase 6 | Libellé dans la spec du lot |
| **toute autre valeur** | Jeu |

Ajouter une mécanique = ajouter une ligne à cette table (et au client) ; « Jeu » couvre une mécanique tant que sa ligne n'existe pas.

### 9.5 Étoiles

- **Forme commune** : étoile à cinq branches arrondies. Pleine : dégradé or (`#FFE9A0` → `#F7C843` → `#E09A1B`), contour `--etoile-claire`, petit reflet blanc, ombre dorée. Vide : **fond plein `#F4F6F9`**, contour `--bordure-forte`, pour rester lisible sur n'importe quel fond.
- **Trio de la fiche et de l'écran de fin** : trois étoiles, **celle du milieu plus grande et plus haute** et celle de droite un peu plus grande que celle de gauche (fiche : 50 / 66 / 58 px, relevée de 14 px ; fin : 64 / 84 / 74 px, relevée de 16 px ; tailles de droite choisies par l'auteur le 3 décembre).
  - Gauche = 1re étoile (`etoiles.seuil_1`), droite = 2e (`seuil_2`), milieu = 3e (`seuil_3`).
  - Sur la fiche, le pourcentage est écrit sous chaque étoile (12 px, 700, `--texte-2`).
  - Elles se remplissent **dans cet ordre : gauche, droite, milieu** (§ 7.3).
  - Le trio ne chevauche jamais une gélose.
- **Pastille de la carte** : sous la colonie, fond `--pastille`, trois petites étoiles de 9 px (`--etoile` / contour `--etoile-vide-sombre`), dans la vue zoomée seulement. À la suite sur une ligne, elles se remplissent **de gauche à droite** (décision de l'auteur, 3 décembre).
- **Jamais sur un boss.**

### 9.6 Pastille d'état

Rayon pastille, `--texte-legende` (12 px, taille minimale de l'appli ; la toile écrit 11,5 px, relevé par la spec 202), 700, sur une ligne, couleurs du § 3.12. Textes : « ★ Maîtrisé », « ★ 7 · en cours », « Ouvert », « Fermé ». Composant `creerPastilleDEtat` (lot 202).

### 9.7 Mentions de la fiche

Les anciens encadrés sont remplacés par **une ligne en italique** sous le titre, centrée, 13 px :

| Mention | Couleur | Texte |
|---|---|---|
| Version simplifiée | `--orange-texte` | « Certaines nuances t'attendent plus loin dans le jeu. » (avec le tampon, § 9.17) |
| À réviser | `--texte-2` | « La colonie se contamine avec le temps. Rejoue le niveau pour l'assainir. » |

Restent des encadrés : l'erreur (`--faux-clair`, texte `#9A2A22`, toujours suivi d'une action si possible) et l'information de l'Admin (`--bleu-clair`). L'indice de certitude (P3) est réservé : aucun lot ne le porte.

### 9.8 Fiche (feuille qui monte)

Hauteur 704 px (au plus 88 % de l'écran ; au-delà, le contenu défile) ; rayon 26 en haut ; ombre `--ombre-3` ; voile `--voile` et flou fixe de 5 px derrière. Le contenu est au § 10.6 (niveau) et au § 11 (boss). En mise en page large, la fiche mesure 600 px de large au plus, centrée au bas de la colonne (§ 5.5).

### 9.9 Annonce

Pastille `--texte` (fond) et texte blanc 14 600, rayon pastille, `--ombre-4`, centrée en haut de l'écran (sous la marge de sécurité, la barre du haut étant masquée). Une ligne, au plus 32 caractères. Lue par les lecteurs d'écran. Sert aussi de bulle quand on touche un niveau verrouillé : « Réussis le niveau précédent ».

« Au plus 32 caractères » est une **règle de rédaction** des lots qui appellent l'annonce, pas un contrôle : un texte plus long s'affiche quand même, sur une ligne (composant `annoncer`, lot 202). « Boss réussi · le monde 12 s'ouvre » en fait 33 : **exception acceptée** (spec 212).

### 9.10 Indicateur de chargement

Anneau de 20 px qui tourne (rotation, 800 ms par tour), `--bleu` sur `--surface-2`, **toujours accompagné d'un texte**. Autorisé **seulement** dans les cas du plan § 8 : premier chargement du contenu après connexion, enregistrement d'une correction du mode test, correction du pré-test et du post-test, écrans de l'espace Admin. **Jamais en jeu.**

### 9.11 Dialogue de confirmation

Référence visuelle : planche G2 de la toile (décision 40).

- Centré sur `--voile` (sans flou), largeur 100 % − 32 px (au plus 400 px), rayon 16, **paillasse claire** (§ 9.19, décision 39) avec le reflet de la fiche, ombre `--ombre-4` ; padding 40 px en haut, 24 px ailleurs.
- **Titre sur un scotch** (§ 9.16) : `--texte-titre-scotch`, texte et fond du scotch, sur une ligne ; **centré sur l'axe horizontal**, tourné de −3°, à cheval sur le bord haut (son haut 17 px au-dessus du dialogue) ; ombre `--ombre-1`. C'est le vrai titre du dialogue, lu par les lecteurs d'écran.
- Texte `--texte-corps`, `--texte`, aligné à gauche, 20 px au-dessus des boutons.
- Boutons : sur téléphone, empilés, écart 12 px, l'action au-dessus ; au-delà de 600 px, côte à côte, l'action à droite. L'action est un **bouton principal**, ou un **bouton de danger** quand elle est irréversible (décision 41) ; l'autre est un bouton secondaire (« Annuler » par défaut). **Les deux boutons ont la même hauteur, `--hauteur-bouton-dialogue` (50 px)** (retouche de l'auteur, 3 décembre).
- Le dialogue ne se ferme pas d'un toucher sur le voile quand l'action est irréversible ; Échap et le bouton Retour valent toujours le bouton secondaire.
- Entrée et sortie : § 7.6.

### 9.12 Champs (Admin, outils du mode test)

Libellé au-dessus (13 600, `--texte`), champ 44 px de haut (plus pour un texte long), bord 1,5 px `--bordure-forte`, rayon 8, focus `--bleu` 2 px. Erreur sous le champ, en `--faux` 13 avec une icône. **Le texte d'un champ est à 16 px** (lot 303 : en dessous, l'iPhone agrandit la page).

**Formulaire de signalement** (lot 311, validé par l'auteur le 25 décembre) : pendant la partie, dans une fiche (§ 9.8) ; dans la revue, déplié sous l'entrée. De haut en bas : le titre de la question (`--texte-corps`, 700), une phrase d'introduction (`--texte-corps`, `--texte-2`), le message (hauteur `--signalement-hauteur-message`, 120 px), la réponse proposée, facultative (`--signalement-hauteur-reponse`, 72 px), « Envoyer » en bouton principal sur toute la largeur, inactif sans message, puis « Annuler » en lien d'action. Texte des champs à 16 px, aucun texte indicatif. Après l'envoi, annonce « Merci, c'est noté. » (§ 9.9).

### 9.13 Carte d'invitation à installer (lot 103)

Référence visuelle : planche F de la toile, téléphones 3 et 4. Carte en paillasse claire (§ 9.19), rayon 16, `--ombre-2` et reflet de la fiche, padding 16, contenu en colonne, écart 12 px :

1. titre `--texte-titre-2` ;
2. texte `--texte-corps` ;
3. selon le moyen d'installer (spec 103) :
   - **bouton** (Android, ordinateur) : bouton principal « Installer », sur toute la largeur ;
   - **consignes** (iPhone, décision 43) : deux étiquettes encre (`--encre` / `--creme`, `--texte-etiquette`, rayon pastille, padding 6 / 12 / 6 / 10 px, icône de 16 px, ombre de l'étiquette) séparées par une flèche (`--texte-2`), centrées et passant à la ligne s'il le faut : « Partager » (icône de partage) puis « Sur l'écran d'accueil » (carré avec un plus) ; décoratives (ignorées des lecteurs d'écran) ; dessous, le texte de la spec 103, centré, `--texte-corps`, `--texte-2` ;
4. lien d'action « Plus tard ».

Textes : ceux de la spec 103, et les deux étiquettes ci-dessus. Dans Profil, la carte prend la place de la ligne « Installer l'appli sur l'écran d'accueil » (§ 10 bis) ; sur l'écran de fin de niveau, elle monte dans une feuille, après la séquence (lot 207).

### 9.14 Logo

**Fourni le 17 novembre** : le logo MicroSwipe, deux fichiers PNG carrés de 1024 × 1024 px, au fond crème `#FFE9B0`, cartes bleu nuit et orange (`client/images/logo-ios.png`, dessin grand ; `client/images/logo-android.png`, dessin réduit avec une marge). Emplacements :

- **Barre du haut** : `logo-ios.png`, 36 × 36 px, rayon 10, **posé tel quel sur le bandeau `--encre`, sans pastille** (décision de l'auteur du 17 novembre : le fond crème du logo se détache du bleu nuit).
- **Écran d'ouverture** (§ 7.7) : `logo-ios.png`, 160 px de large, centré sur un fond plein **`#FFE9B0`**, le fond crème du logo (décision du 17 novembre), qui s'y fond.
- **Icône de l'appli** (lot 103) : `logo-ios.png` pour l'iPhone, `logo-android.png` pour les icônes du manifeste ; `background_color` du manifeste en `#FFE9B0`.

### 9.15 Médaillon

Le rappel du niveau en haut de la fiche : un rond de 116 px qui chevauche le bas du bandeau de gélose. Bord en plastique (dégradé clair), intérieur = gélose du monde avec son grain, et au centre :

| Cas | Contenu |
|---|---|
| Niveau joué | La colonie (54 px), avec son halo ; le voile s'il est à réviser |
| Niveau jamais joué | Un cercle pointillé blanc |
| Révélation non jouée | Une loupe blanche |
| Boss ouvert | Bord doré, intérieur sombre, bouclier doré |
| Boss verrouillé | Bord gris acier, intérieur sombre, cadenas `--gris-sur-encre` |

Il apparaît par une mise à l'échelle 0,3 → 1 (600 ms, rebond, après 200 ms) ; dans l'appli, il naît de la colonie touchée (§ 7.2) : **un fantôme de la colonie** glisse et grandit jusqu'à sa place pendant que la fiche monte (700 ms à l'ouverture, retouche de l'auteur du 7 décembre) ; sans continuité possible (colonie absente de l'écran, mouvement réduit), il apparaît par sa mise à l'échelle. Détail : `lot-203.md` § 6.6.

### 9.16 Scotch

Le motif signature de l'appli (§ 3.11). Usages, et seulement ceux-là :

| Usage | Où | Couleur |
|---|---|---|
| Étiquette d'une boîte (« Monde 2 · Entérobactéries ») | Sur la boîte, vue zoomée | `--scotch` |
| Étiquette de la mécanique | Au-dessus de la colonie, vue zoomée, après la 1re partie | `--scotch` |
| « à réviser » | À la place de l'étiquette de la mécanique | `--scotch-revision` |
| Scellé d'un monde fermé | Un long ruban en travers du couvercle, qui déborde de la boîte | `--scotch` |
| Message d'un monde fermé | Un morceau écrit, sur le ruban : « Réussis le boss du monde N pour l'ouvrir. » | `--scotch` |
| Titre de la fiche et de l'écran de fin (« Monde 2 · Niveau 4 ») | Sur le bandeau de gélose, en haut à gauche | `--scotch` |
| Résumé d'un monde dans la pile (« Monde 2 ») | À cheval sur le haut de la petite fiche | `--scotch` |
| « Niveau suivant débloqué », « Monde suivant débloqué » | Écran de fin | `--scotch` |
| Titre d'un dialogue | Centré, à cheval sur le bord haut du dialogue, tourné de −3° (§ 9.11) | `--scotch` |
| Étiquette à ranger du Tri, aspect Petri (décision 64) | Une étiquette par fait, posée dans les boîtes | `--scotch` |
| Libellé d'une case du Tri (boîte de Petri, portoir de tubes) | À cheval sur le bord de la boîte, au-dessus du portoir | `--scotch-revision` pour les boîtes de Petri (bleuté, distinct des étiquettes) ; `--scotch` pour les portoirs |

Quand un monde s'ouvre, son scotch part avec le couvercle.

### 9.17 Tampon « Version simplifiée »

En haut à droite de la fiche, sous le bandeau ; tourné de 8° ; double filet `--orange-texte` ; fond `--orange-clair` ; Inter 800, 10 px, petites capitales espacées, sur deux lignes. **Posé, jamais animé** (décision 23).

### 9.18 Objets de paillasse

- **Un objet par monde**, toujours le même (décision 24), parmi **quinze** (décision 55, 7 décembre), choisis pour rappeler le thème du monde. **L'objet d'un monde se choisit par sa colonne `Ordre`**, pas par son rang : objet n° ((`Ordre` − 1) modulo 15) + 1 du tableau ci-dessous ; si `Ordre` est illisible, le rang de la boîte le remplace. Un monde garde donc son objet quand un autre devient visible ; au-delà de quinze mondes, la liste reprend au début.

| # | Objet | Tracé |
|---|---|---|
| 1 | Tube à essai | toile |
| 2 | Anse d'ensemencement | toile |
| 3 | Lame de microscope | toile |
| 4 | Stylo | toile |
| 5 | Sachet d'anaérobiose | nouveau |
| 6 | Cassette de test rapide | nouveau |
| 7 | Pipette Pasteur | nouveau |
| 8 | Trois disques d'antibiotiques | nouveau |
| 9 | Pince brucelles | nouveau |
| 10 | Paire de gants | nouveau |
| 11 | Écouvillon | nouveau |
| 12 | Flacon d'hémoculture | nouveau |
| 13 | Lunettes de protection | nouveau |
| 14 | Papier griffonné | nouveau |
| 15 | Tasse de café | nouveau |

- **Tracés et poses** : `lot-202.md` § 6.9. Les quatre de la toile y sont recopiés, leurs couleurs remplacées par des jetons ; les onze nouveaux sont dessinés par Claude Code au lot 202 et **validés par l'auteur sur le catalogue avant le commit**.
- **Deux styles, au choix de l'interne** (lot 216, décision de l'auteur du 22 décembre) : **cartoon**, par défaut, et **sérieux** (les objets du lot 202, inchangés). Mêmes quinze objets, mêmes noms, même ordre ; chaque style a ses tailles et ses poses. Seuls les objets de la paillasse changent : **la collection reste toujours cartoon**. Tracés et poses du cartoon : `lot-216.md` § 6.4 et annexe A.
- **Style cartoon** : contour `--cartoon-contour` (encre) de 6, traits intérieurs de 4 à 5, hachures de 3 (en unités du dessin), reflets blancs ; couleurs du § 3.14 ; **aucun violet, rose, rouge ni vert**.
- **Style sérieux** : à plat avec un modelé léger et une ombre douce, en quelques formes simples (une dizaine au plus), à des proportions comparables à celles de la toile.
- **Dans les deux styles** : dessinés en vectoriel ; couleurs prises dans la palette de l'interface, jamais écrites en dur ; **jamais un contenu lisible** (le papier griffonné porte des traits et au plus « à revoir ! »).
- **Placement** :
  - vue zoomée : à côté de la boîte, à moitié caché par elle et à moitié sorti de l'écran, **du côté opposé aux résumés de la pile** (à gauche) ;
  - pile : dans la colonne des résumés, entre deux résumés, sous celui de son monde (décision 33) ;
  - fiche et écran de fin : l'objet du monde, à moitié sorti du bord, sans toucher un texte (lots 203 et 207, par le composant `creerObjet` du lot 202).
- Décoratifs : ignorés des lecteurs d'écran, jamais touchables.

### 9.19 Matière (paillasse, gélose)

Aucune surface n'est d'une couleur unie, sauf les bandeaux et les boutons :

- **Paillasse claire** (fiche, écran de fin, invitation) : dégradé `#F3F6FA` → `#E9EFF5` → `#E1E8F0`, une **marbrure** bleutée très légère (bruit basse fréquence, opacité ≈ 16 %), un **grain fin** (bruit haute fréquence, ≈ 9 %), une lumière douce venant du haut à gauche et une ombre bleutée en bas.
- **Paillasse sombre** (fiche du boss, apparence sombre du jeu) : dégradé `--encre` → `#121A26`, **grain sombre** (filtre `matiere-grain-sombre`, ≈ 6 %, lot 203).
- **Gélose** : le dégradé du milieu (§ 3.8) et un **grain irrégulier** clair et foncé mêlés (bruit), **jamais une grille de points** (décision 28).
- Ces textures sont des filtres de bruit fixes, posés une fois (§ 6.4). Sur l'écran de jeu, elles ont leur propre calque, pour qu'un changement au premier plan ne les fasse pas recalculer (mesure sur iPhone du 8 décembre, § 7.4) ; le grain des géloses de la carte est une image fixe depuis le 7 décembre (lot 202).

### 9.20 Lames de microscope (lignes de Profil)

Référence visuelle : planche F de la toile, téléphone 1 (décision 42). Une ligne de Profil est une **lame de verre** posée sur la paillasse :

- centrée, au plus 300 px de large (440 px en mise en page large, § 5.5), au moins 84 px de haut (retouche de l'auteur, 3 décembre : proportions d'une vraie lame), rayon 4, écart 10 px entre deux lames ; le texte n'est pas sélectionnable ;
- verre : dégradé vertical blanc à 42 % → `#D6E4F2` à 30 % ; bord intérieur de 1 px `rgba(110,140,175,.42)` ; reflet de 1 px en haut (celui de la fiche) ; ombre `0 3px 6px rgba(20,30,50,.12)` ;
- à gauche, le **bout dépoli** (60 px de large, toute la hauteur) : **verre délavé** (retouche du 3 décembre), dégradé en diagonale blanc à 55 % → `#D6E4F2` à 22 %, sous un voile blanc à 35 % passé au grain fin (§ 9.19), séparé du verre par un filet de 1 px `rgba(110,140,175,.30)` ; il porte l'icône de la ligne (22 px, trait 1,8, `--revision-texte`) ;
- le texte, à 12 px du bout dépoli : `--texte-corps` ; **ligne d'action** (un vrai bouton) en 600 `--texte`, avec un chevron de 18 px `--texte-2` à droite ; **ligne d'information** en 400 `--texte-2`, sans chevron ;
- une ligne d'action se comprime à l'appui (§ 7.1) ; focus du § 8.

### 9.21 Écran vide

En attendant le lot qui le remplit (Modes, Collection) : au centre de la zone de contenu, l'icône de l'onglet en grand (48 px, trait 1,4, `--texte-3`) au-dessus d'une ligne `--texte-corps`, `--texte-2`, centrée ; écart 12 px ; marges latérales 32 px. Textes : § 10 bis.

**Carte sans contenu (lot 307)** : tant que le paquet « internes » n'est pas là, la paillasse de la carte porte cet écran vide en son centre, avec l'icône `tous-les-mondes` ; aux états « réseau » et « indisponible », un bouton `.bouton-secondaire` « Réessayer » suit le texte (désactivé pendant le chargement). Contraste calculé sur `--paillasse` : texte `--texte-2` au moins 5,1:1, icône `--texte-3` au moins 3,9:1 (§ 8). Textes (validés par l'auteur le 15 décembre) : « Chargement du contenu… » ; « Le contenu n'a pas pu être chargé. Vérifie ton réseau, puis réessaie. » ; « Le contenu n'est pas disponible pour le moment. Réessaie plus tard. » ; « Réessayer ».

---

## 10. La carte

### 10.1 Deux niveaux : la pile et le zoom

**La vue zoomée** (vue de jeu) :

- une boîte en plein écran (taille fixée au § 5.5 : environ 360 px de large sur un téléphone), les bords des boîtes voisines visibles en haut et en bas ;
- les étiquettes (scotch de la boîte, mécaniques, « à réviser », « Jouer »), les pastilles d'étoiles et les objets y sont visibles ;
- les niveaux y sont touchables ;
- **l'appli s'ouvre zoomée sur le monde en cours**, pour que le premier niveau se joue tout de suite ;
- **un glissement vertical** fait défiler la paillasse ; au lâcher, la caméra se cale sur le monde le plus proche ; un glissement de plus de 70 px environ passe au monde suivant ou précédent, **sans dézoomer** (décision 30) ; en butée, effet élastique (35 % du dépassement) ;
- sur ordinateur, un cran de molette passe d'un monde à l'autre.

**La pile** (vue d'ensemble) :

- les boîtes réduites (§ 5.5 : environ 190 px sur un téléphone) en colonne à gauche ; à droite, en colonne, un **résumé** par monde, centré sur la hauteur de sa boîte (décision 33) :
  - une petite fiche blanche à 92 %, rayon 14, filet bleuté et ombre douce, contenu centré ;
  - le scotch « Monde N » à cheval sur son bord supérieur ;
  - le nom du monde (Bricolage 15 px, 700), sur une ligne, ou sur deux lignes équilibrées et centrées ;
  - la pastille d'état (§ 9.6) ;
- les objets des mondes dans la colonne des résumés, entre eux (§ 9.18) ;
- **aucune étiquette sur les boîtes** (ni scotch, ni mécanique, ni étoiles, ni « Jouer ») ; seul le scotch qui scelle un monde fermé reste visible ;
- la pile défile verticalement (indispensable à 12 mondes), avec le même effet élastique ; la molette la fait défiler ;
- toucher une boîte ou son résumé zoome sur ce monde.

**Passer de l'une à l'autre** :

- zoom : toucher une boîte ou un résumé, écarter deux doigts, ou pincer sur le pavé tactile ;
- dézoom : le bouton « Tous les mondes » (§ 9.1), rapprocher deux doigts, ou pincer sur le pavé tactile ; la pile s'ouvre centrée sur le monde qu'on quitte ;
- transition : la caméra (position et échelle de toute la carte) glisse en 700 ms, `--courbe-standard` ; les étiquettes apparaissent ou s'effacent en fondu (240 ms) ; pendant un glissement du doigt, la carte suit sans transition ;
- au changement de monde après un boss réussi, la caméra glisse jusqu'à la boîte suivante, toujours zoomée, puis le couvercle s'ouvre (§ 7.3).

**Plein écran** : la carte occupe tout l'écran ; les bandeaux sont masqués (§ 9.2, § 9.3). « Tous les mondes » flotte en bas au centre et remonte au-dessus de la navigation quand celle-ci apparaît.

### 10.2 Boîtes et monde fermé

- Une boîte par monde **visible**, construite depuis la liste des mondes du paquet, dans l'ordre du chemin (aucun monde écrit dans le code) ; le premier monde est en bas, la pile monte ; boîtes reliées par un pointillé vertical.
- **Numéro** (décision 54) : « Monde N » est le **rang de la boîte parmi les mondes visibles**, sans trou (la boîte du bas est le monde 1). Il sert au scotch de la boîte, au résumé de la pile, au titre de la barre du haut et au message du couvercle. Quand un monde invisible apparaît, les numéros des mondes suivants changent.
- Chaque boîte : ombre portée floue, bord en plastique, gélose du milieu (§ 3.8) avec son grain, reflet du couvercle, quelques gouttes de condensation, scotch « Monde N · nom » en haut à gauche (vue zoomée).
- **Monde fermé** : couvercle translucide posé sur la boîte, **scellé par un long ruban de scotch** en travers, qui déborde ; sur le ruban, un morceau de scotch écrit à la main, sur deux lignes : « Réussis le boss du monde précédent pour l'ouvrir. » (avec le numéro : « … du monde 2 … »). Aucune jauge d'étoiles. Quand le monde s'ouvre, le couvercle part avec son scotch.
- **Avant le lot 208** (décision 53) : la carte est « tout ouverte » : aucun couvercle, tous les niveaux jouables ouverts, sans étoiles ni total d'étoiles. Le lot 208 branche la progression à la place. Une page de vérification du lot 202 montre tous les états des § 10.2 à § 10.4 (monde fermé et maîtrisé compris) à partir d'états fictifs.

### 10.3 Les colonies

- Aspect (lisse, muqueuse, rugueuse, puis de nouveau lisse…) selon le **rang du niveau dans son monde**, sans lien avec la mécanique ; boss plus grand.
- Monde maîtrisé : toutes ses colonies en `--or`.
- Points : 48 px de zone touchable (58 px pour le boss), répartis **à pas égal** le long d'une seule strie ; le premier niveau au début, **le boss au bout**.
- **Strie** (décision 52) : une courbe souple, sans angle, qui monte du bas de la gélose vers le haut en allers-retours ; les passes ondulent et penchent un peu, les virages ont chacun leur rayon. Le nombre de passes suit le nombre de niveaux du monde, boss non compté : 1 passe pour 1 ou 2 niveaux, 2 pour 3 à 5, 3 pour 6 à 8, 4 pour 9 à 12. Un gabarit fixe par nombre de passes ; **le gabarit est retourné (miroir gauche-droite) une boîte sur deux** (la 2e, la 4e…), si bien que deux boîtes voisines n'ont jamais la même strie. Points de passage, tracé et positions des colonies pour 1 à 12 niveaux : `lot-202.md` § 6.4. Toutes les colonies restent à distance du bord de la gélose, et deux colonies voisines à plus de 48 px l'une de l'autre sur un téléphone de 390 px. Plus de 12 niveaux dans un monde : la carte dessine les 12 premiers et signale l'anomalie.

### 10.4 États d'un point (vue zoomée)

| État (lot 208) | Dessin | Au-dessus |
|---|---|---|
| `reussi` | Colonie + pastille d'étoiles | Scotch de la mécanique |
| `reussi`, à réviser | Colonie + voile gris | Scotch « à réviser » (gris-bleu), à la place de celui de la mécanique |
| `ouvert`, niveau courant | Anneau `--orange` 3 px, cœur blanc, deux ondes | Étiquette « Jouer » (`--orange`, texte `#2A1600`) |
| `ouvert`, autre | Anneau `--orange` fixe | — |
| `verrouille` | Cercle pointillé blanc | — |
| Boss `verrouille` | Bouclier dans un cercle pointillé ; pastille « ★ 9 / 12 » dessous si seules les étoiles manquent | — |
| Boss `ouvert` | Bouclier, anneau `--orange` et ondes s'il est le niveau courant | — |
| Boss `reussi` | Colonie de boss en `--or`, bouclier doré, meilleur score en % | — |
| Monde maîtrisé | Colonies en `--or` ; scotch de la boîte « Monde N · maîtrisé » | Scotch de la mécanique |

Libellés pour les lecteurs d'écran : « Niveau 4 : <titre>, réussi, 2 étoiles », « Niveau 5, verrouillé », « Boss : <titre>, réussi, 92 % ». Règles exactes (pas de titre pour un niveau verrouillé, pluriel des étoiles, libellé d'un monde) : `lot-202.md` § 6.5 ; textes nouveaux, à confirmer par l'auteur (§ 15, point 18).

**Monde maîtrisé** (décision 6) : boss réussi **et** chaque niveau jouable du monde à 3 étoiles. Calculé par le lot 208 (champ `maitrise` de l'état de la carte, spec amendée le 17 novembre), sans rien stocker ; un niveau non jouable ne compte pas. **Il reste rejouable** : ses niveaux s'ouvrent et se rejouent comme tout niveau réussi (décision 34).

### 10.5 Toucher un point

- `reussi` ou `ouvert` : ouvre la fiche (§ 7.2).
- `verrouille`, niveau normal ou révélation : annonce « Réussis le niveau précédent » (§ 9.9). Rien ne distingue une révélation avant sa première partie (lot 211).
- Boss `verrouille` : ouvre la fiche du boss verrouillé (§ 11).
- Point d'un monde fermé : non touchable (sous le couvercle).

### 10.6 Fiche de paillasse d'un niveau

Référence visuelle : planche E1 et fiche de la planche « B + D ». De haut en bas :

1. **Bandeau de gélose** (132 px, rayon 26 en haut) : la couleur du milieu du monde (décision 35), son grain, un reflet, la poignée ; le scotch « Monde 2 · Niveau 4 » en haut à gauche, tourné de −4° ; le bouton « Fermer » en haut à droite.
2. **Médaillon** (§ 9.15), centré, à cheval sur le bas du bandeau.
3. **Tampon** « Version simplifiée » (§ 9.17) à droite du médaillon, s'il y a lieu.
4. **Titre** (Bricolage 27 px, 700), centré ; dessous, la mention en italique (§ 9.7) s'il y a lieu.
5. **Trio d'étoiles** (§ 9.5), avec les pourcentages lus dans `Reglages`.
6. **Règle du jeu** : un bloc blanc translucide (rayon 18, filet bleuté, ombre douce), avec :
   - le nom de la mécanique en étiquette `--encre` / `--creme` à cheval sur son bord supérieur (§ 9.4) ;
   - le **geste mimé** de la mécanique : pour le Swipe, une petite carte qui part vers « Oui » puis vers « Non », deux cibles qui s'allument quand elle arrive ; trois fois, puis immobile. Chaque mécanique a son geste mimé, dessiné avec sa spec : **QCU** (trois barres, un doigt touche celle du milieu, qui s'allume ; lot 205), **Tri** (une étiquette glisse dans l'une de deux cases, qui s'allume ; lot 206). **Une mécanique sans geste mimé** (le QCM à plusieurs réponses, au 9 décembre) : la fiche montre l'étiquette et la consigne seules (décision de l'auteur du 7 décembre) ;
   - la **consigne**, lue dans les données, 14 px, centrée, en lignes équilibrées.
7. **Repères** : « 12 questions » et « Meilleur : 2 étoiles » (ou « Pas encore joué »), 13 px, `--texte-2`, centrés.
8. **Bouton principal** « Jouer » ou « Rejouer » (§ 9.1), en bas.
9. **Lien d'action** « Revoir les fiches espèces », seulement si le niveau mène à au moins une fiche débloquée. Pour une révélation déjà jouée : « Revoir la nuance » (lot 211).

Fond : paillasse claire (§ 9.19), avec l'objet du monde (§ 9.18).

---

## 10 bis. Onglets hors de la carte (3 décembre)

Référence visuelle : planche F de la toile.

- **Fond** : paillasse claire (§ 9.19), toute la hauteur de la colonne, sous la barre du haut et la navigation, toujours affichées (§ 9.2, § 9.3). Le contenu est entre les deux, avec 24 px de marge en haut et en bas et 16 px sur les côtés ; il défile s'il dépasse.
- **Modes** (rempli au lot 404) et **Collection** (lots 210, 703), en attendant : écran vide (§ 9.21), avec les textes « Les modes de jeu arrivent bientôt. » et « Ta collection se remplira au fil des niveaux. » (décision 44).
- **Profil** : une colonne de lames (§ 9.20), dans un ordre fixe :
  1. « Installer l'appli sur l'écran d'accueil » (ligne d'action, spec 103), tant que l'appli n'est pas installée et qu'un moyen d'installer existe ; un appui la remplace par la carte d'invitation (§ 9.13) ; « Plus tard » la rend ;
  2. « N réponses en attente d'envoi » (ligne d'information, lot 309) ;
  3. « ELO 1012 · provisoire » (ligne d'information, lot 402).
  4. « Style des dessins : cartoon » ou « : sérieux » (ligne d'action, lot 216 ; ordre 45, après la vibration et avant le verrou) ; un appui ouvre une feuille à deux cartes illustrées, appliquées tout de suite. Icône `style` (crayon et trait, `lot-216.md` § 6.1), **à valider par l'auteur**.

  Une ligne sans texte n'apparaît pas. Un lot qui ajoute une ligne prend un ordre libre et l'écrit ici et dans l'index (point 84).

  | Ordre | Ligne | Lot |
  |---|---|---|
  | 5 | Compte | 303 |
  | 10 | Installer l'appli | 106 |
  | 15 | Pré-test, post-test | 313 |
  | 20 | Réponses en attente | 309 |
  | 25 | Retours sur les signalements | 503 |
  | 30 | ELO | 402 |
  | 32 | Tableau de bord personnel | 507 |
  | 34 | Badges | 701 |
  | 40 | Vibration | 215 |
  | 45 | Style des dessins | 216 |
  | 50 | Verrou | 303 |
  | 60, 70 | Classement ; notice | 312 |
  | 80 | Admin | 213 |
  | 85 | Résultats des tests | 314 |
  | 95 | Voir la spec (icône `copier`) | 504 |

  Les lots 313, 314, 402, 503, 504, 507 et 701 ne sont pas encore codés ; l'aspect de leurs lignes reste à valider par l'auteur.
- **Admin** : écran du lot 213, puis du lot 501 (§ 13).

---

## 11. Fiche du boss

Raisons du verrouillage calculées par la progression (spec 208, § 6.4, règle 7) ; référence visuelle : planche E2 et fiche du boss de la planche « B + D ».

### 11.1 Ce qui change par rapport à la fiche d'un niveau

- **Paillasse sombre** (§ 9.19), texte blanc, secondaire `--gris-sur-encre`.
- Bandeau : la gélose du monde, assombrie vers le haut, avec une lueur dorée en bas.
- Scotch « Monde 2 · Boss » ; au-dessus du titre, le mot « BOSS » (12 px, taille minimale de l'appli ; 11 px dans la toile, relevé par la spec 203 ; 800, petites capitales, `--orange-sur-encre`).
- Médaillon de boss (§ 9.15). Pas de tampon, pas d'étoiles, pas de règle du jeu ni de repères.
- Focus au clavier : anneau `--orange` (§ 8, décision 56).

### 11.2 Boss ouvert ou réussi

- **L'enjeu en deux grands chiffres**, côte à côte, séparés par un filet : « 20 » (« questions ») et « 90 % » en `--orange-sur-encre` (« pour ouvrir le monde suivant »). Bricolage 40 px ; légendes 13 px `--gris-sur-encre`. Les nombres viennent de `Mondes`.
- S'il a été joué : « Meilleur score » et une barre de 10 px, remplie en or jusqu'au meilleur score, avec un trait blanc au seuil.
- Bouton **Boss** « Jouer » (§ 9.1).

### 11.3 Boss verrouillé

À la place de l'enjeu, une **liste de conditions** : une ligne par condition, dans un cadre `rgba(255,255,255,.06)` (rayon 16), avec une pastille d'état (rond plein `#3A6FE6` et coche blanche si la condition est remplie, cercle `#8C96A6` sinon) et son texte en 15 px :

| Raison (spec 208) | Ligne affichée | Quand |
|---|---|---|
| `niveaux` | « Réussis tous les niveaux du monde (4 / 5) » | toujours affichée, cochée si la raison est absente |
| `etoiles` | « Étoiles : 9 / 12 », avec une rangée de petites étoiles (pleines pour les étoiles gagnées ; **au plus 15**, spec 203) | affichée si `etoilesRequises` n'est pas nul, cochée si la raison est absente |
| `monde_ferme` | « Ouvre d'abord ce monde » | seulement si la raison est présente |

- Pas de bouton. Si seules les étoiles manquent, une phrase en bas : « Gagne encore 3 étoiles en rejouant des niveaux. » (texte confirmé le 17 novembre).
- **Raison de données** (`regles` ou `reserve`) : la liste est remplacée par « Ce boss n'est pas encore prêt. » ; le code n'apparaît qu'en mode test (§ 12.4).
- Quand toutes les conditions sont remplies, le boss n'est plus verrouillé : la fiche devient celle du boss ouvert.

## 12. Mode test

### 12.1 Bannière (spec 213, § 6.4)

- En haut de **tous** les écrans tant que le mode test est actif, au-dessus de tout (plan 70), sous la marge de sécurité. **Les écrans se décalent vers le bas de la hauteur de la bannière** : elle ne recouvre aucune commande.
- Fond `--orange-fonce`, texte blanc. Hauteur fixe : 44 + 28 px, pour que rien ne saute quand la seconde ligne se remplit.
- **Ligne 1** (44 px) : « Mode test » (15 700) à gauche ; à droite, le bouton « Outils » (phase 3, § 12.5 ; visible depuis la première question jusqu'à la sortie de l'écran de fin, spec 315) puis le bouton « Quitter » (bouton à contour blanc 1,5 px, texte blanc, 44 px de haut).
- **Ligne 2** (28 px) : le texte de l'état de la question (spec 213, § 6.8), en police à chasse fixe 13 px, sur une ligne, coupé par des points de suspension ; un toucher la déplie en entier sur plusieurs lignes, un second la replie. Vide hors d'une question.
- Elle n'affiche **que des identifiants, des nombres et des codes**, jamais un énoncé, une réponse ni une valeur.

### 12.2 Textes (confirmés, décision 14)

| Endroit | Texte |
|---|---|
| Navigation | « Admin » |
| Bouton de l'écran Admin | « Entrer en mode test » |
| Bannière | « Mode test » ; bouton « Quitter » |
| Refus | « Ce compte n'a pas le droit de contenu. » |
| Paquet indisponible ou inattendu | « Mode test indisponible : le contenu admin n'a pas pu être chargé. » |

Les deux messages d'échec s'affichent dans un encadré d'erreur sur l'écran Admin.

### 12.3 Carte du mode test

- Même carte, construite sur le paquet « admin » (spec 213, § 6.5).
- Tous les mondes ouverts : aucun couvercle. Un monde invisible garde sa boîte, son étiquette porte « · invisible » à la fin.
- Points ouverts : anneau `--bleu` fixe, sans ondes ni étiquette « Jouer » (il n'y a pas de niveau courant). Points non jouables : cercle pointillé. Aucune étoile, aucune pastille ; pas de total d'étoiles dans la barre du haut.
- Aucune animation de réussite après une partie de test.
- Cette apparence est dessinée par le lot 202 quand la source de la carte la demande ; le lot 213 n'a qu'à fournir sa source.

### 12.4 Fiche en mode test

Après les blocs habituels, un **bloc Admin** : fond `--surface-2`, bord pointillé 1,5 px `--orange-fonce`, rayon 14, titre « Admin » (12 700, `--orange-fonce`), puis les lignes de la spec 213 (§ 6.8) en chasse fixe 13 :

- « Internes : 3 questions servies sur 5 prévues » ;
- une ligne par question écartée : « Q-000012 : <motif> » ; avec le lot 315, une ligne touchée ouvre les outils sur cette question ;
- sur la fiche du boss : une ligne par anomalie (code de la spec 208, § 6.3).

### 12.5 Outils de correction (phase 3, lot 315)

- Le bouton « Outils » de la bannière ouvre une **fiche d'actions** (§ 9.8). Pendant ce temps, la question reste en place et le chronomètre éventuel est arrêté.
- Actions, une ligne de 56 px chacune (icône, libellé 15 600, chevron) : **Corriger la rédaction**, **Corriger la réponse**, **Suggérer une correction**, **Archiver la question**, **Valider**.
- Chaque action ouvre un écran de la même fiche, avec ses champs (§ 9.12) et un bouton principal.
- **Corriger la réponse** : avant d'enregistrer, un dialogue (§ 9.11) : « Cette correction touche N questions. Elles sortent du jeu des internes jusqu'à validation. », boutons « Enregistrer » et « Annuler ».
- **Valider** : bouton principal « Valider · <source>, p. <page> » (par exemple « Valider · Source fictive 2026, p. 12 »), la source et la page venant du fait testé ; « Valider » seul s'il y a plusieurs sources ou plus de 40 caractères (spec 316). **Le bouton est à la fin du contenu, jamais collé en bas** : on ne valide que ce qu'on a fait défiler. « Passer » mène à la question suivante sans rien écrire.
- **Archiver** : dialogue de confirmation ; ne se ferme pas d'un toucher sur le voile. « Rétablir » l'annule dans la même session (spec 315).
- **Plusieurs questions vues** : un premier écran fait choisir la question (spec 315).
- **Enregistrement** : le bouton passe à « Enregistrement… » avec l'indicateur (§ 9.10) ; réussite → annonce « Enregistré » ; échec → encadré d'erreur dans la fiche, rien n'est perdu de la saisie.
- Les autres textes (libellés des champs, titres des écrans, confirmation d'archivage, suggestion) sont à écrire dans la spec 315 et à faire confirmer.
- **En phase 2** (lot 213), le bouton « Outils » n'existe pas.

---

## 13. Espace Admin

### 13.1 Accès et accueil

- Cinquième entrée « Admin » de la navigation, pour un compte qui a le droit « contenu ».
- **Écran Admin** : une liste d'entrées, une ligne de 56 px chacune (titre 15 600, sous-titre 13 `--texte-2`, chevron) : « Entrer en mode test » (bouton principal, spec 213), « Recalcul de l'ELO » (lot 403), « Import annuel » (lot 505) ; les entrées du lot 501 s'y ajoutent, dans l'ordre fixé par sa spec.
- Les écrans Admin autres que l'entrée du mode test demandent du réseau ; le texte affiché hors ligne est à écrire dans la spec 501.

### 13.2 Mise en page (spec 501, remplace la décision 16)

- **L'espace Admin reste dans la colonne de 768 px** (§ 5.5), comme le reste de l'appli, sur ordinateur aussi. La navigation du bas reste affichée.
- **Liste à deux étages** : la liste des entrées, puis l'écran ouvert par-dessus.
- **Sur téléphone** : une colonne ; les tableaux défilent horizontalement dans leur cadre ; la comparaison passe en blocs empilés (§ 13.5).
- Indicateurs de chargement permis (§ 9.10).

### 13.3 Tableau

Premier emploi : lot 505.

- En-tête collant, fond `--surface-2`, texte 12 700 `--texte-2`.
- Première colonne (identifiant ou onglet) collante à gauche, en chasse fixe.
- Lignes d'au moins 44 px, séparées par 1 px `--bordure` ; une ligne sur deux en `#F7F9FB`.
- Nombres alignés à droite, en chiffres à chasse fixe. Un nombre **touchable** (ouvre un détail) est un lien `--bleu` souligné, avec 44 px de zone de toucher ; un zéro n'est pas touchable et s'affiche en `--texte-3`.
- Sur téléphone, le cadre défile horizontalement, avec une ombre sur le bord qui cache encore des colonnes.

### 13.4 Liste paginée

- 50 éléments par page.
- En bas : bouton secondaire « Précédent », texte « Page 2 sur 7 », bouton secondaire « Suivant » ; boutons désactivés aux extrémités.
- Changement de page : indicateur dans la liste le temps du chargement, puis retour en haut de la liste.

### 13.5 Comparaison de trois valeurs (lots 505 et 506)

Pour chaque colonne changée d'une ligne :

- Nom de la colonne en 13 700.
- **Trois blocs** : « Référence » (`--revision`, texte `#2E3A4B`), « Contenu actuel » (`--bleu-clair`, texte `--bleu-presse`), « Copie » (`--orange-clair`, texte `--orange-texte-fort`). **Le libellé est toujours écrit** au-dessus de chaque valeur : la teinte ne fait que l'accompagner.
- Côte à côte au-delà de 768 px (trois colonnes égales), empilés en dessous, dans cet ordre.
- Une valeur qui diffère de la référence est en gras, précédée d'un point « modifié » (rond plein 6 px de la couleur du texte) et lue « modifiée » par les lecteurs d'écran.
- Valeur vide : « (vide) » en italique `--texte-3`. Texte long : retour à la ligne, jamais tronqué.
- **Conflit** (lot 506) : sous la comparaison, deux boutons de choix côte à côte (empilés sur téléphone), libellés de la spec 506. **Aucun n'est choisi par défaut.** Le choix fait : bord 2 px `--bleu`, coche, fond `--bleu-clair`.
- « Contenu actuel » est le libellé affiché de la **production** des specs 505 et 506.

### 13.6 Avancement (import, recalcul)

- Barre de progression (6 px, rayon pastille, `--bleu` sur `--surface-2`, remplie par l'échelle) quand le total est connu (« étape 3 sur 12 ») ; sinon indicateur du § 9.10. Toujours avec le texte de la spec (« Garde cet écran ouvert. »).
- Pendant l'avancement, tous les autres boutons de l'écran sont désactivés.
- Interruption : encadré d'erreur et bouton « Reprendre ».

### 13.7 Écrans et textes

- **Recalcul de l'ELO** : déroulé et textes de la spec 403, § 6.9. Confirmation par le dialogue du § 9.11 (« Lancer », « Annuler »).
- **Import annuel** : déroulé et textes des specs 505 (§ 6.10) et 506 (§ 6.9). « Abandonner cet import » est un bouton de danger ; « Appliquer l'import » ouvre un dialogue qui rappelle les totaux.
- Les textes de ces specs marqués « à confirmer » le restent : ce document n'en tranche aucun.

---

## 14. Écrans de jeu et écran de fin

### 14.1 Cadre commun des écrans de jeu

Les mécaniques ont leurs specs (204 à 206 et suivantes) ; ce document fixe le cadre. **Pas de maquette préalable** (décision 57) : chaque spec fixe la direction, ses valeurs nouvelles sont dans son tableau de jetons et se jugent sur captures.

- **Zone de jeu** : toute la colonne en mise en page compacte, 560 px au plus, centrée, en mise en page large (§ 5.5). Tout ce qui suit s'y place, et le swipe s'y mesure (§ 7.4).
- **Fond** : paillasse claire (§ 9.19), jamais la gélose du monde (décision 12) ; en apparence sombre, paillasse sombre (décision 59).
- **En haut, la barre de la partie** (56 px) : un bouton icône « Quitter la partie » (croix), la barre de progression de 6 px, remplie par l'échelle en `--orange`, et le compteur « 3 / 12 » en chiffres à chasse fixe. Dessous, la **consigne** du niveau, centrée, en `--texte-2`.
- **Au milieu** : la question (`--texte-question`), le dessin ou la carte.
- **En bas, sous le pouce** : les commandes (boutons de direction du swipe, choix du QCU et du QCM, cases du Tri, « Valider »), puis la **réserve du bandeau** de correction (56 px, § 7.5), toujours là.
- **Swipe** (lot 204) : carte d'encre et boutons de direction en relief d'encre (§ 7.4, décision 60).
- **QCU et QCM** (lot 205, décisions 62 et 63) : l'énoncé dans un cadre qui défile s'il est trop long, les choix toujours entiers en dessous. Trois aspects : **ardoises** (bande d'encre, rond orange à gauche, choix empilés), **cartes** (cartes d'encre avec une forme neutre ; 3 sur une ligne, 4 en 2 + 2, 5 en 2 + 3), **boîtes de Petri** (colonies rondes et bombées sur le choix coché ou corrigé). QCU : un toucher répond. QCM : choix cochables, consigne « Plusieurs réponses possibles », « Valider » inactif tant que rien n'est coché. Après la réponse : le choix juste en `--juste-clair` avec une coche (au QCM, toutes les bonnes réponses, cochées ou non), le choix faux en `--faux-clair` avec une croix et une secousse, les autres atténués.
- **Tri** (lot 206, décision 64) : l'énoncé éventuel, le plateau des étiquettes à ranger, 2 à 6 cases sous le pouce, « Valider » ; une étiquette se glisse au doigt ou se pose par toucher (choisir, puis toucher une case) ; trois aspects : **lames** dans des boîtes à lames, **scotchs** dans des boîtes de Petri, **tubes** dans des portoirs en bois (§ 3.13). Après « Valider » : coche ou croix sur chaque étiquette, la bonne case sous une étiquette fausse, bandeau « N sur T bien placées ».
- **Signaler une erreur** : lien d'action discret, **seulement après la réponse** : dans la tête du bandeau « Faux » (§ 7.5) et à la fin de chaque entrée de la revue (lot 311).
- Aucun indicateur de chargement, aucune attente serveur.

### 14.2 Écran de fin de niveau

Référence visuelle : planche E3 et écran de fin de la planche « B + D ». Plein écran, paillasse claire avec l'objet du monde.

1. Le scotch « Monde 2 · Niveau 4 », en haut, légèrement de travers.
2. **La boîte** (236 px ; 300 px en mise en page large, § 5.5) avec la gélose du monde et un bout de strie ; **la colonie y pousse** (échelle 0,05 → 1,08 → 1, 700 ms, rebond, après 200 ms). Au boss : un bouclier doré à la place de la colonie.
3. **Le trio d'étoiles**, sous la boîte, sans la chevaucher (§ 9.5), qui se remplit gauche, droite, milieu (§ 14.3). Pas d'étoiles au boss.
4. **Le score** (Bricolage 60 px) et dessous « 10 bonnes réponses sur 12 » (au boss : « Boss réussi » ou « Pas encore »).
5. Ce que la partie débloque, sur un scotch, **seulement si c'est nouveau** (lot 208) : « Niveau suivant débloqué » ; « Boss débloqué » ; au boss, « Monde suivant débloqué » (texte confirmé le 17 novembre).
6. En bas : **« Continuer »** (bouton principal, flèche) et **« Rejouer »** (secondaire). « Continuer » ramène à la carte, où jouent les animations du § 7.3. Après une révélation, le bouton « Nouvelle nuance » (lot 211).

### 14.3 Rythme de l'écran de fin

| Étape | Début | Durée |
|---|---|---|
| Fondu de l'écran | 0 | 300 ms |
| Colonie qui pousse | 200 ms | 700 ms |
| Étoile de gauche, puis de droite, puis du milieu | 600 ms, 1 200 ms, 1 800 ms | 1 120 ms ; 2 666 ms pour celle du milieu |
| Score | 1 800 ms | 400 ms |
| Scotch « … débloqué » | 2 200 ms | 400 ms |

Valeurs lues dans `client/design/jetons.css` (`--fin-…`) le 26 décembre ; elles remplacent celles de la spec 207.

Les boutons sont actifs dès l'ouverture. Un toucher ailleurs saute à l'état final.

**Autour de l'écran de fin** (lot 207) : le re-test des questions ratées passe **avant** lui, annoncé par un intercalaire ; la **revue des explications** s'ouvre depuis lui ; l'invitation à installer (§ 9.13) monte dans une feuille, après la séquence.

---

## 15. Points ouverts et suites

1. ~~**Logo**~~ : fourni le 17 novembre (§ 9.14) ; écran d'ouverture crème, logo sans pastille dans la barre du haut.
2. **Milieux des mondes 4 à 12** : à fournir par l'auteur ; d'ici là, clé `neutre`.
3. ~~**Spec 102 à amender**~~ : amendée le 17 novembre (clés `sang`, `bcp`, `chocolat`, `neutre`).
4. ~~**Monde maîtrisé**~~ : défini (décision 6), rejouable (décision 34), **calculé par la spec 208** (amendée le 17 novembre : boss réussi et 3 étoiles à chaque niveau jouable).
5. ~~**Textes à confirmer**~~ : confirmés le 17 novembre : « Gagne encore N étoiles en rejouant des niveaux. » (boss verrouillé) ; « Monde suivant débloqué » (fin du boss) ; « N bonnes réponses sur M » (fin de niveau) ; « N questions » et « X % pour ouvrir le monde suivant » (fiche du boss). « Tirées au hasard » est retiré, à la demande de l'auteur.
6. ~~**Enchaînement après une réponse**~~ : **tranché** par la spec 204 (7 décembre, amendée le 8) et le code du lot 205 (9 décembre) : § 7.5, décisions 58, 61 et 65. ~~Reste la place de l'explication : spec 207.~~ Place de l'explication : bandeau déplié (§ 7.5, lot 207).
7. ~~**Écrans de jeu** : direction visuelle à maquetter avant la spec 204~~ : **sans maquette préalable** (décision 57) ; valeurs « (proposé) » jugées sur captures, lot par lot (point 20). Le geste mimé de chaque mécanique (§ 10.6) se dessine avec elle.
8. ~~**Onglets Modes, Collection, Profil**~~ : maquettés le 3 décembre (planche F, § 10 bis). **Écran d'ouverture, connexion, espace Admin** : pas encore maquettés.
9. **Textes des outils du mode test** autres que les deux confirmés : spec 315. **Texte hors ligne de l'espace Admin** : spec 501. **Icône de l'entrée Admin** : lot 501 ; or le lot 213 affiche l'entrée avant lui : à demander à l'auteur dans la spec 213.
14. ~~**Anneau de focus sur la paillasse sombre**~~ : **tranché le 7 décembre** (décision 56) : `--orange`, 3 px, décalé de 3 px.
10. **Filtres de bruit** (grain, marbrure) : rendu et fluidité à vérifier sur iPhone et Android au lot 108 ; si le coût est trop élevé, une image de bruit précalculée, hébergée dans le dépôt, les remplace. La carte du lot 202 y ajoute jusqu'à douze géloses à grain et des couvercles à flou de fond (fixe) : à mesurer sur téléphone et tablette (critère 6 du lot 202). **Constaté** : sur iPhone, le grain des géloses de la carte est passé en image fixe (lot 202, 7 décembre) ; sur l'écran de jeu, les matières ont leur propre calque (lot 204, 8 décembre).
11. **Sons** : sans lot. **Indice de certitude** (P3) : réservé, sans lot.
12. ~~**Briefing § 6 à aligner**~~ **Fait le 17 novembre** (le briefing § 6 résume ces décisions et renvoie ici) : fond clair à matière, encre et crème, scotch, objets de paillasse, carte à deux niveaux (pile et zoom), bandeaux masqués, étiquette de la mécanique sur la carte après la 1re partie, fiche de paillasse, monde maîtrisé défini et rejouable, vert et rouge permis pour le retour juste / faux.
13. **Finitions** (alignements, rythmes, tailles) : sur l'appli réelle, lot par lot, à partir de ce que l'auteur voit sur son téléphone. La toile n'est plus retouchée pour des détails.
15. **Grands écrans (décision 50)** : les lots 103, 105 et 106, écrits avant elle, suivent encore la colonne de 480 px. À reprendre :
    - spec 103 : `orientation` du manifeste (`any`), critère 6 (« fenêtre en paysage : colonne centrée ») remplacé par le § 5.5, test 10 ;
    - spec 105 : jeton `--largeur-colonne` (480 px) remplacé par `--largeur-colonne-max` (768 px) ; jetons nouveaux `--seuil-large`, `--largeur-lecture`, `--largeur-fiche-max`, `--largeur-jeu-max`, `--ombre-colonne` ; cas limite « fiche centrée, au plus 480 px » ; catalogue à quatre tailles ;
    - spec 106 : cas limite « écran de plus de 480 px », matière de part et d'autre de la colonne, lames et navigation en mise en page large, écran « Tourne ton téléphone ».

    ~~**Proposé** : un lot **109 « Grands écrans »**, juste après le 106 (ou, si le 106 n'est pas encore codé, ces reprises dans le 106 lui-même), à inscrire dans l'index avec l'accord de l'auteur.~~ **Décidé le 6 décembre** (décision 51) : le lot 106 étant déjà codé (comme tous les lots jusqu'au 108), ces reprises forment le **lot 109 « Grands écrans »** (`lot-109.md`), inséré après le 108 et inscrit dans l'index ; specs 103, 105 et 106 amendées le même jour. Jetons ajoutés en plus : `--largeur-lame-large` (440 px) et `--plan-orientation` (80). Les lots 202, 203, 204 et 207 appliquent directement le § 5.5 (contrats de l'index). La vérification sur tablette se fait sur la **Galaxy Tab S** de l'auteur, après publication du lot 109, puis à la recette (lot 319) ; le lot 108, déjà fait, n'est pas repris.
16. ~~**Texte « Tourne ton téléphone pour jouer. »** (§ 5.5) : à confirmer par l'auteur.~~ **Confirmé par l'auteur le 6 décembre** (décision 51), avec l'icône `telephone-tourne` et le plan 80.
17. ~~**Annonce de plus de 32 caractères** (§ 9.9)~~ : exception acceptée pour l'annonce du boss (spec 212).
18. **Textes nouveaux de la spec 202**, à confirmer par l'auteur au critère 3 du lot 202 : libellés des niveaux, du boss et des mondes pour les lecteurs d'écran (§ 10.4 ; `lot-202.md` § 6.5).
19. **Fait au lot 207.** ~~Libellé « QCM » absent du client~~ (relevé le 9 décembre) : `LIBELLES_DES_MECANIQUES` (lot 202) a `qcu` mais pas `qcm` ; un niveau QCM est étiqueté « Jeu » sur la carte et la fiche (§ 9.4). Corrigé (index des lots, point 106).
20. **Valeurs « (proposé) », « (maquette) » et « (retouche) » des specs 203 à 206** (tableaux de jetons de leur § 6.1) : à juger par l'auteur sur captures (critère 3 de chaque lot, pas encore fait au 9 décembre) ; une fois validées, elles font foi comme le reste de ce document (§ 16).
21. **Apparence sombre du jeu** (décision 59) : aucun réglage ne la choisit ; à placer (Profil ?) dans un lot, avec l'accord de l'auteur, ou à retirer.
22. **Rapport 4 / 3 des cartes du QCU et du QCM** : écrit dans `qcu.css` faute de jeton (lot 205) ; à valider par l'auteur, puis à passer en jeton.

23. **Lots en spec, pas encore codés** (reporté le 26 décembre). Leurs jetons, icônes et écrans **ne sont pas dans ce document** : ils y entrent avec leur code, une fois validés par l'auteur sur captures. À prévoir : écran Modes, « Terminer » et jauge de l'ELO (404) ; curseur à deux bornes (405) ; jauges du sprint et de la survie, bilan d'une série (407, 408) ; écran du classement (409) ; voile essayé et premier degré (410) ; pages du test (313) ; écran de l'export (314) ; bloc « Sauvegardes » (317) ; version sous les lames de Profil (319) ; trois couleurs de catégorie S, SFP, R, distinctes du retour juste / faux (604) ; écrans des mécaniques 601 à 611 ; badges, calendrier, cartes, bourse, équipes, duels, image partagée (701 à 710). Nombres au-delà de 999 : espace insécable aux milliers (404).

### Ce que les lots en tirent

| Lot | Ce qu'il prend ici |
|---|---|
| 103 | Logo à l'ouverture (§ 7.7), carte d'invitation (§ 9.13), polices dans le cache (§ 4.1) |
| 105 | Variables des § 3 à § 6, composants du § 9 (boutons en relief, scotch, étoiles, matière, médaillon, tampon, objets) |
| 106 | Mouvement de la fiche (§ 7.2), ressorts (§ 6.3), changements d'écran et bouton Retour (§ 7.6), séquences passables (§ 6.7), mouvement réduit (§ 6.6), plans (§ 5.4), barre du haut et navigation masquables (§ 9.2, § 9.3), dialogue (§ 9.11), carte d'invitation (§ 9.13), lames et écran vide (§ 9.20, § 9.21), onglets (§ 10 bis) |
| 108 | 60 images par seconde (§ 6.4), coût des filtres de bruit (§ 15, point 10), vibration |
| 109 | Grands écrans (§ 5.5) : colonne pleine largeur en portrait, jusqu'à 768 px en paysage, matière et ombre de part et d'autre, mises en page compacte et large, écran « Tourne ton téléphone » (décision 51, plan 80 du § 5.4) ; reprise des lots 103, 105 et 106 (§ 15, point 15) |
| 202 | Carte à deux niveaux et défilement (§ 10.1 à § 10.5), strie (§ 10.3, décision 52), numéro des mondes et carte « tout ouverte » (§ 10.2, décisions 53 et 54), échelle de la carte (§ 5.5), objets de paillasse (§ 9.18, décision 55), pastille d'état (§ 9.6), annonce (§ 9.9), apparence du mode test (§ 12.3) |
| 203 | Fiche de paillasse (§ 10.6), fiche du boss (§ 11), médaillon et continuité (§ 9.15), focus sur la paillasse sombre (§ 8, décision 56), objet du monde (§ 9.18), contenu de la fiche dans la colonne de lecture (§ 5.5) |
| 204 à 206 | Cadre de jeu et zone de jeu (§ 14.1, § 5.5), swipe (§ 7.4), retour juste / faux et enchaînement (§ 7.5), dessins (§ 3.9), matières des écrans de jeu (§ 3.13), geste mimé de la mécanique (§ 10.6), scotch du Tri (§ 9.16), pause d'une partie quand le téléphone est tourné (§ 5.5) ; décisions 57 à 65 |
| 207, 208 | Écran de fin et sa boîte en mise en page large (§ 14.2, § 5.5), libellés des raisons du boss (§ 11.3) ; au lot 207, la place de l'explication dans le bandeau compact (§ 7.5) ; au lot 208, la carte branchée sur la progression à la place de la carte « tout ouverte » (§ 10.2, décision 53) et la longueur de l'annonce (§ 15, point 17) |
| 210 | Lien « Revoir les fiches espèces » de la fiche (§ 10.6). **Bestiaire** : fioles (cinq types), étagères en bois, étiquettes décalées en Caveat, liquides `--liquide-1` à `--liquide-8`, fiche espèce avec dessin au microscope ; les couleurs du Gram ne servent que sur cette fiche. Valeurs et dessins : `lot-210.md` |
| 211, 212 | Nuance (§ 10.6, § 14.2), animations de la carte (§ 7.3), monde maîtrisé (§ 10.4) |
| 213, 315 | Mode test (§ 12) |
| 215 | Vibration à une réponse fausse (§ 6.8), réglage dans Profil (§ 10 bis) |
| 216 | Objets de paillasse en deux styles (§ 9.18), couleurs du cartoon (§ 3.14), ligne de Profil (§ 10 bis) |
| 319 | Vérification sur tablette (§ 5.5) |
| 403, 501, 505, 506 | Espace Admin (§ 13) |
| 404 | Juste ou faux après chaque réponse en classé (§ 7.5, décision 58) |
| 410 | « À réviser » et voile de contamination sur la carte (§ 10.4, § 7.3), mention et voile sur la fiche (§ 9.7, § 9.15) |

---

## 16. Valeurs prises dans la toile

Le design system ne les chiffrait pas ; les lots 105, 106 et 202 les ont reprises de la toile, avec l'accord de l'auteur. Elles sont dans `jetons.css` (tableau du `lot-105.md` § 6.1, et du `lot-202.md` § 6.1 pour la carte, où elles sont marquées « (toile) »), et font foi comme le reste de ce document.

| Élément | Valeur | Lot |
|---|---|---|
| Fond de la carte (`--paillasse`) | ellipse centrée à 50 % / 30 % | 105 |
| Bouton en relief | reflet `rgba(255,255,255,.14)` ; ombre `0 10px 20px rgba(10,16,28,.28)` (boss : `rgba(242,140,40,.28)`) ; icône 20 px, écart 10 px | 105 |
| Bouton secondaire | fond blanc à 70 % ; icône 18 px, écart 8 px | 105 |
| Fiche | reflet `inset 0 1px 0 rgba(255,255,255,.9)` ; fiche sombre : ombre `0 -10px 30px rgba(0,0,0,.35)` | 105 |
| Paillasse claire | dégradé à 170° (`#F3F6FA`, `#E9EFF5` à 55 %, `#E1E8F0`) ; lumière en haut à gauche (blanc à 55 %) ; ombre bleutée en bas (`rgba(46,77,114,.14)`) | 105 |
| Paillasse sombre | dégradé vertical `--encre` → `#121A26` | 105 |
| Filtres de bruit | marbrure, grain fin et grain de gélose : paramètres du `lot-105.md` § 6.3 | 105 |
| Scotch | découpe en polygone et marges 6 / 14 / 5 px : `lot-105.md` § 6.1 | 105 |
| Étoile | tracé, reflet (blanc à 85 %) et ombre dorée : `lot-105.md` § 6.10 ; écart du trio 16 px | 105 |
| Bandeaux | ombres `0 10px 24px` et `0 -10px 24px rgba(10,16,28,.30)` ; filet de l'onglet actif `--creme` à 28 % ; icônes et leurs marges (§ 9.3) | 106 |
| Lames de microscope | § 9.20 (planche F) | 106 |
| Étiquette encre | ombre `0 3px 8px rgba(10,16,28,.25)` | 106 |
| Dialogue | scotch du titre : 17 px au-dessus du bord, −3°, Caveat 24 px ; padding haut 40 px ; montée de 12 px (planche G2) | 106 |
| Carte | boîtes (bord, ombre, reflet du couvercle, gouttes), couvercle et ruban, colonies et leurs aspects, pastille d'étoiles, étiquette « Jouer », résumés de la pile, tracés des quatre objets de la toile et des icônes `tous-les-mondes`, `bouclier`, `loupe` : `lot-202.md` § 6.1, § 6.8 à § 6.10. Écarts à la toile : scotch de la boîte à −4° (toile : −9°), pastille d'état à 12 px (toile : 11,5 px) | 202 |
| Fiche, écrans de jeu | valeurs « (proposé) », « (maquette) » et « (retouche) » des tableaux de jetons des specs 203 (fiche, médaillon, tampon, geste mimé), 204 (barre de la partie, carte, dessin, directions, bandeaux, verre), 205 (choix, temps de lecture, geste mimé) et 206 (étiquettes, cases et matières du Tri) : elles ne viennent pas de la toile et font foi **une fois jugées par l'auteur** (§ 15, point 20) | 203 à 206 |
