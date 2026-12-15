// Paquet « admin » rangé sur le téléphone (lot-307.md § 6.8) : le chargeur que le mode test appelle, et la vérification du droit au démarrage.

function rejet(code) {
  return Object.assign(new Error(code), { code });
}

export function creerChargeurDuPaquetAdmin({ chargeur }) {
  return async () => {
    const resultat = await chargeur.charger('admin');
    if (resultat.resultat === 'remplace' || resultat.resultat === 'a_jour') return chargeur.lirePaquet('admin');
    if (resultat.motif === 'refus' && resultat.erreur === 'droit_refuse') throw rejet('droit_refuse');
    const range = chargeur.lirePaquet('admin');
    if (range) return range;
    throw rejet('paquet_admin_indisponible');
  };
}

// Sans paquet « admin » rangé : aucun appel. Une réponse claire sans le droit, ou d'un autre compte, l'efface ; un échec ne l'efface pas.
export async function verifierLeDroitDuPaquetAdmin({ chargeur, appelerServeur, compteCourant }) {
  await chargeur.pret;
  if (!chargeur.lirePaquet('admin')) return;
  let reponse;
  try {
    reponse = await appelerServeur('profil');
  } catch (ignoree) {
    return;
  }
  if (reponse && reponse.ok === true && (reponse.droits?.contenu !== true || reponse.idCompte !== compteCourant())) {
    await chargeur.effacerPaquetAdmin();
  }
}
