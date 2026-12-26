// Deux lignes de Profil, « Classement » et « Notice d'information », et leurs fiches (lot-312.md § 6.12).
import { creerFormulaireDuPseudo, creerParagraphesDeLaNotice, element } from './ecrans.js';
import {
  ORDRE_LIGNE_CLASSEMENT, ORDRE_LIGNE_NOTICE, TEXTES_DE_L_ARRIVEE as T, texteLigneClassement, texteNoticeAcceptee,
} from './regles.js';

export function ajouterLignesDArrivee({ arrivee, ajouterLigneProfil, rafraichirProfil, ouvrirFiche, annoncer }) {
  function contenuDeFiche(titre, elements) {
    const contenu = element('div', 'arrivee-fiche');
    contenu.append(element('h2', 'arrivee-fiche-titre', titre), ...elements);
    return contenu;
  }

  function ouvrirLeClassement() {
    const apparait = arrivee.classementVisible();
    let fiche = null;
    const envoyer = async (classement, pseudo) => {
      const retour = await arrivee.envoyerClassement(classement, pseudo);
      if (retour.ok) {
        fiche.fermer();
        annoncer(T.cestNote);
        rafraichirProfil();
      }
      return retour;
    };
    const formulaire = creerFormulaireDuPseudo({
      id: 'profil-pseudo',
      valeur: arrivee.etat()?.pseudo ?? '',
      libelle: apparait ? T.boutonEnregistrerPseudo : T.boutonApparaitre,
      lien: apparait ? T.lienNePlusApparaitre : null,
      surApparaitre: (pseudo) => envoyer('oui', pseudo),
      surNePasApparaitre: () => envoyer('non'),
    });
    fiche = ouvrirFiche({ libelle: T.titreFicheClassement, contenu: contenuDeFiche(T.titreFicheClassement, [element('p', 'arrivee-paragraphe', T.texteClassement), formulaire]) });
  }

  function ouvrirLaNotice() {
    const acceptee = element('p', 'compte-aide', texteNoticeAcceptee(arrivee.etat()));
    ouvrirFiche({ libelle: T.ligneNotice, contenu: contenuDeFiche(T.ligneNotice, [...creerParagraphesDeLaNotice(), acceptee]) });
  }

  ajouterLigneProfil({ id: 'classement', ordre: ORDRE_LIGNE_CLASSEMENT, lire: () => ({ icone: 'podium', texte: texteLigneClassement(arrivee.etat()), surAppui: ouvrirLeClassement }) });
  ajouterLigneProfil({ id: 'notice', ordre: ORDRE_LIGNE_NOTICE, lire: () => ({ icone: 'notice', texte: T.ligneNotice, surAppui: ouvrirLaNotice }) });
}
