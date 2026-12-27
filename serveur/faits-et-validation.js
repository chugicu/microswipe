// Dépendances et les deux actions qui écrivent plusieurs lignes : corriger un fait, valider une question (lot-316.md § 6.1). Les règles sont dans logique/faits-et-validation.js.

// `proprieteContenu` : nom de la propriété qui désigne le fichier Contenu (la fonction d'essai donne le fictif).
function dependancesDesLignes(proprieteContenu) {
  const fichier = () => lirePropriete(proprieteContenu);
  return Object.assign(dependancesDEcriture(proprieteContenu), {
    lireOnglet: (nom) => (ongletExiste(fichier(), nom) ? lireOnglet(fichier(), nom) : null),
    ecrireLignes: (nom, lignes) => ecrireLignesEntieres(fichier(), nom, lignes),
  });
}

function lignesDuFait(lireUnOnglet, { onglet, identifiant }) {
  return lignesIdentifiees(lireUnOnglet(onglet)).filter((ligne) => celluleDuFiltre(ligne.valeurs, 'ID') === identifiant);
}

function ligneDeQuestion(lireUnOnglet, idQuestion) {
  return lignesIdentifiees(lireUnOnglet('Questions')).find((ligne) => celluleDuFiltre(ligne.valeurs, 'ID') === idQuestion) || null;
}

// Le canal est un paramètre : les lots 501 et 503 appelleront avec « admin ».
function constructeurDeCorrectionDuFait(idQuestion, demande) {
  return ({ lireOnglet: lire, trace }) => ({
    plan: planDeCorrectionDuFait(Object.assign({}, demande, {
      question: ligneDeQuestion(lire, idQuestion),
      fait: lignesDuFait(lire, demande.couple),
      questions: lire('Questions').lignes,
      trace,
    })),
    demandes: { question: idQuestion, faits: [demande.couple] },
  });
}

function constructeurDeValidation(idQuestion, vu) {
  return ({ lireOnglet: lire, trace }) => {
    const faits = {};
    vu.faits.forEach(({ reference }) => { faits[reference.onglet + ':' + reference.identifiant] = lignesDuFait(lire, reference); });
    return {
      plan: planDeValidation({ question: ligneDeQuestion(lire, idQuestion), vu, faits, trace }),
      demandes: { question: idQuestion, faits: vu.faits.map((entree) => entree.reference) },
    };
  };
}

function actionCorrigerReponse(message, contexte) {
  const question = idDeQuestionDuMessage(message);
  const demande = lireDemandeDeCorrectionDuFait(message);
  return ecrirePlusieursLignes(contexte.idCompte, CANAL_DU_MODE_TEST,
    constructeurDeCorrectionDuFait(question, demande), dependancesDesLignes('ID_CONTENU'));
}

function actionValiderQuestion(message, contexte) {
  const question = idDeQuestionDuMessage(message);
  const vu = lireVu(message);
  return ecrirePlusieursLignes(contexte.idCompte, CANAL_DU_MODE_TEST,
    constructeurDeValidation(question, vu), dependancesDesLignes('ID_CONTENU'));
}
