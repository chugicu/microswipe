// Formulaire de signalement (lot-311.md § 6.10) : le même dans la fiche ouverte pendant la partie et sous une entrée de la revue.
import { MESSAGE_SIGNALEMENT_MAX, nettoyerSaisie, REPONSE_PROPOSEE_MAX, TEXTES_DU_SIGNALEMENT } from './regles.js';

let rang = 0; // des identifiants uniques relient chaque libellé à son champ

function noeud(nom, classe, parent, contenu) {
  const e = document.createElement(nom);
  e.className = classe;
  if (contenu !== undefined) e.textContent = contenu;
  parent.append(e);
  return e;
}

function creerChamp(parent, { libelle, classe, longueurMax, requis }) {
  rang += 1;
  const bloc = noeud('div', 'champ-compte', parent);
  const etiquette = noeud('label', 'champ-libelle', bloc, libelle);
  const champ = noeud('textarea', `champ-saisie ${classe}`, bloc);
  champ.id = `signalement-champ-${rang}`;
  etiquette.htmlFor = champ.id;
  champ.maxLength = longueurMax;
  champ.required = requis;
  // Faire défiler un texte long dans le champ ne doit pas tirer la fiche vers le bas : elle se fermerait et le texte serait perdu.
  champ.addEventListener('touchstart', (evenement) => evenement.stopPropagation(), { passive: true });
  return champ;
}

export function creerFormulaireDeSignalement({ titreQuestion, surEnvoyer, surAnnuler }) {
  const T = TEXTES_DU_SIGNALEMENT;
  const element = document.createElement('form');
  element.className = 'colonne-de-lecture signalement-formulaire';
  element.noValidate = true;
  noeud('p', 'signalement-question', element, titreQuestion);
  noeud('p', 'signalement-intro', element, T.intro);
  const message = creerChamp(element, { libelle: T.libelleMessage, classe: 'signalement-message', longueurMax: MESSAGE_SIGNALEMENT_MAX, requis: true });
  const reponse = creerChamp(element, { libelle: T.libelleReponse, classe: 'signalement-reponse', longueurMax: REPONSE_PROPOSEE_MAX, requis: false });
  const envoyer = noeud('button', 'bouton-principal signalement-envoyer', element, T.envoyer);
  envoyer.type = 'submit';
  const annuler = noeud('button', 'lien-action signalement-annuler', element, T.annuler);
  annuler.type = 'button';

  const saisie = () => nettoyerSaisie({ message: message.value, reponseProposee: reponse.value });
  const majDuBouton = () => {
    envoyer.disabled = saisie() === null;
  };
  message.addEventListener('input', majDuBouton);
  reponse.addEventListener('input', majDuBouton);
  majDuBouton();
  element.addEventListener('submit', (evenement) => {
    evenement.preventDefault();
    const valeurs = saisie();
    if (valeurs !== null) surEnvoyer(valeurs);
  });
  annuler.addEventListener('click', () => surAnnuler());
  return { element, focaliser: () => message.focus() };
}
