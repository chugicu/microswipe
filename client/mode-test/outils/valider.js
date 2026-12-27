// Outil « Valider » (lot-316.md § 6.8) : la question montrée en entier, puis la suivante pendant que la validation part ; une demande à la fois.
import { formater } from '../../jeu/ecran/regles-ecran.js';
import { texte } from '../../jeu/moteur/lecture.js';
import { TEXTES_DES_OUTILS as T, texteDeLErreur } from './regles-outils.js';
import { ecranDeValidation, motifsNullePart, niveauxQuiPosent, prochaineAValider, resteAValider } from './regles-validation.js';

// `c` : { modeTest, registre, fiche(), ligneDe(id), appeler(action, corps, traiter), occupe(), annoncer, vuesDuJeu(), montrerListe() }.
export function creerValidation(c) {
  let enCours = null; // la question dont la validation est partie

  const sansValeur = (fiche) => new Set(enCours === null ? fiche.passees : [...fiche.passees, enCours]);
  const surLEcran = (fiche) => c.fiche() === fiche && fiche.ecran === 'valider';
  // Les questions enchaînées : celles d'une correction puis les vues ; depuis la fiche d'un niveau, sans correction, cette seule question.
  const seule = (fiche) => fiche.seule && !fiche.file;
  const aEnchainer = (fiche) => fiche.file ?? c.vuesDuJeu();
  const suivante = (fiche, id, passees) => (seule(fiche) ? null
    : prochaineAValider({ vues: aEnchainer(fiche), index: c.modeTest.indexAdmin(), apres: id, passees, registre: c.registre() }));

  function entete(fiche, id) {
    const index = c.modeTest.indexAdmin();
    const passees = sansValeur(fiche);
    const autres = seule(fiche) ? [] : aEnchainer(fiche).filter((q) => q !== id && !passees.has(q) && resteAValider(index, q, c.registre()));
    return formater(T.resteAValider, { id, n: autres.length + 1 });
  }

  function montrer(id, { confirmation = '' } = {}) {
    const fiche = c.fiche();
    const index = c.modeTest.indexAdmin();
    if (!fiche || !index) return;
    fiche.ecran = 'valider';
    fiche.question = id;
    fiche.retenu = false;
    fiche.attend = null; // la question dont l'écran attend la réponse, faute de suivante
    const modele = ecranDeValidation(index, id, c.registre());
    fiche.vu = JSON.stringify(modele?.vu ?? null);
    fiche.ecrans.valider({
      entete: modele ? entete(fiche, id) : id,
      nullePart: modele ? '' : formater(T.nullePart, { motifs: motifsNullePart(index, id, c.registre()).join(', ') }).trim(),
      ...modele,
      confirmation,
      surValider: () => appui(fiche, id),
      surPasser() {
        fiche.passees.add(id);
        const apres = suivante(fiche, id, sansValeur(fiche));
        if (apres) montrer(apres);
        else c.montrerListe();
      },
      surRetour: c.montrerListe,
    });
    if (enCours === id) fiche.ecrans.occuperLaValidation(true);
  }

  // Un appui pendant qu'une demande court est retenu, un seul.
  function appui(fiche, id) {
    if (!surLEcran(fiche) || fiche.question !== id || fiche.retenu || enCours === id) return;
    if (!c.occupe()) {
      envoyer(fiche, id);
      return;
    }
    fiche.retenu = true;
    fiche.ecrans.occuperLaValidation(true);
  }

  function envoyer(fiche, id) {
    const montre = ecranDeValidation(c.modeTest.indexAdmin(), id, c.registre());
    if (montre === null) return;
    enCours = id;
    const apres = suivante(fiche, id, sansValeur(fiche));
    c.appeler('validerQuestion', { question: id, vu: montre.vu }, (code, reponse) => traiter(fiche, id, code, reponse));
    if (apres) {
      montrer(apres);
      return;
    }
    fiche.attend = id;
    fiche.ecrans.occuperLaValidation(true);
  }

  function traiter(fiche, id, code, reponse) {
    enCours = null;
    let erreur = code;
    if (erreur === null) {
      try {
        c.modeTest.appliquerModifications({ questions: reponse.questions.map((ligne) => ({ ligne })), faits: reponse.faits });
      } catch (rejet) {
        erreur = rejet?.code ?? 'erreur_interne';
      }
    }
    if (erreur === null) reussie(fiche, id);
    else echouee(fiche, id, erreur);
  }

  function reussie(fiche, id) {
    const validee = formater(T.validee, { id });
    if (c.fiche() !== fiche) {
      c.annoncer(validee);
      return;
    }
    if (fiche.ecran !== 'valider') {
      c.annoncer(validee);
      if (fiche.ecran === 'liste') c.montrerListe();
      return;
    }
    // La dernière : l'écran attendait la réponse.
    if (fiche.attend === id) {
      fiche.poignee.fermer();
      c.annoncer(seule(fiche) ? validee : T.toutValide);
      return;
    }
    const vu = JSON.stringify(ecranDeValidation(c.modeTest.indexAdmin(), fiche.question, c.registre())?.vu ?? null);
    if (vu !== fiche.vu) {
      montrer(fiche.question, { confirmation: validee });
      return;
    }
    fiche.ecrans.confirmer(validee, entete(fiche, fiche.question));
  }

  function echouee(fiche, id, code) {
    console.error('Outils :', code); // un code seulement
    const message = formater(T.validationEchouee, { id, erreur: texteDeLErreur(code) });
    if (!surLEcran(fiche)) {
      c.annoncer(message);
      return;
    }
    fiche.retenu = false;
    fiche.ecrans.occuperLaValidation(false);
    fiche.ecrans.echec(message);
  }

  // Le serveur est libre : l'appui retenu part.
  function surLibre() {
    const fiche = c.fiche();
    if (!fiche || !fiche.retenu || !surLEcran(fiche) || c.occupe()) return;
    fiche.retenu = false;
    fiche.ecrans.occuperLaValidation(false);
    envoyer(fiche, fiche.question);
  }

  // Après une correction : les questions touchées, vues ou non, passent devant. Faux s'il n'y a rien à valider.
  function aLaSuite(ids) {
    const fiche = c.fiche();
    const index = c.modeTest.indexAdmin();
    if (!fiche || !index) return false;
    const file = [...new Set([...ids, ...c.vuesDuJeu()])];
    const premiere = prochaineAValider({ vues: file, index, passees: sansValeur(fiche), registre: c.registre() });
    if (premiere === null) return false;
    fiche.file = file;
    montrer(premiere);
    return true;
  }

  return {
    aLaSuite,
    surLibre,
    oublier() {
      enCours = null;
    },
    outil: {
      id: 'valider',
      ordre: 50,
      libelle: T.valider,
      disponible(ligne) {
        const index = c.modeTest.indexAdmin();
        const id = texte(ligne?.ID);
        if (!index || !index.questionsParId.has(id)) return false;
        return resteAValider(index, id, c.registre()) || niveauxQuiPosent(index, id, c.registre()).length === 0;
      },
      ouvrir: (id) => montrer(id),
    },
  };
}
