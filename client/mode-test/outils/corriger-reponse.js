// Outil « Corriger la réponse » (lot-316.md § 6.8) : la valeur du fait que la question teste, pour toutes les questions qui la testent.
import { texte } from '../../jeu/moteur/lecture.js';
import { couplesDe, TEXTES_DES_OUTILS as T } from './regles-outils.js';
import {
  ceQueLaQuestionMontre, cleDuFait, ligneDuFait, phrasesDeLaCorrection, questionsTouchees, resumeDeLaCorrection, valeurSaisie, valeursConnues,
} from './regles-validation.js';

// `c` : { modeTest, registre, fiche(), ligneDe(id), envoyer(), occupe(), ouvrirLeDialogue(), brouillons, montrerListe(), validerALaSuite(ids) }.
export function creerCorrectionDeReponse(c) {
  // Les faits de la question dont la colonne testée est dans le paquet, sans doublon.
  function couplesCorrigibles(ligne) {
    const index = c.modeTest.indexAdmin();
    if (!ligne || !index) return [];
    const corrigibles = couplesDe(ligne).filter((couple) => {
      const porteur = ligneDuFait(index, couple);
      return porteur !== null && Object.prototype.hasOwnProperty.call(porteur, couple.champ);
    });
    return [...new Map(corrigibles.map((couple) => [`${cleDuFait(couple)}:${couple.champ}`, couple])).values()];
  }

  // Les colonnes du fait que la question montre ; la colonne testée seule si aucun niveau ne la pose.
  function valeursMontrees(index, id, couple) {
    const vu = ceQueLaQuestionMontre(index, id, c.registre())?.vu.faits.find((f) => f.fait === cleDuFait(couple));
    const colonnes = vu?.colonnes ?? { [couple.champ]: String(ligneDuFait(index, couple)[couple.champ] ?? '') };
    return Object.entries(colonnes).map(([libelle, valeur]) => ({ libelle, valeur: texte(valeur) || T.vide, gras: libelle === couple.champ }));
  }

  function montrer(id) {
    const fiche = c.fiche();
    const index = c.modeTest.indexAdmin();
    const ligne = c.ligneDe(id);
    const couples = couplesCorrigibles(ligne);
    if (!fiche || couples.length === 0) return;
    fiche.ecran = 'corrigerReponse';
    const cle = `${id}:corrigerReponse`;
    const brouillon = c.brouillons.get(cle) ?? { fait: 0, choix: null, autre: '' };
    const rang = couples[brouillon.fait] ? brouillon.fait : 0;
    const couple = couples[rang];
    const actuelle = texte(ligneDuFait(index, couple)[couple.champ]);
    const { lues, autres } = valeursConnues(index, couple.onglet, couple.champ);
    const touchees = questionsTouchees(index, couple);
    const uneSansReponsePropre = touchees.some((q) => texte(index.questionsParId.get(q)['Réponse propre']) === '');
    fiche.ecrans.corrigerReponse({
      identifiant: `${id} · ${cleDuFait(couple)} · ${couple.champ}`,
      faits: couples.length < 2 ? [] : couples.map((autre) => [
        autre.identifiant, ...valeursMontrees(index, id, autre).map((v) => v.valeur),
      ].join(' · ')),
      rang,
      montrees: valeursMontrees(index, id, couple),
      actuelle,
      lues,
      autres,
      noteReponsePropre: texte(ligne['Réponse propre']) !== '',
      brouillon,
      controler(valeur) {
        const propre = valeurSaisie(valeur);
        const valide = propre !== '' && propre !== actuelle;
        return { valide, inconnue: valide && uneSansReponsePropre && !lues.includes(propre) };
      },
      surFait(choisi) {
        c.brouillons.set(cle, { fait: choisi, choix: null, autre: '' });
        montrer(id);
      },
      surSaisie: (saisie) => c.brouillons.set(cle, { fait: rang, ...saisie }),
      surEnregistrer: (valeur) => enregistrer(id, couple, actuelle, valeurSaisie(valeur)),
      surRetour: c.montrerListe,
    });
    if (c.occupe()) fiche.ecrans.occuper(true);
  }

  function enregistrer(id, couple, avant, apres) {
    const index = c.modeTest.indexAdmin();
    if (!index || c.occupe() || apres === '' || apres === avant) return;
    const resume = resumeDeLaCorrection({ index, couple, apres, registre: c.registre() });
    c.ouvrirLeDialogue({
      titre: T.titreSortie,
      texte: phrasesDeLaCorrection(resume, index),
      libelle: T.enregistrer,
      surAccord: () => c.envoyer({
        action: 'corrigerReponse',
        corps: { question: id, fait: cleDuFait(couple), champ: couple.champ, avant, apres, nombre: resume.touchees.length },
        cleBrouillon: `${id}:corrigerReponse`,
        reussie: (reponse) => c.modeTest.appliquerModifications({ questions: reponse.questions.map((ligne) => ({ ligne })), faits: reponse.faits }),
        annonce: T.enregistre,
        // Demandé par l'auteur : les questions touchées se valident dans la foulée, une par une.
        ensuite: () => {
          if (!c.validerALaSuite([id, ...resume.touchees, ...resume.montrent])) c.montrerListe();
        },
      }),
    });
  }

  return {
    id: 'corrigerReponse',
    ordre: 20,
    libelle: T.corrigerReponse,
    disponible: (ligne) => couplesCorrigibles(ligne).length > 0,
    ouvrir: montrer,
  };
}
