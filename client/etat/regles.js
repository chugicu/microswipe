// Règles pures de l'état de l'interne reçu du serveur (lot-310.md § 6.8.2) : lecture des lignes et des rencontres, fusion « le meilleur des deux ».

const MOTIF_NIVEAU = /^NIV-[0-9]{4}$/;
const MOTIF_DATE_ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
const MOTIF_RENCONTRE = /^([1-9][0-9]{0,5}):([1-9][0-9]{0,3})$/;
const ETOILES_MAX = 3;
const CHAMPS_FUSIONNES = ['etoiles', 'meilleurScore', 'tentatives', 'reussites', 'derniereReussite'];

const estCompteur = (n) => Number.isSafeInteger(n) && n >= 0;

function estLigneValide(l) {
  return l !== null && typeof l === 'object'
    && typeof l.niveau === 'string' && MOTIF_NIVEAU.test(l.niveau)
    && estCompteur(l.etoiles) && l.etoiles <= ETOILES_MAX
    && Number.isFinite(l.meilleurScore) && l.meilleurScore >= 0 && l.meilleurScore <= 1
    && estCompteur(l.tentatives) && estCompteur(l.reussites)
    && typeof l.derniereReussite === 'string' && (l.derniereReussite === '' || MOTIF_DATE_ISO.test(l.derniereReussite));
}

export function lireLignesDuServeur(liste) {
  if (!Array.isArray(liste)) return { lignes: [], ignorees: 0 };
  const lignes = liste.filter(estLigneValide);
  return { lignes, ignorees: liste.length - lignes.length };
}

// Rend `locale` elle-même si rien ne change : l'appelant sait ainsi qu'il n'y a rien à écrire.
export function fusionnerLignes(locale, serveur, compte) {
  if (!locale) {
    const ligne = { compte, niveau: serveur.niveau };
    for (const champ of CHAMPS_FUSIONNES) ligne[champ] = serveur[champ];
    return ligne;
  }
  const plusGrands = CHAMPS_FUSIONNES.filter((champ) => serveur[champ] > locale[champ]);
  if (plusGrands.length === 0) return locale;
  return { ...locale, ...Object.fromEntries(plusGrands.map((champ) => [champ, serveur[champ]])) };
}

export function decoderRencontres(liste) {
  if (!Array.isArray(liste)) return { paires: [], ignorees: 0 };
  const paires = new Map();
  let ignorees = 0;
  for (const texte of liste) {
    const trouve = typeof texte === 'string' ? texte.match(MOTIF_RENCONTRE) : null;
    if (trouve === null) ignorees += 1;
    else if (!paires.has(texte)) paires.set(texte, { question: `Q-${trouve[1].padStart(6, '0')}`, niveau: `NIV-${trouve[2].padStart(4, '0')}` });
  }
  return { paires: [...paires.values()], ignorees };
}

export function doitAppliquer({ origine, compteDuMessage, compteCourant }) {
  return origine === 'serveur' && Boolean(compteDuMessage) && compteDuMessage === compteCourant;
}
