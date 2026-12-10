// Fiche d'une espèce et petite étagère « Revoir les fiches espèces » (lot-210.md § 6.12) : feuilles du lot 105, recalculées sur le paquet en cours.
import { ouvrirFiche } from '../design/fiche.js';
import { creerScotch } from '../design/scotch.js';
import { formater } from '../jeu/ecran/regles-ecran.js';
import { preparerNiveau } from '../jeu/moteur/niveau.js';
import { creerEtagere } from './etagere.js';
import { creerFiole } from './fioles.js';
import { dessinDeLEspece, dessinerChamp } from './microscope.js';
import {
  empreinte, especesAffichablesDuNiveau, lireConfigurationDuBestiaire, modeleDesEtageres, notionsDeLEspece, TEXTES_DU_BESTIAIRE, trouverLEspece,
} from './regles.js';

// `preparer` mémorisé par niveau pour un même index (§ 6.5).
function preparateur(index) {
  const memoire = new Map();
  return (idNiveau) => {
    if (!memoire.has(idNiveau)) {
      try {
        memoire.set(idNiveau, preparerNiveau(index, idNiveau));
      } catch {
        memoire.set(idNiveau, null);
      }
    }
    return memoire.get(idNiveau);
  };
}

// Ce que les écrans lisent du bestiaire : configuration, étagères, et le moyen de préparer un niveau ; null sans paquet ni configuration.
export function lireLeModele({ bestiaire, lireIndex }) {
  const index = lireIndex();
  const config = index ? lireConfigurationDuBestiaire(index.reglages) : null;
  if (!index || !config) return null;
  const etageres = modeleDesEtageres({ index, config, debloquees: bestiaire.debloquees(), familleConnue: bestiaire.familleConnue });
  return { index, config, etageres, preparer: preparateur(index) };
}

function contenuDeLaFiche({ modele, bestiaire, espece }) {
  const trouve = trouverLEspece(modele.etageres, espece);
  if (!trouve || !trouve.entree.debloquee) return null;
  const { etagere, entree } = trouve;
  const rencontres = bestiaire.rencontresDe(espece);
  const contenu = document.createElement('div');
  contenu.className = 'colonne-de-lecture fiche-espece';

  const cadreFiole = document.createElement('div');
  cadreFiole.className = 'fiche-espece-fiole';
  const fiole = creerFiole({ type: entree.fiole.type, couleur: entree.fiole.couleur, pleine: true, detail: true });
  cadreFiole.append(fiole);

  const famille = document.createElement('p');
  famille.className = 'fiche-espece-famille';
  famille.append(creerScotch({ texte: etagere.titre, lu: true }));

  const nom = document.createElement('h2');
  nom.className = 'fiche-espece-nom';
  nom.textContent = entree.nom;

  const dessin = dessinDeLEspece({ espece, rencontres, index: modele.index, config: modele.config, preparer: modele.preparer });
  const champ = document.createElement('div');
  champ.className = 'fiche-espece-champ';
  champ.setAttribute('aria-hidden', 'true');
  champ.dataset.dessin = dessin.type;
  champ.innerHTML = dessinerChamp({ dessin, couleur: entree.fiole.couleur, graine: empreinte(espece) });
  const legende = document.createElement('p');
  legende.className = 'fiche-espece-legende';
  legende.textContent = dessin.type === 'generique' ? TEXTES_DU_BESTIAIRE.legendeProvisoire : TEXTES_DU_BESTIAIRE.legendeVraie;

  contenu.append(cadreFiole, famille, nom, champ, legende);
  const notions = notionsDeLEspece({ espece, rencontres, index: modele.index, config: modele.config, preparer: modele.preparer });
  if (notions.length === 0) {
    const vide = document.createElement('p');
    vide.className = 'fiche-espece-sans-notion';
    vide.textContent = TEXTES_DU_BESTIAIRE.ficheSansNotion;
    contenu.append(vide);
  } else {
    const liste = document.createElement('ul');
    liste.className = 'fiche-espece-notions';
    for (const notion of notions) {
      const ligne = document.createElement('li');
      const libelle = document.createElement('span');
      libelle.className = 'fiche-espece-libelle';
      libelle.textContent = notion.libelle;
      const reponse = document.createElement('span');
      reponse.className = 'fiche-espece-reponse';
      reponse.textContent = notion.reponse;
      ligne.append(libelle, reponse);
      liste.append(ligne);
    }
    contenu.append(liste);
  }
  return { contenu, fiole, nom: entree.nom };
}

export function creerFichesDuBestiaire({ bestiaire, lireIndex, lireFiolesParRangee }) {
  function ouvrirFicheDEspece(espece, depuis = null) {
    const modele = lireLeModele({ bestiaire, lireIndex });
    if (!modele) return null;
    const fiche = contenuDeLaFiche({ modele, bestiaire, espece });
    if (!fiche) return null;
    return ouvrirFiche({
      libelle: formater(TEXTES_DU_BESTIAIRE.libelleFiche, { nom: fiche.nom }),
      contenu: fiche.contenu,
      continuite: depuis ? { depuis, vers: () => fiche.fiole } : undefined,
    });
  }

  function ouvrirPetiteEtagere(idNiveau) {
    const modele = lireLeModele({ bestiaire, lireIndex });
    if (!modele) return null;
    const especes = especesAffichablesDuNiveau({ idNiveau, index: modele.index, config: modele.config, debloquees: bestiaire.debloquees() });
    const entrees = especes.map((espece) => trouverLEspece(modele.etageres, espece)?.entree).filter(Boolean);
    const contenu = document.createElement('div');
    contenu.className = 'colonne-de-lecture petite-etagere';
    const titre = document.createElement('h2');
    titre.className = 'petite-etagere-titre';
    titre.textContent = TEXTES_DU_BESTIAIRE.especesDuNiveau;
    // Pas de fiche sur une fiche (choix 21) : la feuille se ferme, puis la fiche de l'espèce s'ouvre.
    let ensuite = null;
    let feuille = null;
    const etagere = creerEtagere({
      etageres: [{ cle: idNiveau, titre: null, especes: entrees }],
      fiolesParRangee: lireFiolesParRangee(),
      surOuvrir: (espece) => {
        ensuite = () => ouvrirFicheDEspece(espece);
        feuille.fermer();
      },
    });
    contenu.append(titre, etagere);
    feuille = ouvrirFiche({
      libelle: TEXTES_DU_BESTIAIRE.especesDuNiveau,
      contenu,
      surFermeture: () => {
        const suite = ensuite;
        ensuite = null;
        if (suite) suite();
      },
    });
    return feuille;
  }

  return { ouvrirFicheDEspece, ouvrirPetiteEtagere };
}
