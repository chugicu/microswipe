// Écrans du compte (lot-303.md § 6.9) : connexion, mot de passe provisoire, verrou. Un seul calque à la fois, au-dessus de la page ; ils ne touchent ni la session ni le verrou : les actions arrivent par les paramètres.
import { ADRESSE_CARNET_REA_WEB } from '../config.js';
import { SEMESTRES_DE_DES, TEXTES_DU_COMPTE, TEXTE_REESSAYER, texteBonjour } from './regles.js';

const DELAI_DE_LA_TENTATIVE_SILENCIEUSE_MS = 250;

function element(nom, classe, texte) {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  if (texte !== undefined) e.textContent = texte;
  return e;
}

function creerChamp({ id, libelle, type = 'text', autocomplete, exemple, texte = false }) {
  const bloc = element('div', 'champ-compte');
  const etiquette = element('label', 'champ-libelle', libelle);
  etiquette.htmlFor = id;
  const champ = element('input', 'champ-saisie');
  champ.id = id;
  champ.type = type;
  champ.name = id;
  champ.setAttribute('autocomplete', autocomplete);
  if (texte) {
    champ.setAttribute('autocapitalize', 'none');
    champ.setAttribute('autocorrect', 'off');
    champ.spellcheck = false;
  }
  if (exemple) champ.placeholder = exemple;
  bloc.append(etiquette, champ);
  return { bloc, champ };
}

function creerListe({ id, libelle, autocomplete, options }) {
  const bloc = element('div', 'champ-compte');
  const etiquette = element('label', 'champ-libelle', libelle);
  etiquette.htmlFor = id;
  const liste = element('select', 'champ-saisie');
  liste.id = id;
  liste.name = id;
  if (autocomplete) liste.setAttribute('autocomplete', autocomplete);
  for (const { valeur, texte } of [{ valeur: '', texte: TEXTES_DU_COMPTE.choixVide }, ...options]) {
    const option = element('option', '', texte);
    option.value = String(valeur);
    liste.append(option);
  }
  bloc.append(etiquette, liste);
  return { bloc, champ: liste };
}

function creerLogo(adresse) {
  const logo = element('img', 'compte-logo');
  logo.src = adresse;
  logo.alt = '';
  logo.setAttribute('aria-hidden', 'true');
  return logo;
}

function creerLien(texte, { href, surAppui }) {
  const lien = element(href ? 'a' : 'button', 'lien-action compte-lien', texte);
  if (href) lien.href = href;
  else {
    lien.type = 'button';
    lien.addEventListener('click', surAppui);
  }
  return lien;
}

