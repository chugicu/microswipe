// Écrans de l'arrivée sur le calque des écrans du compte : chargement, notice, refus, classement, erreur (lot-312.md § 6.11). Les actions arrivent par les paramètres.
import { NOTICE_DU_JEU, PSEUDO_MAX, TEXTES_DE_L_ARRIVEE as T, controlerPseudo, nettoyerPseudo } from './regles.js';

export function element(nom, classe, texte) {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  if (texte !== undefined) e.textContent = texte;
  return e;
}

export function bouton(classe, texte) {
  const b = element('button', classe, texte);
  b.type = 'button';
  return b;
}

export function zoneDeMessage() {
  const zone = element('p', 'compte-message');
  zone.setAttribute('role', 'status');
  return zone;
}

export function creerParagraphesDeLaNotice() {
  return NOTICE_DU_JEU.map((texte) => element('p', 'arrivee-paragraphe', texte));
}

// Champ du pseudo, partagé par l'arrivée et la fiche de Profil : { bloc, champ, pseudo(), valide() }.
export function creerChampDuPseudo({ id, valeur = '' }) {
  const bloc = element('div', 'champ-compte');
  const etiquette = element('label', 'champ-libelle', T.libellePseudo);
  etiquette.htmlFor = id;
  const champ = element('input', 'champ-saisie');
  champ.id = id;
  champ.name = id;
  champ.type = 'text';
  champ.maxLength = PSEUDO_MAX;
  champ.setAttribute('autocomplete', 'off');
  champ.setAttribute('autocapitalize', 'none');
  champ.setAttribute('autocorrect', 'off');
  champ.setAttribute('spellcheck', 'false');
  champ.value = valeur;
  const aide = element('p', 'compte-aide', T.aidePseudo);
  aide.id = `${id}-aide`;
  champ.setAttribute('aria-describedby', aide.id);
  bloc.append(etiquette, champ, aide);
  const pseudo = () => nettoyerPseudo(champ.value);
  return { bloc, champ, pseudo, valide: () => controlerPseudo(pseudo()) === null };
}

// Formulaire du pseudo : bouton inactif tant qu'il ne convient pas, Entrée vaut le bouton, une erreur garde la saisie.
export function creerFormulaireDuPseudo({ id, valeur, libelle, lien, surApparaitre, surNePasApparaitre }) {
  const formulaire = element('form', 'compte-formulaire');
  formulaire.noValidate = true;
  const saisie = creerChampDuPseudo({ id, valeur });
  const principal = element('button', 'bouton-principal compte-bouton', libelle);
  principal.type = 'submit';
  const zone = zoneDeMessage();
  formulaire.append(saisie.bloc, principal, zone);
  const secondaire = lien ? bouton('lien-action compte-lien', lien) : null;
  if (secondaire) {
    const liens = element('div', 'compte-liens');
    liens.append(secondaire);
    formulaire.append(liens);
  }
  let occupe = false;
  const majDesBoutons = () => {
    principal.disabled = occupe || !saisie.valide();
    if (secondaire) secondaire.disabled = occupe;
  };
  const envoyer = async (action, pseudo) => {
    occupe = true;
    majDesBoutons();
    zone.textContent = '';
    const retour = await action(pseudo);
    occupe = false;
    majDesBoutons();
    if (!retour.ok) {
      zone.textContent = T[retour.cle];
      saisie.champ.focus();
    }
  };
  const valider = () => {
    if (occupe) return;
    if (!saisie.valide()) {
      zone.textContent = T.pseudoInvalide;
      return;
    }
    envoyer(surApparaitre, saisie.pseudo());
  };
  formulaire.addEventListener('submit', (evenement) => {
    evenement.preventDefault();
    valider();
  });
  // Un bouton inactif empêche l'envoi par Entrée : le texte d'erreur passe par ici.
  saisie.champ.addEventListener('keydown', (evenement) => {
    if (evenement.key !== 'Enter' || evenement.isComposing) return;
    evenement.preventDefault();
    valider();
  });
  saisie.champ.addEventListener('input', () => {
    zone.textContent = '';
    majDesBoutons();
  });
  secondaire?.addEventListener('click', () => {
    if (!occupe) envoyer(surNePasApparaitre);
  });
  majDesBoutons();
  return formulaire;
}

// `calque` : { afficher(contenu, titre), retirer() } des écrans du compte.
export function creerEcransDArrivee({ calque }) {
  const afficher = (contenu, titre) => {
    titre.classList.add('arrivee-titre');
    calque.afficher(contenu, titre);
  };
  const lienDeconnexion = (surDeconnexion) => {
    const liens = element('div', 'compte-liens');
    const lien = bouton('lien-action compte-lien', T.lienDeconnexion);
    lien.addEventListener('click', () => surDeconnexion());
    liens.append(lien);
    return liens;
  };

  function afficherChargement() {
    const texte = element('p', 'compte-sous-titre', T.chargement);
    texte.setAttribute('role', 'status');
    afficher([texte], texte);
  }

  function afficherNotice({ changee, surAccepter, surRefuser }) {
    const titre = element('h1', 'compte-titre', changee ? T.titreNoticeChangee : T.titreNotice);
    const accepter = bouton('bouton-principal compte-bouton', T.boutonAccepter);
    const zone = zoneDeMessage();
    let occupe = false;
    accepter.addEventListener('click', async () => {
      if (occupe) return;
      occupe = true;
      accepter.disabled = true;
      zone.textContent = '';
      const retour = await surAccepter();
      occupe = false;
      accepter.disabled = false;
      if (!retour.ok) zone.textContent = T[retour.cle];
    });
    const liens = element('div', 'compte-liens');
    const refuser = bouton('lien-action compte-lien', T.lienRefuser);
    refuser.addEventListener('click', () => {
      if (!occupe) surRefuser();
    });
    liens.append(refuser);
    afficher([titre, element('p', 'arrivee-intro', T.introNotice), ...creerParagraphesDeLaNotice(), accepter, zone, liens], titre);
  }

  function afficherRefus({ surRelire, surDeconnexion }) {
    const titre = element('h1', 'compte-titre', T.titreRefus);
    const relire = bouton('bouton-principal compte-bouton', T.boutonRelire);
    relire.addEventListener('click', () => surRelire());
    afficher([titre, element('p', 'compte-sous-titre', T.texteRefus), relire, lienDeconnexion(surDeconnexion)], titre);
  }

  function afficherClassement({ surChoix }) {
    const titre = element('h1', 'compte-titre', T.titreClassement);
    const formulaire = creerFormulaireDuPseudo({
      id: 'arrivee-pseudo',
      libelle: T.boutonApparaitre,
      lien: T.lienNePasApparaitre,
      surApparaitre: (pseudo) => surChoix('oui', pseudo),
      surNePasApparaitre: () => surChoix('non'),
    });
    afficher([titre, element('p', 'compte-sous-titre', T.texteClassement), formulaire], titre);
  }

  function afficherErreur({ cle, surReessayer, surDeconnexion }) {
    const texte = element('p', 'compte-sous-titre', T[cle]);
    texte.setAttribute('role', 'status');
    const reessayer = bouton('bouton-secondaire compte-bouton', T.boutonReessayer);
    reessayer.addEventListener('click', () => surReessayer());
    afficher([texte, reessayer, lienDeconnexion(surDeconnexion)], texte);
  }

  return { afficherChargement, afficherNotice, afficherRefus, afficherClassement, afficherErreur, retirer: () => calque.retirer() };
}
