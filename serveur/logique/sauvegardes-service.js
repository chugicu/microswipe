// Déroulé des sauvegardes et de la restauration ; les accès Google arrivent par `dependances` (lot-317.md § 6.5, § 6.6).

const DUREE_MAX_SAUVEGARDE_MS = 240000;
const ATTENTE_VERROU_SAUVEGARDE_MS = 60000;

function codeDeSauvegarde(erreur) {
  return codeDeLErreur(erreur) || 'copie_impossible';
}

function copierUnFichier(fichier, copies, d) {
  if (!fichier.id) throw creerErreur('configuration_invalide');
  const derniere = derniereCopie(copies, fichier.famille);
  if (!doitEtreCopie(d.dateDeModification(fichier.id), derniere, d.margeMs)) return 'inchange';
  const { idCopie, attendues } = d.sousVerrou(() => {
    const mesures = d.mesurerClasseur(fichier.id);
    return { attendues: mesures, idCopie: d.copierVersSauvegardes(fichier.id, nomDeSauvegarde(fichier.famille, d.maintenant())) };
  }, ATTENTE_VERROU_SAUVEGARDE_MS);
  if (!memesMesures(attendues, d.mesurerClasseur(idCopie))) {
    d.mettreALaCorbeille(idCopie);
    throw creerErreur('copie_differente');
  }
  return 'copie';
}

function copierLesProprietes(copies, proprietes, d) {
  const texte = texteDesProprietes(proprietes);
  const derniere = derniereCopie(copies, FAMILLE_PROPRIETES);
  if (derniere !== null && d.lireFichierTexte(derniere.id) === texte) return 'inchange';
  d.creerTexteDeSauvegarde(nomDeSauvegarde(FAMILLE_PROPRIETES, d.maintenant()), texte);
  return 'copie';
}

function faireLesSauvegardes(d) {
  const tentee = d.maintenant();
  const precedent = lireEtatDesSauvegardes(d.lireEtat());
  const proprietes = d.lireToutesLesProprietes();
  const bilan = [];
  let copies;
  try {
    copies = copiesReconnues(d.listerSauvegardes());
  } catch (erreur) {
    d.journaliserErreur('sauvegarde:dossier', erreur);
    const erreurs = [{ famille: 'Dossier', code: codeDeLErreur(erreur) || 'dossier_introuvable' }];
    d.ecrireEtat(JSON.stringify({ tentee, reussie: precedent.reussie, erreurs }));
    return { bilan, perimees: 0, erreurs };
  }
  const etapes = fichiersASauvegarder(proprietes).map((f) => ({ famille: f.famille, faire: () => copierUnFichier(f, copies, d) }));
  etapes.push({ famille: FAMILLE_PROPRIETES, faire: () => copierLesProprietes(copies, proprietes, d) });
  etapes.forEach(({ famille, faire }) => {
    try {
      if (d.tempsEcouleMs() > DUREE_MAX_SAUVEGARDE_MS) throw creerErreur('sauvegarde_trop_longue');
      bilan.push({ famille, resultat: faire() });
    } catch (erreur) {
      if (codeDeLErreur(erreur) === null) d.journaliserErreur('sauvegarde:' + famille, erreur);
      bilan.push({ famille, resultat: 'erreur', code: codeDeSauvegarde(erreur) });
    }
  });
  const erreurs = bilan.filter((b) => b.resultat === 'erreur').map(({ famille, code }) => ({ famille, code }));
  let perimees = 0;
  if (erreurs.length === 0) {
    try {
      copiesPerimees(copiesReconnues(d.listerSauvegardes()), tentee).forEach((c) => { d.mettreALaCorbeille(c.id); perimees += 1; });
    } catch (erreur) {
      d.journaliserErreur('sauvegarde:menage', erreur);
      erreurs.push({ famille: 'Menage', code: codeDeLErreur(erreur) || 'menage_impossible' });
    }
  }
  const copiesCompletes = bilan.every((b) => b.resultat !== 'erreur');
  d.ecrireEtat(JSON.stringify({ tentee, reussie: copiesCompletes ? tentee : precedent.reussie, erreurs }));
  return { bilan, perimees, erreurs };
}

function restaurerUneSauvegarde(d) {
  const demande = d.lireDemande();
  if (typeof demande !== 'string' || demande.trim() === '') throw creerErreur('restauration_non_demandee');
  const candidates = copiesReconnues(d.listerSauvegardes()).filter((c) => c.nom === demande.trim());
  if (candidates.length === 0) throw creerErreur('sauvegarde_introuvable');
  if (candidates.length > 1) throw creerErreur('sauvegarde_en_double');
  const copie = candidates[0];
  if (copie.famille === FAMILLE_PROPRIETES) throw creerErreur('famille_non_restaurable');
  return d.sousVerrou(() => {
    if (d.importEnApplication()) throw creerErreur('import_en_cours');
    const proprietes = d.lireToutesLesProprietes();
    const cible = fichiersASauvegarder(proprietes).find((f) => f.famille === copie.famille);
    if (!cible) throw creerErreur('famille_non_restaurable');
    const date = d.maintenant();
    const nom = nomDuFichierEnService(copie.famille, proprietes.ENVIRONNEMENT);
    const { jour, heure } = horodatageEnGuadeloupe(date);
    const idNouveau = d.copierVersDonnees(copie.id, nom + ' (restauration du ' + jour + ' ' + heure + ')');
    if (!memesMesures(d.mesurerClasseur(copie.id), d.mesurerClasseur(idNouveau))) throw creerErreur('copie_differente');
    let version = null;
    if (copie.famille === FAMILLE_CONTENU) {
      version = versionApresRestauration([d.lireVersionDuFichier(cible.id), d.lireVersionDesPaquets(), d.lireVersionDuFichier(idNouveau)]);
      d.ecrireVersionDuFichier(idNouveau, version, date);
      if (d.lireVersionDuFichier(idNouveau) !== version) throw creerErreur('relecture_differente');
      // Fichier en service illisible : rien à retenir, `identifiants` vaut null.
      const identifiants = d.lireIdentifiants(cible.id);
      if (identifiants !== null) d.ecrireNumerosDejaDonnes(numerosDejaDonnes(d.lireNumerosDejaDonnes(), identifiants));
    } else {
      d.noterRecalculs(date);
    }
    d.ecrirePropriete(cible.propriete, idNouveau);
    d.effacerDemande();
    // La bascule est faite : un nom resté l'ancien ne change rien au service.
    [[cible.id, nom + ' (remplace le ' + jour + ' ' + heure + ')'], [idNouveau, nom]].forEach(([id, nouveauNom]) => {
      try {
        d.renommerFichier(id, nouveauNom);
      } catch (erreur) {
        d.journaliserErreur('restauration:renommage', erreur);
      }
    });
    return { famille: copie.famille, version };
  }, ATTENTE_VERROU_SAUVEGARDE_MS);
}

if (typeof module !== 'undefined') {
  module.exports = { DUREE_MAX_SAUVEGARDE_MS, ATTENTE_VERROU_SAUVEGARDE_MS, faireLesSauvegardes, restaurerUneSauvegarde };
}