// `conteneur` et `logo` ne servent qu'à la page de vérification ; l'appli appelle sans rien.
export function creerEcransDuCompte({ conteneur = null, logo = 'client/images/logo-ios.png' } = {}) {
  let calque = null;
  let minuterie = null;
  let ferme = false;

  function retirer() {
    ferme = true;
    if (minuterie !== null) clearTimeout(minuterie);
    minuterie = null;
    if (calque) {
      calque.remove();
      calque = null;
      document.getElementById('appli')?.removeAttribute('inert');
    }
  }

  // Le calque est inerte pour le reste de la page : rien derrière n'est atteignable au clavier ni par un lecteur d'écran.
  function monter(contenu, titre) {
    retirer();
    ferme = false;
    calque = element('div', 'calque-compte paillasse-claire');
    const bloc = element('div', 'colonne-de-lecture compte-colonne');
    const interieur = element('div', 'compte-bloc');
    interieur.append(...contenu);
    bloc.append(interieur);
    calque.append(bloc);
    (conteneur ?? document.body).append(calque);
    document.getElementById('appli')?.setAttribute('inert', '');
    titre.tabIndex = -1;
    titre.focus({ preventScroll: true });
  }

  function creerMessage() {
    const message = element('p', 'compte-message');
    message.setAttribute('role', 'status');
    return message;
  }

  function creerBouton(texte) {
    const bouton = element('button', 'bouton-principal compte-bouton', texte);
    bouton.type = 'submit';
    return bouton;
  }

  function afficherConnexion({ surConnexion, surInscription, message = '' }) {
    const titre = element('h1', 'compte-titre', TEXTES_DU_COMPTE.titreConnexion);
    const sousTitre = element('p', 'compte-sous-titre', TEXTES_DU_COMPTE.sousTitreConnexion);
    const formulaire = element('form', 'compte-formulaire');
    formulaire.noValidate = true;
    const identifiant = creerChamp({ id: 'compte-identifiant', libelle: TEXTES_DU_COMPTE.libelleIdentifiant, autocomplete: 'username', exemple: TEXTES_DU_COMPTE.exempleIdentifiant, texte: true });
    const motDePasse = creerChamp({ id: 'compte-mot-de-passe', libelle: TEXTES_DU_COMPTE.libelleMotDePasse, type: 'password', autocomplete: 'current-password' });
    const bouton = creerBouton(TEXTES_DU_COMPTE.boutonConnexion);
    const zone = creerMessage();
    zone.textContent = message;
    formulaire.append(identifiant.bloc, motDePasse.bloc, bouton, zone);
    let occupe = false;
    formulaire.addEventListener('submit', async (evenement) => {
      evenement.preventDefault();
      if (occupe) return;
      const nom = identifiant.champ.value;
      const secret = motDePasse.champ.value;
      if (nom.trim() === '' || secret === '') {
        zone.textContent = TEXTES_DU_COMPTE.champsVides;
        return;
      }
      occupe = true;
      bouton.disabled = true;
      bouton.textContent = TEXTES_DU_COMPTE.boutonConnexionEnCours;
      zone.textContent = '';
      motDePasse.champ.value = '';
      try {
        await surConnexion(nom, secret);
      } catch (erreur) {
        if (ferme) return;
        zone.textContent = erreur?.message ?? TEXTES_DU_COMPTE.connexionImpossible;
        motDePasse.champ.focus();
      } finally {
        occupe = false;
        bouton.disabled = false;
        bouton.textContent = TEXTES_DU_COMPTE.boutonConnexion;
      }
    });
    const liens = element('div', 'compte-liens');
    liens.append(
      creerLien(TEXTES_DU_COMPTE.lienInscription, { surAppui: () => surInscription() }),
      creerLien(TEXTES_DU_COMPTE.lienMotDePasseOublie, { href: ADRESSE_CARNET_REA_WEB }),
    );
    monter([creerLogo(logo), titre, sousTitre, formulaire, liens], titre);
  }

  // Inscription autonome (lot-304.md § 6.5) : même calque que la connexion. Les réglages publics se relisent à chaque ouverture ; rien n'est gardé.
  function afficherInscription({ lireReglages, surInscription, surRetour }) {
    const titre = element('h1', 'compte-titre', TEXTES_DU_COMPTE.titreInscription);
    let jeton = 0;
    // Une réponse de `pub` arrivée après le retour est ignorée.
    const retour = () => creerLien(TEXTES_DU_COMPTE.lienRetourConnexion, { surAppui: () => { jeton += 1; surRetour(); } });
    const afficherLeMessage = (texte, avecReessayer) => {
      const message = element('p', 'compte-sous-titre', texte);
      message.setAttribute('role', 'status');
      const liens = element('div', 'compte-liens');
      const contenu = [titre, message];
      if (avecReessayer) {
        const bouton = element('button', 'bouton-secondaire compte-bouton', TEXTE_REESSAYER);
        bouton.type = 'button';
        bouton.addEventListener('click', () => chargerLesReglages());
        contenu.push(bouton);
      }
      liens.append(retour());
      monter([...contenu, liens], titre);
    };
    const chargerLesReglages = () => {
      const ce = ++jeton;
      afficherLeMessage(TEXTES_DU_COMPTE.chargementInscription, false);
      Promise.resolve()
        .then(() => lireReglages())
        .then(
          (reglages) => {
            // Une réponse arrivée après le retour à la connexion, ou après une relance, est ignorée.
            if (ce !== jeton || ferme) return;
            if (!reglages.ouverte) afficherLeMessage(TEXTES_DU_COMPTE.inscriptionsFermees, false);
            else afficherLeFormulaire(reglages);
          },
          () => {
            if (ce !== jeton || ferme) return;
            afficherLeMessage(TEXTES_DU_COMPTE.pasDeReseau, true);
          },
        );
    };

    function afficherLeFormulaire({ specialites, mdpMin }) {
      const sousTitre = element('p', 'compte-sous-titre', TEXTES_DU_COMPTE.sousTitreInscription);
      const formulaire = element('form', 'compte-formulaire');
      formulaire.noValidate = true;
      const prenom = creerChamp({ id: 'inscription-prenom', libelle: TEXTES_DU_COMPTE.libellePrenom, autocomplete: 'given-name' });
      const nom = creerChamp({ id: 'inscription-nom', libelle: TEXTES_DU_COMPTE.libelleNom, autocomplete: 'family-name' });
      for (const c of [prenom, nom]) c.champ.setAttribute('autocapitalize', 'words');
      const identite = element('div', 'compte-ligne-double');
      identite.append(prenom.bloc, nom.bloc);
      const email = creerChamp({ id: 'inscription-email', libelle: TEXTES_DU_COMPTE.libelleEmail, type: 'email', autocomplete: 'email', texte: true });
      email.bloc.append(element('p', 'compte-aide', TEXTES_DU_COMPTE.aideEmail));
      const des = creerListe({ id: 'inscription-des', libelle: TEXTES_DU_COMPTE.libelleDes, options: specialites.map((x) => ({ valeur: x, texte: x })) });
      const semestre = creerListe({
        id: 'inscription-semestre',
        libelle: TEXTES_DU_COMPTE.libelleSemestre,
        options: SEMESTRES_DE_DES.map((n) => ({ valeur: n, texte: TEXTES_DU_COMPTE.optionSemestre.replace('{n}', String(n)) })),
      });
      const motDePasse = creerChamp({ id: 'inscription-mot-de-passe', libelle: TEXTES_DU_COMPTE.libelleMotDePasseInscription, type: 'password', autocomplete: 'new-password' });
      if (mdpMin !== null) motDePasse.bloc.append(element('p', 'compte-aide', TEXTES_DU_COMPTE.aideMotDePasse.replace('{n}', String(mdpMin))));
      const motDePasse2 = creerChamp({ id: 'inscription-mot-de-passe-2', libelle: TEXTES_DU_COMPTE.libelleMotDePasse2, type: 'password', autocomplete: 'new-password' });
      const notice = element('details', 'compte-notice');
      notice.append(element('summary', 'compte-notice-titre', TEXTES_DU_COMPTE.titreNotice), element('p', 'compte-notice-texte', TEXTES_DU_COMPTE.texteNotice));
      const caseNotice = element('label', 'compte-case');
      const coche = element('input');
      coche.type = 'checkbox';
      coche.id = 'inscription-notice';
      caseNotice.append(coche, element('span', '', TEXTES_DU_COMPTE.caseNotice));
      const bouton = creerBouton(TEXTES_DU_COMPTE.boutonInscription);
      const zone = creerMessage();
      formulaire.append(identite, email.bloc, des.bloc, semestre.bloc, motDePasse.bloc, motDePasse2.bloc, notice, caseNotice, bouton, zone);
      let occupe = false;
      const premierChampEnCause = (cle) => ({
        prenomNomVides: prenom.champ.value.trim() === '' ? prenom.champ : nom.champ,
        emailVide: email.champ,
        desVide: des.champ,
        semestreVide: semestre.champ,
        motDePasseVide: motDePasse.champ,
        pasIdentiques: motDePasse2.champ,
        noticeNonAcceptee: coche,
      })[cle];
      formulaire.addEventListener('submit', async (evenement) => {
        evenement.preventDefault();
        if (occupe) return;
        occupe = true;
        bouton.disabled = true;
        bouton.textContent = TEXTES_DU_COMPTE.boutonInscriptionEnCours;
        zone.textContent = '';
        const champs = {
          prenom: prenom.champ.value,
          nom: nom.champ.value,
          email: email.champ.value,
          specialite: des.champ.value,
          rang: semestre.champ.value,
          motDePasse: motDePasse.champ.value,
          motDePasse2: motDePasse2.champ.value,
          accepte: coche.checked,
        };
        try {
          await surInscription(champs, specialites);
        } catch (erreur) {
          if (ferme) return;
          zone.textContent = erreur?.message ?? TEXTES_DU_COMPTE.inscriptionImpossible;
          // Un contrôle garde les champs et met le focus sur le premier en cause ; un refus de Carnet Réa ou une coupure vide les deux mots de passe.
          const enCause = premierChampEnCause(erreur?.cle);
          if (!enCause) {
            motDePasse.champ.value = '';
            motDePasse2.champ.value = '';
          }
          (enCause ?? motDePasse.champ).focus();
        } finally {
          occupe = false;
          bouton.disabled = false;
          bouton.textContent = TEXTES_DU_COMPTE.boutonInscription;
        }
      });
      const liens = element('div', 'compte-liens');
      liens.append(retour());
      monter([titre, sousTitre, formulaire, liens], titre);
    }

    chargerLesReglages();
  }

  function afficherProvisoire({ surEnregistrer, surDeconnexion }) {
    const titre = element('h1', 'compte-titre', TEXTES_DU_COMPTE.titreProvisoire);
    const texte = element('p', 'compte-sous-titre', TEXTES_DU_COMPTE.texteProvisoire);
    const formulaire = element('form', 'compte-formulaire');
    formulaire.noValidate = true;
    const ancien = creerChamp({ id: 'compte-ancien', libelle: TEXTES_DU_COMPTE.libelleAncien, type: 'password', autocomplete: 'current-password' });
    const nouveau = creerChamp({ id: 'compte-nouveau', libelle: TEXTES_DU_COMPTE.libelleNouveau, type: 'password', autocomplete: 'new-password' });
    const nouveau2 = creerChamp({ id: 'compte-nouveau-2', libelle: TEXTES_DU_COMPTE.libelleNouveau2, type: 'password', autocomplete: 'new-password' });
    const bouton = creerBouton(TEXTES_DU_COMPTE.boutonEnregistrer);
    const zone = creerMessage();
    formulaire.append(ancien.bloc, nouveau.bloc, nouveau2.bloc, bouton, zone);
    let occupe = false;
    formulaire.addEventListener('submit', async (evenement) => {
      evenement.preventDefault();
      if (occupe) return;
      const a = ancien.champ.value;
      const n = nouveau.champ.value;
      const n2 = nouveau2.champ.value;
      // Seul contrôle sur le téléphone : aucune longueur n'est écrite ici, le serveur de Carnet Réa décide.
      if (n === '' || n !== n2) {
        zone.textContent = TEXTES_DU_COMPTE.pasIdentiques;
        return;
      }
      occupe = true;
      bouton.disabled = true;
      zone.textContent = '';
      ancien.champ.value = '';
      nouveau.champ.value = '';
      nouveau2.champ.value = '';
      try {
        await surEnregistrer(a, n);
      } catch (erreur) {
        if (ferme) return;
        zone.textContent = erreur?.message ?? TEXTES_DU_COMPTE.changementImpossible;
        ancien.champ.focus();
      } finally {
        occupe = false;
        bouton.disabled = false;
      }
    });
    const liens = element('div', 'compte-liens');
    liens.append(creerLien(TEXTES_DU_COMPTE.lienDeconnexion, { surAppui: () => surDeconnexion() }));
    monter([titre, texte, formulaire, liens], titre);
  }

  function afficherVerrou({ compte, tenter, surMotDePasse }) {
    const titre = element('h1', 'compte-titre', texteBonjour(compte));
    const texte = element('p', 'compte-sous-titre', TEXTES_DU_COMPTE.texteVerrou);
    const bouton = element('button', 'bouton-principal compte-bouton', TEXTES_DU_COMPTE.boutonDeverrouiller);
    bouton.type = 'button';
    const zone = creerMessage();
    let occupe = false;
    const essayer = async (silencieux) => {
      if (occupe) return;
      occupe = true;
      try {
        const reussi = await tenter();
        if (!reussi && !silencieux && !ferme) zone.textContent = TEXTES_DU_COMPTE.deverrouillageImpossible;
      } catch {
        if (!silencieux && !ferme) zone.textContent = TEXTES_DU_COMPTE.deverrouillageImpossible;
      } finally {
        occupe = false;
      }
    };
    bouton.addEventListener('click', () => {
      zone.textContent = '';
      essayer(false);
    });
    const liens = element('div', 'compte-liens');
    liens.append(creerLien(TEXTES_DU_COMPTE.lienMotDePasse, { surAppui: () => surMotDePasse() }));
    monter([creerLogo(logo), titre, texte, bouton, zone, liens], titre);
    // Tentative sans geste : le navigateur peut la refuser, le bouton prend alors le relais.
    minuterie = setTimeout(() => {
      minuterie = null;
      essayer(true);
    }, DELAI_DE_LA_TENTATIVE_SILENCIEUSE_MS);
  }

  // `afficher` : le même calque pour les écrans de l'arrivée (lot 312).
  return { afficherConnexion, afficherInscription, afficherProvisoire, afficherVerrou, afficher: monter, retirer, estAffiche: () => calque !== null };
}
